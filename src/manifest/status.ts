/**
 * Artifact status computation: compare manifest records against disk content and
 * current catalog membership to determine each entry's health.
 *
 * Status values:
 *   up-to-date — hashes match and id still in catalog
 *   outdated   — `sigil update` would rewrite it from the catalog (src/freshness.ts), or its
 *                config file moved
 *   drifted    — at least one file's on-disk content differs from recorded hash
 *   orphaned   — id no longer exists in the bundled catalog
 *   missing    — at least one recorded file is absent from disk
 */
import fs from 'fs';
import path from 'path';
import { isConfigKind } from '../kinds';
import { sha256 } from './hash';
import { checkConfigFiles } from './status-config-check';
import type { ConfigFileFindings } from './status-config-check';
import type { RetiredConfigDestination } from '../types';
import type { Manifest, ManifestEntry, StatusResult } from './types';

/** Looks up an artifact's CURRENT `{id, revision}` template reference in the bundled catalog. */
export type CurrentTemplateOf = (id: string) => { id: string; revision: number } | undefined;

/** The least-often-varied `computeStatus` params, bundled to stay under max-params. */
export interface ComputeStatusExtras {
  /** Looks up an artifact's live template revision, letting `reason` name *why* it's outdated. */
  currentTemplateOf?: CurrentTemplateOf | undefined;
  /** A target's retired config files (Target.retiredConfigDestinations): records there are moved. */
  retiredFor?: ((target: string) => readonly RetiredConfigDestination[]) | undefined;
  /**
   * Whether `update` can move `entry`'s record at retired `file`: the catalog still has a
   * replacement. Without it every retired record can be moved.
   */
  canMove?: ((entry: ManifestEntry, file: string) => boolean) | undefined;
  /**
   * Whether `update` would put a fragment removed from `file` back: the catalog still has an op for
   * that destination and the target takes it. Without it every removed fragment is restorable.
   */
  canRestore?: ((entry: ManifestEntry, file: string) => boolean) | undefined;
  /**
   * Whether `sigil update` would rewrite an entry (`staleEntries` in src/freshness.ts). The only
   * source of `outdated` besides a moved config file: a template revision alone is not, since
   * `update` writes nothing when the render is unchanged. Without it nothing is outdated.
   */
  isStale?: ((entry: ManifestEntry) => boolean) | undefined;
}

/**
 * Compute the status of all manifest entries.
 *
 * `catalogIds` is the set of artifact IDs present in the current bundled catalog. See
 * {@link ComputeStatusExtras} for the optional outdated-detection hooks.
 */
export function computeStatus(
  manifest: Manifest,
  projectDir: string,
  catalogIds: Set<string>,
  extras: ComputeStatusExtras = {},
): StatusResult[] {
  return manifest.entries.map(entry => statusForEntry(entry, projectDir, catalogIds, extras));
}

/** Runs the config-file or whole-file drift check, whichever applies to `entry`'s kind. */
function checkEntryFiles(
  entry: ManifestEntry,
  projectDir: string,
  extras: ComputeStatusExtras,
): ConfigFileFindings {
  const found: ConfigFileFindings = {
    driftedFiles: [],
    missingFiles: [],
    movedFiles: [],
    retiredFiles: [],
    restorableFiles: [],
  };
  if (isConfigKind(entry.kind) && entry.configFiles && entry.configFiles.length > 0) {
    const destinations = extras.retiredFor?.(entry.target) ?? [];
    checkConfigFiles(entry, projectDir, { ...extras, destinations }, found);
  } else {
    checkWholeFiles(entry, projectDir, found.driftedFiles, found.missingFiles);
  }
  return found;
}

function statusForEntry(
  entry: ManifestEntry,
  projectDir: string,
  catalogIds: Set<string>,
  extras: ComputeStatusExtras,
): StatusResult {
  const found = checkEntryFiles(entry, projectDir, extras);
  const { retiredFiles, restorableFiles, ...files } = found;
  const { currentTemplateOf, isStale } = extras;
  const result = deriveStatus({ entry, catalogIds, ...files, currentTemplateOf, isStale });
  return {
    ...result,
    ...(retiredFiles.length > 0 && { retiredFiles }),
    // `update` skips an entry the catalog dropped, so nothing of it comes back.
    ...(restorableFiles.length > 0 && result.status !== 'orphaned' && { restorableFiles }),
  };
}

