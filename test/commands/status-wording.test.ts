/**
 * `sigil status` uses plain words in its table and summary; `--json` keeps the machine names.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { runStatus, statusNextSteps } from '../../dist-cli/commands/status';
import { saveManifest, sha256 } from '../../dist-cli/manifest';
import { canonicalize } from '../../dist-cli/config-merge';
import type { ManifestEntry } from '../../dist-cli/manifest/types';
import { withTempDirAsync } from '../helpers/temp-dir';

const CATALOG = path.resolve(__dirname, '../../catalog');
const PACKS = path.resolve(__dirname, '../../packs.yaml');

function rule(dir: string, id: string, relative: string, onDisk: string, recorded: string) {
  fs.mkdirSync(path.join(dir, path.dirname(relative)), { recursive: true });
  fs.writeFileSync(path.join(dir, relative), onDisk);
  return {
    id,
    kind: 'rule',
    target: 'claude',
    sigilVersion: '0.0.0',
    files: [{ path: relative, sha256: sha256(recorded) }],
    dependentOf: [],
    installedAt: '2026-01-01T00:00:00.000Z',
  } as ManifestEntry;
}

async function statusText(json: boolean): Promise<string> {
  const lines: string[] = [];
  const original = console.log;
  console.log = (...args: unknown[]) => void lines.push(args.join(' '));
  try {
    await withTempDirAsync(async dir => {
      saveManifest(dir, {
        manifestVersion: 2,
        entries: [
          rule(dir, 'shared/git', '.claude/rules/git.md', 'my edit', 'original'),
          rule(dir, 'gone/old', '.claude/rules/old.md', 'x', 'x'),
        ],
      });
      await runStatus({
        projectDir: dir,
        target: 'claude',
        catalogDir: CATALOG,
        packs: PACKS,
        json,
      });
    });
  } finally {
    console.log = original;
  }
  return lines.join(' | ');
}

const SERVER = { command: 'npx', args: ['-y', 'probe-mcp'] };
const MCP_STRATEGY = { mcpServers: 'object-spread' };
const REMOVED_ID = 'shared/context-mode';

/** An mcp entry (a real catalog id) with one record per file. */
function mcpEntry(files: readonly string[]): ManifestEntry {
  const fragment = { mcpServers: { probe: SERVER } };
  return {
    id: REMOVED_ID,
    kind: 'mcp',
    target: 'claude',
    sigilVersion: '0.0.0',
    files: [],
    configFiles: files.map(file => ({
      file,
      fragment,
      strategy: MCP_STRATEGY,
      fragmentSha256: sha256(canonicalize(fragment)),
    })),
    dependentOf: [],
    installedAt: '2026-01-01T00:00:00.000Z',
  } as unknown as ManifestEntry;
}

function writeJson(dir: string, relative: string, value: unknown): void {
  fs.writeFileSync(path.join(dir, relative), JSON.stringify(value, null, 2));
}

/** The server key gone from the file, or its value changed. */
const GONE = { mcpServers: {} };
/** A file the catalog writes no mcp fragment to, so `update` restores nothing there. */
const NO_OP_FILE = '.mcp-other.json';
const CHANGED = { mcpServers: { probe: { command: 'other', args: SERVER.args } } };

/** Runs `sigil status` over the entries `build` writes into a temp project; returns its output. */
async function statusOver(json: boolean, build: (dir: string) => ManifestEntry[]): Promise<string> {
  const lines: string[] = [];
  const original = console.log;
  console.log = (...args: unknown[]) => void lines.push(args.join(' '));
  try {
    await withTempDirAsync(async dir => {
      saveManifest(dir, { manifestVersion: 2, entries: build(dir) });
      await runStatus({
        projectDir: dir,
        target: 'claude',
        catalogDir: CATALOG,
        packs: PACKS,
        json,
      });
    });
  } finally {
    console.log = original;
  }
  return lines.join(' | ');
}

const removedOnly = (dir: string): ManifestEntry[] => {
  writeJson(dir, '.mcp.json', GONE);
  return [mcpEntry(['.mcp.json'])];
};

