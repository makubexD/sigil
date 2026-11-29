/**
 * Core type definitions for the sigil compiler pipeline.
 * These interfaces flow through Load → Validate → Resolve → Emit.
 */
import type { TargetCapabilities } from './targets/capability-types';
import type { ConfigScopeDestination, ConfigScopeInfo } from './config-scope-types';
import type { ConfigKindTable } from './targets/config-kind-table';
import type { DocRef, KindEmitSpec, SourcedDocRef } from './targets/spec-types';
import type { ProviderLexicon } from './targets/lexicon';
import type { HookInputDialect } from './targets/hook-input';
import type { EnabledPluginsEnv, EnabledPluginsResult, PluginContents } from './plugin-types';

// ─── Artifact kinds ──────────────────────────────────────────────────────────

export type ArtifactKind =
  | 'skill'
  | 'agent'
  | 'rule'
  | 'prompt'
  | 'workflow'
  | 'hook'
  | 'settings'
  | 'mcp'
  | 'template';

/**
 * A reference file bundled alongside a skill (e.g. references/assertions.md).
 * Loaded from <skill-dir>/references/*.md.
 */
export interface ReferenceFile {
  name: string; // filename, e.g. "assertions.md"
  content: string; // raw file content
  /**
   * The source file it was read from: the skill's own `references/<name>`, or for a stack part
   * `languages/<lang>/stack-parts/<skill>.md` (load-references.ts). Checks report this path.
   */
  sourcePath?: string;
}

/**
 * A single parsed artifact from the catalog source.
 * Produced by the Load phase; consumed by Validate and Resolve.
 */
export interface Artifact {
  id: string; // e.g. "csharp/cs-generate-tests" or "shared/clean-code"
  kind: ArtifactKind;
  filePath: string; // absolute path to the source .md file
  frontmatter: Record<string, unknown>;
  body: string; // raw Markdown body (after frontmatter)
  references?: ReferenceFile[]; // only set for skills with a references/ dir
}

// ─── Language metadata ────────────────────────────────────────────────────────

/**
 * Loaded from catalog/languages/<lang>/language.yaml.
 * Provides display info and file glob patterns for each language.
 */
export interface LanguageMetadata {
  id: string; // matches the directory name, e.g. "csharp"
  displayName: string; // e.g. ".NET / C#"
  globs: string[]; // canonical file globs, e.g. ["**/*.cs", "**/*.csproj"]
  icon?: string; // optional emoji or icon name
  prefix?: string; // the artifact-name prefix, e.g. "cs" for cs-release (checked by catalog-layout)
  stack?: string; // the stack id in catalog/standard.yaml, e.g. "dotnet"
}

// ─── Loaded catalog ───────────────────────────────────────────────────────────

/** Raw output of the Load phase — no validation or resolution yet. */
export interface LoadedCatalog {
  artifacts: Artifact[];
  byId: Map<string, Artifact>;
  /**
   * Absolute path of the catalog directory, set by loadCatalog. Layout checks read an artifact's
   * namespace relative to it (catalog-layout.ts); absent on catalogs built in memory.
   */
  root?: string;
  languages: Map<string, LanguageMetadata>; // keyed by language id
  /**
   * Human-readable reasons a source file was skipped during load (e.g. missing
   * `id`/`kind` in frontmatter). Collected rather than printed at load time —
   * load.ts is platform-neutral domain code and must not own presentation;
   * the CLI layer decides whether/how to display these.
   */
  skipWarnings: string[];
}

// ─── Resolved catalog ─────────────────────────────────────────────────────────

/**
 * An artifact after the Resolve phase.
 * Rules have their `extends` chain flattened; skills have their `uses` closure expanded.
 */
export interface ResolvedArtifact extends Artifact {
  /**
   * The artifact's effective body after composition: template slot-filling (if `template:` is
   * set) followed by the `extends` ancestor-prepend (rules only). This is the DEFAULT rendering
   * every adapter gets for free by reading `resolvedBody ?? body`. Adapters that need a different
   * arrangement should build from `resolvedSlots` / `resolvedAncestorBodies` instead — see
   * BodySectionSpec in src/targets/spec-types.ts.
   */
  resolvedBody?: string;
  /**
   * The artifact's slot contents, keyed by slot name, as composed against its `template:` (if
   * any). Lets a target adapter re-arrange, relabel, or split the body differently from the
   * default `resolvedBody` concatenation without any catalog-side change. Undefined when the
   * artifact has no `template:`.
   */
  resolvedSlots?: Record<string, string>;
  /** The `template:` id this artifact was composed against, if any. */
  templateId?: string;
  /**
   * For rules: each ancestor's own resolved body, oldest-first, UNFLATTENED — i.e. the inputs to
   * the `resolvedBody` join, exposed individually so an adapter can render inherited rules as
   * separate sections instead of one concatenated blob.
   */
  resolvedAncestorBodies?: string[];
  /** For skills: the fully resolved rule artifacts from uses.rules (with THEIR extends flattened). */
  resolvedRules?: ResolvedArtifact[];
  /** For skills: agent IDs from uses.agents (looked up at emit time). */
  resolvedAgentIds?: string[];
}

