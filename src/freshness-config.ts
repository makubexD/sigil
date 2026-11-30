/**
 * The config-kind half of freshness: the merge ops the catalog would write today for an installed
 * config artifact, with its recorded install values, and whether they differ from what the manifest
 * recorded. `update` writes with these and `status` reports with them, so the two can't disagree.
 *
 * @module
 */
import { canonicalize } from './config-merge';
import { scaffoldConfigOps } from './config-ops';
import { sameDestination, sameFile } from './manifest';
import { missingVars, usableVars } from './mcp-vars';
import { CONFIG_SCOPES } from './types';
import type { ManifestConfigMerge, ManifestEntry } from './manifest/types';
import type { VarValues } from './mcp-vars';
import type { ConfigMergeOp, ResolvedCatalog, RetiredConfigDestination, Target } from './types';

/** What the config freshness check reads. */
export interface ConfigFreshCtx {
  readonly target: Target;
  readonly resolved: ResolvedCatalog;
  readonly projectDir: string;
}

/**
 * The catalog's current merge ops for a config artifact, across every scope. The manifest records
 * a fragment's destination (file + root), not the scope that chose it, so update scaffolds all
 * scopes and matches each recorded fragment to its destination's op.
 */
export async function catalogConfigOps(
  id: string,
  catalog: { target: Target; resolved: ResolvedCatalog },
  projectDir: string,
  vars: VarValues,
): Promise<ConfigMergeOp[]> {
  const { target, resolved } = catalog;
  if (!target.scaffoldConfig) return [];
  const perScope = await Promise.all(
    CONFIG_SCOPES.map(scope =>
      scaffoldConfigOps(target, id, resolved, { projectDir, scope, vars })
        // A scope this target can't scaffold has no fresh op; its recorded fragment is restored.
        .catch((): ConfigMergeOp[] => []),
    ),
  );
  return perScope.flat();
}

/** The catalog's current op for `cf`'s destination, when it differs from what was recorded. */
export function changedCatalogOp(
  cf: ManifestConfigMerge,
  freshOps: readonly ConfigMergeOp[],
): ConfigMergeOp | undefined {
  const fresh = freshOps.find(op => sameDestination(cf, op));
  if (!fresh) return undefined;
  const same = (op: { fragment: Record<string, unknown>; strategy: Record<string, unknown> }) =>
    canonicalize(op.fragment) + canonicalize(op.strategy);
  return same(fresh) === same(cf) ? undefined : fresh;
}

/** What the catalog says about one installed config entry; see {@link checkConfigEntry}. */
export interface ConfigEntryCheck {
  stale: boolean;
  /** Retired files the catalog no longer replaces. */
  unmovable: string[];
  /** Recorded files `update` writes nothing to, so it cannot put a removed fragment back. */
  unrestorable: string[];
}

/**
 * Whether a config entry's recorded fragments changed, which retired files have no replacement, and
 * which files `update` skips: all of them when a value is missing or the target refuses the
 * artifact, else those the catalog has no op for.
 */
export async function checkConfigEntry(
  entry: ManifestEntry,
  ctx: ConfigFreshCtx,
  retired: readonly RetiredConfigDestination[],
): Promise<ConfigEntryCheck> {
  const artifact = ctx.resolved.byId.get(entry.id);
  const configFiles = entry.configFiles ?? [];
  // The per-scope catch below would swallow the missing-value error and hide the entry as fresh.
  if (artifact !== undefined && missingVars(artifact, usableVars(entry.vars)).length > 0) {
    return { stale: true, unmovable: [], unrestorable: configFiles.map(cf => cf.file) };
  }
  const ops = await catalogConfigOps(entry.id, ctx, ctx.projectDir, usableVars(entry.vars));
  const refused = Boolean(artifact && ctx.target.configSkipReason?.(artifact));
  const unrestorable = configFiles
    .filter(cf => refused || !ops.some(op => sameDestination(cf, op)))
    .map(cf => cf.file);
  const stale = configFiles.some(cf => changedCatalogOp(cf, ops) !== undefined);
  return { stale, unmovable: unmovableFiles(configFiles, ops, retired), unrestorable };
}

/** The recorded files at a retired destination whose replacement the catalog has no op for. */
function unmovableFiles(
  configFiles: readonly ManifestConfigMerge[],
  ops: readonly ConfigMergeOp[],
  retired: readonly RetiredConfigDestination[],
): string[] {
  const stuck = (cf: ManifestConfigMerge): boolean => {
    const move = retired.find(r => sameFile(cf, r.from));
    return move !== undefined && !ops.some(op => sameFile(op, move.to));
  };
  return configFiles.filter(stuck).map(cf => cf.file);
}
