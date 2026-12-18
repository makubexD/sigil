/**
 * Consumer overlays end to end, on every target that scaffolds rules: `add` writes the narrowed
 * scope, the file reads up to date, `update` re-applies a changed overlay and widens back when it is
 * removed, and a refused entry skips only its own rule. (docs/decisions/consumer-overlays-2026-10.md)
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runAdd } from '../../dist-cli/commands/add';
import { runUpdate } from '../../dist-cli/commands/update';
import { computeStatus, loadManifest } from '../../dist-cli/manifest';
import { OVERLAYS_FILE } from '../../dist-cli/overlays';
import { getAllTargets, getTarget } from '../../dist-cli/targets/index';
import { installableKinds, isInstallableDependency } from '../../dist-cli/targets/capabilities';
import { wholeFileSkipReason } from '../../dist-cli/targets/tool-restriction';
import { CATALOG, PACKS } from '../helpers/install-scenario';
import { withTempDirAsync } from '../helpers/temp-dir';

const SCOPED = { id: 'typescript/ts-code-quality', globs: ['**/*.ts', '**/*.tsx'] };
const REPO_WIDE = { id: 'shared/git', globs: ['**/*'] };
/** A skill whose `uses:` brings in DEP: as its own file, or copied into the skill. */
const SKILL = 'typescript/ts-audit-deps';
const DEP = {
  id: 'typescript/ts-security',
  title: 'Security (TypeScript)',
  globs: ['**/*.ts', '**/*.tsx'],
};
/**
 * Targets that write a scoped rule as its own file. An overlay narrows a rule to a scope, so a
 * target that skips scoped rules (Antigravity, ADR probe B1) has nothing to narrow.
 */
const TARGETS = getAllTargets()
  .filter(t => installableKinds(t).includes('rule'))
  .filter(
    t =>
      wholeFileSkipReason(t, { kind: 'rule', frontmatter: { appliesTo: SCOPED.globs } }) ===
      undefined,
  )
  .map(t => t.name);

function writeOverlays(dir: string, rules: Record<string, string[]>): void {
  const lines = Object.entries(rules).map(([id, scope]) => `  ${id}:\n    scope: [${scope}]`);
  fs.mkdirSync(path.join(dir, '.sigil'), { recursive: true });
  fs.writeFileSync(path.join(dir, OVERLAYS_FILE), `rules:\n${lines.join('\n')}\n`);
}

function writeOverlayText(dir: string, text: string): void {
  fs.mkdirSync(path.join(dir, '.sigil'), { recursive: true });
  fs.writeFileSync(path.join(dir, OVERLAYS_FILE), text);
}

/** Paths that replace a rule's globs, outside every catalog glob of the rules under test. */
const PATHS = ['src/app/**/*.mjs', 'tools/**/*.mjs'];

async function add(dir: string, target: string, ids: string[], deps = false): Promise<void> {
  await runAdd(
    ids.map(id => (id === SKILL ? `skill:${id}` : `rule:${id}`)),
    {
      projectDir: dir,
      catalogDir: CATALOG,
      packs: PACKS,
      target,
      deps,
      dryRun: false,
      interactive: false,
      yes: true,
      overwrite: false,
      settingsLocal: false,
    },
  );
}

async function update(dir: string, target: string): Promise<void> {
  await runUpdate([], {
    projectDir: dir,
    catalogDir: CATALOG,
    packs: PACKS,
    target,
    force: false,
    dryRun: false,
    yes: true,
  });
}

/** The text of `id`'s installed (first) file; undefined when not installed. */
function installedText(dir: string, target: string, id: string): string | undefined {
  const entry = loadManifest(dir).entries.find(e => e.id === id && e.target === target);
  const file = entry?.files[0]?.path;
  return file === undefined ? undefined : fs.readFileSync(path.join(dir, file), 'utf8');
}

