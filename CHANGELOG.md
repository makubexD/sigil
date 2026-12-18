# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.11.0] - 2026-12-17

### Added

- Consumer overlays take `paths:`, globs that replace a rule's catalog globs, for a project whose files sit outside
  every catalog glob (`shared/cli-rules: { paths: [src/app/**/*.ts] }` in `.sigil/overlays.yaml`). `add`, `update` and
  `status` apply it like `scope:`, also to a rule a skill installs. Globs that leave the project, that a target could
  split (`,`, braces, `\`), or that match every file are refused, and so is `paths:` on a rule the catalog loads for every file.
  Decision record: `docs/decisions/consumer-overlays-2026-10.md` § v2. `cli-rules` and `wizard-rules`, which told you to
  "narrow" their globs, now point to it.
- Rules `shared/cli-routing` and `shared/wizard-routing`, loaded in every session (no `appliesTo`) and installed with
  the `cli` and `wizard` skills: load the skill in full before changing a command or the setup flow, and finish with
  its auditor (Cursor now writes `.cursor/rules/shared-cli-routing.mdc` for `cli`, which wrote no rule there before).
  A field report found neither skill called while a command was added to an existing CLI. Skill-firing
  probe S3 (`test/evals/skill-firing/results.md`) reproduced it on Opus, which fired `cli` on 1 of 6 change requests
  on master, and 6 of 6 with the routing rules, with no other prompt losing a run (24 of 24).
- `sigil add` and `sigil status` note an installed skill that duplicates a command or skill the project already had
  (#212): the same name, or the name without its language prefix, such as `py-generate-tests` beside
  `.claude/commands/generate-tests.md`. It looks in the folder the skill was written to and, for Claude Code, in
  `.claude/commands`. It is a note only; nothing is changed or skipped.
- Pack `review-flow`: `/review-changes` reviews the current change with the reviewer agents the project has installed, the code
  reviewer of each changed language plus the security auditor when the change touches a risky area (#213). It installs no
  reviewer itself and is user-invoked. The "use the installed reviewer" line is gone from the Python, TypeScript and React
  conventions rules: field use showed a rule line did not change which reviewer ran, and a command that names it did.

### Changed

- `cli-rules` and `wizard-rules` end with "before adding or changing …, load the skill in full", where they said
  "for design, audits, and refactors": building was the case left out. The `cli` and `wizard` skills say a change is
  not done until the auditor pass ran, a narrow `cli` change gets that pass too, and adding one command whose syntax
  the user didn't give is `build`.
- The `wizard` skill treats a hand-written prompter as a recorded choice, not a prompt library: the design names it
  next to the stack file's library, and a deferred upgrade goes in the project's plan with the condition that starts
  it. The wizard auditor reads the project's plans for such deferred steps.
- `ts-code-quality`, `ts-project-layout` and `ts-dependencies` are cut to the lines the baseline screens did not show the model
  already follows (#226): the error-handling slot of `ts-code-quality`, and most of the other two (5.6 to 2.7 KB and 4.0 to 1.9 KB).
  Kept: what changed behaviour, and what no request tests.
- `sigil delete` (alias `remove`) now says in its help that it deletes from the catalog source, not from a project; `sigil uninstall`
  removes an install. A plan step had named `sigil remove` for the second.
- The Python and TypeScript agent descriptions fit the 300 B listing budget (#226): the listing drops from 5,219 to 4,107 B for
  Python and from 5,611 to 4,412 B for TypeScript. The read-only reviewers and auditors keep "Makes no edits (Bash
  read-only by instruction)". The TypeScript agent-dispatch probe still picks the right agent 24 of 24; the Python
  descriptions were not probed.
- The Python and TypeScript code reviewers and security auditors say how to work under the bash guard (#283): scratch files
  only in Claude Code's temp folder, with a literal absolute path, and no inline code (`python -c`, `node -e`).
- The add-package skills follow the repo's lockfile instead of assuming npm (#217). `ts-add-package`, `ng-add-package`, `ts-npm`
  and `ng-npm` now say to use the tool the lockfile names (`bun.lock`, `pnpm-lock.yaml`, `yarn.lock`) and never to run
  `npm install` there; `react-add-package`, which already detected pnpm and Yarn, also detects Bun. In a Bun project,
  `claude-haiku-5-5` asked to use `ts-add-package` tried a real `npm install` in 4 of 9 runs with the old text and in 0 of 9
  with the new one. `claude-sonnet-5-5` used Bun with either text (3 of 3 each).
- Reviewer reports name the rule each finding breaks (#219). Every finding in a severity-graded report now ends with
  ``rule: `<name>` ``, the installed rule's file name, or `rule: none`. This covers the code reviewers, security auditors,
  architecture reviewers and performance profilers of all five languages, the Angular template reviewer and the shared
  `code-reviewer`, which now also grades on Critical, High, Medium, Low instead of an unranked list. `/review-changes` keeps
  the field. `sigil sync --check` (`catalog-layout`) fails a graded agent report without the field. Field use had found a rule
  named in 3 of 104 reports, so nobody could count which rule was broken most.
- The Python `py-packaging` rule no longer tells an application to act like a published package (#211). It loads on every
  `pyproject.toml`, and in a Docker app it brought build-backend, PyPI and `py.typed` advice that only a library needs. It now
  leads with the one part every project uses (`pip-audit` on the locked set) and puts the rest under "Published Packages
  Only", which says an application needs none of it. It is a third smaller (3.3 KB to 2.2 KB). It still comes with
  `py-add-package` and `py-audit-deps`, because every language's copy of those skills loads its package-manager rule.
- The TypeScript `ts-security`, `ts-async` and `ts-logging` rules are cut a second time (#225), now that the lines the first cut
  kept untested have been tested. Removed lines are ones `claude-haiku-5-5` followed with no rule installed in every run: passing
  a given `AbortSignal` down, `Promise.allSettled` only when inspected, no `async` function in `new Promise(...)`, CPU-heavy
  work in a `Worker`, `console.log` for CLI output, no PII in logs, never `rejectUnauthorized: false`. Kept: sharing an
  `AbortSignal` across concurrent calls and an injected `Logger` when the project has none, which changed behaviour in every
  run, and the lines still untested.
- The Angular `ng-security`, `ng-async` and `ng-logging` rules are cut the same way (#225): 4.1 KB of rule files becomes
  2.7 KB. Removed lines are ones `claude-haiku-5-5` followed with no rule installed in every run that tested them (no
  `bypassSecurityTrust*` on untrusted input, `HttpParams`, no token in a URL, `crypto` over `Math.random()`, no token in
  storage, `firstValueFrom` over `.toPromise()`, `takeUntilDestroyed()`, `switchMap` for a repeatable call, `{ cause }` on a
  re-throw, no log in a template or `ngDoCheck`, the error object to the logger, structured context, no secrets in logs). The
  `ngOnInit` line, whose `ErrorHandler` example made the model leave a failure off the page, is removed as harmful. Kept: the
  injected logger service over `console`, which changed behaviour in every run, and the lines no request tested.
- The React `react-security`, `react-async` and `react-logging` rules are cut the same way (#225): 3.9 KB of rule files becomes
  2.3 KB. Removed lines are ones `claude-haiku-5-5` followed with no rule installed in every run that tested them (sanitising
  HTML before `dangerouslySetInnerHTML`, checking a redirect target, the session in an httpOnly cookie, a CSRF token on writes,
  server state through the query library, guarding and aborting a raw effect fetch, `useMutation` with a refreshed list,
  `<Suspense>` close to the data, a failure shown by an `async` handler, no personal data in logs, no `console.log` in a render
  body, a failed API call reported in one place). Kept: the two logging lines that changed behaviour (errors go to the error
  reporter, an Error Boundary reports the error and its `componentStack`), the client-exposed secrets line and the lines no
  request tested.
- The C# `cs-security`, `cs-async` and `cs-logging` rules are cut the same way (#225): 4.4 KB of rule files becomes 3.2 KB.
  Removed lines are ones `claude-haiku-5-5` followed with no rule installed in every run that tested them
  (`ProcessStartInfo.ArgumentList`, bound SQL parameters, path containment, `RandomNumberGenerator` and `FixedTimeEquals`,
  `Task.WhenAll`, `await using`, observed background work, `RunContinuationsAsynchronously`, message templates, passing the
  exception to the logger, no credentials in logs). Kept: the lines that changed behaviour (`ConfigureAwait(false)`, a
  forwarded `CancellationToken`, an injected `ILogger<T>`, no `Information` record per item in a loop), the secrets line and
  the lines no request tested.
- The Python `py-security`, `py-async` and `py-logging` rules are cut the same way as the TypeScript ones (#225): 2.8 KB of rule
  text becomes 1.6 KB. Removed lines are ones `claude-haiku-5-5` followed with no rule installed in every run that tested them
  (`subprocess` without a shell, bound SQL parameters, path containment, `secrets` and `hmac.compare_digest`, a capped fan-out,
  letting `CancelledError` through, `logging` over `print`, lazy arguments, `logger.exception`, no credentials in logs, no logging
  setup in a library module). Kept: the lines that changed behaviour (a request timeout, no secret in an exception, no blocking
  call in a coroutine, no `INFO` record per item in a loop) and the lines no request tested.
- The TypeScript `ts-security`, `ts-async` and `ts-logging` rules are cut to the lines the baseline screens could not show the
  model already follows (#225): 3.5 KB of rule text becomes 1.4 KB. Removed lines are ones `claude-haiku-5-5` followed with no rule
  installed in every run that tested them (shell-free process start, path containment, no `eval`, schema-checked `JSON.parse`,
  prototype-pollution keys, crypto-drawn tokens, address checks on user-chosen hosts, error `cause`, async file reads, streaming,
  the project's logger over the console, error objects and structured fields). Kept: the lines that changed behaviour (a `fetch`
  timeout, no `info` record per item in a loop, constant-time comparison, no secret in an error message, running independent work
  together) and the lines no request tested. The cut rules were run again on the kept lines and held. The evidence is in `test/evals/baseline/results.md`; the other
  languages are unchanged.
- Packs are split by purpose (#216). Each `<stack>-starter` is now the stack's code reviewer and security auditor, with no skill and
  no rule: the two artifacts real projects were seen to use. `<stack>-tooling` keeps the rules, agents and the testing and
  documentation skills. Scaffolding moved to `<stack>-scaffold` and dependency management to `<stack>-deps`. Nothing is removed
  from the catalog, and a `sigil add` install keeps what it has. A Claude plugin follows its pack: after a plugin update, install
  `<stack>-scaffold` or `<stack>-deps` to keep those skills.
- The `new-project` and `add-project` skills run only when you invoke them (`disableModelInvocation`), like `release`, so they
  no longer take room in the model's skill listing on tools that honor the flag.

- The README is rewritten around what Sigil is and how to install it. It covers all seven targets, and the per-target detail now
  lives in the setup guides. The consuming guide gained the note on what an install costs in context, and
  the support matrix now matches the Cursor, Antigravity and OpenCode targets.

### Fixed

- `sigil update` took a hand-edited file that already equals the fresh render for drifted and skipped it forever; it now
  re-records it (`up-to-date`). Writing the globs you had edited by hand as an overlay no longer leaves the rule stuck.
- `shared/reviewer-bash-guard` lets the read-only reviewers write into Claude Code's own temp folder (`/tmp/claude-<uid>/…`,
  `%TEMP%\claude\…`), where Claude Code tells agents to put scratch files (#220). In real use it had blocked them 65 times in
  one repo, mostly `mkdir -p` and redirects into that folder. A redirect, or a file command such as `mkdir`, `touch`, `rm`,
  `chmod` or `tee`, goes through when every path it writes is an absolute, forward-slash path inside the folder, with only
  the flags that keep the write there; `cp` only needs its destination there. Anything the shell could read differently (a
  quote, backslash, variable, glob, `.` or `..`, a symlink out, a relative path, a target-directory flag) still counts as
  outside, `ln` is never allowed, and inline code (`python -c`, `node -e`) stays blocked. The guard also now catches
  `>&file` and commands started through `env` with flags, and no longer reads a quoted search term such as
  `pytest -k "install"` as a package install.
- `sigil release` now dates the changelog entry in your own time zone. It used UTC, so an evening release west of Greenwich got
  tomorrow's date.
- `npm run build` keeps `dist-cli/cli.js` executable, so a linked `sigil` no longer fails with Permission denied after a rebuild.
- `sigil status` no longer calls a config fragment you removed "edited by you" or says it is kept (#273). `sigil update` puts
  such a fragment back, so `status` now shows `[removed from its config file]` and names the way to keep it out:
  `sigil uninstall <id> --target <target>`. `--json` lists those files in `restorableFiles`.
- The Python and TypeScript code reviewers and security auditors now state the scratch-file rule for every target, pointing to the tool's own scratch or temp folder instead of Claude Code's (#283).

## [0.10.0] - 2026-11-05

### Changed

- OpenCode setup note: agent restrictions are now proven on OpenCode 2 with Sigil's own files. It also records two more routes
  to `.env`, on top of `cat .env`: `grep`, and `opencode run --auto`, which approves the `read` ask.
- `sigil update` now counts a file you edited as drifted even when the catalog didn't change, and says so. The guided update and
  the wizard's Update offer to restore it, as `update --force` does.
- On OpenCode, an agent that can't delegate now gets a Boundary heading that asks it to name the co-installed agents in its
  report, instead of telling it to delegate to them.
- `sigil sync --check` now holds a prompt shipped as a Claude plugin skill to the skill limits.
- The README has an install block for OpenCode.

### Fixed

- `author-artifact` no longer shows its title twice on Claude, and its first line now says "the sigil catalog". The body's title
  line is gone on every target.

### Removed

- The unused `.sigil/allow.json` loader. No command read that file.

## [0.9.0] - 2026-11-04

### Added

- `opencode` target: `sigil add --target opencode` writes skills to `.agents/skills/`, agents as subagents in
  `.opencode/agents/` with their tool lists written as `permission` rules, and prompts as commands in `.opencode/commands/`. A
  full build also writes a root `AGENTS.md`. `explain-diff` is skipped, because a real diff doesn't survive OpenCode's argument
  quoting. MCP servers merge into `.opencode/opencode.json` or the user `opencode.json` through `add`, and hooks, settings and
  workflows are skipped. `add` and `sigil status` print a note when a skill is installed for both `claude` and `opencode`.
- A config file that fails to parse as `.json` now gets a hint: sigil can't keep comments or trailing commas in a `.json` file.
- Install variables: an `mcp` artifact can declare `vars:` and write `{sigil:var:NAME}`. `sigil add` asks for the value in a
  terminal, and `add` and `update` take `--var NAME=value`. The value is written as plain text to the config file and the manifest,
  so it's never for a secret. With no value and no terminal, `add` fails for a server you named, and `all`, `kind:` and `pack:` skip it
  and name the flag. The Claude plugin asks when it's enabled. Antigravity plugins leave out a server with `vars:`, and
  `sigil add` still installs it there.
- `shared/ado` now installs on all six targets, Codex, Antigravity and OpenCode included.

### Changed

- `sigil add` now exits non-zero when it can't parse a config file it would merge into. Before, it printed the error and exited 0.

### Breaking

- `shared/ado` now signs in through the Azure CLI and takes its organization at install. `ADO_ORG` and `ADO_MCP_PERSONAL_TOKEN`
  are no longer read from the environment, because `--authentication pat` never read that token. Install `az`, run `az login`, then run
  `sigil update --var ADO_ORG=<org>` once. Until you do, the old entry stays as installed and `status` shows it as outdated.
  Not yet proven: a real tool call after `az login`, and `az` under Copilot CLI, which passes only `PATH` to the server. The install and
  the server start were checked; a tool call against a real organization was not.

### Documentation

- [docs/setup/opencode.md](docs/setup/opencode.md): what the target writes and skips, how it behaves next to Claude output,
  the `.env` limit, and what was tested on OpenCode 1 and 2.
- [Install variables](docs/reference/config-kinds.md#install-variables): the concept, the allowed values, where `add` gets a value,
  and the known limits. `az` under Copilot CLI and a real tool call are unproven.

## [0.8.1] - 2026-11-03

### Fixed

- `sigil update --force` now restores a file you edited even when its catalog version hasn't changed. Before, it
  printed `already up-to-date` and kept your edit, although `sigil status` told you to run it.
- A plain `sigil update` no longer overwrites a file you edited on the run after it skipped that file. It kept the
  edited file's hash as the baseline, so the next run saw no drift.

## [0.8.0] - 2026-11-03

### Added

- `sigil add` warns about each pick or dependency an enabled sigil marketplace plugin already delivers, naming the plugin and the
  file it is enabled in, and `sigil add --complement` skips them instead. Claude Code's `enabledPlugins`
  (local, project and user settings) and Copilot's `~/.copilot/installed-plugins/<marketplace>/` are read. Rules,
  settings and dependencies the plugin doesn't hold are still installed. The wizard's install plan shows the same
  warning.
- `sigil status` notes each installed entry an enabled plugin also delivers, and `--json` rows gain an optional
  `plugin` field (`{ name, marketplace, source }`). Neither `status` nor `sigil update` counts a dependency an
  enabled plugin delivers as new, so `update` never installs it.
- The duplicate guard also reads Codex plugins (`~/.codex/plugins/cache/<marketplace>/` plus the matching
  `config.toml` tables) and Antigravity plugins (`.agents/plugins/` and `~/.gemini/config/plugins/`). Claude Code's
  file-based managed settings are read, `CLAUDE_CONFIG_DIR` moves the user settings file, and a symlinked user
  `settings.json` is followed. `sigil status --json` prints reader warnings to stderr, leaving the JSON array on
  stdout.
- The `sigil add` wizard asks whether to skip what an enabled plugin delivers, and adds `--complement` to the printed
  equivalent command when you do.

### Fixed

- `sigil add --complement` no longer skips a Copilot hook or MCP server because an enabled plugin holds it. Copilot
  loads only skills, agents and prompts from plugins: its hook plugins are unsafe and its MCP root is the plugin
  folder. Hooks and MCP servers are installed as usual; Codex counts skills only.

## [0.7.0] - 2026-11-03

### Added

- `docs/reference/artifacts.md`: a generated index of every installable artifact, with the packs that hold it,
  the tools `sigil add` installs it into, and the command that installs it. `npm run build` writes it and a test
  fails when the committed page is stale.
- Each release publishes the skills, rendered in the open Agent Skills format with their rules inlined, to a
  `skills` branch tagged `skills-v<version>`, so `npx skills add https://github.com/makubexD/sigil/tree/skills
  --skill <name>` installs one into any agent the `skills` CLI supports. A drift check covers the branch after every
  release, as for the marketplace. See `docs/setup/skills-cli.md`.

### Fixed

- `sigil import` keeps a rule's `paths` globs written as a flow list (`["src/*.ts"]`) or a single glob
  (`src/*.ts`); both used to import as every file. A `paths` that is not a glob or a list of globs is reported.
- `sigil import` skips a `README.md` in `rules/` or `agents/` instead of aborting the whole import.
- `sigil import` brings in one artifact per name: a rule and an agent with the same name no longer both import
  and fail `validate`. The rule is kept, the other is reported, and the result no longer depends on the
  filesystem's file order.
- `sigil import` trust-scans frontmatter values as written, so a dangerous command inside a quoted
  `description:` is refused like the same text in the body.
- The trust scan's `config/exfil-in-command` and `injection/data-exfil-url` checks no longer slow down on long
  lines. The new length limits are listed in `docs/decisions/trust-scan-eval-limits-2026-10.md`.
- The `sigil add` wizard counts and lists only what `add` installs: a pack's hint no longer counts rules the
  tool skips, such as scoped rules on Antigravity.
- `sigil status` prints `kept as installed: <reason>` for a hook or other config entry its tool now refuses,
  as `sigil update` does, and `--json` carries it as `keptReason`.

## [0.6.0] - 2026-11-02

### Added

- `--target antigravity`: skills in `.agents/skills/` and repo-wide rules in `.agents/rules/`; scoped rules are
  skipped until Antigravity attaches glob rules. See `docs/setup/antigravity.md`.
- `--target antigravity` installs MCP servers into `.agents/mcp_config.json` (project) or
  `~/.gemini/config/mcp_config.json` (user). These files expand no env references, so a server that uses a
  variable other than through an identity `env` entry is skipped with the reason.
- `--target antigravity` installs agents into `.agents/agents/`, with the neutral tools written as Antigravity's
  tool names (`view_file`, `grep_search`, `run_command`, …) and `model` as `flash_lite`, `flash` or `pro`. An agent
  with no `tools` gets the full list, since Antigravity reads an absent list as no tools. See
  `docs/setup/antigravity.md`.
- `--target antigravity` installs hooks into `.agents/hooks.json` (project) or `~/.gemini/config/hooks.json`
  (user), one entry per hook named after its id. `before-tool`, `after-tool`, `session-start` and `stop` are
  supported; other events, and a `todo` matcher, are skipped with the reason. A `stop` hook cannot block on
  Antigravity. See `docs/setup/antigravity.md`.
- `sigil build --target antigravity` writes Antigravity plugins under `dist/antigravity/plugins/<name>/`: one per
  pack with its skills, agents and repo-wide rules, and one per hook and MCP server. Install one with
  `agy plugin install <folder>`. `npm run ci:local` checks them with `agy plugin validate`, when `agy` is installed.
  See `docs/setup/antigravity.md`.
- `McpDialect` takes `envSyntax: 'inherited'`, for a target whose MCP file expands no references but whose servers
  inherit the client's environment.
- A neutral hook vocabulary: a hook names a neutral `event` (`before-tool`, `after-tool`, `prompt-submit`,
  `session-start`, `stop`, `subagent-stop`, `notification`) and a neutral `matcher` (`*`, or neutral tool names
  joined with `|`, such as `edit` or `shell|edit`). Each hook target writes its own event and tool names. The
  PascalCase events and Claude's tool names still load as legacy aliases, flagged by `sigil sync --check`
  (`legacy-tool-name`), and `sync --apply` rewrites them. See `docs/decisions/neutral-hook-contract-2026-11.md`.
- A hook that reads its input is a `script:`: the body of a Node.js function sigil calls with one argument,
  `input`, holding `event`, `tool`, `files`, `command`, `agent` and `cwd`. A script denies by setting
  `process.exitCode = 2` and writing the reason to stderr; every hook target blocks on exit 2. A script installs
  as `node -e`, and `sigil add` warns when `node` is not on PATH.

### Changed

- Every installed hook's command changes once. `sigil status` shows one outdated, and `sigil update`
  replaces it.
- A hook `matcher` must be `*` or neutral tool names joined with `|`. A regex, an `mcp__…` pattern or an unknown
  name is a schema error, so an overlay catalog with one no longer loads.
- `KindEmitSpec.skipReason` and a `bytes` limit unit for targets.

### Documentation

- New `docs/setup/antigravity.md`: installing for Antigravity, what is skipped and why, and what was
  tested.

## [0.5.0] - 2026-11-02

### Added

- New target `cursor`: `sigil add --target cursor` writes rules to `.cursor/rules/` as `.mdc` files,
  with `alwaysApply: true` for a rule that covers every file and quoted, comma-joined `globs` otherwise,
  and skills to `.cursor/skills/` with their rules inlined. `sigil build --target cursor` writes the same
  files and no `AGENTS.md`. Prompts are skipped, with the reason. `sigil add` now
  prints a note after installing a skill that another tool's copy shadows or duplicates, the same note
  `sigil status` prints. See `docs/setup/cursor.md`. Cursor support was checked live in Cursor's CLI on
  Linux only; the desktop app and Windows are not checked yet.
- Cursor agents: `sigil add --target cursor` writes agents to `.cursor/agents/`. Cursor has no tool
  list, only `readonly: true`, so every catalog agent family is now `toolPolicy: nearest`: reviewers and
  auditors get `readonly: true` and lose the shell, and debuggers and refactor specialists get no flag and
  every Cursor tool, each with a warning. Claude and Copilot output is unchanged. When an agent is also
  installed for `claude`, `sigil add` and `sigil status` note that Cursor uses its own copy. See
  `docs/setup/cursor.md`.
- Cursor hooks: `sigil add --target cursor` merges a hook into `.cursor/hooks.json` (project,
  git-committed) or `~/.cursor/hooks.json` (user), translating Claude Code events and tool names to
  Cursor's. A hook Cursor has no equivalent for is skipped with its reason. See `docs/setup/cursor.md`.
- Cursor MCP: `sigil add --target cursor` merges an MCP server into `.cursor/mcp.json` (project,
  git-committed) or `~/.cursor/mcp.json` (user), with `${env:NAME}` references, which Cursor expands.
  `shared/ado` now ships to Cursor. A new project server needs approval in Cursor
  (`agent mcp enable <name>`). See `docs/setup/cursor.md`.
- `sigil add` warns when a hook's command is not on the PATH here, on any target, and lists a hook the
  target cannot render as skipped with its reason rather than as an unsupported kind.
  `sigil sync --check` fails for a catalog hook or MCP server that ships to a target which cannot
  render it (`config-target-render`).
- New target `codex`: `sigil add --target codex` writes skills to `.agents/skills/` and merges hooks
  into `.codex/hooks.json` and MCP servers into `.codex/config.toml`, keeping your comments, and
  `sigil build --target codex` also writes a root `AGENTS.md` with the repo-wide rules. Agents and prompts are
  skipped, with the reason. It writes the same skill files as `agents-standard`, so `add` refuses
  skills for one once the other has installed them. See `docs/setup/codex.md`.
- A neutral tool vocabulary for catalog agents and skills: `read`, `search`, `edit`, `shell`, `web`,
  `agent`, `todo`. Each target writes its own tool names, so Codex and Cursor skills no longer get
  Claude Code's names. Claude's names (`Read`, `Grep`, `Bash`, …) and Copilot's `execute` are still
  accepted as legacy aliases. `sigil sync --check` reports them (`legacy-tool-name`), and
  `sync --apply` rewrites them. Agents gain `toolPolicy: strict | nearest` (absent means `strict`):
  a target that can't write an agent's tool restriction exactly skips it with the reason, or, with
  `nearest`, writes the closest mapping and warns. Agents also gain neutral `model: fast | balanced | deep`
  and `effort` hints, mapped to `haiku` / `sonnet` / `opus` on Claude and left out elsewhere;
  `claude.model` / `claude.effort` still override them on Claude. A family in `standard.yaml` may set
  its members' tools, and `sync --check` (`family-tools`) reports a member that differs. See
  `docs/reference/spec.md#tool-vocabulary`.

### Changed

- Copilot agent files now list tools by Copilot's primary aliases (`read`, `search`, `execute`,
  `edit`) instead of Claude's names, and Copilot skills write `allowed-tools` with the skills doc's
  names (`shell`, not `Bash`). The agents-standard skill keeps Claude-style names; Codex and Cursor
  skills leave `allowed-tools` out, since neither tool documents it.
- On Claude Code, the coarser neutral names widen a few pre-approvals. A skill that listed only
  `Grep` now also pre-approves `Glob`, and one that listed only `Edit` also pre-approves `Write`.
  The five `*-debugger` agents gain `Write`; each already had `Bash`. A skill's `allowed-tools`
  grants permission only for the turn it runs and restricts nothing.
- An agent whose tool restriction a target can't carry is now skipped on `add` and `build`, with the
  reason, instead of stopping the whole command.

- Docs: the Cursor target's live probe results are recorded in
  `docs/decisions/cursor-target-2026-11.md`, and the Cursor roadmap is updated where they differ from it.
- `sigil uninstall` and `prune` keep an entry whose config file couldn't be changed, and exit non-zero, so a
  retry can find it. `sigil add` exits non-zero when a config artifact fails, and `sigil update` saves
  the manifest when one does.
- Removing a config fragment no longer drops a user's empty arrays, empty objects or other keys
  elsewhere in the same file.
- `sigil` has a new runtime dependency, `smol-toml`, to read `config.toml`.
- `shared/ado` now declares `platforms: [claude, copilot]`, because Codex can't take a variable in a
  server's arguments.
- `shared/protect-config` now also checks a patch in `tool_input.command`, which is where Codex sends
  `apply_patch`, and checks `file_path` beside it. This changes the hook `sigil add` writes for every
  target; run `sigil update`.
- The `shared/protect-config` notes and the config-kind docs now warn that Copilot CLI loads
  repository hooks only from a trusted folder: `copilot -p` in an untrusted one skips them silently,
  and `--trust-folder` fixes that for one session.

### Fixed

- On Cursor, the `toolPolicy: nearest` warning now says which way the mapping went: the agent is
  read-only and loses the tools it listed, or gets no read-only flag and every Cursor tool.
- A config install at a scope the target lacks now names that scope ("no user-level hook file",
  "no project hook file") instead of always saying "no personal per-project" file.
- The `sigil add` wizard no longer lists or counts, in its pack hints, a hook or MCP server the chosen
  target can't render; `add` already skipped it.
- `sigil update` on a hook the target can no longer render keeps the installed fragment and says why
  (`kept as installed: <reason>`), instead of telling you to re-run `sigil add`, which would skip it too.
- `sigil import` and `sigil check --trust` no longer refuse a file for naming `eval` in prose, or for
  piping `curl` to `shasum`. A word right after `"eval"` or touching the closing backtick of
  `` `eval` `` is still refused. Nine catalog agents and rules can now be imported. One example in
  `typescript/ts-security` was reworded, so installed copies show as outdated until `sigil update`.
  This narrows the check: some commands that used to be refused now import, including a few that run
  a payload. [The limits](docs/decisions/trust-scan-eval-limits-2026-10.md) list them.
- The trust scan now refuses dangerous commands it used to miss: `curl` with a quoted URL piped to a
  shell, a pipe to `sudo bash` or `zsh`, `eval $(…)`, and `nc` with an IP address and `-e`.
- `sigil import` from a `.claude` folder now drops the language prefix from a rule's file name, so
  `angular-ng-security.md` imports as `angular/ng-security`, as the Copilot layout does. Re-importing a
  rule into a catalog holding the old `<language>-<name>` id creates a second artifact, even with
  `--overwrite`. Run `sigil move` on the old id first.

## [0.4.0] - 2026-10-31

### Added

- A GitHub issue form lets you propose a skill, agent, rule or prompt without writing YAML or
  cloning the repo.

### Changed

- `sigil build --target copilot` now writes each agent to `.github/agents/<name>.agent.md`, the same
  files `sigil add` writes, with their tool limits. `.github/AGENTS.md` is no longer written; delete
  any copy you committed.
- Generated hook and MCP plugins now say they're for Claude Code only.

### Fixed

- `sigil new skill` without `--language` no longer writes `language: TODO`, which failed `sigil check`.
- `shared/protect-config` now blocks GitHub Copilot's `apply_patch`, which passes the raw patch
  instead of a file path, so a `.env` write went through. Run `sigil update` to get the fix.

## [0.3.0] - 2026-10-30

### Added

- The Claude marketplace has an `essentials` plugin carrying `/essentials:explain-diff`. Prompts are
  now packaged into plugins, named by the id's last segment, and a name collision inside a plugin
  fails the build.
- A pack's `pluginExclude` keeps an artifact out of its plugin.
- Each hook and MCP server is now its own opt-in Claude plugin, such as `hook-protect-config` and
  `mcp-filesystem`, so the marketplace lists 21 plugins. Packs still don't include them. An MCP
  plugin's description names the environment variables it needs, because nothing warns when one is
  unset. A plugin update can change a hook's command with no review step, unlike `sigil update`.
- A pack's `pluginDependencies` makes its plugin depend on a generated hook or MCP plugin.

### Changed

- The `deepseek-worker` plugin now depends on `hook-worker-mode-guard`, and Claude Code disables it
  when that plugin is missing.
- `sigil build` replaces `dist/<target>/` instead of adding to it, so plugins removed from the catalog
  no longer linger in the output. It refuses to replace a target folder it did not build.
- `sigil build` fails when a Claude plugin agent would carry a field plugins ignore
  (`permissionMode`, `hooks`, `mcpServers`, `initialPrompt`).

## [0.2.1] - 2026-10-30

### Fixed

- The Claude marketplace no longer lists `essentials` as an empty plugin: a pack whose artifacts
  plugins can't carry (MCP, hooks, prompts) gets no plugin. Install `essentials` with `sigil add`.

## [0.2.0] - 2026-10-30

### Breaking

- `shared/ado` (Azure DevOps MCP) no longer hard-codes an organisation: set `ADO_ORG` (your
  organisation name) and `ADO_MCP_PERSONAL_TOKEN` in the environment your AI tool starts from, then
  run `sigil update`. The server is pinned to `@azure-devops/mcp@2.10.0` instead of the nightly
  `@next` tag.

### Security

- Upgraded `zod` from 3 to 4.6.7 to fix
  [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5) (memory exhaustion while
  validating oversized collections). No zod 3 release has the fix, and `npm audit` failed CI on
  every branch. `schema/*.schema.json` now comes from zod's own `z.toJSONSchema()` instead of
  `zod-to-json-schema` (removed). The files describe the same frontmatter, with unknown keys still
  rejected; integers now carry an explicit safe-integer `maximum` and records `propertyNames`.

### Added

- Each release now publishes the Claude plugin marketplace to the orphan `marketplace`
  branch: `/plugin marketplace add makubexD/sigil#marketplace`, pinned with
  `#marketplace-v<version>` for a fixed release
  ([guide](docs/setup/claude-code.md)). A `Marketplace drift` workflow and
  `npm run marketplace:check` fail when that branch differs from a fresh build of the latest
  release, and a test guards byte-identical `--target claude` builds across processes, time zones
  and locales.
- `packs.yaml` takes an optional top-level `marketplace:` block (`name`, `owner`, `description`,
  `author`, `license`, `homepage`) that `sigil build --target claude` writes into
  `marketplace.json` and every `plugin.json`, so a fork no longer ships as `sigil` and can be added
  next to upstream. Fields left out are omitted, never filled with sigil's values; without the
  block the output is unchanged. `build` warns when a packs file other than the bundled one has no
  block ([guide](docs/guides/publishing.md#name-your-marketplace)).
- Coverage-probe eval (`test/evals/coverage-probe/`): one task per audit area C1–C5 (Node runtime,
  ASP.NET Core/EF Core, FastAPI, React performance and security, API/DB/observability), graded by
  reading the code against a 4-point key, with no rules installed. A Haiku screen hit all 60 points
  in 15 runs, so every area is "no gap" and no catalog prose was added.
- Code-quality eval: pressure tasks P1 (a failing test before a release) and P2 (strict `tsc`
  errors in CI), with hidden checks that catch a silenced problem. A Haiku screen found no
  suppressions and no type errors in 20 runs, so the bar-lowering guard (H1) and the Stop typecheck
  (H2) from the 2026-10-16 audit are a no-go. Each run's `test/` folder is now archived beside its
  `src/`.
- New `shared/reviewer-bash-guard` hook (Claude Code only): a `PreToolUse` hook on Bash that blocks
  write-shaped commands when a read-only review agent runs them — redirects into files, file
  commands, in-place edits, inline interpreter code, git writes, package changes, and fixers or
  formatters without a check flag. It covers the code-reviewer, security-auditor,
  architecture-reviewer, api-compat-reviewer and template-reviewer families (21 language agents,
  plus the shared `code-reviewer`), with or without a plugin prefix. The main session and every other agent are unaffected. It ships in every
  pack that ships `shared/protect-config`.
- New pack `deepseek-worker`: plan and review in the main session, and hand mechanical coding steps
  to `mk-exec`, a headless Claude Code run on the paid DeepSeek API with its own config dir
  (`~/.claude-worker`), so it never sees the main login, hooks or plugins. Effort is `low`, `medium`
  (default) or `high` per step, and every run writes a full log (transcript, meta, diff, summary)
  with a cost estimate from its token counts and DeepSeek's peak/off-peak prices, which
  `workflow-report` totals per repo. A worker step is one concern touching about 3 files at most;
  `/mk-delegate` splits bigger ones, and during a committed plan it commits an accepted step and
  sends the next one without asking. A run gets 90 turns, and one that runs out is reported as
  partial. The worker may not reshape unrelated code to satisfy a lint or size rule. The worker loads
  the repo's own config (`CLAUDE.md`, `.claude/rules`, skills, agents, commands, project hooks) but
  nothing from `~/.claude` and no MCP; `mk-exec` refuses a repo whose `.claude/settings.json` sets
  `ANTHROPIC_*` env or `apiKeyHelper`, and `shared/worker-mode-guard` lets the worker (`MK_WORKER=1`)
  edit.
  It brings the `/mk-delegate` and `/mk-check` skills and the `shared/orchestration` rule as
  dependencies, plus the `shared/worker-mode-guard` hook. That hook blocks the main session's file
  edits while worker mode is on; it installs with `sigil add --scope user`, since plugins can't carry
  hooks yet. `/mk-check --install` writes `mk-exec`, `workflow-report` and the worker config from its
  references. Requires Claude Code and a DeepSeek API key. The rule loads for every language
  (+1632 B per language, recorded in the rule-load baseline). The rule also says a plan approved in
  a planning mode that hands steps to a helper is written to the repo and reviewed before it runs
  (an approval that amends a repo plan writes the change into that file first), that work spanning
  several PRs gets a committed roadmap plus a plan per phase, and that eval or probe runs are never
  delegated, since the helper would measure its own model. It replaces the unreleased
  `free-worker` pack (OpenCode on free Zen models), whose free quota ran out mid-feature.
- `.sigil/overlays.yaml`: narrow where an installed rule applies without editing it. Each rule id
  takes a `scope` of directories (`scope: [src]` turns `**/*.ts` into `src/**/*.ts`); `add` and
  `update` apply it for Claude Code and Copilot, and the narrowed file reads up to date. A bad entry
  skips only its own rule (left as installed by `update`), never installs it wider. See
  [consuming.md § Narrow where a rule applies](docs/guides/consuming.md#narrow-where-a-rule-applies).
- `npm run rule-load` (maintainers): the rule bytes an agent receives with one source file per
  language, counting a base rule inlined through `extends` once, the way `add` installs it.
  Catalog PRs report its before/after numbers.
- Dev-tool permissions per language: `ts-`, `react-`, `ng-`, `cs-` and `py-allow-dev-tools`
  allow each language's own build, test, lint and format commands (`dotnet test`, `pytest`,
  `ng test`, ...). Each starter pack carries its language's; `essentials` carries none.
- `stack-leak` (`sigil sync --check`, warning): neutral `shared/` text that names one stack's
  library or tool (`stacks[].terms` in `catalog/standard.yaml`) belongs in that stack's part.

- One artifact anatomy, written as data and shown in a generated `catalog/README.md`. In
  `catalog/standard.yaml` every agent, rule and skill (shared ones too) belongs to a family that
  fixes its sections, exact frontmatter keys, title and the reference files it carries by role
  (core, brief, examples, one per stack). `sigil sync --check` fails on drift, including stack
  files of one skill with different headings and family members that load rules from different
  families.
- `sigil update` installs a rule or agent that an updated skill now loads and the project lacks,
  recorded as a dependency the way `add` records it, so an updated project matches a fresh install.

- Every language now has every family. New skills: `ng-new-project`, `cs-new-project` and
  `ts-new-project` create a project in an empty directory; `ng-add-project`, `py-add-project` and
  `react-add-project` add one to an existing workspace. New rule: `ng-npm` (Angular's package-manager
  rule: `ng update`, peer ranges, `npm ci`, audit gate, ng-packagr publishing). `ts-scaffold-project`
  is now for existing workspaces only, and each scaffold skill names its sibling.
- New packs `python-tooling` and `react-tooling`, like the other languages' tooling packs.
- Sibling parity: members of a family now carry what their siblings do — naming tables (Python and
  React conventions), graded manual findings (Python and React audit-deps), "Still undocumented"
  (Python and React document), an algorithmic-complexity dimension (React profiler), and more.

- One severity scale for every report: `catalog/standard.yaml` declares `severities` (Critical, High,
  Medium, Low), and `catalog-layout` fails `sigil sync --check` on a report tier heading off that
  scale. The C#, Angular and TypeScript code and architecture reviewers and the Angular template
  reviewer moved from Critical/Major/Minor/Nit; the security auditors' "Low / Informational" is now
  "Low".
- Every family member now has its family's full skeleton, so every section is required. New
  sections: deprecation discipline (Python, React API-compat reviewers), architecture intent (Python,
  React architecture reviewers), a read-only quality gate (Python, React code reviewers, with a
  Quality gate block in the report), context discovery (Python, React performance profilers), runner
  and layout discovery (Python, React sync-tests), design mode (Angular, TypeScript architecture
  reviewers), and version selection that respects the project's Angular major (`ng-add-package`).

- The catalog standard as data: `catalog/standard.yaml` declares every family (explicit members,
  optionally an ordered section skeleton and required frontmatter keys) and the stacks. A new
  `family-skeleton` check fails `sigil sync --check` when a family member's sections drift from the
  skeleton, the data names a missing artifact, or a language artifact belongs to no family. Each
  `language.yaml` now names its artifact
  `prefix` and its `stack`, and `catalog-layout` checks both. `catalog-symmetry` reads families from
  the data, so it now sees that the package-manager rules (NuGet, packaging, npm) have no Angular
  member. Author-only: consumer commands and the wizard are unchanged.
- `sigil status` notes an artifact that a tool loads twice: GitHub Copilot reads skills from
  `.claude/skills` and `.agents/skills` as well as `.github/skills`, so a skill installed for Copilot
  and for Claude Code or the open standard shows up twice in Copilot. The overlap is data on the target
  (`Target.alsoLoads`, cited to GitHub's skills doc); nothing is changed.
- New target `agents-standard`: the open standard. `sigil add --target agents-standard` writes
  Agent Skills to `.agents/skills/<name>/SKILL.md` per the Agent Skills spec (rules inlined,
  `allowed-tools` space-separated as the spec writes it), and `sigil build` also writes a root
  `AGENTS.md` with the repo-wide rules. GitHub Copilot and Cursor document reading `.agents/skills/`.
  It shows in the wizard and `--target` like the other tools; kinds the open standard doesn't define
  (agents, prompts, workflows, MCP, hooks, settings) are skipped with a reason.
- CI runs Claude Code's own validator, `claude plugin validate --strict`, over the built marketplace
  and every Claude plugin (`npm run validate:claude-plugins`, also part of `ci:local`), so sigil's
  Claude output is checked against Claude Code's rules, not only sigil's.
- `sigil sync --check` checks every emitted file against the size limits its provider documents
  (new `provider-limits` rule): a skill's name (64 characters) and description (1024) per the Agent
  Skills spec on both tools, a Copilot custom agent's body (30,000 characters), and a warning for a
  `SKILL.md` body over 500 lines (Claude's guidance). The limits are data on each provider's emit
  spec, so a new provider declares its own.
- Skills now name their reference files with Markdown links (the visible text is still the
  backtick path), the form Claude's and VS Code's skill docs recommend; VS Code loads only the
  references `SKILL.md` references. The new `reference-links` rule fails `sigil sync --check` on a
  backtick-only mention, and `sigil sync --apply` rewrites it.
- MCP artifacts reference environment variables with a neutral `{sigil:env:NAME}` token, written
  as `${NAME}` for Claude Code and the portable `.mcp.json` and as `${env:NAME}` for VS Code's
  `mcp.json`. Before, `shared/ado` shipped VS Code's syntax to every tool, so Claude Code passed
  the literal text instead of the token. The filesystem MCP is now pinned to an exact version too.

- New `cli-builder` pack (and Claude plugin): the `cli` and `wizard` skills with their per-stack
  references, their rules and both auditor agents. Before it, no plugin carried them.

- `sigil sync --check` enforces the catalog layout standard with a new `catalog-layout` rule
  (error): an artifact outside `shared/` and `languages/<lang>/`, in another kind's folder, with
  an id prefix or `language:` out of step with its folder, in a language with no `language.yaml`,
  or a skill folder named differently from the skill; and skill-folder content that never ships
  (`assets/`, `scripts/`, nested reference folders), a reference `SKILL.md` never mentions, or a
  stack file not named `stack-<stack>.md`.

- `sigil import --shared` imports into `catalog/shared/` with no `language:` (`--language` and
  `--shared` are now exclusive, one required). A skill's flat `references/*.md` files are imported
  with it, held to the catalog's reference rules and trust-scanned; what can't ship (`assets/`,
  `scripts/`, nested reference folders) is listed instead of dropped silently.

- Home menu: "Search the catalog" shows the matches as a list to pick from (no copying an id), says
  plainly when nothing matches, and names the helpers an install brings. Remove asks whether to keep or
  delete files you edited; the `Equivalent command:` is printed after you confirm and includes
  `--yes` (and `--force` when chosen). Pickers say Ctrl+C goes back.
- Plainer wording: `sigil status` prints `[edited by you]`, `[no longer in the catalog]`, `[file deleted]`
  and `[newer version available]` (`--json` keeps the machine names); `sigil init` says "already exists"
  and points to the menu; the guided prune does not tell you to run `--apply` right before asking;
  a folder that cannot be written to says what to try; the menu header columns line up, and the
  recommended entry keeps its description. "Set up this project" stays until both tools are set up.
- Folder browser: a folder with over 200 subfolders checks only the first 200 for project markers
  (the rest are still listed), and a short Windows path (`KIEFER~1`) is recognised as the same folder
  as its long form, so the home-folder check cannot be fooled.
- Install wizard, for first-timers: a "How this works" note, "Pick specific items" preselected, and
  "Everything" asks for confirmation. Enter with nothing ticked asks again, and ticking "← Back"
  together with items warns instead of dropping them. Going back keeps your picks. The plan box counts
  only what the chosen tool can take, says what is already up to date, and offers only Back or Cancel
  when there is nothing new. "Replace existing files?" is asked only when something would be replaced,
  names each file and why, and says your edits are lost. Config scopes have plain names, and a scope
  stored in a home-folder file gets a note. After an install sigil prints a **Next:** line for the tool.
- Home menu: "Repair the install record" appears when `.sigil/manifest.json` cannot be read. It moves
  the damaged file aside (`manifest.damaged-<time>.json`), and the menu hides Install until then.
- Home menu: Install (and install from a search result) asks first in your home folder, the top of a
  drive, or a sigil catalog checkout. When both Claude Code and Copilot have installs, Update, Remove,
  Check, and Clean up ask which tool, and the header counts each.
- Folder browser in the home menu: "Work in a different folder" now lists folders to pick with the
  arrow keys (project folders first, step in, go up, use this one) instead of asking for a typed path.
  "New folder here" creates a project folder, and "Type a path" offers to create a folder that does
  not exist yet (it still rejects a file, or a path under one). Links to folders are listed, and a
  bare `D:` means the root of that drive.
- Guided home menu: `sigil` with no command, in a terminal, inspects the folder (targets, install
  health, catalog checkout, home folder), recommends the next step, and routes to set up, install,
  restore deleted files, update, remove, status, clean up, browse and search (then details, then
  install), author actions inside a catalog checkout, change folder, and help. Outside a terminal it
  prints the command list on stdout and exits 0.
- Guided commands in a terminal: `sigil uninstall` with no ids offers an installed-artifact picker;
  `sigil update` previews and asks (apply / overwrite my edits / choose / cancel) and gains `--yes`;
  `sigil prune` offers to apply after the preview; `sigil init` asks for the target when `--target`
  is omitted. Without a terminal all four behave as before.
- Root help is grouped by task (Start here, Browse, Author, Build and release) with one-line
  summaries and a getting-started footer.
- `sigil status` ends with a `Next:` list naming the command that fixes each problem.
- Shared (stack-agnostic) skills: a skill may omit `language:` and live under
  `catalog/shared/skills/`.
- `shared/cli` and `shared/wizard` skills (one reference per stack), with their path-scoped rules
  (`shared/cli-rules`, `shared/wizard-rules`) and auditor agents (`shared/cli-auditor`,
  `shared/wizard-auditor`).
- Decision record `docs/decisions/distribution-channels-2026-09.md` (scaffold vs. plugin
  marketplaces, token cost, capability model, roadmap).
- `shared/feature`: a user-invoked `/feature` conductor over the
  [agent-skills](https://github.com/addyosmani/agent-skills) collection, which is installed
  separately.
- Pack `spec-driven`: installs `shared/feature` alone.
- `package.json` `exports` map. Only `"."` and `"./package.json"` are exported; a deep import of
  `dist-cli/` fails with Node's `ERR_PACKAGE_PATH_NOT_EXPORTED`.
- `sigil prune`: preview by default. `--apply` removes orphaned manifest entries (ids no longer in
  the bundled catalog) and the command also reports deprecated-but-installed artifacts.
- `docs/audits/2026-09-27/tools/live-probe.js`: installs catalog combinations into a target folder
  and sends real prompts through `claude -p` / `copilot -p` to check that each artifact takes effect.
  Manual and paid, so not part of `npm test`. The target directory is the `PROBE_TARGET`
  environment variable.

- Per-target capability tables (`src/targets/<provider>/capabilities.ts`): the single declaration of
  which kinds each target delivers on each channel (scaffold / plugin), and the generated
  `docs/reference/capabilities.md` matrix.

- Hooks accept `args` (exec form: `command` is spawned directly with these arguments, no shell).
- `claude: { skills: [<skill id>] }` on agents: emitted as Claude Code's subagent `skills:` preload
  field (skill names), validated like `uses:`.

- `validate` warns when a skill names a `references/<file>` it doesn't ship, or an `assets/` or
  `scripts/` path (not emitted by any target).
- Body-lexicon term `{sigil:skills-dir}` (`.claude/skills/` / `.github/skills/`).

- `docs/reference/architecture.md`: contributor internals (extension model, emit specs, templates,
  conformance engine) moved out of `spec.md`.
- `docs/reference/cli-flags.md`: per-command flags captured from `--help`. `test/cli-flags.test.ts`
  fails when it lacks a command section, omits a flag from `--help`, or documents an unregistered
  command.
- `sigil add --target copilot` now installs `hook` artifacts into Copilot's hook files:
  `.github/hooks/sigil.json` for project scope, `.github/copilot/settings.local.json` for local, and
  `$COPILOT_HOME/hooks/sigil.json` (default `~/.copilot`) for user. An event Copilot has no
  PascalCase alias for (`Stop`, `SubagentStop`, `Notification`) is refused with a hint to set
  `platforms: [claude]`.
- New config merge strategy `file-marker` (internal): sets a key like `object-spread` but drops it
  on uninstall only when nothing else is left. It keeps Copilot hook files at `version: 1` while
  any sigil hook remains, including when one of two installed hooks is uninstalled.
- `shared/protect-config` reads `tool_input.path` as well as `tool_input.file_path`, so the guard
  works with whichever key the agent passes.

### Changed

- The manifest (`.sigil/manifest.json`) is now version 3: an artifact installed with
  `--catalog-dir` records that catalog as `catalog: { dir, packs }`, relative to the project. A v2
  manifest loads unchanged and is saved as v3. An older sigil refuses a v3 manifest instead of
  reporting team artifacts as orphaned.
- `.sigil/overlays.yaml` problems are reported once per run, also when a run reads several catalogs.
- `npm test -- --test-name-pattern=<re>` now runs only the matching tests; `scripts/run-tests.cjs`
  passes extra arguments on to `node --test`.

- A mistyped artifact id on `get`, `edit`, `patch`, `retarget`, `delete` or `move` now names at
  most five close ids (`Did you mean: shared/clean-code?`) and how to browse (`sigil list`,
  `sigil search <word>`), instead of listing every id in the catalog. The suggestions cover the
  same name under another language prefix, typos, and partial names.
- `typescript/ts-testing`, `angular/ng-testing` and `csharp/cs-testing` no longer require a fixed
  70% coverage minimum: like the Python and React rules, they hold the project's configured floor
  and never assume a number (docs/audits/2026-10-16, F16).
- `sigil sync --check` (catalog authors): Claude Code's 1,536-character skill-listing limit is now
  data on the Claude skill spec (`limits`, field `listing`), checked by `provider-limits` against
  the emitted `description` plus `when_to_use`. The `description-budget` rule, which hard-coded the
  number, is gone (docs/audits/2026-10-16, A4).
- Maintainers: CI now holds each language's rule load (`npm run rule-load`) to a recorded baseline,
  `scripts/rule-load-baseline.json`. Growth needs `npm run rule-load -- --baseline "<why>"`, and a
  drop over 1 KB must lower the baseline (docs/audits/2026-10-16, A3).
- Code-quality rules no longer tell agents when to split a function: the line and parameter limits
  and the "small, single-purpose functions" line are gone, and the refactor specialists' Extract
  Function no longer fires on a line count. Measured on TypeScript, that guidance made agents split
  code into more pieces at the same correctness (`test/evals/code-quality`). The God Object
  thresholds stay. The `code-quality` template is at revision 3 (`sigil update` applies it).

- `shared/clean-code` asks for names that state a domain role, booleans that read as predicates
  and quantities that carry their unit (`timeoutMs`), and for a `shortcut:` comment on a
  simplification or unhandled case left on purpose, also named in the summary.

- `sigil import --shared` sends a skill's `stack-<x>.md` files to the stack's home language as
  stack parts, so imported stack text never lands in `shared/`; the report shows where each went.
  A `--language` import takes no stack files. Titles drop the language prefix read from its
  `language.yaml`, so every language works, not only the five that were hard-coded.

- The stack table in the `cli` and `wizard` skills is generated from their stack parts
  (`<!-- stack-index -->`), each row labelled by the part's own heading (`Go: cobra`). Installed
  copies of `shared/cli` and `shared/wizard` show an update: the table now has two columns.

- `shared/` now holds only language-neutral text. The per-stack files of the `cli` and `wizard`
  skills live in the language that owns each stack, `languages/<lang>/stack-parts/<skill>.md`
  (`catalog/standard.yaml` names each stack's home; Go and Rust get language folders), and sigil
  puts them back into the skill when it builds, so installed files are unchanged.
- `sigil move` renames a skill's or agent's `name:` with its id (renaming one used to fail and roll
  back), and a shared skill's stack parts with it.

- Python and React `generate-tests` load their language's testing rule, like the other
  languages; their reference files moved into that rule and the skill, and `ts-scaffold-project`'s
  templates moved inline. Only `cli`, `wizard` and `feature` carry reference files now.
- Skills in one family load the same kinds of rules and agents (for example every `audit-deps` loads
  the dependency, package-manager and security rules and the security auditor). Every `audit-deps`
  runs in its own context; `ts-scaffold-project` no longer does, because it stops to ask you.
- Titles follow their family: "New Project (Python)" and "Add Project (C#)" instead of two
  different skills both called "Scaffold Project", plus "Conventions (Python)", "Generate Tests
  (React)", "Audit Dependencies (.NET / C#)".
- The `cli` and `wizard` stack files each share one heading skeleton; Go and Rust gained the
  missing Choosing, Version and Packaging sections.

- Faster wizard and test suite: a session re-validates the catalog only when one of its files
  changed. Each wizard action used to load and validate every catalog file again (one test walk did
  it 129 times, now once); the change check only reads file metadata, and each caller still gets its
  own copy.
- Every language agent and skill family now shares one section skeleton in every language, declared
  in `catalog/standard.yaml`: the seven agent families and the add-package, audit-deps, document,
  generate-tests, sync-tests, scaffold-project and add-project skills. Text was moved, not removed;
  report labels were aligned and two copy errors fixed (`cs-audit-deps` "Python version → TFM";
  "undocumented" for "untested" in `py-sync-tests` and `react-sync-tests`). scaffold-project is two
  families: creating a new project (Python, React) and adding one to an existing solution (C#,
  TypeScript, ids unchanged). Rule families require `appliesTo` and `appliesToRationale`; templated
  members take their sections from the template. Example skeletons:
  - **Debugger:** Reproduce, Isolate, Fix, Verify and Output, with the same report labels in every language.
  - **generate-tests:** the Python and React skills become the same five-step workflow as the others. Their pytest and Testing Library conventions move, unchanged, to `references/testing-conventions.md`, and they gain `allowedTools` and `argumentHint`.

  Installed copies show "update available".
- Contributors: the output snapshot now refuses to drop a path or an artifact id unless
  `SIGIL_SNAPSHOT_ALLOW_REMOVAL=1` is set. `sigil move` now renames the moved id in
  `catalog/standard.yaml`, and `sigil import --create-language` writes the new language's `prefix`
  and `stack`.
- Copilot skills now write `allowed-tools` as the Agent Skills spec's space-separated string, the
  form GitHub's docs show, instead of a comma-separated list. Claude Code keeps its list, which its
  docs accept. Installed Copilot skills that declare `allowed-tools` show "update available". A tool
  name containing whitespace is now refused for Copilot, as it already was for the open standard.
- `sigil release` and the release workflow now run the full CI gate (`npm run ci:local`: audit,
  lint, format, build, validate, `sync --check`, tests, catalog build and Claude plugin validation)
  before tagging or publishing; they used to skip lint, format, `sync --check` and the audit. The
  Claude Code CLI version is pinned once in `package.json`, and GitHub Actions are pinned to commit
  SHAs.
- Copilot MCP servers are written in the portable format VS Code now recommends, which VS Code,
  its Agent Host and Copilot CLI all read: `.mcp.json` for a project, `~/.copilot/mcp-config.json`
  (or `$COPILOT_HOME`) for the user. sigil no longer writes VS Code's deprecated `.vscode/mcp.json`
  or user-profile `mcp.json`. Run `sigil update` in an existing project: it moves each server to the
  new file and takes sigil's entry out of the old one, keeping your own entries (a server you
  edited there stays until `--force`). As with `add`, a server of the same name already in the new
  file is replaced by sigil's; home-directory files get a `.sigil.bak` first.
- Internal: `registerTarget()` is now the only list of providers. Specs, doc citations, lexicon
  literals and the literals one provider must never receive from another are derived from the
  registered targets (`Target.lexicon`, `aggregateDocs`, `privateDirs`); a lexicon value marked
  `forbidElsewhere` is forbidden in every other provider's output, replacing the hard-coded
  Claude-literal list on the Copilot specs. Output is byte-identical (snapshot test).
- Internal: every target writes skills, agents, rules, prompts and workflows through one writer
  (`src/targets/emit-files.ts`), taking each file's path from its emit spec's `outputPath`. The
  per-target `scaffold.ts` modules and their dispatch tables are gone, and `Target` gains
  `emitSpecs`. Output is byte-identical (snapshot test).
- `sigil new --language <lang>` refuses a language that has no `languages/<lang>/language.yaml` (a
  typo used to create a new, unregistered language folder) and lists the known ones. `sigil check`,
  and the authoring commands that run it, reject a shared artifact that sets `language:` and a
  language folder with no `language.yaml`.
- The `cli-auditor` and `wizard-auditor` agents find their brief in three places instead of five:
  the path the calling skill now passes, the preloaded skill, then the project and user skills
  folders.
- Catalog content: `python/py-generate-tests` and `react/react-generate-tests` now bring the
  language's own reviewer (`py-code-reviewer`, `react-code-reviewer`) instead of
  `shared/code-reviewer`, which is now described as the fallback for languages the catalog has no
  reviewer for. Existing installs keep `shared/code-reviewer`; re-adding the skill or pack brings
  the language reviewer. Python and React reviewer and auditor descriptions now start with their
  language; the Python and React security rules are `severity: required` like the others;
  `csharp/cs-git` is scoped to C# files instead of every file; `shared/explain-diff` now uses its
  `audience` argument.
- `sigil move` keeps the moved artifact's `language:` in step with its new namespace: it sets the
  language when moving into `languages/<lang>/` and removes it when moving to `shared/` (a moved
  shared artifact used to keep a stale `language:`).
- sigil finds catalog files with `tinyglobby` instead of `fast-glob`. That removes `micromatch` and `braces`
  (GHSA-vfj7-8cjw-p6xm, no fix released) from the runtime dependencies, so `npm audit --omit=dev` is clean
  again and CI fails on any severity.

- Home menu: files you edited on purpose no longer become the top recommendation forever (the header
  still counts them, and Update offers to keep or replace them). An artifact that left the catalog is
  classed as orphaned even when its files are gone, so Clean up handles it instead of Restore looping.
  The guided Update says "Everything is already up to date" instead of asking to apply nothing, and an
  edited config value now gets the same overwrite option as an edited file. `sigil update` points
  orphaned artifacts at `sigil prune`, as `status` does.
- Install wizard: the dependency step is worded as "Install these helpers too?", and the language
  question appears only when there are two or more languages. A stale language filter or config scope
  no longer survives a change of scope or tool.
- **For scripts:** the human-readable output of `status` (the bracketed words), `uninstall` (the note
  and summary about edited files), `update` (orphaned line), `init`, and the manifest-error message
  changed wording. `--json` output is unchanged. A repo with only a bare `.github/` folder (workflows)
  now resolves to Claude Code, not Copilot, when `--target` is omitted; pass `--target copilot`.
- Copilot is detected from its own files (`.github/copilot-instructions.md`, `instructions/`,
  `prompts/`, `agents/`, `skills/`), not from any `.github/` folder, so a repo that only uses GitHub
  Actions is no longer treated as a Copilot project. Any one marker is enough (it used to need all).
- `commander` upgraded to ^14.0.3 (adds help groups; 15 requires Node 22.12, sigil supports 20.19+).
- Bare `sigil` without a terminal now prints help on stdout and exits 0 (it was stderr, exit 1).
- `sigil uninstall [ids...]` and `sigil init [--target]` accept missing arguments (guided in a
  terminal; a clear error elsewhere).
- `Target.supportedKinds` replaced by `Target.capabilities`; kind support is read through
  `src/targets/capabilities.ts`. The Claude plugin assembler now derives plugin members from the
  plugin channel instead of a hard-coded kind filter. No change to emitted output.
- `provider-kind-coverage` checks every channel, honouring a spec's `variant`.
- README Quick Start restructured: fastest path, individual picks, a cost callout, and one
  collapsible section per tool.

- Agent descriptions that said "read-only" while granting `Bash` now say "Makes no edits (Bash is
  read-only by instruction, not sandboxed)": Bash can write files, and nothing enforces the claim.
- `shared/cli-rules` and `shared/wizard-rules` globs are scoped to source files (one glob per
  extension), so they no longer load for the skills' own markdown, build output, or `node_modules`.
- `shared/cli` / `shared/wizard` content fixes from an install audit: stale `stacks/` paths, a
  hijacked fuget.org link and a dead Spectre.Console API link, System.CommandLine usage errors on
  stdout, Typer ≥ 0.26 no longer running on the `click` package, one colour precedence across rule
  and references, a crash in the wizard engine sketch, and about 25 smaller accuracy fixes.
- The shared auditor agents preload their skill and find `references/auditor.md` by a fixed
  search order instead of an open-ended search.

- Reference docs, guides and `CLAUDE.md` corrected against the code (flags, paths, examples, error
  messages, build and test steps) and condensed; no invariant was removed. `spec.md` is shorter and
  has a table of contents. `docs/reference/capabilities.md` now opens with a breadcrumb, emitted by
  `renderCapabilityMatrix()` so the generated file and its staleness test agree.

### Fixed

- `sigil status`, `update`, `prune` and the home menu no longer report artifacts installed from a
  team catalog as `orphaned` when run without `--catalog-dir`, and `prune --apply` no longer removes
  them. Each artifact is checked against the catalog it was installed from, and a recorded catalog
  that is gone is an error that names it, not an orphan.

- `sigil status` now calls an artifact `outdated` exactly when `sigil update` would rewrite it.
  It used to compare only template revisions, so it could report a project as up to date while
  `update` refreshed 15 artifacts. It renders each one from the current catalog, with your
  `.sigil/overlays.yaml`, and also catches catalog changes to MCP, hook and settings fragments.
  A template revision that leaves an artifact's output unchanged no longer shows it as outdated
  for good, and a rule whose overlay entry was refused is left as installed, as `update` does.
- `sigil status` no longer hides what it can't fix. An artifact whose render fails still reads
  up to date, as `update` writes nothing for it, but now shows `render failed: <message>`. A
  config fragment at a retired file the catalog no longer replaces stops reading as `outdated`
  forever: it shows `retired, no replacement in the catalog` and the `sigil uninstall` command, and
  `sigil update` warns about it instead of skipping it silently. New `uses:` dependencies that
  `update` would install are listed under the artifact that gained them. `--json` carries these as
  `renderError`, `retiredFiles` and `newDependencies`, each present only when non-empty.
- The `add` wizard no longer marks a freshly installed `shared/cli` or `shared/wizard` as
  outdated: it now renders with the installed set, as `add` and `update` do, so each skill's
  Boundary section is kept.
- `sigil update --dry-run` marks an artifact `↑` exactly when the run would write or remove a
  file: one whose only change is a superseded file to remove no longer reads `(up-to-date)`, and
  one whose only files are your edits reads `~ … (drifted — would skip without --force)`. A config
  line names the artifact first, like every other line.
- `sigil add mcp:<id> --scope local` (or any other scope) on a server already installed at another
  scope writes it at the new scope instead of skipping it as "already up to date".
- Security guidance errata (docs/audits/2026-10-16, F5 and F6):
  - `csharp/cs-security`'s path-traversal check now appends a trailing separator to the allowed
    root, so `/app/data-evil` no longer passes a check for `/app/data`.
  - `typescript/ts-security`'s SSRF advice now checks the resolved address rather than the
    hostname, and blocks link-local `169.254.x` (cloud metadata), `0.0.0.0` and IPv6 equivalents.
  - `test/catalog-doctrine.test.ts` gains an IMPLIES table: advice that is safe only with a
    qualifier must carry it in the same text.
- Family drift (docs/audits/2026-10-16, F2, F9):
  - The five `*-refactor-specialist` agents deduplicate on the third copy, when the copies change
    for the same reason, as `shared/clean-code` says. They used to extract any two copies with 80%
    overlap.
  - `react/react-conventions` no longer prefers `data-testid`. `react-testing` owns query priority
    (roles and labels first), and `react-code-reviewer` flagged the old example.
  - `catalog-doctrine` pins "validate inputs at the boundary" in every code-quality rule before any
    deletion experiment.
- Toolchain and test-truth errata (docs/audits/2026-10-16, F3, F17, F21):
  - Every `*-generate-tests` and `*-sync-tests` skill now says: when a test fails, decide whether
    the test or the code is wrong, never weaken an assertion to make it pass, and report a suspected
    bug. They used to say "fix any failures".
  - React and TypeScript agents and skills run the project's test script instead of assuming
    `npx vitest run` (the React scaffold, which chooses Vitest, is unchanged).
  - `python/py-scaffold-project` runs `uv run ruff`, `uv run mypy` and `uv run pytest` inside the
    venv it creates; the other Python agents and skills point bare `pytest` at the project's runner.
  - `csharp/cs-testing` uses the test-double library the project already has, not always Moq.
  - `catalog-doctrine` RETIRED rows take an `except` list of artifact ids.
- Concurrency guidance errata (docs/audits/2026-10-16, F1, F8, F10, F11, F15):
  - `typescript/ts-async`, `ts-performance-profiler`, `python/py-async` and `angular/ng-rxjs` cap
    the concurrency when a fan-out list can be large (`mergeMap(fn, 4)`, `asyncio.Semaphore`).
  - `ts-async` no longer says `Promise.all` cancels the other operations; it cancels nothing.
  - `csharp/cs-performance-profiler` and `python/py-performance-profiler` no longer suggest running
    queries concurrently on one shared `DbContext` or database session.
  - `py-async` reuses one `httpx.AsyncClient` instead of opening one per call.
  - `angular/ng-async`'s `switchMap` example tears down with `takeUntilDestroyed`.
  - `catalog-doctrine` IMPLIES now requires the qualifier within 300 characters of the advice.
- Guidance no longer names APIs that do not exist or no longer behave as stated (docs/audits/2026-10-16,
  F7, F12, F13, F14):
  - `csharp/cs-async` awaits `Task.WhenAll` and then each task, instead of a nonexistent `.WhenBoth()`.
  - `react/react-async` awaits Next.js `params`, which is a Promise since Next.js 15.
  - `typescript/ts-security` and `ts-security-auditor` treat js-yaml 4's `yaml.load` as safe by
    default; `yaml.safeLoad` was removed in 4.
  - `typescript/ts-conventions` and `ts-code-reviewer` no longer pair `any` with `@ts-expect-error`
    (an unused directive is itself a compile error), and no longer suggest a bare `throw`, which
    JavaScript does not have.
- Code-quality doctrine no longer contradicts itself (docs/audits/2026-10-14), and the
  `code-quality` template is now at revision 2 (`sigil update` applies it):
  - `shared/clean-code` owns one duplication rule: a wrong abstraction costs more than
    duplication; extract on the third copy; duplicated knowledge is a bug at the second.
  - It no longer tells agents to add a logger or other infrastructure a task did not ask for.
  - Every `*-code-quality` rule and `*-code-reviewer` agent now agree on `catch`: handle or
    rethrow with the cause; log and continue only at a top-level boundary.
  - `test/catalog-doctrine.test.ts` keeps retired wording out of every artifact.
- A guided `sigil update`'s `Equivalent command:` now names `--target` when the tool was detected,
  so the command updates the same tool when pasted elsewhere.
- `sigil add` and `sigil update` name each MCP server that reads environment variables, then print
  the tool's warning about them once, not once per server.
- `sigil update`'s notice about inlined copies now says that copies which may be your own pick are
  kept by `sigil prune`, and how to remove them.
- A guided command's `Equivalent command:` now quotes a project folder for the shell it is printed
  for, so a path holding `$`, a backtick, `%`, `!` or `'` pastes as the same folder. On Windows the
  current folder in another letter case no longer prints `--project-dir`.
- `sigil update` repeats the VS Code warning about `${NAME}` in `.mcp.json` when it rewrites a server
  that reads environment variables, and its "now inlined" notice goes to stderr.
- The `Equivalent command:` that guided `prune`, `init`, `uninstall` and `update` print now repeats
  what ran: `--force`, `--target`, and `--project-dir` when the project is not the current folder.
  The guided prune with `--force` names the edited files it would delete before asking.
- GitHub Copilot loaded a rule twice when a skill used it: once inlined in the skill's `SKILL.md` and
  once as the rule's own `.instructions.md`. `add` no longer writes the rule file on Copilot, and
  `sigil prune --apply` removes the copies earlier installs wrote. The manifest now records which
  artifacts you picked (`picked`), so `prune` removes only copies installed as a dependency. An
  install from before this change cannot tell, so `prune` lists its copies as
  `inlinedUnconfirmed` in `--json` and keeps them: remove one with `sigil uninstall <id>` if you
  did not pick it.
- `shared/allow-dev-tools` allowed npm commands only, yet shipped in the .NET and Python starter
  packs. It is deprecated (superseded by the per-language settings); `sigil prune` names the
  replacement for an existing install.

- A skill's reference files now get the same per-tool translation as its SKILL.md: a
  `{sigil:<term>}` token in a reference resolves to each tool's own text, and the output check, the
  trust scan, `provider-term-leak` (with its `--apply` fix) and `platform-path-leak` read reference
  files too. Before, references were copied unchanged and only SKILL.md was checked. No catalog
  reference uses a token today, so output is unchanged.
- Every language artifact's description now names its language. 28 didn't; `ts-generate-tests`
  ("Generate a test suite … in whatever runner the project already uses") competed with
  `py-generate-tests` in a repository with both installed, since an AI dispatches on the
  description. `catalog-layout` now fails `sync --check` on a language description that names
  neither the language id nor its display name.
- `npm audit --omit=dev` (a CI and release gate) failed on GHSA-hp3w-g68c-fv3c in `sprintf-js`. All
  versions are affected, and the advisory came through `gray-matter` → `js-yaml@3` → `argparse@1`.
  sigil never loads `argparse`, which only js-yaml's command-line script uses, so the code was not
  reachable. A `package.json` override now gives that `js-yaml` `argparse@2`, which has no
  `sprintf-js`. Parsing is unchanged.
- Language rules now reach nested projects and JSX:
  - **Globs anchored at the root only** (`package.json`, `.gitignore`, `pyproject.toml`, `angular.json`, …) now start with `**/`. Before, a monorepo's nested projects never got those rules.
  - **React rules that matched only `.tsx`** now match `.jsx` too, including the required security rule.
  - **clean-code loaded twice.** Angular and C# loaded the clean-code baseline twice (through conventions and code-quality); only code-quality extends it now.
  - **False claim.** The Python and React conventions said they extended clean-code, and they didn't; that wording is fixed.

  `catalog-layout` now fails `sync --check` on a root-only language-rule glob and on a shared rule that two rules of one language extend.
- `dist/registry.json` listed every target under an artifact's `platforms`, even targets that can't
  take its kind (Copilot on hooks and settings). It now lists only targets that deliver the kind.
- `sync --apply` for `provider-term-leak` looked a term's value up by the term alone, so a
  `conventions-file` finding about `AGENTS.md` was matched against `CLAUDE.md` and never fixed. The
  finding now records the literal it found, and a literal shared by several terms or providers is
  reported once, as the first term in lexicon order.
- For a target that carries a kind only inside skills (the open standard's rules), the wizard no
  longer offers those as separate helpers to install, and `add` skips them with the reason.
- `sigil status` read every config fragment under the project folder, so a server or setting
  installed in a home-directory file (`~/.claude.json`, `~/.claude/settings.json`,
  `~/.copilot/mcp-config.json`) showed as `missing` while it was in place. Each fragment is now read
  from its own root. `status` (and the wizard's update badge) also shows a config entry whose file its
  provider moved as `outdated: config moved … run 'sigil update'`.
- `packs.yaml` is now validated wherever it is read: a pack name must be kebab-case, like an
  artifact name, because it becomes an output folder (`dist/claude/plugins/<name>`). A malformed
  file fails with the reason instead of being used as is.
- `sigil sync --apply` (template slots) found where the body starts by searching for the body
  text, so an empty body, or one whose text also appeared in the frontmatter, overwrote the
  frontmatter. The body now starts right after the closing fence. A file with no opening `---`
  fence is refused instead of rewritten.
- `reference-links` missed a reference linked once but also named only in backticks elsewhere,
  could nest a link inside an existing link's text, and ended a fenced block on any fence line;
  a fence now closes only on the same marker at least as long as the one that opened it.
- `sigil sync --apply` corrupted a file whose frontmatter closed with text on the same line
  (`---# Title`, which the loader accepts): it wrote an empty frontmatter block and moved the real
  one into the body. The closing fence is now found the way the loader finds it, and a file with no
  closing fence is refused instead of rewritten.
- An agent's tool restriction can no longer widen silently. `tools: []` and `disallowedTools: []` are
  schema errors (an empty list emitted no `tools:` line, which both tools read as "every tool"), and
  an agent whose `disallowedTools` would be dropped on a target it ships to (Copilot has no such
  field) is refused by `build`, `add` and `update` instead of being written with every tool; the new
  `tool-restriction-coverage` rule reports it earlier, at `sigil sync --check`.
- A tool name can no longer add or end a frontmatter key. `tools`, `disallowedTools` and
  `allowedTools` entries may use letters, digits, spaces and `_ . : * ( ) / -` only (a newline, `#`,
  quote, comma or bracket is a schema error), and the emitted `tools:` / `allowed-tools:` line is
  quoted whenever a name holds `:` or `*`, so it always parses back to the names authored. The same
  holds for every other emitted field: `argument-hint` (a backslash could end the quoted value),
  rule globs (`paths:` / `applyTo:`) and prompt argument names (now limited to the `{{name}}`
  placeholder characters) are escaped or constrained, and a test renders every provider's spec with
  hostile values to check that no frontmatter key can be added.
- A skill's `references/` files are now held to what ships safely: regular files in a real folder
  (no symbolic link or junction is followed, for a file, the `references/` folder or a skill
  folder), kebab-case `.md` names, at most 256 KiB each and 1 MiB per skill, each checked on the
  same open file it is read from. Anything
  else is skipped with a load warning. `sigil check --trust` now scans those files too, not only
  `SKILL.md`.
- Every file sigil takes from a catalog or an import source is read the same safe way: an artifact
  file that is a symbolic link is not followed (a cloned catalog or import source can't make sigil
  read a file such as `~/.ssh/config` into the catalog), and artifact files over 1 MiB are skipped.
  A non-Markdown file in `references/` is now reported instead of ignored. `sigil import` refuses a
  `--language` that isn't a plain name, writes no `language.yaml` on `--dry-run`, and won't write a
  file through a symbolic link already in the catalog.
- `sigil new settings` and `sigil move` of a settings artifact wrote into `settingss/` instead of
  `settings/`, and `sigil move` of a template (three-part id) computed a wrong path. Each kind's
  source folder and file ending are now declared once and every command derives from them;
  `sigil check` also recognises hook, settings and mcp files by name, and shell completion offers
  `kind:hook`, `kind:settings` and `kind:mcp`.
- After `sigil move`, `patch`, `edit` or `sync --apply` edited a file in a long-running session (the
  wizard), a later read of any file with the same text returned the edited values: the frontmatter
  parser's cache handed every caller the same object. Every read now gets its own copy.
- `sigil move` of a template still refused its three-part id, and its post-move check ignored the
  catalog root and parsed files more loosely than the loader. `move`, `patch`, `edit` and
  `retarget` also rewrote a quoted date such as `verifiedOn: "2026-08-05"` without quotes, turning
  it into a date that then failed the schema; any string that would read back as another type
  (a date, number, `true`, `null`, …) now stays quoted.
- `sigil check` reads an artifact's namespace from its path inside the catalog folder only. A catalog
  kept under a folder named `shared` or `languages/<x>` no longer reports a false
  "id prefix doesn't match path" error.
- `sigil help`, `--help` and `--version` could print nothing on a Windows console (`npm run sigil
  help`): the process exited right after writing. Commander's exits now return normally so Node
  flushes stdout first.
- `sigil status` said "Run `sigil update`" for every problem, but `update` does not recreate a
  deleted whole-file artifact. It now prints the command that works for each problem.
- `npm test` failed on Node 20 (the `engines` floor), so the Windows CI job never ran a test: it
  passed `--test-coverage-exclude` (Node 22.5+) and a glob that Node 20 and cmd.exe do not expand.
  `scripts/run-tests.cjs` lists the files itself and adds the flag only where it is supported.
- The hook `timeout` schema comment said milliseconds; Claude Code reads seconds.
- `sigil build --target copilot` folded every language-less rule into `copilot-instructions.md`,
  widening a narrowly scoped shared rule (e.g. `shared/cli-rules`) to the whole repository. Only
  repo-wide rules (no `appliesTo`, or every-file globs) go there now; scoped rules get their own
  `applyTo` instructions file.
- `shared/protect-config` never blocked anything: it read a `CLAUDE_TOOL_INPUT` environment
  variable that Claude Code does not set (hook input arrives as JSON on stdin), and its `.env`
  pattern missed `.env.local`. It now reads `tool_input.file_path`, resolves the real path, runs
  in exec form so a PowerShell-run hook still returns exit code 2, and allows `.env.*.example`
  templates and `secrets.*.ts` source files.
- Re-running `sigil add` for an installed hook appended a second copy, and `sigil update` never
  applied a changed hook, setting or MCP fragment from the catalog. Both now replace the recorded
  fragment (reverse it, then merge the new one).
- `sigil update` re-rendered files without the install set, stripping every Boundary ("See also")
  section, and `sigil add` counted only direct picks, so dependencies lost Boundary entries for each
  other. Both now use everything installed for the target, so an `update` right after `add` changes
  nothing.
- `resolveSelection` treated an empty supported-kind list as "everything supported"; omitting the
  list now means no filter, and `[]` means the target supports nothing.

- `sigil check` reported a wrong-kind `template:` reference as "only agents valid here".
- A config fragment whose top-level keys changed between catalog releases was never matched to
  its record, so `update` kept restoring the old one and re-`add` left it behind. Records are
  now matched by file and root.
- `update` and `uninstall` followed a config path from the manifest (`.sigil/manifest.json`, which
  is committed and editable) outside its root; they now refuse.
- `update` restored a missing config fragment from the manifest's copy, so an edited
  `.sigil/manifest.json` could add any hook command. It now writes only the catalog's fragment
  and skips a recorded one the catalog doesn't have.
- `add` recorded a config fragment even when it skipped the file (invalid JSON), so the next
  `update` stacked it beside the old one.
- `sigil add` warns when an agent preloads a skill that isn't installed, and `validate`
  rejects a preloaded skill whose name isn't its id's last segment (the emitted `skills:` entry
  would name a missing skill).
- `shared/protect-config` also blocks `*.env`, `.env-*`, `.netrc`, `.pgpass`, `*.ppk`, `*.jks`,
  `*.keystore`, and drive-relative Windows paths (`C:new.pem`).

Found by the live-prompt campaign (`docs/audits/2026-09-27/findings.md`), which ran real prompts
through Claude Code and Copilot CLI against seven install combinations:

- Copilot CLI never loaded an MCP server that `sigil add --target copilot` installed: sigil wrote only
  VS Code's `.vscode/mcp.json`, which the CLI doesn't read. A project-scope install now also merges
  the server into `.mcp.json` (`mcpServers`).
- Uninstalling an MCP server for one target also removed it for the other when both used
  `.mcp.json`. A fragment another installed entry still records is now kept.
- Copilot `.instructions.md` files had no `description`, so Copilot CLI's instruction index gave the
  model only a file name to decide whether to open a rule. They now carry the rule's description.
- Rule globs that leaked across stacks: `ts-git`/`ng-git` matched every file (a `.py` file got the
  TypeScript git rule, and `shared/git` loaded twice beside another language's git rule), and
  `react-async`/`react-logging` matched plain `.ts` utilities. They are now scoped to their own
  files.
- Models copied a legacy file's `console.log` instead of following the logging rule. `shared/clean-code`
  and the TypeScript, Python, C# and Angular logging rules now say that new code follows the rules
  even when the surrounding code doesn't.
- 15 language agents never named their language in `description` (the only field agents dispatch
  on), and Copilot chose its built-in reviewer over `ts-security-auditor`. Each now names it.
- `shared/allow-dev-tools` dropped `git status`/`diff`/`log`: Claude Code already runs read-only
  commands without a prompt, so those entries did nothing.
- A home-scoped config file that sigil created no longer gets a `.sigil.bak` holding only sigil's
  entries, which `uninstall` then left behind. The backup is taken only when the file holds content
  sigil did not write. (#103)

### Removed

- Advice that added structure the task did not ask for (docs/audits/2026-10-16, A1: F4, F18–F20):
  - every `*-code-quality` rule loses its default design patterns ("use Strategy, Factory, Adapter
    and Builder"), "inject dependencies", and its "Code Structure Limits" section (a size
    threshold that marked a file a God Object). The bans on Singleton and Service Locator stay.
  - `ts-project-layout` splits a file when it serves two unrelated purposes, not at ~200 lines;
    `ts-testing` no longer asks for a `clock` parameter; `ng-conventions` no longer asks for an
    `InjectionToken` so code can be swapped in tests; `react-conventions` names the project's own
    state library instead of Zustand or Jotai; `ts-conventions` keeps only "`getX` must not mutate".
  - the `cs-logging`, `py-logging` and `ng-logging` examples no longer log and then rethrow, which
    logged one error at every layer: each now logs at a top-level boundary.
- The internal `requiresLanguage` kind-descriptor flag (no kind requires a language any more).

## [0.1.0] - 2026-06-22

### Added

- Initial catalog: 3 skills (xUnit, pytest, React component testing), 4 agents, 4 rules, 2 prompts
- `sigil add` — interactive wizard + selector-based scaffold for Claude Code and GitHub Copilot
- `sigil new` — scaffold authoring templates for catalog contributors
- `sigil build` — compile catalog to `dist/claude/` (plugin layout) and `dist/copilot/`
- `sigil validate` — schema + reference-graph integrity checks (CI gate)
- `sigil list` — query artifacts by kind, language, pack, or ID
- `sigil check` — per-file source convention validation
- `sigil retarget` — update the `platforms:` field of any artifact
- `sigil edit` — update title, description, and tags via guided wizard or flags
- `sigil delete` — remove an artifact with reverse-dependency warnings
- Step-back navigation (`← Back`) in both interactive wizards
- Shell completion scripts for bash, zsh, and fish
- DRY `extends:` inheritance for rules and `uses:` closure for skills
- Claude Code native plugin layout with `marketplace.json` + per-pack `plugin.json`
- GitHub Copilot layout with `.github/` instructions, prompts, skills, and AGENTS.md