/** Output of the Resolve phase. */
export interface ResolvedCatalog {
  artifacts: ResolvedArtifact[];
  byId: Map<string, ResolvedArtifact>;
  languages: Map<string, LanguageMetadata>;
}

// ─── Compiler output ──────────────────────────────────────────────────────────

/**
 * A flat map of relative output path → file content.
 * Target adapters return this; the CLI then writes it to dist/<target>/.
 */
export type FileMap = Record<string, string>;

// ─── Config merge ops (for hook / settings / mcp kinds) ──────────────────────

/**
 * Merge strategy for a single top-level JSON key.
 *
 *   object-spread — deep-merge (incoming wins per leaf). Used for env, scalars.
 *   array-union   — union + dedup. Used for permissions.allow/deny/ask.
 *   array-append  — concatenate without dedup. Used for hooks arrays.
 *   file-marker   — a file-level value every contributor writes the same (Copilot's hook-file
 *                   `version`). Applied and drift-checked like object-spread; reverseMerge drops
 *                   it only once nothing else is left in the file.
 */
export type MergeStrategy = 'object-spread' | 'array-union' | 'array-append' | 'file-marker';

/**
 * Canonical install scope values for config-kind artifacts.
 * Single source of truth — derive ConfigScope from this constant so any
 * z.enum([...]) or allowedValues list can reference CONFIG_SCOPES directly.
 *
 * Scope semantics:
 *   project — shared, git-committed (default). Writes inside projectDir.
 *   local   — personal, not committed. Writes inside projectDir (.local.json variants)
 *             OR inside the home dir for Claude MCP scope.
 *   user    — user-global, applies across all projects. Writes to home dir.
 */
export const CONFIG_SCOPES = ['project', 'local', 'user'] as const;

/** Derived from CONFIG_SCOPES — prefer that constant for runtime validation. */
export type ConfigScope = (typeof CONFIG_SCOPES)[number];

/** Union of the artifact kinds that produce config-merge operations rather than whole files. */
export type ConfigKind = 'hook' | 'settings' | 'mcp';

/**
 * Symbolic root that the CLI resolves to an absolute directory path.
 *
 *   project    — the consumer project root (opts.projectDir). Default.
 *   home       — os.homedir(). Used for Claude user/local MCP + user settings.
 *   copilot-home — $COPILOT_HOME, default ~/.copilot. Used for Copilot user MCP (mcp-config.json).
 *   codex-home — $CODEX_HOME, default ~/.codex. Used for Codex user hooks (hooks.json).
 *   opencode-home — $XDG_CONFIG_HOME/opencode, default ~/.config/opencode. Used for OpenCode user
 *                   config.
 *   vscode-user — VS Code user-profile directory (platform-specific). Copilot user MCP before it
 *                 moved to copilot-home; still resolved so recorded installs can be updated and
 *                 uninstalled.
 */
export type ConfigRoot = 'project' | HomeConfigRoot;

/** The roots shared across all of the user's projects (`isHomeScopedRoot`). */
type HomeConfigRoot = 'home' | 'copilot-home' | 'codex-home' | 'opencode-home' | 'vscode-user';

/**
 * A config file a provider no longer writes, and the file that replaced it. `sigil update` moves a
 * fragment recorded at `from` to `to` (merged there, taken out of `from`), so an install made
 * before the move follows the provider's current documentation.
 */
export interface RetiredConfigDestination {
  readonly from: { readonly file: string; readonly root: ConfigRoot };
  readonly to: { readonly file: string; readonly root: ConfigRoot };
}

/**
 * One merge operation produced by a target adapter's scaffoldConfig().
 * Represents "I want to contribute `fragment` to `file` using per-key strategies."
 */
