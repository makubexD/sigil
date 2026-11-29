/**
 * `sigil add` and `sigil status` say when an installed skill sits beside a command or skill the
 * project already had for the same job (`py-generate-tests` next to
 * `.claude/commands/generate-tests.md`).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { commandOverlaps } from '../../dist-cli/commands/command-overlaps';
import { getAllTargets } from '../../dist-cli/targets/index';
import type { ManifestEntry } from '../../dist-cli/manifest/types';
import { withTempDir } from '../helpers/temp-dir';

const CLI = path.resolve(__dirname, '../../dist-cli/cli.js');

const skill = (id: string, target: string, file: string) =>
  ({
    id,
    kind: 'skill',
    target,
    files: [{ path: file, sha256: '' }],
    sigilVersion: '0',
    installedAt: '',
  }) as unknown as ManifestEntry;

/** Creates `files` (project-relative) under `root`. */
function touch(root: string, files: string[]): void {
  for (const rel of files) {
    fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    fs.writeFileSync(path.join(root, rel), 'x');
  }
}

const PY_SKILL = '.claude/skills/py-generate-tests/SKILL.md';
const pyEntry = skill('python/py-generate-tests', 'claude', PY_SKILL);

describe('commandOverlaps', () => {
  it('should note a command named like the skill without its language prefix', () => {
    withTempDir(root => {
      touch(root, [PY_SKILL, '.claude/commands/generate-tests.md']);

      const notes = commandOverlaps(root, [pyEntry], getAllTargets());

      assert.equal(notes.length, 1, notes.join('\n'));
      assert.match(notes[0] ?? '', /python\/py-generate-tests does the same job as/);
      assert.match(notes[0] ?? '', /\.claude\/commands\/generate-tests\.md/);
    });
  });

  it('should note a hand-written skill folder with the unprefixed name', () => {
    withTempDir(root => {
      touch(root, [PY_SKILL, '.claude/skills/generate-tests/SKILL.md']);

      const notes = commandOverlaps(root, [pyEntry], getAllTargets());

      assert.equal(notes.length, 1, notes.join('\n'));
      assert.match(notes[0] ?? '', /\.claude\/skills\/generate-tests\/SKILL\.md/);
    });
  });

  it('should stay quiet for the skill own file, a file sigil installed, or an unrelated command', () => {
    withTempDir(root => {
      const shared = skill(
        'shared/generate-tests',
        'claude',
        '.claude/skills/generate-tests/SKILL.md',
      );
      touch(root, [
        PY_SKILL,
        '.claude/skills/generate-tests/SKILL.md',
        '.claude/commands/deploy.md',
      ]);

      assert.deepEqual(commandOverlaps(root, [pyEntry, shared], getAllTargets()), []);
    });
  });

  it('should not strip a prefix from a shared skill, and should match its full name', () => {
    withTempDir(root => {
      const entry = skill(
        'shared/review-changes',
        'claude',
        '.claude/skills/review-changes/SKILL.md',
      );
      touch(root, ['.claude/commands/changes.md']);
      assert.deepEqual(commandOverlaps(root, [entry], getAllTargets()), []);

      touch(root, ['.claude/commands/review-changes.md']);
      assert.equal(commandOverlaps(root, [entry], getAllTargets()).length, 1);
    });
  });

  it('should report only the named ids, and no command folder for a target that has none', () => {
    withTempDir(root => {
      const copilot = skill(
        'python/py-generate-tests',
        'copilot',
        '.github/skills/py-generate-tests/SKILL.md',
      );
      touch(root, ['.claude/commands/generate-tests.md']);

      assert.deepEqual(
        commandOverlaps(root, [pyEntry], getAllTargets(), ['python/py-sync-tests']),
        [],
      );
      assert.deepEqual(commandOverlaps(root, [copilot], getAllTargets()), []);
    });
  });
});

describe('sigil add and status with an existing command', () => {
  it('should print the note after add, and again in status', () => {
    withTempDir(root => {
      touch(root, ['.claude/commands/generate-tests.md']);
      const run = (args: string[]) =>
        spawnSync(process.execPath, [CLI, ...args, '--project-dir', root], { encoding: 'utf8' });

      const add = run(['add', 'python/py-generate-tests', '--target', 'claude', '--yes']);
      const status = run(['status']);

      assert.equal(add.status, 0, add.stderr);
      assert.match(
        add.stdout,
        /py-generate-tests does the same job as \.claude\/commands\/generate-tests\.md/,
      );
      assert.match(
        status.stdout,
        /py-generate-tests does the same job as \.claude\/commands\/generate-tests\.md/,
      );
    });
  });
});
