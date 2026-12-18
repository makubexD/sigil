/**
 * Whole-file entry re-scaffold/partition/write logic for `sigil update`.
 * Split out of update.ts to keep that file under the repo's own module-size threshold.
 * Stale-path (emit-path migration) handling lives in update-stale.ts — same reason.
 *
 * @module
 */
import path from 'node:path';
import { writeFilesSync } from '../cli-helpers';
import { renderFresh } from '../freshness';
import { sha256 } from '../manifest';
import { currentTemplateOfId } from '../manifest/template-of';
import { stalePaths, applyStaleMigration, rebuildEntryFiles, isFileDrifted } from './update-stale';
import type { ManifestEntry } from '../manifest/types';
import type { ResolvedCatalog, Target } from '../types';
import type { UpdateOptions } from './update';

export { isFileDrifted } from './update-stale';

export interface WholeFileUpdateResult {
  updated: boolean;
  /** Set by a preview (`--dry-run`): this entry would change. A preview never sets `updated`. */
  pending?: boolean;
  skippedDriftCount: number;
}

interface PartitionedFreshFiles {
  toWrite: Record<string, string>;
  skipped: string[];
  skippedDriftCount: number;
}

/** Scaffolds fresh content for a whole-file entry, or undefined (already logged) on failure. */
async function scaffoldFreshFiles(
  entry: ManifestEntry,
  resolved: ResolvedCatalog,
  target: Target,
  opts: UpdateOptions,
): Promise<Record<string, string> | undefined> {
  try {
    return await renderFresh(entry.id, {
      target,
      resolved,
      projectDir: opts.projectDir,
      installedIds: opts.installedIds,
    });
  } catch (err) {
    console.error(`  ✗  ${entry.id}: scaffold failed — ${(err as Error).message}`);
    return undefined;
  }
}

/** Splits fresh scaffold output into files to write vs. drifted files to skip (without --force). */
type FreshFileVerdict = 'unchanged' | 'skip-drifted' | 'write';

/**
 * Classifies one fresh-scaffold file: unchanged, drifted-and-skipped, or needs writing.
 * A fresh render that still matches the recorded hash is `unchanged` when the copy on disk
 * matches too; when the copy drifted, it is `skip-drifted` without `--force` and `write` with
 * it, so the user's request restores the catalog version even though the catalog never moved.
 * A copy on disk that already equals the fresh render is `write` (it only re-records the hash):
 * a hand edit that an overlay now produces, such as narrowed globs, is no longer drifted.
 */
function classifyFreshFile(
  relPath: string,
  content: string,
  recordedHash: string | undefined,
  opts: UpdateOptions,
): FreshFileVerdict {
  const fullPath = path.join(opts.projectDir, relPath);
  if (recordedHash && sha256(content) === recordedHash) {
    if (!isFileDrifted(fullPath, recordedHash)) return 'unchanged';
    return opts.force ? 'write' : 'skip-drifted';
  }

  if (!isFileDrifted(fullPath, sha256(content))) return 'write';
  if (isFileDrifted(fullPath, recordedHash) && !opts.force) return 'skip-drifted';

  return 'write';
}

function partitionFreshFiles(
  entry: ManifestEntry,
  freshFiles: Record<string, string>,
  opts: UpdateOptions,
): PartitionedFreshFiles {
  const recordedByPath = new Map(entry.files.map(f => [f.path, f.sha256]));
  const result: PartitionedFreshFiles = { toWrite: {}, skipped: [], skippedDriftCount: 0 };
  for (const [relPath, content] of Object.entries(freshFiles)) {
    const verdict = classifyFreshFile(relPath, content, recordedByPath.get(relPath), opts);
    if (verdict === 'unchanged') continue;
    if (verdict === 'skip-drifted') {
      result.skipped.push(relPath);
      result.skippedDriftCount++;
      continue;
    }
    result.toWrite[relPath] = content;
  }
  return result;
}

/** Prints the `--dry-run` preview for one whole-file entry. */
function printDryRunEntryPreview(entry: ManifestEntry, plan: PlannedUpdate): void {
  const { toWrite, skipped, staleToDelete } = plan;
  // `↑` only when the run would write or remove something: `status` calls exactly those outdated.
  const changes = Object.keys(toWrite).length > 0 || staleToDelete.length > 0;
  if (changes) console.log(`  ↑  ${entry.id}`);
  else if (skipped.length > 0)
    console.log(`  ~  ${entry.id}  (drifted — would skip without --force)`);
  else console.log(`  =  ${entry.id}  (up-to-date)`);
  for (const p of Object.keys(toWrite)) console.log(`     ~ ${p}`);
  for (const p of skipped) console.log(`     ⊘ ${p}  (drifted — would skip without --force)`);
  for (const p of staleToDelete) console.log(`     - ${p}  (would be removed — superseded)`);
}

