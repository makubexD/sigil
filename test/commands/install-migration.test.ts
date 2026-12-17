/**
 * Existing installs keep working. `test/fixtures/installs/master-8882c86/` holds a project that the
 * CLI at commit 8882c86 set up (the representative selection in `helpers/install-scenario.ts`, over
 * the user's own config files). It is frozen: never regenerate it, because it stands for what users
 * already have on disk. Each test runs the current CLI over a copy and checks that `status`, `update`
 * and `prune` treat it as before: nothing reported broken, edited files protected, config fragments
 * replaced instead of stacked, a second update a no-op, and an updated install identical to a fresh one.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runStatus } from '../../dist-cli/commands/status';
import { runPrune } from '../../dist-cli/commands/prune';
import { runUninstall } from '../../dist-cli/commands/uninstall';
import { canonicalize } from '../../dist-cli/config-merge';
import { loadManifest, saveManifest, sha256 } from '../../dist-cli/manifest';
import { withTempDirAsync } from '../helpers/temp-dir';
import { hashTree, treeDiff } from '../helpers/output-tree';
import {
  CATALOG,
  FULL_SELECTION,
  PACKS,
  TARGETS,
  add,
  seedUserConfig,
  update,
} from '../helpers/install-scenario';

const FROZEN = path.resolve(__dirname, '../../test/fixtures/installs/master-8882c86');
const USER_EDIT = '\n<!-- the user wrote this line -->\n';
const STALE_HASH = '0'.repeat(64);
const SETTINGS = '.claude/settings.json';
const HOOK_ID = 'shared/protect-config';
/** The protect-config matcher the frozen install wrote, and the one the current catalog renders. */
const FROZEN_MATCHER = 'Edit|Write';
const CURRENT_MATCHER = 'Edit|Write|NotebookEdit';
const OLDER_MATCHER = 'Edit';
const JSON_INDENT = 2;
const EDITED_FILE: Record<string, string> = {
  claude: '.claude/rules/shared-cli-rules.md',
  copilot: '.github/instructions/shared-cli-rules.instructions.md',
};

/** Copies the frozen install for `target` into `dir`. */
function restoreFrozen(dir: string, target: string): void {
  fs.cpSync(path.join(FROZEN, target), dir, { recursive: true });
}

/** Runs `fn` with console.log captured, and returns the captured text parsed as JSON. */
async function captureJson<T>(fn: () => Promise<void>): Promise<T> {
  const original = console.log;
  const lines: string[] = [];
  console.log = (...args: unknown[]) => lines.push(args.join(' '));
  try {
    await fn();
  } finally {
    console.log = original;
  }
  return JSON.parse(lines.join('\n')) as T;
}

/**
 * Makes the manifest record an older hash for `relPath`, as it looks after the catalog changed that
 * file. Without this, update sees fresh content equal to the record and never weighs the user's edit.
 */
function markRecordedHashStale(dir: string, relPath: string): void {
  const manifest = loadManifest(dir);
  const file = manifest.entries.flatMap(e => e.files).find(f => f.path === relPath);
  assert.ok(file, `${relPath} is not in the frozen manifest`);
  file.sha256 = STALE_HASH;
  saveManifest(dir, manifest);
}

/**
 * Drops the fields from every manifest entry in `dir` that an updated install can't share with a
 * fresh one: `picked`, and `sigilVersion`, which stays at the release that wrote an entry update
 * left alone.
 */
function stripUnshared(dir: string): void {
  const manifest = loadManifest(dir);
  for (const entry of manifest.entries) {
    delete entry.picked;
    delete (entry as { sigilVersion?: string }).sigilVersion;
  }
  // Update appends a dependency the catalog added since (shared/cli-routing) after the entries it
  // already had; a fresh install writes it beside its skill's other rules. Compare the entries, not
  // their order.
  manifest.entries.sort((a, b) => a.id.localeCompare(b.id) || a.target.localeCompare(b.target));
  saveManifest(dir, manifest);
}

interface HookItem {
  matcher: string;
}

