/**
 * What `sigil status` tells the user to run next, and the wording for an entry whose config fragment
 * was removed. Split out of status.ts to keep that file under the module-size limit.
 *
 * @module
 */
import { isConfigKind } from '../kinds';
import type { StatusResult } from '../manifest';

/** Row word for a drifted entry whose every drifted file only lacks its fragment. */
export const REMOVED_WORD = 'removed from its config file';

/** Summary-line word for the same entries. */
export const REMOVED_SUMMARY = 'removed from a config file';

/** True when the entry is drifted only because `update` would put removed fragments back. */
export function isRemovedFragment(s: StatusResult): boolean {
  return (
    s.status === 'drifted' &&
    (s.restorableFiles?.length ?? 0) > 0 &&
    s.restorableFiles?.length === s.driftedFiles.length
  );
}

/**
 * The command that fixes each problem `status` found. They differ on purpose: `sigil update`
 * re-renders files that exist and re-merges config fragments, but it does not recreate a deleted
 * whole-file artifact (it reports "already up-to-date"); `sigil add` does.
 */
export function statusNextSteps(statuses: readonly StatusResult[]): string[] {
  const has = (status: StatusResult['status']): boolean => statuses.some(s => s.status === status);
  const steps = statuses.filter(s => s.status === 'missing').map(restoreStep);
  if (has('outdated')) steps.push('Refresh outdated artifacts: sigil update');
  steps.push(...putBackSteps(statuses));
  if (statuses.some(s => s.status === 'drifted' && !isRemovedFragment(s))) {
    steps.push(
      'Files you edited are kept. To replace them with the catalog version: sigil update --force',
    );
  }
  if (has('orphaned')) {
    steps.push(
      'Artifacts no longer in the catalog can be removed. Preview the cleanup: sigil prune',
    );
  }
  return [...steps, ...scanSteps(statuses)];
}

/** One line per file `sigil update` puts a removed fragment back in, with how to keep it out. */
function putBackSteps(statuses: readonly StatusResult[]): string[] {
  return statuses.flatMap(({ entry, restorableFiles }) =>
    (restorableFiles ?? []).map(
      file =>
        `sigil update --target ${entry.target} puts ${entry.id} back in ${file}. To keep it out: sigil uninstall ${entry.id} --target ${entry.target}`,
    ),
  );
}

/** The steps for what the freshness scan found: failed renders, retired files, new dependencies. */
function scanSteps(statuses: readonly StatusResult[]): string[] {
  const steps: string[] = [];
  if (statuses.some(s => s.renderError)) {
    steps.push('Fix the catalog error behind a failed render, then check it: sigil status');
  }
  for (const { entry } of statuses.filter(s => s.retiredFiles)) {
    steps.push(
      `Remove ${entry.id}, whose config file was retired: sigil uninstall ${entry.id} --target ${entry.target}`,
    );
  }
  if (statuses.some(s => s.newDependencies)) steps.push('Install new dependencies: sigil update');
  return steps;
}

/** How to bring one missing artifact back: config fragments via `update`, whole files via `add`. */
function restoreStep({ entry }: StatusResult): string {
  return isConfigKind(entry.kind)
    ? `Restore ${entry.id}: sigil update ${entry.id} --target ${entry.target}`
    : `Restore ${entry.id}: sigil add ${entry.kind}:${entry.id} --target ${entry.target} --yes`;
}
