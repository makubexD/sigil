/**
 * `shared/reviewer-bash-guard` end to end: the hook entry sigil writes is spawned exactly the way
 * Claude Code spawns an exec-form hook (`command` + `args`, no shell — code.claude.com/docs/en/hooks
 * "Exec form and shell form"), with the PreToolUse payload as JSON on stdin. The hook blocks
 * write-shaped Bash commands only when `agent_type` names one of the read-only reviewer agents,
 * and lets the main session (no `agent_type`) and every other agent through.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ClaudeCodeTarget } from '../../dist-cli/targets/claude-code';
import { loadResolvedCatalog } from '../helpers/catalog';

interface HookEntry {
  type: string;
  command: string;
  args?: string[];
}

const ARTIFACT = 'shared/reviewer-bash-guard';
const REVIEWER = 'cs-code-reviewer';

async function installedHook(): Promise<{ matcher: string; entry: HookEntry }> {
  const ops = await new ClaudeCodeTarget().scaffoldConfig!(
    ARTIFACT,
    await loadResolvedCatalog(),
    { projectDir: '/fake', overwrite: false, scope: 'project' },
  );
  const group = (ops[0]!.fragment.hooks as Record<string, { matcher: string; hooks: HookEntry[] }[]>)
    .PreToolUse![0]!;
  return { matcher: group.matcher, entry: group.hooks[0]! };
}

function run(entry: HookEntry, stdin: string): { status: number | null; stderr: string } {
  assert.ok(entry.args, 'exec form: args must be set so no shell touches the exit code');
  const r = spawnSync(entry.command === 'node' ? process.execPath : entry.command, entry.args, {
    input: stdin,
    encoding: 'utf8',
  });
  return { status: r.status, stderr: r.stderr };
}

/** A PreToolUse Bash payload. `agentType === undefined` omits the key (main session); '' keeps it. */
function bash(command: string, agentType?: string): string {
  return JSON.stringify({
    tool_name: 'Bash',
    ...(agentType === undefined ? {} : { agent_type: agentType }),
    tool_input: { command },
  });
}

/** Frontmatter `tools` as a string list; undefined becomes an empty list. */
function toolsOf(artifact: { frontmatter: Record<string, unknown> }): string[] {
  return Array.isArray(artifact.frontmatter.tools)
    ? (artifact.frontmatter.tools as string[])
    : [];
}

/** Frontmatter string with its whitespace collapsed (YAML folding leaves line breaks). */
function collapsed(value: unknown): string {
  return String(value ?? '').replace(/\s+/g, ' ');
}

