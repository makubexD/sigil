/**
 * `computeStatus` for config-kind entries (src/manifest/status-config-check.ts): each recorded
 * fragment is read where its root says (a home-scoped file is not under the project), and a
 * fragment at a file its provider retired reports 'outdated' with a pointer to `sigil update`.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { computeStatus } from '../dist-cli/manifest';
import { canonicalize } from '../dist-cli/config-merge';
import { sha256 } from '../dist-cli/manifest';
import type { Manifest, ManifestEntry } from '../dist-cli/manifest/types';
import { withTempDirAsync } from './helpers/temp-dir';

const SERVER = { command: 'npx', args: ['-y', 'probe-mcp'] };

function mcpEntry(file: string, root: string | undefined, key: string): ManifestEntry {
  const fragment = { [key]: { probe: SERVER } };
  return {
    id: 'shared/probe',
    kind: 'mcp',
    target: 'copilot',
    sigilVersion: '0.1.0',
    files: [],
    configFiles: [
      {
        file,
        ...(root ? { root } : {}),
        fragment,
        strategy: { [key]: 'object-spread' },
        fragmentSha256: sha256(canonicalize(fragment)),
      },
    ],
    installedAt: '2026-10-01T00:00:00.000Z',
  } as unknown as ManifestEntry; // a minimal mcp entry; only id, target and configFiles are read
}

const manifestOf = (entry: ManifestEntry): Manifest =>
  ({ manifestVersion: 2, entries: [entry] }) as unknown as Manifest;

function writeJson(file: string, value: unknown): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2));
}

type ConfigKind = 'mcp' | 'hook' | 'settings';

/** A config entry with one record per `[file, fragment, strategy]`; only id, kind, target and configFiles are read. */
function configEntry(
  kind: ConfigKind,
  records: ReadonlyArray<readonly [string, Record<string, unknown>, Record<string, string>]>,
): ManifestEntry {
  return {
    id: `shared/${kind}-probe`,
    kind,
    target: 'claude',
    sigilVersion: '0.1.0',
    files: [],
    configFiles: records.map(([file, fragment, strategy]) => ({
      file,
      fragment,
      strategy,
      fragmentSha256: sha256(canonicalize(fragment)),
    })),
    installedAt: '2026-10-01T00:00:00.000Z',
  } as unknown as ManifestEntry;
}

const restorableOf = (result: { restorableFiles?: string[] }): string[] | undefined =>
  result.restorableFiles;

const MCP_FRAGMENT = { mcpServers: { probe: SERVER } };
const MCP_RECORD = ['.mcp.json', MCP_FRAGMENT, { mcpServers: 'object-spread' }] as const;

const SETTINGS_FRAGMENT = { permissions: { allow: ['Bash(npm test)'] } };
const HOOK_FRAGMENT = {
  hooks: { PreToolUse: [{ matcher: 'Bash', hooks: [{ type: 'command', command: 'probe' }] }] },
};

