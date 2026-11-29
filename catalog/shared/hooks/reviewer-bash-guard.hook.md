---
id: shared/reviewer-bash-guard
kind: hook
title: "Reviewer Bash Guard"
description: >-
  Blocks write-shaped shell commands (file writes and redirects, in-place edits, git commits and
  checkouts, package installs, fixers and formatters) when a read-only reviewer or auditor
  subagent runs them. The main session and every other agent are not affected.
event: before-tool
matcher: shell
script: |-
  const READ_ONLY = /^(?:[a-z0-9-]+-)?(?:code-reviewer|security-auditor|architecture-reviewer|api-compat-reviewer|template-reviewer)$/;
  const MUTATORS = new Set(['rm', 'rmdir', 'mv', 'cp', 'mkdir', 'touch', 'chmod', 'chown', 'chgrp', 'ln', 'truncate',
    'dd', 'install', 'unlink', 'rsync', 'shred', 'tee', 'patch', 'wget', 'eval', 'rimraf']);
  // File commands allowed when what they write is in the scratch folder, with the only flags that
  // keep the write on the named paths. Any other flag (a target directory, a backup suffix, …) keeps
  // the command blocked. `value`: a flag whose next word is not a path; `mode`: the first operand is
  // a mode; `last`: only the last operand is written. `ln`, `eval` and `wget` are never allowed.
  const SCRATCH_SAFE = {
    rm: { flags: /^-[rRfvdI]+$|^--(recursive|force|verbose|dir)$/ },
    rmdir: { flags: /^-[pv]+$|^--(parents|verbose)$/ },
    unlink: { flags: /^$/ },
    rimraf: { flags: /^$/ },
    mkdir: { flags: /^-[pv]+$|^--(parents|verbose)$|^--mode=\S+$/, value: /^(-m|--mode)$/ },
    touch: { flags: /^-[acm]+$/ },
    tee: { flags: /^-[ai]+$|^--(append|ignore-interrupts)$/ },
    truncate: { flags: /^-c$|^--no-create$|^--size=\S+$/, value: /^(-s|--size)$/ },
    chmod: { flags: /^-[Rv]+$|^--(recursive|verbose)$/, mode: true },
    // No `-r`: a copied tree can carry symlinks out of the folder that a later write follows.
    cp: { flags: /^-[fpvin]+$|^--(force|preserve|verbose)$/, last: true },
    mv: { flags: /^-[fvin]+$|^--(force|verbose)$/ },
  };
  const INLINE = { node: /^(-e|--eval|-p|--print)$/, python: /^-c$/, python3: /^-c$/, ruby: /^-e$/,
    perl: /^-([a-zA-Z]*i|e|E)/, bash: /^-[a-zA-Z]*c/, sh: /^-[a-zA-Z]*c/, zsh: /^-[a-zA-Z]*c/ };
  const GIT_WRITE = new Set(['commit', 'push', 'add', 'rm', 'mv', 'checkout', 'switch', 'restore', 'reset', 'rebase',
    'merge', 'cherry-pick', 'revert', 'clean', 'apply', 'am', 'pull', 'init', 'clone', 'gc', 'prune', 'worktree',
    'submodule', 'mergetool']);
  const PKG_WRITE = new Set(['install', 'i', 'ci', 'add', 'remove', 'rm', 'uninstall', 'un', 'link', 'unlink',
    'update', 'up', 'upgrade', 'dedupe', 'prune', 'publish', 'init', 'version', 'pkg', 'set']);
  const RUNNERS = { npm: ['exec', 'x'], pnpm: ['exec', 'dlx'], yarn: ['dlx', 'exec'], bun: ['x'], uv: ['run'],
    poetry: ['run'], pipenv: ['run'], pdm: ['run'], hatch: ['run'] };
  const PY_PKG = new Set(['install', 'uninstall', 'add', 'remove', 'sync', 'lock', 'update', 'upgrade']);
  if (!input) return;
  if (input.tool !== 'shell' || typeof input.agent !== 'string') return;
  if (!READ_ONLY.test(input.agent.split(':').pop())) return;
  const command = input.command;
  if (typeof command !== 'string') return;
  // Claude Code's own temp folder (`/tmp/claude-<uid>/…`, `%TEMP%\claude\…`), where it tells agents
  // to put scratch files. A write that lands only there changes nothing in the project.
  const os = require('os');
  const fs = require('fs');
  const path = require('path');
  const WIN = process.platform === 'win32';
  const norm = p => {
    let s = String(p).replace(/\\/g, '/');
    if (WIN) s = s.replace(/^\/([a-zA-Z])\//, '$1:/').toLowerCase();
    return s.replace(/\/+$/, '');
  };
  // The real path of `p`: symlinks resolved on the longest part that exists, the rest appended.
  const real = p => {
    const rest = [];
    for (let at = p; ; ) {
      try { return norm(path.join(fs.realpathSync.native(at), ...rest)); } catch {}
      const up = path.dirname(at);
      if (up === at) return p;
      rest.unshift(path.basename(at));
      at = up;
    }
  };
  const temps = [os.tmpdir()];
  try { temps.push(fs.realpathSync.native(os.tmpdir())); } catch {}
  const roots = temps.map(t => norm(path.join(t, 'claude'))).concat('/tmp/claude');
  const SCRATCH = [...new Set(roots.concat(roots.map(real)))];
  const under = full => SCRATCH.some(root => full.startsWith(root + '/') || new RegExp('^' +
    root.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '-\\d+(/|$)').test(full));
  // Whether `target`, as the shell will read it, is inside the scratch folder. Anything the shell
  // could read differently from its text (quotes, escapes, variables, globs, `.` or `..`) is not.
  function inScratch(target) {
    // A backslash is an escape to bash (`C:\x` is `C:x`), so only forward-slash spellings count, and
    // only absolute ones: a `cd` anywhere in the command (a subshell, `builtin cd`) moves a relative path.
    // Only characters the shell takes literally: no quotes, escapes, variables, globs or braces.
    if (!/^([a-zA-Z]:)?\/[\w@+=:,.~/-]*$/.test(target)) return false;
    const full = norm(target);
    if (full.split('/').some(part => part === '.' || part === '..')) return false;
    return under(full) && under(real(full));
  }
  const segments = unquote(command).split(/&&|\|\||[;|\n`)]|\$\(/);
  const why = segments.map(segmentReason).find(Boolean);
  if (why) {
    process.stderr.write('sigil-hook: blocked ' + why + ' for read-only agent ' + input.agent +
      '. This agent makes no edits; report the change instead of making it.\n');
    process.exitCode = 2;
  }
  // Blanks quoted text so `grep "a > b"` is not a redirect, but keeps $(...) and `...` inside double
  // quotes. Quoted text that is a plain path (no spaces or shell characters, not a flag) is kept as it
  // is, so a quoted redirect target or operand can still be checked against the scratch folder.
  function unquote(cmd) {
    const PLAIN = /^(?!-)[\w@%+=:,.~/\\-]+$/;
    let out = '';
    for (let i = 0; i < cmd.length; i++) {
      const c = cmd[i];
      if (c === '\\') { out += c + (cmd[i + 1] ?? ''); i++; continue; }
      if (c === "'") {
        const end = cmd.indexOf("'", i + 1);
        const text = cmd.slice(i + 1, end < 0 ? cmd.length : end);
        i = end < 0 ? cmd.length : end;
        out += PLAIN.test(text) ? text : "''";
        continue;
      }
      if (c !== '"') { out += c; continue; }
      const from = i + 1;
      let nested = false;
      for (i++; i < cmd.length && cmd[i] !== '"'; i++) {
        if (cmd[i] === '\\') { i++; continue; }
        const close = cmd[i] === '`' ? '`' : cmd[i] === '$' && cmd[i + 1] === '(' ? ')' : '';
        if (!close) continue;
        nested = true;
        const start = close === '`' ? i + 1 : i + 2;
        const end = cmd.indexOf(close, start);
        out += ' ; ' + cmd.slice(start, end < 0 ? cmd.length : end) + ' ; ';
        i = end < 0 ? cmd.length : end;
      }
      const text = cmd.slice(from, i);
      out += !nested && PLAIN.test(text) ? text : "''";
    }
    return out;
  }
  function segmentReason(seg) {
    const re = /(>>?)(\|?)(&?)\s*([^\s;&|<>()]*)/g;
    for (let m; (m = re.exec(seg)); ) {
      const target = m[4];
      // `2>&1` copies a stream; `>&file` (a word, not a number or `-`) writes a file.
      if (m[3] === '&' && /^(\d+|-)?$/.test(target)) continue;
      if (target === '' || /^\/dev\/(null|stdout|stderr|fd\/\d+)$/.test(target)) continue;
      if (inScratch(target)) continue;
      return 'a redirect into ' + target;
    }
    const t = seg.trim().split(/\s+/).filter(Boolean);
    for (;;) {
      if (t.length && (/^[A-Za-z_][A-Za-z0-9_]*=/.test(t[0]) || ['sudo', 'command', 'nohup', 'time', 'exec', 'builtin'].includes(t[0]))) { t.shift(); continue; }
      if (t[0] !== 'env') break;
      // `env`'s own flags come before the command it starts; `-S` splits a string into a command.
      t.shift();
      while (t.length && t[0].startsWith('-')) {
        const flag = t.shift();
        if (/^(-S|--split-string)/.test(flag)) return '`env ' + flag + '`';
        if (['-u', '--unset', '-C', '--chdir'].includes(flag)) t.shift();
      }
    }
    // Runners (npx, pnpm dlx, uv run, …) start another command: check that one instead.
    for (;;) {
      if (['npx', 'bunx', 'uvx'].includes(t[0])) t.shift();
      else if ((RUNNERS[t[0]] || []).includes(t[1])) t.splice(0, 2);
      else break;
      while (t.length && t[0].startsWith('-')) t.shift();
    }
    if (t.length === 0) return '';
    const cmd = t[0].split('/').pop();
    return writes(cmd, t.slice(1)) ? '`' + t.join(' ') + '`' : '';
  }
  function writes(cmd, args) {
    const has = (...flags) => args.some(a => flags.includes(a));
    const sub = args.find(a => !a.startsWith('-'));
    if (MUTATORS.has(cmd)) return !scratchOnly(cmd, args);
    if (INLINE[cmd] && args.some(a => INLINE[cmd].test(a))) return true;
    if (cmd === 'sed' && args.some(a => /^(-[a-zA-Z]*i|--in-place)/.test(a))) return true;
    if (cmd === 'git') return gitWrites(args);
    if (['npm', 'pnpm', 'yarn', 'bun'].includes(cmd)) return PKG_WRITE.has(sub) || (sub === 'audit' && has('fix'));
    // Python package managers: the subcommand decides (`uv pip install`, `conda env update`), not any
    // word on the line, so `python -m pytest -k "install"` is not an install.
    if (['pip', 'pip3', 'uv', 'poetry', 'pipenv', 'conda'].includes(cmd)) return pyPkgWrites(args);
    if (['python', 'python3'].includes(cmd) && has('-m')) {
      const mod = args[args.indexOf('-m') + 1];
      if (mod === 'ensurepip') return true;
      return ['pip', 'pip3', 'uv', 'poetry', 'pipenv', 'conda'].includes(mod) && pyPkgWrites(args.slice(args.indexOf('-m') + 2));
    }
    if (cmd === 'dotnet') {
      if (sub === 'format') return !has('--verify-no-changes');
      return ['add', 'remove', 'new', 'tool', 'workload', 'nuget'].includes(sub) || (sub === 'sln' && has('add', 'remove'));
    }
    if (cmd === 'ng') return ['add', 'generate', 'g', 'update', 'new', 'deploy'].includes(sub);
    if (cmd === 'ruff' && sub === 'format') return !has('--check', '--diff');
    if (cmd === 'black' || cmd === 'isort') return !has('--check', '--diff', '--check-only');
    if (cmd === 'autopep8' || cmd === 'yapf' || cmd === 'gofmt') return has('-i', '--in-place', '-w');
    if (cmd === 'cargo') return ['add', 'remove', 'install', 'update', 'fix', 'new', 'init', 'publish'].includes(sub) || (sub === 'fmt' && !has('--check'));
    if (cmd === 'go') return ['get', 'install', 'fmt', 'generate', 'mod'].includes(sub);
    if (cmd === 'curl') return has('-o', '-O', '--output', '--remote-name', '--output-dir');
    if (cmd === 'find') return has('-delete', '-exec', '-execdir', '-ok', '-okdir', '-fprint');
    if (cmd === 'xargs') return args.some(a => MUTATORS.has(a.split('/').pop()));
    return args.some(a => a === '--fix' || a === '--write' || a.startsWith('--fix=') || a.startsWith('--write='));
  }
  function pyPkgWrites(args) {
    const subs = args.filter(a => !a.startsWith('-'));
    if (PY_PKG.has(subs[0])) return true;
    return ['pip', 'env', 'tool', 'self'].includes(subs[0]) && PY_PKG.has(subs[1]);
  }
  // Whether a file command writes only inside the scratch folder (SCRATCH_SAFE).
  function scratchOnly(cmd, args) {
    const spec = SCRATCH_SAFE[cmd];
    if (!spec) return false;
    const operands = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a.startsWith('-') && a !== '-') {
        if (spec.value && spec.value.test(a)) { i++; continue; }
        if (!spec.flags.test(a)) return false;
        continue;
      }
      operands.push(a);
    }
    if (spec.mode) operands.shift();
    const written = spec.last ? operands.slice(-1) : operands;
    return written.length > 0 && written.every(inScratch);
  }
  function gitWrites(args) {
    let i = 0;
    while (i < args.length && args[i].startsWith('-')) i += ['-C', '-c', '--git-dir', '--work-tree'].includes(args[i]) ? 2 : 1;
    const sub = args[i];
    const rest = args.slice(i + 1);
    if (GIT_WRITE.has(sub)) return true;
    if (sub === 'stash') return !['list', 'show'].includes(rest[0]);
    if (sub === 'remote') return ['add', 'remove', 'rm', 'rename', 'set-url', 'set-head', 'prune'].includes(rest[0]);
    if (sub === 'notes') return ['add', 'append', 'edit', 'remove', 'copy', 'merge', 'prune'].includes(rest[0]);
    if (sub === 'config') return rest.some(a => /^--(unset|add|replace-all|edit|rename-section|remove-section)/.test(a) || a === '-e') ||
      rest.filter(a => !a.startsWith('-')).length >= 2;
    if (sub === 'branch' || sub === 'tag') {
      if (rest.some(a => a === '-l' || a === '--list')) return false;
      const valued = ['--contains', '--no-contains', '--merged', '--no-merged', '--points-at', '--sort', '--format'];
      return rest.some((a, k) => ['-d', '-D', '-m', '-M', '-c', '-C', '-f', '--delete', '--move', '--copy', '--force'].includes(a) ||
        (!a.startsWith('-') && !valued.includes(rest[k - 1])));
    }
    return false;
  }