export interface ConfigMergeOp {
  /** Relative path inside the resolved root (e.g. ".claude/settings.json"). */
  file: string;
  /**
   * Symbolic root that the CLI resolves to an absolute directory.
   * Defaults to 'project' when absent (backward-compatible).
   */
  root?: ConfigRoot | undefined;
  /** The JSON sub-tree sigil owns (catalog-display fields like `description` stripped). */
  fragment: Record<string, unknown>;
  /** Per top-level key merge strategy; keys absent from this map default to object-spread. */
  strategy: Record<string, MergeStrategy>;
  /**
   * Human-readable JSON key-path this fragment lands at, for display only
   * (e.g. 'mcpServers', 'servers', 'projects › /abs/dir › mcpServers'). Set by the
   * target's scaffoldConfig — it already knows this shape when building the op, so this
   * mirrors `ConfigScopeInfo.destinations[].section` by construction rather than being
   * re-derived from the fragment shape elsewhere.
   */
  section?: string | undefined;
}

// ─── Config-scope descriptor (provider-declared) ──────────────────────────────

export type { ConfigScopeDestination, ConfigScopeInfo };

// ─── Target vocabulary + output contracts ─────────────────────────────────────

/**
 * Platform-native vocabulary for a catalog kind.
 * Declares how this target refers to each artifact type in its own ecosystem.
 * Example: a catalog `prompt` becomes a "command" on Claude Code but a "prompt" on Copilot.
 */
export interface KindVocabulary {
  /** Singular noun (e.g. "command" for Claude Code prompts, "instructions" for Copilot rules). */
  noun: string;
  /** Plural label for pickers (e.g. "Commands", "Instructions"). */
  plural: string;
  /** Optional hint describing what this artifact type does on this platform. */
  hint?: string;
}

/** Structural contract for a category of emitted files. */
export interface ArtifactContract {
  /** Frontmatter keys that MUST be present. */
  requiredKeys?: string[];
  /** Frontmatter keys that MUST NOT appear (cross-contamination guard). */
  forbiddenKeys?: string[];
  /** Patterns that MUST NOT appear in the parsed file body. */
  bodyForbids?: { pattern: RegExp; reason: string }[];
}

/** Maps an output path pattern to an artifact contract. */
export interface ContractEntry {
  /** Regex tested against the output file's relative path. */
  match: RegExp;
  /** Human-readable label for this artifact type (used in error messages). */
  label: string;
  /** The structural contract to check against. */
  contract: ArtifactContract;
}

/** A single conformance violation found by checkOutputContract. */
export interface OutputViolation {
  file: string;
  label: string;
  problem: string;
}

/** A single source-convention violation found by checkSourceArtifact. */
export interface SourceViolation {
  /** Absolute or relative file path of the artifact that failed. */
  file: string;
  /** The specific problem detected. */
  problem: string;
}

// ─── Pack config (from packs.yaml) ───────────────────────────────────────────

export interface Pack {
  name: string; // kebab-case, e.g. "dotnet-pack"
  displayName: string; // human-readable, e.g. ".NET / C# Pack"
  description: string;
  languages?: string[]; // language IDs whose artifacts belong to this pack
  artifacts?: string[]; // optional explicit artifact ID list (overrides languages)
  /** Ids in `artifacts` left out of the Claude plugin and still installed by `sigil add`. */
  pluginExclude?: string[];
  /** Catalog ids of hook or mcp artifacts this pack plugin depends on. */
  pluginDependencies?: string[];
}

/**
 * Optional top-level `marketplace:` block in packs.yaml — the identity a build gives the
 * generated Claude marketplace and its plugins. Absent, the build emits sigil's own identity.
 */
export interface MarketplaceIdentity {
  /** Marketplace name, matching Claude's `^[A-Za-z0-9][A-Za-z0-9._-]*$` rule (no `..`). */
  name: string;
  owner: { name: string; url?: string; email?: string };
  description?: string;
  /** Plugin author; falls back to `owner` when absent. */
  author?: { name: string; url?: string; email?: string };
  license?: string;
  homepage?: string;
}

export interface PacksConfig {
  packs: Pack[];
  marketplace?: MarketplaceIdentity;
}

// ─── Target adapter interface ─────────────────────────────────────────────────

export interface CompileOptions {
  /** npm package version — written into generated plugin.json version fields. */
  version: string;
  packs: Pack[];
  /**
   * Project homepage URL (from package.json `homepage`).
   * Written into generated marketplace.json and plugin.json author URL fields.
   * Falls back to a placeholder when absent.
   */
  homepage?: string | undefined;
  /**
   * Marketplace/plugin identity (packs.yaml `marketplace:` block). When absent, the build emits
   * sigil's own identity exactly as before; when present, fields it leaves out are omitted.
   */
  marketplace?: MarketplaceIdentity | undefined;
}