describe('computeStatus restorableFiles', () => {
  const statusOf = (entry: ManifestEntry, dir: string) => {
    const [result] = computeStatus(manifestOf(entry), dir, new Set([entry.id]));
    return result!;
  };

  it('should list the file of a settings entry whose array-union items are gone', async () => {
    await withTempDirAsync(async dir => {
      writeJson(path.join(dir, '.claude', 'settings.json'), { permissions: { allow: [] } });
      const entry = configEntry('settings', [
        ['.claude/settings.json', SETTINGS_FRAGMENT, { permissions: 'array-union' }],
      ]);
      const result = statusOf(entry, dir);
      assert.equal(result.status, 'drifted', result.reason);
      assert.deepEqual(restorableOf(result), ['.claude/settings.json']);
    });
  });

  it('should list the file of a hook entry whose array-append fragment is gone', async () => {
    await withTempDirAsync(async dir => {
      writeJson(path.join(dir, '.claude', 'settings.json'), { hooks: { PreToolUse: [] } });
      const entry = configEntry('hook', [
        ['.claude/settings.json', HOOK_FRAGMENT, { hooks: 'array-append' }],
      ]);
      const result = statusOf(entry, dir);
      assert.equal(result.status, 'drifted', result.reason);
      assert.deepEqual(restorableOf(result), ['.claude/settings.json']);
    });
  });

  it('should list the file of an mcp entry whose server key is gone', async () => {
    await withTempDirAsync(async dir => {
      writeJson(path.join(dir, '.mcp.json'), { mcpServers: {} });
      const entry = configEntry('mcp', [
        ['.mcp.json', { mcpServers: { probe: SERVER } }, { mcpServers: 'object-spread' }],
      ]);
      const result = statusOf(entry, dir);
      assert.equal(result.status, 'drifted', result.reason);
      assert.deepEqual(restorableOf(result), ['.mcp.json']);
    });
  });

  it('should leave restorableFiles absent when one value changed', async () => {
    await withTempDirAsync(async dir => {
      writeJson(path.join(dir, '.mcp.json'), {
        mcpServers: { probe: { command: 'other', args: SERVER.args } },
      });
      const entry = configEntry('mcp', [
        ['.mcp.json', { mcpServers: { probe: SERVER } }, { mcpServers: 'object-spread' }],
      ]);
      const result = statusOf(entry, dir);
      assert.equal(result.status, 'drifted', result.reason);
      assert.equal(restorableOf(result), undefined);
    });
  });

  it('should leave restorableFiles absent when the config file itself is gone', async () => {
    await withTempDirAsync(async dir => {
      const result = statusOf(configEntry('mcp', [MCP_RECORD]), dir);
      assert.deepEqual(result.missingFiles, ['.mcp.json']);
      assert.equal(restorableOf(result), undefined);
    });
  });

  it('should leave restorableFiles absent when update cannot restore the file', async () => {
    await withTempDirAsync(async dir => {
      writeJson(path.join(dir, '.mcp.json'), { mcpServers: {} });
      const entry = configEntry('mcp', [MCP_RECORD]);
      const [result] = computeStatus(manifestOf(entry), dir, new Set([entry.id]), {
        canRestore: () => false,
      });
      assert.equal(result!.status, 'drifted', result!.reason);
      assert.equal(restorableOf(result!), undefined);
    });
  });

  it('should leave restorableFiles absent for an entry the catalog dropped', async () => {
    await withTempDirAsync(async dir => {
      writeJson(path.join(dir, '.mcp.json'), { mcpServers: {} });
      const [result] = computeStatus(manifestOf(configEntry('mcp', [MCP_RECORD])), dir, new Set());
      assert.equal(result!.status, 'orphaned', result!.reason);
      assert.equal(restorableOf(result!), undefined);
    });
  });

  it('should leave restorableFiles absent for an edited whole-file artifact', async () => {
    await withTempDirAsync(async dir => {
      fs.mkdirSync(path.join(dir, '.claude', 'rules'), { recursive: true });
      fs.writeFileSync(path.join(dir, '.claude', 'rules', 'git.md'), 'my edit');
      const entry = {
        id: 'shared/git',
        kind: 'rule',
        target: 'claude',
        sigilVersion: '0.1.0',
        files: [{ path: '.claude/rules/git.md', sha256: sha256('original') }],
        installedAt: '2026-10-01T00:00:00.000Z',
      } as unknown as ManifestEntry;
      const result = statusOf(entry, dir);
      assert.equal(result.status, 'drifted', result.reason);
      assert.equal(restorableOf(result), undefined);
    });
  });
});

describe('computeStatus for config entries', () => {
  it('should read a home-scoped record from its root, not from the project', async () => {
    await withTempDirAsync(async dir => {
      const saved = process.env.COPILOT_HOME;
      try {
        process.env.COPILOT_HOME = path.join(dir, 'home');
        writeJson(path.join(dir, 'home', 'mcp-config.json'), { mcpServers: { probe: SERVER } });
        const project = path.join(dir, 'project');
        fs.mkdirSync(project);
        const entry = mcpEntry('mcp-config.json', 'copilot-home', 'mcpServers');
        const [result] = computeStatus(manifestOf(entry), project, new Set(['shared/probe']));
        assert.equal(result!.status, 'up-to-date', result!.reason);
      } finally {
        if (saved === undefined) delete process.env.COPILOT_HOME;
        else process.env.COPILOT_HOME = saved;
      }
    });
  });

  it("should report a record at a retired file as outdated, pointing to 'sigil update'", async () => {
    await withTempDirAsync(async dir => {
      writeJson(path.join(dir, '.vscode', 'mcp.json'), { servers: { probe: SERVER } });
      const entry = mcpEntry('.vscode/mcp.json', undefined, 'servers');
      const retiredFor = () => [
        {
          from: { file: '.vscode/mcp.json', root: 'project' as const },
          to: { file: '.mcp.json', root: 'project' as const },
        },
      ];
      const [result] = computeStatus(manifestOf(entry), dir, new Set(['shared/probe']), {
        retiredFor,
      });
      assert.equal(result!.status, 'outdated');
      assert.match(result!.reason ?? '', /\.vscode\/mcp\.json.*sigil update/);
    });
  });

  it('should not call a retired record outdated when update cannot move it', async () => {
    await withTempDirAsync(async dir => {
      writeJson(path.join(dir, '.vscode', 'mcp.json'), { servers: { probe: SERVER } });
      const entry = mcpEntry('.vscode/mcp.json', undefined, 'servers');
      const retiredFor = () => [
        {
          from: { file: '.vscode/mcp.json', root: 'project' as const },
          to: { file: '.mcp.json', root: 'project' as const },
        },
      ];
      const [result] = computeStatus(manifestOf(entry), dir, new Set(['shared/probe']), {
        retiredFor,
        canMove: () => false,
      });
      assert.equal(result!.status, 'up-to-date', result!.reason);
      assert.deepEqual(result!.retiredFiles, ['.vscode/mcp.json']);
    });
  });
});