platforms: [claude]
tags: [security, safety, review, shared]
# version:       # per-artifact semver (optional; package version is the default)
---

<!-- Describe what this hook does and when it fires. The script: above is executed. -->

Fires before every shell tool call. The hook reads the caller's agent from sigil's hook input.
Only the read-only review agents are checked: names ending in `code-reviewer`,
`security-auditor`, `architecture-reviewer`, `api-compat-reviewer` or `template-reviewer`, with or
without a plugin prefix (`my-plugin:cs-code-reviewer`). These agents carry Bash to run builds,
tests, linters and audits, and they make no edits. For anyone else, including the main session,
the hook lets the call through. When a checked agent runs a write-shaped command, the hook exits
with code 2, which blocks the call, and says on stderr which agent ran what.

The command is split on `&&`, `||`, `;`, `|`, newlines and `$(…)`, and each part is checked, so
`git diff && rm x` is blocked. Quoted text is ignored, so `grep "a > b"` is not a redirect, but a
`$(…)` inside double quotes is still checked, and a quoted plain path (`> "/tmp/claude-1000/x"`) is
read as the path it is.

It sits beside `shared/protect-config`, which guards the Edit and Write tools for everyone. This
hook covers the other way a review agent could change files.

**Allowed for the review agents:** writes into Claude Code's own temp folder, where it tells agents
to put scratch files: `/tmp/claude-<uid>/…`, or `claude` under the OS temp folder
(`%TEMP%\claude\…` on Windows, in any of its spellings). A redirect into it goes through, and so do
`mkdir`, `touch`, `rm`, `rmdir`, `mv`, `tee`, `chmod` and `truncate` when every path they name is
inside it, and `cp` when the path it writes is. Only the flags that keep the write on the named
paths are accepted (`-p`, `-rf`, `-a`, `+x`, …): a target directory (`-t`), a backup suffix or any
flag the hook does not know keeps the command blocked. A path counts as inside only when it is
absolute, written with forward slashes (`/tmp/…`, `C:/…`, `/c/…`), and the shell can't read it
differently from its text: letters, digits and `_@+=:,.~/-` only (so no quotes, backslashes,
variables, globs or braces), no `.` or `..`, no symlink out of
the folder, and not the folder itself. A relative path never counts, since a `cd` anywhere in the
command moves it. `ln` is never allowed.