export interface ScaffoldOptions {
  /** Absolute path to the consumer's project root. */
  projectDir: string;
  /** When true, overwrite existing files; when false, skip. */
  overwrite?: boolean;
  /**
   * When false, skip writing the dependency closure (rules/agents referenced by `uses`).
   * Defaults to true — a skill scaffold normally writes its rule and agent dependencies.
   */
  includeDeps?: boolean;
  /**
   * Install scope for config-kind artifacts (hook, settings, mcp).
   * Controls which destination file is written to. Defaults to 'project'.
   * Ignored for whole-file kinds (skill, agent, rule, prompt, workflow).
   */
  scope?: ConfigScope;
  /**
   * The set of artifact IDs being co-installed in this session.
   * Adapters use this to conditionally render `relatedArtifacts` Boundary sections —
   * only emitting escalation entries whose targets are actually being installed alongside
   * this artifact. When absent, no Boundary section is rendered (avoids dangling refs).
   */
  coInstallSet?: Set<string>;
  /** Dependency ids never written: an enabled plugin already delivers them (`add --complement`). */
  excludeDeps?: ReadonlySet<string>;
}

export type { EnabledPluginsEnv, EnabledPlugin, EnabledPluginsResult } from './plugin-types';

/**
 * The interface every platform adapter must implement.
 * Register in src/targets/index.ts.
 */
export interface Target {
  /** Identifier used in --target CLI flag and dist/<name>/ output directory. */
  name: string;

  /**
   * Full build: compile the entire resolved catalog into a FileMap.
   * Called by `sigil build`.
   */
  compile(catalog: ResolvedCatalog, options: CompileOptions): Promise<FileMap>;

  /**
   * Partial scaffold: emit only the files needed for one artifact and its closure.
   * Called by `sigil add` for whole-file kinds (skill, agent, rule, prompt, workflow).
   * May be omitted if the target doesn't support partial installs.
   */
  scaffold?(
    artifactId: string,
    catalog: ResolvedCatalog,
    options: ScaffoldOptions,
  ): Promise<FileMap>;

  /**
   * Config scaffold: emit merge operations for config-kind artifacts
   * (hook, settings, mcp). These merge into user-owned JSON files rather than
   * writing whole files. Called by `sigil add` when artifact.kind is a config kind.
   * May be omitted if the target doesn't support config kinds.
   */
  scaffoldConfig?(
    artifactId: string,
    catalog: ResolvedCatalog,
    options: ScaffoldOptions,
  ): Promise<ConfigMergeOp[]>;

  /**
   * A config artifact this target cannot render is skipped with this reason, not an error: `add`
   * and the wizard list it under skipped, like a kind the target does not support.
   * Return undefined when the target can render the artifact.
   */
  configSkipReason?(artifact: ResolvedArtifact): string | undefined;

  /**
   * Which artifact kinds this target delivers on each channel (scaffold / plugin) — the single
   * declaration of kind support, read through src/targets/capabilities.ts (`supportedKinds`,
   * `supportsKind`, `nativeKinds`). Kinds a channel marks `none` trigger a warn-and-skip during
   * `add` rather than an error. Declared in src/targets/<provider>/capabilities.ts.
   */
  readonly capabilities: TargetCapabilities;

  /**
   * Platform-native vocabulary for each artifact kind.
   * Used by the wizard and CLI to show the right noun/plural for this platform's ecosystem.
   * Falls back to the raw catalog kind when absent or undefined for a specific kind.
   *
   * Example: Claude Code declares prompt → { noun: 'command', plural: 'Commands' }
   *          Copilot declares rule → { noun: 'instructions', plural: 'Instructions' }
   */
  vocabulary?: Partial<Record<ArtifactKind, KindVocabulary>>;

  /**
   * Scope options this target offers for config-kind installs, ordered by documented precedence
   * (highest-priority first). Each destination's fullPath is pre-resolved for the given projectDir,
   * so the wizard and CLI can show the full absolute target path without any provider-specific
   * branching in the UI layer. Return an empty array (or omit) if this target has no config kinds.
   *
   * Example ordering: Claude returns [local, project, user] (local overrides project overrides user).
   * Copilot returns [project, user] (no distinct local MCP scope in VS Code).
   */
  configScopes?(kinds: ConfigKind[], projectDir: string): ConfigScopeInfo[];