describe('shared/reviewer-bash-guard hook', () => {
  it('matches Bash only', async () => {
    assert.equal((await installedHook()).matcher, 'Bash|PowerShell');
  });

  for (const command of [
    'echo x > out.txt',
    'cat a >> b',
    'ls | tee out.txt',
    'sed -i s/a/b/ f',
    'perl -pi -e s/a/b/ f',
    'rm -rf dist',
    'mv a b',
    'cp a b',
    'mkdir x',
    'touch x',
    'chmod +x f',
    'ln -s a b',
    'git commit -m x',
    'git push',
    'git add .',
    'git checkout -- f',
    'git restore f',
    'git reset --hard',
    'git stash',
    'git clean -fd',
    'git apply p.diff',
    'npm install',
    'npm ci',
    'pnpm add x',
    'yarn add x',
    'pip install x',
    'uv pip install x',
    'python -m pip install x',
    'poetry add x',
    'conda env update -f env.yml',
    'dotnet add package X',
    'npm audit fix',
    'eslint . --fix',
    'prettier --write .',
    'ruff format .',
    'ruff check --fix .',
    'dotnet format',
    'git diff && rm x',
    'node -e "x"',
    'python -c "x"',
    'bash -c "ls"',
    'sh -c "ls"',
    // a runner prefix starts another command, which is checked in its place
    'npx prettier --write src',
    'pnpm dlx prettier --write .',
    'npm exec -- eslint . --fix',
    'yarn dlx rimraf x',
    'bun x prettier --write .',
    'uv run ruff format .',
    'poetry run black .',
  ]) {
    it(`blocks \`${command}\``, async () => {
      const r = run((await installedHook()).entry, bash(command, REVIEWER));
      assert.equal(r.status, 2, r.stderr);
      assert.ok(r.stderr.includes(REVIEWER), `stderr must name the agent: ${r.stderr}`);
      assert.match(r.stderr, /blocked/i);
    });
  }

  for (const command of [
    'git diff HEAD',
    'git log --oneline -10',
    'git status',
    'git show HEAD',
    'grep -rn foo src',
    'cat package.json',
    'npm audit --omit=dev',
    'npx tsc --noEmit',
    'eslint .',
    'ruff format --check .',
    'ruff check .',
    'dotnet format --verify-no-changes',
    'ng test --watch=false',
    'pytest -q',
    'npm test 2>&1',
    'ls > /dev/null',
    'ls 2>/dev/null',
    'npx eslint . --max-warnings 0',
    'uv run pytest -q',
    'pnpm exec tsc --noEmit',
  ]) {
    it(`allows \`${command}\``, async () => {
      assert.equal(run((await installedHook()).entry, bash(command, REVIEWER)).status, 0);
    });
  }

  // #220: Claude Code tells agents to keep scratch files in its temp folder, so a reviewer writing
  // there changes nothing in the project. Every spelling of that folder is allowed; anything that
  // only looks like it is not.
  const osScratch = join(tmpdir(), 'claude', 'C--proj', 'session-1', 'scratchpad');
  const slashed = osScratch.replace(/\\/g, '/');
  const backslashed = osScratch.replace(/\//g, '\\');
  const scratchWrites = [
    'mkdir -p /tmp/claude-1000/C--proj/session-1/scratchpad',
    'echo x > /tmp/claude-1000/C--proj/session-1/scratchpad/out.txt',
    'git diff > "/tmp/claude-1000/s/diff.txt"',
    "ls >> '/tmp/claude-1000/s/list.txt'",
    'touch /tmp/claude-1000/s/a /tmp/claude-1000/s/b',
    'cp src/a.ts /tmp/claude-1000/s/a.ts',
    'npm test 2>&1 | tee /tmp/claude-1000/s/test.log',
    'rm -rf /tmp/claude-1000/s/old',
    'chmod +x /tmp/claude-1000/s/run.sh',
    'mkdir -m 755 /tmp/claude-1000/s/dir',
    'mkdir -p /tmp/claude/s/dir',
    `mkdir -p "${slashed}"`,
    `echo x > ${slashed}/notes.md`,
    ...(process.platform === 'win32'
      ? [`echo x > ${slashed.replace(/^([A-Za-z]):/, (_, d: string) => `/${d.toLowerCase()}`)}/n.md`]
      : []),
  ];
  for (const command of scratchWrites) {
    it(`allows a write into the scratch folder: \`${command}\``, async () => {
      const r = run((await installedHook()).entry, bash(command, REVIEWER));
      assert.equal(r.status, 0, r.stderr);
    });
  }

  for (const command of [
    'echo x > /tmp/claudex/out.txt',
    'echo x > /tmp/other/out.txt',
    'rm -rf /tmp/claude',
    'rm -rf /tmp/claude-1000/../../home/me/project',
    'echo x > $TMPDIR/claude/out.txt',
    'mkdir -p /tmp/claude-1000/s src/new',
    'mv src/a.ts /tmp/claude-1000/s/a.ts',
    'cp /tmp/claude-1000/s/a.ts src/a.ts',
    'python -c "print(1)" > /tmp/claude-1000/s/out.txt',
    'wget -P /tmp/claude-1000/s https://example.com/x',
    'touch /tmp/claude-x/a',
    // a `..` the shell sees and the text hides: escaped, or split by empty quotes
    'echo x > /tmp/claude/\\.\\./\\.\\./home/me/project/a.ts',
    "rm -rf /tmp/claude/.''./.''./home/me/project",
    'rm -rf /tmp/claude/s/./../../home',
    // brace expansion and globs can produce a `..` the text does not show
    'rm -rf /tmp/claude/{x,..}/{x,..}/home/u/proj/src',
    'echo pwn | tee /tmp/claude/s/{x,..}/{x,..}/{x,..}/home/u/proj/pwn.ts',
    'touch /tmp/claude/x/.[.]/.[.]/a',
    // a copied tree can carry symlinks out of the folder
    'cp -r src /tmp/claude/s/src',
    // a flag that sends the write somewhere other than the named paths
    'cp -t . /tmp/claude/s/x',
    'cp --target-directory=src /tmp/claude/s/x',
    'mv --target-directory=src /tmp/claude/s/x',
    'mv -tsrc /tmp/claude/s/x',
    'cp -S .bak /tmp/claude/s/x /tmp/claude/s/y',
    // links from the scratch folder into the project, then a write through them
    'ln -s /home/me/project /tmp/claude/s/p && echo x > /tmp/claude/s/p/a.ts',
    'ln src/index.ts /tmp/claude/s/h && echo x > /tmp/claude/s/h',
    'ln -t . /tmp/claude/s/x',
    // after a cd, a relative path is no longer relative to the starting folder, so none counts
    'cd /home/me/project && rm -rf src',
    '(cd /home/me/project && rm -rf src)',
    'builtin cd /home/me/project && rm -rf src',
    '{ cd /home/me/project; rm -rf src; }',
    'mkdir -p scratchpad/x',
    // a backslash is an escape to bash: `C:\a\b` is the relative `C:ab`
    `echo x > ${backslashed}\\pwn.ts`,
    `mkdir -p ${backslashed}`,
    'echo x > C:\\Users\\me\\AppData\\Local\\Temp\\claude\\pwn.ts',
    // a word after `>&` is a file, and env's own flags come before the command it starts
    'echo x >&src/a.ts',
    'env -i rm -rf src',
    'env -u HOME rm -rf src',
    'env -S "rm -rf src"',
  ]) {
    it(`blocks a write that only looks like the scratch folder: \`${command}\``, async () => {
      assert.equal(run((await installedHook()).entry, bash(command, REVIEWER)).status, 2);
    });
  }

  it('blocks a write through a link that leads out of the scratch folder', async t => {
    const project = mkdtempSync(join(tmpdir(), 'sigil-guard-project-'));
    const scratch = join(tmpdir(), 'claude', `sigil-guard-${process.pid}`);
    mkdirSync(scratch, { recursive: true });
    const link = join(scratch, 'out');
    try {
      try {
        symlinkSync(project, link, 'junction');
      } catch {
        t.skip('this machine cannot create a directory link');
        return;
      }
      const target = `${link.replace(/\\/g, '/')}/a.ts`;
      const r = run((await installedHook()).entry, bash(`echo x > ${target}`, REVIEWER));
      assert.equal(r.status, 2, r.stderr);
      const inside = `${scratch.replace(/\\/g, '/')}/a.ts`;
      assert.equal(run((await installedHook()).entry, bash(`echo x > ${inside}`, REVIEWER)).status, 0);
    } finally {
      rmSync(scratch, { recursive: true, force: true });
      rmSync(project, { recursive: true, force: true });
    }
  });

  for (const command of [
    'grep -rn "--fix" src',
    "grep -e '--write' README.md",
    'python -m pytest -k "install"',
    'conda list "update"',
    'git log --grep "add"',
  ]) {
    it(`does not read a quoted word as a write: \`${command}\``, async () => {
      assert.equal(run((await installedHook()).entry, bash(command, REVIEWER)).status, 0);
    });
  }

  it('only blocks the read-only reviewer agent identities', async () => {
    const { entry } = await installedHook();
    for (const agentType of [undefined, '', 'cs-debugger', 'ts-refactor-specialist']) {
      const r = run(entry, bash('echo x > out.txt', agentType));
      assert.equal(r.status, 0, `agent_type=${String(agentType)}: ${r.stderr}`);
    }
    for (const agentType of ['csharp-starter:cs-code-reviewer', 'ng-template-reviewer']) {
      const r = run(entry, bash('echo x > out.txt', agentType));
      assert.equal(r.status, 2, `agent_type=${agentType}: ${r.stderr}`);
    }
  });

  it('ignores tools other than Bash', async () => {
    const stdin = JSON.stringify({
      tool_name: 'Edit',
      agent_type: REVIEWER,
      tool_input: { file_path: 'src/a.ts', old_string: 'a', new_string: 'echo x > out.txt' },
    });
    assert.equal(run((await installedHook()).entry, stdin).status, 0);
  });

  it('fails open on input it cannot read', async () => {
    const { entry } = await installedHook();
    for (const stdin of [
      '',
      'not json',
      '[]',
      '{"tool_input":null}',
      '{"tool_input":{"command":7}}',
    ]) {
      assert.equal(run(entry, stdin).status, 0, stdin);
    }
  });
});

describe('shared/reviewer-bash-guard catalog coverage', () => {
  it('blocks every read-only reviewer agent under its own and a plugin-qualified name', async () => {
    const catalog = await loadResolvedCatalog();
    const agents = catalog.artifacts.filter(a => a.kind === 'agent');
    const readOnlyReviewers = agents.filter(a => {
      const tools = toolsOf(a);
      return (
        tools.includes('shell') &&
        !tools.includes('edit') &&
        /makes no edits/i.test(collapsed(a.frontmatter.description))
      );
    });
    assert.ok(readOnlyReviewers.length > 0, 'the catalog must contain read-only reviewer agents');
    assert.equal(readOnlyReviewers.length, 21);

    const { entry } = await installedHook();
    for (const artifact of readOnlyReviewers) {
      const name = collapsed(artifact.frontmatter.name);
      for (const agentType of [name, `some-plugin:${name}`]) {
        const r = run(entry, bash('echo x > out.txt', agentType));
        assert.equal(r.status, 2, `${agentType}: ${r.stderr}`);
        assert.ok(r.stderr.includes(name), `stderr must name ${name}: ${r.stderr}`);
      }
    }

    for (const artifact of agents) {
      const tools = toolsOf(artifact);
      if (!tools.includes('edit')) continue;
      const name = collapsed(artifact.frontmatter.name);
      assert.equal(run(entry, bash('echo x > out.txt', name)).status, 0, name);
    }
  });
});