describe('sigil status removed config fragment', () => {
  it('should word a removed fragment as removed from its config file', async () => {
    const out = await statusOver(false, removedOnly);
    assert.match(out, /\[removed from its config file\]/);
    assert.doesNotMatch(out, /edited by you/);
    assert.doesNotMatch(out, /Files you edited are kept/);
  });

  it('should count a removed fragment in the summary', async () => {
    const out = await statusOver(false, removedOnly);
    assert.match(out, /1 removed from a config file/);
  });

  it('should give one next step that puts the fragment back and names the way to keep it out', async () => {
    const out = await statusOver(false, removedOnly);
    const step = `sigil update --target claude puts ${REMOVED_ID} back in .mcp.json. To keep it out: sigil uninstall ${REMOVED_ID} --target claude`;
    assert.equal(out.split(step).length - 1, 1, out);
  });

  it('should word a removed fragment and an edited file each on its own entry', async () => {
    const out = await statusOver(false, dir => [
      ...removedOnly(dir),
      rule(dir, 'shared/git', '.claude/rules/git.md', 'my edit', 'original'),
    ]);
    assert.match(out, /shared\/context-mode {2}\[removed from its config file\]/);
    assert.match(out, /shared\/git {2}\[edited by you\]/);
    assert.equal(out.split('Files you edited are kept').length - 1, 1, out);
  });

  it('should call an entry edited when one file lost its fragment and another changed', async () => {
    const out = await statusOver(false, dir => {
      writeJson(dir, '.mcp.json', GONE);
      writeJson(dir, NO_OP_FILE, CHANGED);
      return [mcpEntry(['.mcp.json', NO_OP_FILE])];
    });
    assert.match(out, /shared\/context-mode {2}\[edited by you\]/);
    assert.match(out, /sigil update --target claude puts shared\/context-mode back in \.mcp\.json/);
    assert.match(out, /Files you edited are kept/);
  });

  it('should keep status drifted and add restorableFiles in --json', async () => {
    const out = await statusOver(true, removedOnly);
    assert.match(out, /"status": "drifted"/);
    assert.match(out, /"restorableFiles": \[\s*"\.mcp\.json"\s*\]/);
  });

  it('should not promise a put-back where the catalog has no fragment for the file', async () => {
    const out = await statusOver(false, dir => {
      writeJson(dir, NO_OP_FILE, GONE);
      return [mcpEntry([NO_OP_FILE])];
    });
    assert.match(out, /shared\/context-mode {2}\[edited by you\]/);
    assert.doesNotMatch(out, /puts shared\/context-mode back/);
  });

  it('should not promise a put-back for an entry the catalog dropped', async () => {
    const out = await statusOver(false, dir => {
      writeJson(dir, '.mcp.json', GONE);
      return [{ ...mcpEntry(['.mcp.json']), id: 'gone/old-mcp' }];
    });
    assert.match(out, /gone\/old-mcp {2}\[no longer in the catalog\]/);
    assert.doesNotMatch(out, /puts gone\/old-mcp back/);
    assert.doesNotMatch(out, /"restorableFiles"/);
  });

  it('should give the same next steps without a restorable entry', () => {
    const edited = {
      entry: { id: 'a', kind: 'rule', target: 'claude' },
      status: 'drifted',
      driftedFiles: ['x'],
      missingFiles: [],
    };
    const steps = statusNextSteps([edited] as unknown as Parameters<typeof statusNextSteps>[0]);
    assert.deepEqual(steps, [
      'Files you edited are kept. To replace them with the catalog version: sigil update --force',
    ]);
  });
});

describe('sigil status wording', () => {
  it('should use plain words in the table and the summary', async () => {
    const out = await statusText(false);
    assert.match(out, /\[edited by you\]/);
    assert.match(out, /\[no longer in the catalog\]/);
    assert.doesNotMatch(out, /\[drifted\]|\[orphaned\]/);
  });

  it('should keep the machine names in --json', async () => {
    const out = await statusText(true);
    assert.match(out, /"status": "drifted"/);
    assert.match(out, /"status": "orphaned"/);
  });

  it('should word the next steps for a first-timer', () => {
    const result = (id: string, status: 'drifted' | 'orphaned') => ({
      entry: { id, kind: 'rule', target: 'claude' },
      status,
      driftedFiles: [],
      missingFiles: [],
    });
    const statuses = [result('a', 'drifted'), result('b', 'orphaned')] as unknown;
    const steps = statusNextSteps(statuses as Parameters<typeof statusNextSteps>[0]).join(' | ');
    assert.match(steps, /Files you edited are kept/);
    assert.match(steps, /no longer in the catalog/);
  });
});
