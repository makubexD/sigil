/**
 * Schema types and constants for the install manifest.
 */

export const MANIFEST_VERSION = 3;
export const MANIFEST_RELATIVE_PATH = '.sigil/manifest.json';

/** SHA-256 hex digest of a single installed file. */
export interface ManifestFile {
  path: string; // relative to projectDir, e.g. ".claude/agents/code-reviewer.md"
  sha256: string;
}

/**
 * Partial-ownership record for a config-kind artifact (hook, settings, mcp).
 * Sigil owns only `fragment` inside the user-owned JSON file.
 * The fragment is stored as-installed so it can be reversed without re-reading the catalog.
 */
export interface ManifestConfigMerge {
  /** Relative path of the JSON file sigil contributes to (e.g. ".claude/settings.json"). */
  file: string;
  /**
   * Symbolic root the CLI resolves to an absolute directory before joining `file`.
   * Defaults to 'project' when absent (backward-compatible with v2 entries).
   */
  root?: string;
  /** The JSON sub-tree sigil contributed at install time. Used for drift detection + reversal. */
  fragment: Record<string, unknown>;
  /** Per top-level key merge strategy (same shape as ConfigMergeOp.strategy). */
  strategy: Record<string, string>;
  /** SHA-256 of canonicalized(fragment) at install time. Quick drift check. */
  fragmentSha256: string;
}

/**
 * The non-bundled catalog an entry was installed from.
 * Both paths are relative to the project folder and use `/` separators
 * (e.g. `../team-catalog`, `../team-catalog/packs.yaml`), so a committed
 * manifest never holds an absolute, machine-specific path.
 */
export type CatalogSource = {
  /** Catalog directory, relative to the project folder. */
  dir: string;
  /** `packs.yaml` file, relative to the project folder. */
  packs: string;
};

/** Record for one installed artifact (primary pick or dependency). */
export interface ManifestEntry {
  id: string;
  kind: string;
  target: string; // platform adapter name, e.g. "claude" | "copilot"
  sigilVersion: string; // pkg.version at install time
  /**
   * The catalog this entry was installed from. Absent means the bundled catalog, so a manifest
   * written against the bundled catalog records nothing (manifestVersion 3 added this field).
   */
  catalog?: CatalogSource | undefined;
  /** Whole-file records — set for whole-file kinds (skill, agent, rule, prompt, workflow). */
  files: ManifestFile[];
  /**
   * Partial-ownership records — set for config kinds (hook, settings, mcp).
   * Each entry describes one JSON file sigil contributes to.
   */
  configFiles?: ManifestConfigMerge[];
  /** IDs of primary picks that pulled this in via `uses:`. Empty for direct picks. */
  dependentOf: string[];
  /**
   * True when the user picked this artifact, false when it was installed only as a dependency.
   * Absent on entries recorded before this field existed (additive — no MANIFEST_VERSION bump):
   * an empty `dependentOf` alone can't say, because a later `uses:` parent appends to it.
   */
  picked?: boolean | undefined;
  installedAt: string; // ISO timestamp (stamped by CLI layer)
  /**
   * The `template:` this artifact composed against at install/update time, and that template's
   * `revision:` then. Absent for untemplated artifacts and for entries recorded before this field
   * existed (additive — no MANIFEST_VERSION bump). Lets `status` name *why* something is outdated
   * (`template workflow-skill rev 2→3`) instead of a bare `outdated`, by comparing against the
   * bundled catalog's current revision for the same template id.
   */
  template?: { id: string; revision: number } | undefined;
  /**
   * Names and values of install variables, re-checked on read because the manifest is editable.
   * Absent when the artifact declares none (additive — no MANIFEST_VERSION bump).
   */
  vars?: Record<string, string> | undefined;
}

export interface Manifest {
  manifestVersion: number;
  entries: ManifestEntry[];
}

/** Health status of a single installed artifact. */
export type ArtifactStatus =
  | 'up-to-date' // hashes match and id still in catalog
  | 'outdated' // id in catalog but scaffold output differs from recorded hashes
  | 'drifted' // at least one file's on-disk content differs from recorded hash
  | 'orphaned' // id no longer exists in the bundled catalog
  | 'missing'; // at least one recorded file is absent from disk

export interface StatusResult {
  entry: ManifestEntry;
  status: ArtifactStatus;
  /** Files whose on-disk content doesn't match the recorded hash. */
  driftedFiles: string[];
  /** Files that no longer exist on disk. */
  missingFiles: string[];
  /** Config files the provider retired and the catalog no longer replaces; `update` cannot move them. */
  retiredFiles?: string[];
  /** Config files that exist but lack the recorded fragment; `sigil update` puts it back without `--force`. */
  restorableFiles?: string[];
  /** Why rendering the entry from today's catalog failed; `update` writes nothing for it. */
  renderError?: string;
  /** Why the entry's target now refuses this config artifact; `update` keeps it as installed. */
  keptReason?: string;
  /** Dependencies (`uses`) the entry gained that `update` would install. */
  newDependencies?: string[];
  /**
   * The enabled marketplace plugin that also delivers this artifact; absent when none does.
   * `marketplace` is absent when the tool installs plugins outside any marketplace.
   */
  plugin?: { name: string; marketplace?: string; source: string };
  /** Short human-readable explanation of `status`. Absent for 'up-to-date'. */
  reason?: string;
}