function checkWholeFiles(
  entry: ManifestEntry,
  projectDir: string,
  driftedFiles: string[],
  missingFiles: string[],
): void {
  for (const mf of entry.files) {
    const fullPath = path.join(projectDir, mf.path);
    if (!fs.existsSync(fullPath)) {
      missingFiles.push(mf.path);
    } else {
      const current = sha256(fs.readFileSync(fullPath, 'utf-8'));
      if (current !== mf.sha256) {
        driftedFiles.push(mf.path);
      }
    }
  }
}

interface DeriveStatusOptions {
  entry: ManifestEntry;
  catalogIds: Set<string>;
  driftedFiles: string[];
  missingFiles: string[];
  movedFiles?: string[];
  currentTemplateOf?: CurrentTemplateOf | undefined;
  isStale?: ((entry: ManifestEntry) => boolean) | undefined;
}

/** The live template revision for `entry`, when it differs from what was recorded at install. */
function templateRevisionMismatch(
  entry: ManifestEntry,
  currentTemplateOf: CurrentTemplateOf | undefined,
): { id: string; from: number; to: number } | undefined {
  if (!entry.template || !currentTemplateOf) return undefined;
  const live = currentTemplateOf(entry.id);
  if (!live || live.id !== entry.template.id || live.revision === entry.template.revision) {
    return undefined;
  }
  return { id: live.id, from: entry.template.revision, to: live.revision };
}

/** True when `sigil update` would rewrite the entry from today's catalog. */
function isOutdated(options: DeriveStatusOptions): boolean {
  return options.isStale?.(options.entry) ?? false;
}

/** The 'outdated' reason: names the template revision delta when known, else a generic note. */
function outdatedReason(
  entry: ManifestEntry,
  currentTemplateOf: CurrentTemplateOf | undefined,
): string {
  const mismatch = templateRevisionMismatch(entry, currentTemplateOf);
  return mismatch
    ? `template ${mismatch.id} rev ${mismatch.from}→${mismatch.to}`
    : 'the catalog changed since install';
}

/** Short human-readable explanation for a non-up-to-date status. */
function deriveReason(
  status: StatusResult['status'],
  options: DeriveStatusOptions,
): string | undefined {
  const { entry, driftedFiles, missingFiles, currentTemplateOf } = options;
  switch (status) {
    case 'missing':
      return `missing file(s): ${missingFiles.join(', ')}`;
    case 'orphaned':
      return 'no longer present in the bundled catalog';
    case 'drifted':
      return `local edits differ from installed content: ${driftedFiles.join(', ')}`;
    case 'outdated':
      return options.movedFiles?.length
        ? `config moved: ${options.movedFiles.join(', ')} → run 'sigil update'`
        : outdatedReason(entry, currentTemplateOf);
    case 'up-to-date':
      return undefined;
  }
}

function deriveStatus(options: DeriveStatusOptions): StatusResult {
  const { entry, catalogIds, driftedFiles, missingFiles } = options;
  // Orphaned wins over missing: an artifact the catalog dropped cannot be restored, only cleaned up.
  const status: StatusResult['status'] = !catalogIds.has(entry.id)
    ? 'orphaned'
    : missingFiles.length > 0
      ? 'missing'
      : driftedFiles.length > 0
        ? 'drifted'
        : (options.movedFiles?.length ?? 0) > 0 || isOutdated(options)
          ? 'outdated'
          : 'up-to-date';

  const reason = deriveReason(status, options);
  return { entry, status, driftedFiles, missingFiles, ...(reason !== undefined ? { reason } : {}) };
}

/**
 * Compute the "last-installed" sha256 hash for every recorded file path,
 * keyed by relative path. Used by the `update` command to know which files
 * are safe to overwrite (not user-drifted).
 */
export function recordedHashes(manifest: Manifest, target: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const entry of manifest.entries) {
    if (entry.target !== target) continue;
    for (const mf of entry.files) {
      map.set(mf.path, mf.sha256);
    }
  }
  return map;
}