/**
 * Makes the Claude install look as if an older catalog had written the protect-config hook: the
 * same older matcher in the manifest's recorded fragment and in `.claude/settings.json`. Update then
 * sees a catalog change and must replace that hook, not append a second one.
 */
function simulateOlderHook(dir: string): void {
  const manifest = loadManifest(dir);
  const merge = manifest.entries.find(e => e.id === HOOK_ID)?.configFiles?.[0];
  assert.ok(merge, `${HOOK_ID} has no config record in the frozen manifest`);
  const recorded = (merge.fragment.hooks as Record<string, HookItem[]>).PreToolUse!;
  recorded[0]!.matcher = OLDER_MATCHER;
  merge.fragmentSha256 = sha256(canonicalize(merge.fragment));
  saveManifest(dir, manifest);
  const settings = readJson(dir, SETTINGS);
  const onDisk = (settings.hooks as Record<string, HookItem[]>).PreToolUse!;
  onDisk.find(item => item.matcher === FROZEN_MATCHER)!.matcher = OLDER_MATCHER;
  fs.writeFileSync(path.join(dir, SETTINGS), JSON.stringify(settings, null, JSON_INDENT) + '\n');
}

function readJson(dir: string, rel: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(path.join(dir, rel), 'utf8')) as Record<string, unknown>;
}

const options = (dir: string, target: string) => ({
  projectDir: dir,
  target,
  catalogDir: CATALOG,
  packs: PACKS,
});