  /**
   * Config-kind opt-in: the single source from which this target's `configScopes`,
   * `scaffoldConfig`, `configSkipReason` and its destination lookup are derived (helpers in
   * src/targets/config-kind-table.ts). One writer per `ConfigKind` holds its JSON section, its
   * per-scope file (a missing scope is refused), the op builder and an optional skip reason.
   * Kinds absent from the table are not written by this target.
   */
  readonly configKinds?: ConfigKindTable;

  /**
   * Output-conformance contracts for this target's emitted files.
   * Checked by `build` and `add` after emit; any violation causes a non-zero exit.
   * Each entry maps a path regex to required/forbidden frontmatter keys and body constraints.
   * Files matching no entry are skipped (aggregate files like AGENTS.md have no fixed shape).
   * Raw: check output with `contractsFor(target)` (src/targets/all-emit-specs.ts), which adds the
   * literals other providers forbid here (lexicon `forbidElsewhere`).
   */
  outputContracts?: ContractEntry[];

  /**
   * This target's whole-file renderings (one KindEmitSpec per kind and channel). The single
   * source of each emitted file's path and content: `scaffold`, `compile` and plugin builds write
   * through src/targets/emit-files.ts with these specs.
   */
  readonly emitSpecs?: readonly KindEmitSpec[];

  /** The literal each `{sigil:<term>}` body token becomes on this provider (src/targets/lexicon.ts). */
  readonly lexicon?: ProviderLexicon;

  /** The data that normalizes this provider's hook stdin (src/targets/hook-input.ts). */
  readonly hookInput?: HookInputDialect;

  /**
   * Citations for files no KindEmitSpec renders (aggregates such as AGENTS.md, plugin.json, and
   * the merged config files), tracked by `sigil sync --stale` with the spec citations.
   */
  readonly aggregateDocs?: readonly SourcedDocRef[];

  /**
   * What can go wrong with environment-variable references in this target's MCP file: a known
   * reader that doesn't expand them, or an expansion with a trap. `add` prints it when an
   * installed server uses `{sigil:env:NAME}`.
   */
  readonly mcpEnvCaveat?: string;

  /**
   * Folders only this provider reads (`.claude/`). `platform-path-leak` flags a body naming one,
   * since it ships unchanged to every other provider. Leave out folders other tools share.
   */
  readonly privateDirs?: readonly string[];

  /**
   * Config files this provider no longer writes, each with its replacement. `sigil update` moves a
   * fragment an older install recorded there (src/commands/update-config-move.ts).
   */
  readonly retiredConfigDestinations?: readonly RetiredConfigDestination[];

  /**
   * Enabled plugins from `env.marketplace`, and where each is enabled. Platform logic, read-only:
   * a target reads its own plugin state here (Claude's `enabledPlugins` settings, Copilot's
   * installed-plugin folders) and returns warnings rather than printing them, so callers decide
   * how to show them. Omitted when the target has no documented way to read its plugin state.
   */
  enabledPlugins?(env: EnabledPluginsEnv): EnabledPluginsResult;

  /**
   * What each plugin of the marketplace this target builds holds: plugin name → the catalog ids
   * it delivers, in marketplace order. Implemented by the target that emits the plugin
   * marketplace (the same contents its build writes), and read by src/plugin-overlap.ts.
   * Omitted when the target builds no plugin marketplace.
   */
  marketplacePluginContents?(catalog: ResolvedCatalog, packs: Pack[]): PluginContents;

  /**
   * The kinds this tool loads and runs correctly from the plugins it reads. Absent means every
   * kind. `src/plugin-overlap.ts` leaves out an id of another kind, so a plugin copy the tool
   * cannot run never makes `add` skip the artifact it would otherwise install.
   */
  readonly pluginKinds?: readonly ArtifactKind[];

  /**
   * The name of the target whose built plugins this tool installs, used when this target has no
   * `marketplacePluginContents` of its own. Copilot installs the Claude marketplace's plugins, so
   * it names `'claude'`. Absent means nothing is delivered from another target.
   */
  readonly pluginContentsFrom?: string;