/** Parameters for {@link writeAndRefreshEntry}, bundled to stay under the project's max-params. */
interface WriteAndRefreshOptions {
  entry: ManifestEntry;
  freshFiles: Record<string, string>;
  toWrite: Record<string, string>;
  skipped: string[];
  resolved: ResolvedCatalog;
  opts: UpdateOptions;
}

/** Writes the updated files, prints the result, and refreshes manifest hashes in place. */
function writeAndRefreshEntry({
  entry,
  freshFiles,
  toWrite,
  skipped,
  resolved,
  opts,
}: WriteAndRefreshOptions): void {
  writeFilesSync(toWrite, opts.projectDir);
  console.log(`  ✓  ${entry.id}  (${Object.keys(toWrite).length} file(s) updated)`);
  for (const p of skipped) console.log(`     ⊘ ${p}  (drifted — skipped)`);

  const { toKeep } = applyStaleMigration(entry, freshFiles, opts.projectDir);
  entry.files = rebuildEntryFiles(
    entry,
    { fresh: freshFiles, written: toWrite },
    toKeep,
    opts.projectDir,
  );

  // Refresh the recorded template revision so `status` stops reporting this entry as outdated.
  entry.template = currentTemplateOfId(entry.id, resolved);
}

/** Prints the no-write-needed outcome: either drifted (kept) or already up-to-date. */
function printNoWriteOutcome(entry: ManifestEntry, skipped: string[]): void {
  if (skipped.length > 0) {
    console.log(`  ~  ${entry.id}  (drifted — run with --force to overwrite)`);
    for (const p of skipped) console.log(`     ~ ${p}`);
  } else {
    console.log(`  =  ${entry.id}  (already up-to-date)`);
  }
}

/** Everything one whole-file entry's re-scaffold needs to decide write vs. skip vs. dry-run. */
interface PlannedUpdate {
  toWrite: Record<string, string>;
  skipped: string[];
  skippedDriftCount: number;
  staleToDelete: string[];
}

function planUpdate(
  entry: ManifestEntry,
  freshFiles: Record<string, string>,
  opts: UpdateOptions,
): PlannedUpdate {
  const { toWrite, skipped, skippedDriftCount } = partitionFreshFiles(entry, freshFiles, opts);
  const { toDelete: staleToDelete } = stalePaths(entry, freshFiles, opts.projectDir);
  return { toWrite, skipped, skippedDriftCount, staleToDelete };
}

/** Context {@link applyPlannedUpdate} needs beyond the plan itself — bundled to stay under the
 * project's max-params. */
interface UpdateEntryCtx {
  entry: ManifestEntry;
  freshFiles: Record<string, string>;
  resolved: ResolvedCatalog;
  opts: UpdateOptions;
}

/** Applies a planned update: writes/refreshes when there's something to do, else the no-op path. */
function applyPlannedUpdate(ctx: UpdateEntryCtx, plan: PlannedUpdate): WholeFileUpdateResult {
  const { entry, freshFiles, resolved, opts } = ctx;
  const { toWrite, skipped, skippedDriftCount, staleToDelete } = plan;
  if (Object.keys(toWrite).length > 0 || staleToDelete.length > 0) {
    writeAndRefreshEntry({ entry, freshFiles, toWrite, skipped, resolved, opts });
    return { updated: true, skippedDriftCount };
  }
  printNoWriteOutcome(entry, skipped);
  return { updated: false, skippedDriftCount };
}

/** Re-scaffolds one whole-file entry, partitions fresh content into write/skip, and applies it. */
export async function updateWholeFileEntry(
  entry: ManifestEntry,
  resolved: ResolvedCatalog,
  target: Target,
  opts: UpdateOptions,
): Promise<WholeFileUpdateResult> {
  const freshFiles = await scaffoldFreshFiles(entry, resolved, target, opts);
  if (!freshFiles) return { updated: false, skippedDriftCount: 0 };

  const plan = planUpdate(entry, freshFiles, opts);

  if (opts.dryRun) {
    printDryRunEntryPreview(entry, plan);
    const pending = Object.keys(plan.toWrite).length > 0 || plan.staleToDelete.length > 0;
    return { updated: false, pending, skippedDriftCount: plan.skippedDriftCount };
  }

  return applyPlannedUpdate({ entry, freshFiles, resolved, opts }, plan);
}