for (const target of TARGETS) {
  describe(`frozen ${target} install from master 8882c86`, () => {
    it('should report every installed artifact as healthy', async () => {
      await withTempDirAsync(async dir => {
        restoreFrozen(dir, target);
        const statuses = await captureJson<{ id: string; status: string }[]>(() =>
          runStatus({ ...options(dir, target), json: true }),
        );
        assert.deepEqual(
          statuses.filter(s => s.status !== 'up-to-date' && s.status !== 'outdated'),
          [],
        );
      });
    });

    it('should bring an unedited install to exactly what a fresh install writes', async () => {
      await withTempDirAsync(async dir => {
        const fresh = path.join(dir, 'fresh');
        const old = path.join(dir, 'old');
        seedUserConfig(fresh);
        await add(fresh, target, FULL_SELECTION);
        restoreFrozen(old, target);
        await update(old, target);
        // Copilot took no hooks at 8882c86, so the frozen install never recorded protect-config and
        // update rightly leaves it out. Adding it, as the user would, brings the install level.
        if (target === 'copilot') await add(old, target, ['hook:shared/protect-config']);
        // Rules a Copilot skill now inlines were installed as files too. This manifest predates
        // `picked`, so prune only reports the copies; the user removes them as its hint says.
        const report = await captureJson<{ inlinedUnconfirmed: { id: string }[] }>(() =>
          runPrune({ ...options(old, target), apply: false, yes: false, force: false, json: true }),
        );
        const copies = report.inlinedUnconfirmed.map(e => e.id);
        if (copies.length > 0) {
          await runUninstall(copies, {
            projectDir: old,
            target,
            yes: true,
            force: false,
            dryRun: false,
          });
        }
        // The fresh manifest records `picked`; the old one can't know it for every entry. Entries
        // update left alone keep the sigilVersion of the release that wrote them.
        stripUnshared(fresh);
        stripUnshared(old);
        assert.deepEqual(treeDiff(hashTree(fresh), hashTree(old)), []);
      });
    });

    it('should keep a file the user edited when the catalog has a newer version', async () => {
      await withTempDirAsync(async dir => {
        restoreFrozen(dir, target);
        markRecordedHashStale(dir, EDITED_FILE[target]!);
        const edited = path.join(dir, EDITED_FILE[target]!);
        fs.appendFileSync(edited, USER_EDIT);
        await update(dir, target);
        assert.ok(fs.readFileSync(edited, 'utf8').endsWith(USER_EDIT));
      });
    });

    it('should change nothing on a second update', async () => {
      await withTempDirAsync(async dir => {
        restoreFrozen(dir, target);
        await update(dir, target);
        const once = hashTree(dir);
        await update(dir, target);
        assert.deepEqual(treeDiff(once, hashTree(dir)), []);
      });
    });

    it("should keep the user's own config next to sigil's after update", async () => {
      await withTempDirAsync(async dir => {
        restoreFrozen(dir, target);
        await update(dir, target);
        const servers = readJson(dir, '.mcp.json').mcpServers as Record<string, unknown>;
        assert.deepEqual(Object.keys(servers).sort(), ['filesystem', 'user-server']);
        assert.equal(readJson(dir, '.claude/settings.json').model, 'user-choice');
        // Copilot's server moved out of VS Code's deprecated file; the user's own entry stays.
        const vscode = readJson(dir, '.vscode/mcp.json').servers as Record<string, unknown>;
        assert.deepEqual(Object.keys(vscode), ['user-server']);
      });
    });

    if (target === 'claude') {
      it('should replace a hook the catalog changed instead of adding a second copy', async () => {
        await withTempDirAsync(async root => {
          const untouched = path.join(root, 'untouched');
          const older = path.join(root, 'older');
          restoreFrozen(untouched, target);
          restoreFrozen(older, target);
          simulateOlderHook(older);
          await update(untouched, target);
          await update(older, target);
          const hooks = (readJson(older, SETTINGS).hooks as Record<string, HookItem[]>).PreToolUse!;
          assert.deepEqual(
            hooks.map(h => h.matcher),
            [CURRENT_MATCHER],
          );
          assert.deepEqual(treeDiff(hashTree(untouched), hashTree(older)), []);
        });
      });
    }

    if (target === 'copilot') {
      it('should preview the move to .mcp.json under --dry-run, writing nothing', async () => {
        await withTempDirAsync(async dir => {
          restoreFrozen(dir, target);
          const before = hashTree(dir);
          const original = console.log;
          const lines: string[] = [];
          console.log = (...args: unknown[]) => lines.push(args.join(' '));
          try {
            await update(dir, target, true);
          } finally {
            console.log = original;
          }
          const output = lines.join('\n');
          assert.match(output, /\.vscode\/mcp\.json → \.mcp\.json {2}\(would be moved\)/);
          assert.doesNotMatch(output, /not in the current catalog/);
          assert.deepEqual(treeDiff(before, hashTree(dir)), []);
        });
      });
    }

    it('should report, not remove, inlined copies an old manifest cannot attribute', async () => {
      await withTempDirAsync(async dir => {
        restoreFrozen(dir, target);
        const entries = loadManifest(dir).entries;
        const before = entries.length;
        // settings are a Claude-only kind, so only the Claude install has the deprecated one
        const hasDeprecated = entries.some(e => e.id === 'shared/allow-dev-tools');
        const report = await captureJson<{
          orphaned: unknown[];
          inlined: { id: string }[];
          inlinedUnconfirmed: { id: string }[];
          deprecated: unknown[];
        }>(() =>
          runPrune({ ...options(dir, target), apply: true, yes: true, force: false, json: true }),
        );
        assert.deepEqual(report.orphaned, []);
        // The frozen manifest predates `picked`, so it can't tell an explicit pick from a pure
        // dependency: prune lists the copies Copilot's skill spec inlines and keeps them.
        assert.deepEqual(report.inlined, []);
        const unconfirmed = report.inlinedUnconfirmed.map(e => e.id).sort();
        const expectUnconfirmed =
          target === 'copilot'
            ? ['csharp/cs-testing', 'shared/cli-rules', 'typescript/ts-conventions']
            : [];
        assert.deepEqual(unconfirmed, expectUnconfirmed);
        const deprecated = JSON.stringify(report.deprecated);
        assert.equal(/shared\/allow-dev-tools/.test(deprecated), hasDeprecated, deprecated);
        if (hasDeprecated) assert.match(deprecated, /typescript\/ts-allow-dev-tools/);
        assert.equal(loadManifest(dir).entries.length, before);
      });
    });
  });
}