  /**
   * Other targets whose files this tool also loads, per kind, with the doc that says so (Copilot
   * reads `.claude/skills` and `.agents/skills`). `sigil status` notes an artifact installed for
   * both, because the tool sees it twice (src/commands/status-overlaps.ts).
   *
   * `readerWins` marks a reader whose own copy is used on a name clash: the other target's copy
   * of that artifact goes unused in the reader instead of loading twice (Cursor prefers
   * `.cursor/skills/` over `.claude/skills/` and `.agents/skills/`). The note then says so.
   *
   * `unfixedWinner` marks a reader where one entry reaches the tool, and which copy depends on its version
   * (OpenCode reads `.claude/skills` and `.agents/skills`). The note says so instead of
   * "load twice".
   */
  readonly alsoLoads?: readonly {
    readonly kind: ArtifactKind;
    readonly targets: readonly string[];
    readonly doc: DocRef;
    readonly readerWins?: boolean;
    readonly unfixedWinner?: boolean;
  }[];

  /**
   * Other targets that write the same skill files as this one. A project uses one of them: `add`
   * refuses the second, because two manifest entries can't own one file (src/commands/add/plan.ts).
   */
  readonly sharesSkillFilesWith?: readonly string[];

  /**
   * Project folders where this tool still reads commands written before it had skills (Claude
   * Code's `.claude/commands`). sigil never writes there; `add` and `status` look there for a
   * command an installed skill duplicates (src/commands/command-overlaps.ts).
   */
  readonly legacyCommandDirs?: readonly string[];

  /**
   * Directories created by `sigil init` for this target (relative to project root).
   * Declaring them here lets the `init` command iterate all targets without hardcoding
   * target names or directory structures in shared CLI code.
   *
   * Example: Claude Code declares ['.claude/skills', '.claude/rules', '.claude/agents']
   */
  initDirs?: string[];

  /**
   * File-system markers that indicate this target is already installed in a project.
   * `detectedTargetsIn` scans getAllTargets() in registration order; a target is present when
   * ANY of its markers (relative to projectDir) exists on disk, and `detectProjectTarget`
   * returns the first such target. Declaring them here removes the need for a hardcoded
   * dir→name switch in the CLI. Pick markers only that target creates: a folder other tools
   * also use (a bare `.github/`) would misdetect.
   *
   * Example: Claude Code declares ['.claude'], Copilot declares ['.github/copilot-instructions.md', ...]
   */
  projectMarkers?: string[];

  /** Human-readable name shown in wizard pickers. Falls back to `name` when absent. */
  displayName?: string;

  /** One-line install-destination hint shown in wizard pickers (e.g. 'writes to .claude/'). */
  installHint?: string;

  /** What to do after files are written so the tool picks them up (restart, reload, how to invoke). */
  afterInstallHint?: string;

  /**
   * Platform-namespaced authoring fields this target contributes to `sigil patch`.
   * Each becomes a `--<target.name>-<key>` CLI option and writes to
   * `<target.name>.<key>` in the artifact's source frontmatter. Lets a target declare
   * its own authoring surface without cli.ts hardcoding per-platform flags.
   */
  authoringFields?: readonly AuthoringField[];

  /**
   * Frontmatter fields this target adds to a given kind, nested under a `<target.name>:` key
   * in catalog source (e.g. `claude: { model: opus }`) rather than in the neutral schema.
   *
   * This is THE extension point for provider-specific frontmatter. A field that only one
   * provider understands must go here, never as a bare top-level field in src/schema/index.ts —
   * see CLAUDE.md's platform-neutral pipeline invariant. src/validate/schema-checks.ts composes
   * the effective per-artifact schema by merging every registered target's declaration here for
   * the artifact's kind; it iterates the target registry and never names a provider, so adding a
   * new target's fields never requires editing the neutral schema or the validator.
   *
   * Each value is a zod raw shape (the second argument to `z.object()`), e.g.
   * `{ skill: { allowedTools: z.array(z.string()).optional() } }`.
   * Use `unknown` here (not a template param) to avoid coupling this file to zod's types;
   * consumers cast via `z.object(shape as z.ZodRawShape)`.
   */
  frontmatterExtensions?: Partial<Record<ArtifactKind, Record<string, unknown>>>;
}

/** One platform-namespaced authoring field a target contributes to `sigil patch`/`sigil new`. */
export interface AuthoringField {
  /** Flag suffix and frontmatter key, e.g. 'model' → --claude-model → claude.model */
  readonly key: string;
  readonly description: string;
  /** Kinds this field applies to; omitted = all kinds. */
  readonly kinds?: readonly ArtifactKind[];
  readonly type?: 'string' | 'int';
}

// ─── Validation ───────────────────────────────────────────────────────────────

export interface ValidationError {
  artifactId: string;
  filePath: string;
  error: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: string[];
}