**Blocked for the review agents:**
- Redirects into a file (`>`, `>>`, `&>`); `/dev/null` and copies such as `2>&1` are allowed
- File commands: `rm`, `mv`, `cp`, `mkdir`, `touch`, `chmod`, `ln`, `tee`, `patch`, `dd`, `rsync`,
  `rimraf`, `wget`, `eval`, and `xargs` or `find -exec` / `-delete` running them
- The same commands started through a runner: `npx`, `pnpm dlx` / `exec`, `npm exec`,
  `yarn dlx`, `bun x`, `uvx`, and `uv` / `poetry` / `pipenv` / `pdm` / `hatch run`
- In-place edits (`sed -i`, `perl -i`) and inline code (`node -e`, `python -c`, `bash -c`,
  `sh -c`), even when the code only reads: the hook cannot see what an inline program writes. A
  script saved in the temp folder and run by path is not inline code.
- git commands that change the repository or the working tree: `commit`, `push`, `add`,
  `checkout`, `restore`, `reset`, `stash`, `clean`, `apply`, `merge`, `rebase`, `pull`, and
  creating or deleting branches and tags. `diff`, `log`, `show`, `status` and `blame` stay allowed.
- Package changes: `npm` / `pnpm` / `yarn` installs, adds and removals, `npm audit fix`,
  `pip install`, `dotnet add` / `new` / `tool`, `ng add` / `generate`, `cargo add` / `install`
- Fixers and formatters that write: `--fix`, `--write`, `ruff format`, `black`, `dotnet format`
  without `--verify-no-changes`. Their check modes stay allowed.

**Not covered — use other controls for these:**
- Commands that write as a side effect of their job: `ng build`, `tsc` without `--noEmit`,
  `dotnet build`, test runners that write caches or snapshots
- Indirection: `npm run <script>`, `make`, shell scripts in the repository, and aliases. The hook
  sees only the command line, not what it starts.
- Obfuscated commands: variables, base64, `printf` piped into a shell, and nested quoting tricks
- Writes through MCP tools, and any agent outside the five review families
- Other providers: only Claude Code tells a hook which agent made the call, so this hook ships for
  Claude Code only
- Input the hook can't parse is let through. If `node` is not on the PATH the agent runs with,
  the hook can't start and the call goes through.

Install it at `project` scope to guard everyone who clones the repository; `local` scope guards
only you.