/** The globs in the frontmatter of `id`'s installed file, sorted; undefined when not installed. */
function scope(dir: string, target: string, id: string): string[] | undefined {
  const text = installedText(dir, target, id);
  if (text === undefined) return undefined;
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  return (frontmatter?.[1]?.match(/[^\s"',]*\*\*[^\s"',]*/g) ?? []).sort();
}

/** `globs` under each prefix, sorted the way {@link scope} returns them. */
function under(prefixes: string[], globs: string[]): string[] {
  return prefixes.flatMap(p => globs.map(g => `${p}/${g}`)).sort();
}

function statuses(dir: string): string[] {
  const manifest = loadManifest(dir);
  const known = new Set(manifest.entries.map(e => e.id));
  return computeStatus(manifest, dir, known).map(s => `${s.entry.id} ${s.status}`);
}

for (const target of TARGETS) {
  describe(`consumer overlays on ${target}`, () => {
    it('should install a scoped and a repo-wide rule narrowed, and read them up to date', async () => {
      await withTempDirAsync(async dir => {
        writeOverlays(dir, { [SCOPED.id]: ['src', 'packages/api'], [REPO_WIDE.id]: ['src'] });
        await add(dir, target, [SCOPED.id, REPO_WIDE.id]);
        assert.deepEqual(
          scope(dir, target, SCOPED.id),
          under(['src', 'packages/api'], SCOPED.globs),
        );
        assert.deepEqual(scope(dir, target, REPO_WIDE.id), under(['src'], REPO_WIDE.globs));
        assert.deepEqual(statuses(dir), [`${SCOPED.id} up-to-date`, `${REPO_WIDE.id} up-to-date`]);
      });
    });

    it('should re-apply a changed overlay on update, and widen back when it is removed', async () => {
      await withTempDirAsync(async dir => {
        writeOverlays(dir, { [SCOPED.id]: ['src'] });
        await add(dir, target, [SCOPED.id]);
        writeOverlays(dir, { [SCOPED.id]: ['lib'] });
        await update(dir, target);
        assert.deepEqual(scope(dir, target, SCOPED.id), under(['lib'], SCOPED.globs));
        assert.deepEqual(statuses(dir), [`${SCOPED.id} up-to-date`]);
        fs.rmSync(path.join(dir, OVERLAYS_FILE));
        await update(dir, target);
        assert.deepEqual(scope(dir, target, SCOPED.id), [...SCOPED.globs].sort());
      });
    });

    // A target either installs a skill's rules as their own files or copies them into the skill.
    const depAsFile = isInstallableDependency(getTarget(target), 'rule');

    it('should narrow a rule a skill brings in, and leave it out when refused', async () => {
      await withTempDirAsync(async dir => {
        writeOverlays(dir, { [DEP.id]: ['src'] });
        await add(dir, target, [SKILL], true);
        if (depAsFile) assert.deepEqual(scope(dir, target, DEP.id), under(['src'], DEP.globs));
        else assert.ok(installedText(dir, target, SKILL)?.includes(DEP.title));
        assert.ok(statuses(dir).every(s => s.endsWith(' up-to-date')));
      });
      await withTempDirAsync(async dir => {
        writeOverlays(dir, { [DEP.id]: ['src/*'] });
        await add(dir, target, [SKILL], true);
        assert.equal(scope(dir, target, DEP.id), undefined);
        assert.equal(installedText(dir, target, SKILL)?.includes(DEP.title), false);
      });
    });

    it('should replace the globs of a rule with paths, read it up to date, and widen back when removed', async () => {
      await withTempDirAsync(async dir => {
        writeOverlayText(
          dir,
          `rules:
  ${SCOPED.id}:
    paths: [${PATHS.join(', ')}]
`,
        );
        await add(dir, target, [SCOPED.id]);
        assert.deepEqual(scope(dir, target, SCOPED.id), [...PATHS].sort());
        assert.deepEqual(statuses(dir), [`${SCOPED.id} up-to-date`]);
        fs.rmSync(path.join(dir, OVERLAYS_FILE));
        await update(dir, target);
        assert.deepEqual(scope(dir, target, SCOPED.id), [...SCOPED.globs].sort());
      });
    });

    it('should replace the globs of a rule a skill brings in', async () => {
      await withTempDirAsync(async dir => {
        writeOverlayText(
          dir,
          `rules:
  ${DEP.id}:
    paths: [${PATHS.join(', ')}]
`,
        );
        await add(dir, target, [SKILL], true);
        // A target that copies a skill's rules into the skill gives them no scope, so there is no
        // glob to see there; the rule's text is still in the skill.
        if (depAsFile) assert.deepEqual(scope(dir, target, DEP.id), [...PATHS].sort());
        else assert.ok(installedText(dir, target, SKILL)?.includes(DEP.title));
        assert.ok(statuses(dir).every(s => s.endsWith(' up-to-date')));
      });
    });

    it('should skip only the rule whose paths are refused, on add and on update', async () => {
      await withTempDirAsync(async dir => {
        writeOverlayText(
          dir,
          `rules:
  ${SCOPED.id}:
    paths: [${PATHS.join(', ')}]
  ${DEP.id}:
    paths: ['../x/**']
`,
        );
        await add(dir, target, [SCOPED.id, DEP.id]);
        assert.deepEqual(scope(dir, target, SCOPED.id), [...PATHS].sort());
        assert.equal(scope(dir, target, DEP.id), undefined);
        await update(dir, target);
        assert.equal(scope(dir, target, DEP.id), undefined);
      });
    });

    it('should take over a hand edit that the overlay now writes, instead of skipping it as drifted', async () => {
      await withTempDirAsync(async dir => {
        const overlay = `rules:
  ${SCOPED.id}:
    paths: [${PATHS.join(', ')}]
`;
        const wanted = path.join(dir, 'wanted');
        writeOverlayText(wanted, overlay);
        await add(wanted, target, [SCOPED.id]);
        const project = path.join(dir, 'project');
        await add(project, target, [SCOPED.id]);
        const file = loadManifest(project).entries.find(e => e.id === SCOPED.id)!.files[0]!.path;
        fs.copyFileSync(path.join(wanted, file), path.join(project, file));
        writeOverlayText(project, overlay);
        await update(project, target);
        assert.deepEqual(statuses(project), [`${SCOPED.id} up-to-date`]);
      });
    });

    it('should skip only the rule whose overlay is refused, on add and on update', async () => {
      await withTempDirAsync(async dir => {
        writeOverlays(dir, { [SCOPED.id]: ['src'], [REPO_WIDE.id]: ['../x'] });
        await add(dir, target, [SCOPED.id, REPO_WIDE.id]);
        assert.deepEqual(scope(dir, target, SCOPED.id), under(['src'], SCOPED.globs));
        assert.equal(scope(dir, target, REPO_WIDE.id), undefined);

        writeOverlays(dir, { [SCOPED.id]: ['src'], [REPO_WIDE.id]: ['src'] });
        await add(dir, target, [REPO_WIDE.id]);
        writeOverlays(dir, { [SCOPED.id]: ['lib'], [REPO_WIDE.id]: ['src/*'] });
        await update(dir, target);
        assert.deepEqual(scope(dir, target, SCOPED.id), under(['lib'], SCOPED.globs));
        assert.deepEqual(scope(dir, target, REPO_WIDE.id), under(['src'], REPO_WIDE.globs));
      });
    });
  });
}
