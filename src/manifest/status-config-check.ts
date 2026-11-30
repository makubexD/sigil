/**
 * Config-kind (hook/settings/mcp) drift check for status.ts — compares a manifest's recorded
 * JSON-merge fragment against the live on-disk file. Split out of status.ts to keep that file
 * under the repo's own module-size threshold.
 *
 * @module
 */
import fs from 'fs';
import { classifyConfigDrift, parseConfig } from '../config-merge';
import { resolveConfigRoot } from '../config-utils';
import { resolveContained } from '../contained-path';
import type { ConfigMergeOp, ConfigRoot, MergeStrategy, RetiredConfigDestination } from '../types';
import type { ManifestConfigMerge, ManifestEntry } from './types';
import { isAtRetiredDestination } from './config-fragments';

/** Reads and parses an existing JSON config file; returns undefined when it's unparseable. */
function readLiveConfigJson(fullPath: string): Record<string, unknown> | undefined {
  try {
    return parseConfig(fullPath, fs.readFileSync(fullPath, 'utf-8'));
  } catch {
    return undefined;
  }
}

/** Builds the ConfigMergeOp shape `detectConfigDrift` expects from a manifest fragment record. */
function toConfigMergeOp(cf: ManifestConfigMerge): ConfigMergeOp {
  return {
    file: cf.file,
    fragment: cf.fragment,
    strategy: cf.strategy as Record<string, MergeStrategy>,
  };
}

/**
 * Labels a non-intact drift class for display. `missing` and `modified` used to be
 * indistinguishable (both just "drifted") — see F14 (docs/decisions/catalog-usage-audit-2026-08-21.md):
 * that ambiguity is what let `sigil update` silently decline to repair a fragment that was simply
 * gone, since it read identically to a real user edit that needed `--force` to safely overwrite.
 */
function driftLabel(file: string, drift: 'missing' | 'modified'): string {
  return drift === 'missing'
    ? `${file} (fragment missing — restorable via 'sigil update')`
    : `${file} (values changed — needs 'sigil update --force')`;
}

/**
 * Where a recorded fragment lives: under its root (project, home, …). Undefined when the recorded
 * path would leave its root — the manifest is editable, and status reports that record instead
 * of reading outside the root.
 */
function recordedPath(cf: ManifestConfigMerge, projectDir: string): string | undefined {
  const rootName = (cf.root as ConfigRoot | undefined) ?? 'project';
  const root = resolveConfigRoot(rootName, projectDir, { quiet: true });
  try {
    return resolveContained(root, cf.file);
  } catch {
    return undefined;
  }
}

/** A recorded file's live JSON, or why it can't be compared (missing, or a drift label). */
type RecordedRead =
  | { readonly live: Record<string, unknown> }
  | { readonly missing: true }
  | { readonly drifted: string };

function readRecorded(cf: ManifestConfigMerge, projectDir: string): RecordedRead {
  const fullPath = recordedPath(cf, projectDir);
  if (fullPath === undefined) {
    return { drifted: `${cf.file} (path is outside its root — check the manifest)` };
  }
  if (!fs.existsSync(fullPath)) return { missing: true };
  const live = readLiveConfigJson(fullPath);
  return live ? { live } : { drifted: cf.file }; // unreadable JSON counts as drift
}

/** Checks one config-fragment record against its live on-disk JSON file. */
function checkOneConfigFile(
  cf: ManifestConfigMerge,
  projectDir: string,
  found: ConfigFileFindings,
  canRestore: boolean,
): void {
  const { driftedFiles, missingFiles, restorableFiles } = found;
  const read = readRecorded(cf, projectDir);
  if ('missing' in read) return void missingFiles.push(cf.file);
  if ('drifted' in read) return void driftedFiles.push(read.drifted);
  const live = read.live;
  const drift = classifyConfigDrift(live, toConfigMergeOp(cf));
  if (drift === 'intact') return;
  driftedFiles.push(driftLabel(cf.file, drift));
  // `sigil update` puts a missing fragment back without `--force`, so status reports it apart.
  if (drift === 'missing' && canRestore) restorableFiles.push(cf.file);
}

/** What checking an entry's config records found, by kind of problem. */
export interface ConfigFileFindings {
  readonly driftedFiles: string[];
  readonly missingFiles: string[];
  /** Records at a file the provider retired; `sigil update` moves them. */
  readonly movedFiles: string[];
  /** Records at a retired file the catalog no longer replaces; `update` cannot move them. */
  readonly retiredFiles: string[];
  /** Bare paths of existing files whose recorded fragment is gone; `sigil update` puts it back. */
  readonly restorableFiles: string[];
}

/**
 * A target's retired config files, whether `update` can move a record out of one, and whether it
 * would put a removed fragment back in a file.
 */
export interface RetiredCheck {
  readonly destinations: readonly RetiredConfigDestination[];
  readonly canMove?: ((entry: ManifestEntry, file: string) => boolean) | undefined;
  readonly canRestore?: ((entry: ManifestEntry, file: string) => boolean) | undefined;
}

/**
 * Checks every config-fragment record on `entry` against its live on-disk JSON file. A record at a
 * retired file is moved when `retired.canMove` allows it (always, without it), and retired otherwise.
 * A removed fragment is restorable when `retired.canRestore` allows it (always, without it).
 */
export function checkConfigFiles(
  entry: ManifestEntry,
  projectDir: string,
  retired: RetiredCheck,
  found: ConfigFileFindings,
): void {
  const { destinations, canMove, canRestore } = retired;
  for (const cf of entry.configFiles!) {
    if (isAtRetiredDestination(cf, destinations)) {
      ((canMove?.(entry, cf.file) ?? true) ? found.movedFiles : found.retiredFiles).push(cf.file);
    } else checkOneConfigFile(cf, projectDir, found, canRestore?.(entry, cf.file) ?? true);
  }
}
