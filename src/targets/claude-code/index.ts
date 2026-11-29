/**
 * Claude Code target adapter.
 *
 * Full build (compile): generates a git-based marketplace layout under dist/claude/.
 *   dist/claude/
 *     .claude-plugin/marketplace.json     ← /plugin marketplace add ./dist/claude
 *     plugins/
 *       <pack-name>/
 *         .claude-plugin/plugin.json
 *         skills/<skill-name>/SKILL.md    ← rule bodies inlined as "## Applied Rules"
 *                                            (also holds prompt/workflow kinds, disable-model-invocation)
 *         agents/<agent-name>.md          ← claude: frontmatter applied
 *
 * Scaffold (add): writes into the consumer's .claude/ directory using Claude Code's
 *   native project-scope layout, where rules are first-class (.claude/rules/*.md).
 *   .claude/
 *     skills/<skill-name>/SKILL.md
 *     rules/<rule-name>.md
 *     agents/<agent-name>.md
 *
 * NOTE on rules in plugin build vs. scaffold:
 *   Claude Code plugins cannot ship loose rules — they only load context via skills/agents/hooks.
 *   So in the plugin build we fold rule bodies into the skill's SKILL.md.
 *   In the scaffold build we write rules to .claude/rules/*.md, which Claude Code loads natively.
 *
 * Sub-modules:
 *   config          — ConfigDestination, resolveClaudeConfigDestination
 *   plugin-build    — getPackArtifacts (a pack's members)
 *   plugin-assemble — buildPlugin (assembles a pack's full FileMap)
 *   plugin-config   — one generated plugin per hook/mcp artifact (hook-<basename>, mcp-<basename>)
 *   spec/           — one KindEmitSpec per kind and channel (CLAUDE_EMIT_SPECS = emitSpecs);
 *                     every file is written through ../emit-files.ts with these
 *   target-helpers  — free-standing helpers backing the class methods below
 */
import type {
  Target,
  ResolvedCatalog,
  Pack,
  FileMap,
  CompileOptions,
  ScaffoldOptions,
  ConfigMergeOp,
  ConfigScope,
  ConfigKind,
  ConfigScopeInfo,
  ArtifactKind,
  KindVocabulary,
  ContractEntry,
  AuthoringField,
  EnabledPluginsEnv,
  EnabledPluginsResult,
} from '../../types';
import { resolveClaudeConfigDestination } from './config';
import {
  CONFIG_SCOPES,
  buildScopeDestination,
  buildMarketplaceJson,
  buildOnePackPlugin,
  scaffoldConfigByKind,
  type PluginEntry,
} from './target-helpers';
import { buildConfigPlugins } from './plugin-config';
import { SigilError } from '../../errors';
import {
  CLAUDE_AUTHORING_FIELDS,
  CLAUDE_INIT_DIRS,
  CLAUDE_PROJECT_MARKERS,
  CLAUDE_LEGACY_COMMAND_DIRS,
  CLAUDE_VOCABULARY,
} from './metadata';
import { CLAUDE_OUTPUT_CONTRACTS } from './contracts';
import { CLAUDE_EMIT_SPECS } from './spec';
import { CLAUDE_LEXICON } from './lexicon';
import { CLAUDE_HOOK_INPUT } from './hook-dialect';
import { CLAUDE_AGGREGATE_DOCS } from './aggregate-docs';
import type { ProviderLexicon } from '../lexicon';
import type { HookInputDialect } from '../hook-input';
import type { KindEmitSpec, SourcedDocRef } from '../spec-types';
import { scaffoldArtifact } from '../emit-files';
import { CLAUDE_CAPABILITIES } from './capabilities';
import type { TargetCapabilities } from '../capability-types';
import { readClaudeEnabledPlugins } from './enabled-plugins';
import { marketplacePluginContents as computeMarketplacePluginContents } from './plugin-contents';

export { ConfigDestination, resolveClaudeConfigDestination } from './config';

/**
 * Adds each generated hook/MCP plugin to the build. A generated name already taken by a pack or by
 * another generated plugin (`shared/x` and `python/x` share a basename) fails the build: the
 * marketplace would otherwise list two plugins with one name, and one would overwrite the other.
 */
function addConfigPlugins(
  files: FileMap,
  entries: PluginEntry[],
  catalog: ResolvedCatalog,
  options: CompileOptions,
): void {
  const taken = new Set(options.packs.map(pack => pack.name));
  for (const plugin of buildConfigPlugins(catalog, options)) {
    if (taken.has(plugin.entry.name)) {
      throw new SigilError(
        `generated config plugin '${plugin.entry.name}' collides with a pack or another generated plugin of the same name`,
      );
    }
    taken.add(plugin.entry.name);
    Object.assign(files, plugin.files);
    entries.push(plugin.entry);
  }
}

export class ClaudeCodeTarget implements Target {
  readonly name = 'claude';
  readonly displayName = 'Claude Code';
  readonly installHint = 'writes to .claude/';
  readonly afterInstallHint =
    'open a new Claude Code session in this project (or restart the open one) so it loads the new files. Type / to see skills and commands.';

  readonly authoringFields: AuthoringField[] = CLAUDE_AUTHORING_FIELDS;
  readonly capabilities: TargetCapabilities = CLAUDE_CAPABILITIES;
  readonly initDirs: string[] = CLAUDE_INIT_DIRS;
  readonly projectMarkers: string[] = CLAUDE_PROJECT_MARKERS;
  readonly legacyCommandDirs = CLAUDE_LEGACY_COMMAND_DIRS;
  readonly vocabulary: Partial<Record<ArtifactKind, KindVocabulary>> = CLAUDE_VOCABULARY;

  /**
   * Claude Code config scopes, ordered by documented precedence (highest → lowest).
   * Ref: https://code.claude.com/docs/en/settings
   *   Local (highest overrides) → Project (team-shared) → User (lowest priority)
   *
   * Each destination's fullPath is pre-resolved so the wizard can display it without
   * any provider-specific branching. The mcp 'local' scope writes into ~/.claude.json
   * under a per-project key, NOT into the repo — surfaced here so users understand why
   * nothing appears in their project directory.
   */
  configScopes(kinds: ConfigKind[], projectDir: string): ConfigScopeInfo[] {
    return CONFIG_SCOPES.map(sc => ({
      ...sc,
      label: sc.value,
      destinations: kinds.map(kind => buildScopeDestination(kind, sc.value, projectDir)),
    }));
  }

  /**
   * Marketplace plugins enabled in Claude's settings, from the highest scope that sets each key.
   * Read from local, project and user settings (src/targets/claude-code/enabled-plugins.ts).
   */
  enabledPlugins(env: EnabledPluginsEnv): EnabledPluginsResult {
    return readClaudeEnabledPlugins(env);
  }

  /**
   * What each plugin of the Claude marketplace holds, from the same pack membership and config
   * plugin selection `compile` writes (src/targets/claude-code/plugin-contents.ts).
   */
  marketplacePluginContents(
    catalog: ResolvedCatalog,
    packs: Pack[],
  ): ReadonlyMap<string, readonly string[]> {
    return computeMarketplacePluginContents(catalog, packs);
  }

  readonly outputContracts: ContractEntry[] = CLAUDE_OUTPUT_CONTRACTS;
  readonly emitSpecs: readonly KindEmitSpec[] = CLAUDE_EMIT_SPECS;
  readonly lexicon: ProviderLexicon = CLAUDE_LEXICON;
  readonly hookInput: HookInputDialect = CLAUDE_HOOK_INPUT;
  readonly aggregateDocs: readonly SourcedDocRef[] = CLAUDE_AGGREGATE_DOCS;
  readonly privateDirs: readonly string[] = ['.claude/'];

  // ── Full build ───────────────────────────────────────────────────────────────

  async compile(catalog: ResolvedCatalog, options: CompileOptions): Promise<FileMap> {
    const files: FileMap = {};
    const pluginEntries: PluginEntry[] = [];

    for (const plugin of options.packs.map(pack => buildOnePackPlugin(pack, catalog, options))) {
      if (!plugin) continue;
      Object.assign(files, plugin.files);
      pluginEntries.push(plugin.entry);
    }

    // One generated plugin per config-kind artifact, after the packs (Phase C decision 1).
    addConfigPlugins(files, pluginEntries, catalog, options);

    files['.claude-plugin/marketplace.json'] = buildMarketplaceJson(
      pluginEntries,
      options.homepage,
      options.marketplace,
    );
    return files;
  }

  // ── Scaffold (add command) ───────────────────────────────────────────────────

  async scaffold(
    artifactId: string,
    catalog: ResolvedCatalog,
    options: ScaffoldOptions,
  ): Promise<FileMap> {
    const artifact = catalog.byId.get(artifactId);
    if (!artifact) {
      throw new Error(`Artifact '${artifactId}' not found in the catalog`);
    }

    return scaffoldArtifact({ specs: this.emitSpecs, artifact, catalog, options });
  }

  // ── Config scaffold (hook / settings / mcp) ──────────────────────────────────

  /**
   * Produce merge ops for config-kind artifacts.
   * Called by `sigil add` when the artifact is a hook, settings, or mcp kind.
   * Returns ConfigMergeOp[] describing how to merge into the user's JSON config files.
   *
   * The install scope is resolved in order: options.scope → fm.defaultScope → 'project'.
   * The resulting op carries `root` so the CLI knows which root directory to resolve.
   */
  async scaffoldConfig(
    artifactId: string,
    catalog: ResolvedCatalog,
    options: ScaffoldOptions,
  ): Promise<ConfigMergeOp[]> {
    const artifact = catalog.byId.get(artifactId);
    if (!artifact) {
      throw new Error(`Artifact '${artifactId}' not found in the catalog`);
    }

    const fm = artifact.frontmatter;
    const scope: ConfigScope =
      options.scope ?? (fm.defaultScope as ConfigScope | undefined) ?? 'project';
    const dest = resolveClaudeConfigDestination(
      artifact.kind as 'hook' | 'settings' | 'mcp',
      scope,
      options.projectDir,
    );
    return scaffoldConfigByKind(artifact, dest);
  }
}
