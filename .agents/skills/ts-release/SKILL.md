---
name: ts-release
description: "Prepare a release — verify quality gates, generate a changelog from git log, and propose a version bump with SemVer classification (TypeScript)"
allowed-tools: "Read Bash Grep Glob"
---

## When to Use

Run manually via `/ts-release <version>` before cutting a release tag — e.g. "prepare a release", "cut version 2.1.0", "generate a release checklist". Pass the target version number as the argument; omit it to get a suggested bump from recent commits. Does not tag, push, or publish — produces a checklist and changelog draft for human review. Complements ts-api-compat-reviewer, which determines the correct SemVer bump from the public API diff.

**Arguments:** <version> (e.g. 2.1.0)

# Release Preparation

**Target version:** the request you were given

> This skill is **user-invoked only** (`disable-model-invocation: true`). It prepares
> the release but does **not** create a tag, push to remote, or publish to a registry.
> All final actions require human confirmation.

## Step 1 — Verify quality gates

Discover the combined gate from `package.json` scripts (`check`/`validate`/`ci`/`prepublishOnly`) and run it; fall back to the type checker, linter, and `scripts.test` separately only if none exists. Run the formatter check too if one is configured (`.prettierrc*` / `biome.json`); otherwise note "formatter not configured".

**If any gate fails: stop and report.** A release with failing gates is blocked.

## Step 2 — Check the working tree

```bash
git status --porcelain
git stash list
```

If there are uncommitted changes or stashes, **report and stop** — a release must be cut from a
clean working tree.

Note the current branch and whether it is ahead of or behind the remote:
```bash
git log --oneline origin/main..HEAD
```

## Step 3 — Determine the version

**If `the request you were given` is provided:** use that as the target version.

**If `the request you were given` is empty:**
1. Read the current version from `package.json` `"version"` field.
2. Read recent commits (Step 4) and suggest a version bump:
   - Any `feat:` commit → **minor** bump (`X.Y+1.0`).
   - Only `fix:` / `refactor:` / `chore:` / `perf:` commits → **patch** bump (`X.Y.Z+1`).
   - A commit body containing `BREAKING CHANGE:` → **major** bump (`X+1.0.0`).
   - A `ts-api-compat-reviewer` report with Breaking findings → **major** bump regardless.
Ask the user to confirm the version before proceeding.

## Step 4 — Generate changelog

```bash
git log $(git describe --tags --abbrev=0)..HEAD --oneline --no-merges
```

If no tag exists: `git log --oneline --no-merges`.

Group commits by type and produce a changelog section:

```markdown
## [<version>] — <today's date>
### ⚠️ Breaking Changes
- <summary of BREAKING CHANGE commits or ts-api-compat-reviewer Breaking findings>
### Features
- <summary of feat: commits>
### Bug Fixes
- <summary of fix: commits>
### Performance
- <summary of perf: commits>
### Refactoring / Other
- <refactor, chore, docs, ci, test commits>
```

Omit sections with no entries.

## Step 5 — Check API compatibility

If a `ts-api-compat-reviewer` report was produced for this branch, include its SemVer recommendation
and confirm it matches the proposed version bump. If not, suggest running it:

```
Note: ts-api-compat-reviewer was not run. For published packages, run it before releasing to confirm
no unintentional breaking changes to the public type surface.
```

## Output Release Checklist

```
## Release Checklist — v<version>

### Quality gates
✅ <gate command>: passed  /  ❌ <failure detail>
✅ format: passed  /  ⏭ not configured  /  ❌ N files differ

### Working tree
✅ clean  /  ❌ uncommitted changes — resolve before releasing

### Version
Current: <current-version>
Proposed: <target-version>
Bump type: <major / minor / patch>
API compat: <ts-api-compat-reviewer SemVer recommendation, or "not run">

### Changelog draft
<markdown changelog section from Step 4>

### Next steps (human action required)
1. Review and edit the changelog above; paste into CHANGELOG.md.
2. Update "version" in package.json to <target-version>.
3. Commit: git commit -m "chore: release v<target-version>"
4. Tag:    git tag -a v<target-version> -m "Release v<target-version>"
5. Push:   git push origin main --tags
6. Publish: npm publish --provenance
           (or: npx np <target-version> if the project uses np)
```

---

## Coding guidelines to apply

### Conventions (TypeScript)

- Annotate every exported function's parameters and return type. `unknown`, narrowed before use, not `any`; an
  untyped library gets a narrow ambient module declaration.
- `@ts-expect-error` with a reason, never `@ts-ignore` or `@ts-nocheck`.
- Absence is `T | undefined`, never a sentinel (`""`, `-1`); `null` only for an API that returns it. No `!` on a
  value that can be `null` or `undefined` at runtime.
- `interface` for an object contract, `type` for unions and mapped types; no `I` prefix. `readonly` and
  `ReadonlyArray<T>` on value objects and on inputs a function does not mutate.
- A closed set is an `as const` object or a string-literal union, not an `enum`; a `switch` over a union ends with
  a `never` exhaustiveness check.
- `import type` for type-only imports; named exports, not default; no barrel `index.ts` that re-exports unrelated
  symbols.
- No mutable module-level state, and no class with only `static` members: export functions.
- `const` by default, never `var`. No empty `catch`, and no `catch (e) { throw e; }`.
- An expected outcome is a typed result, not a thrown exception.
- Names: `PascalCase` types, `camelCase` functions and variables, `UPPER_SNAKE` module constants; file names follow
  the repo.

### npm (TypeScript)

This rule names npm's commands and files. In a repo whose lockfile is `bun.lock`, `pnpm-lock.yaml` or `yarn.lock`,
apply each point with that tool's equivalent, and never run `npm install` there: it writes a second lockfile.

## Lockfile Integrity

Commit `package-lock.json` in every project. It records the exact version, resolved URL, and
integrity hash of every transitive dependency — the only guarantee that all environments install the
same graph.

- **CI must use `npm ci`**, not `npm install` — it installs from the lockfile and exits non-zero if
  `package.json` and `package-lock.json` are out of sync.
- Never hand-edit the lockfile. Regenerate it by running `npm install`.
- Do not add `package-lock.json` to `.gitignore`. If you see it there, remove the entry.

## Vulnerability Scanning

Run `npm audit` as part of the CI quality gate:

```bash
npm audit --omit=dev   # audit runtime deps only; fail on any severity
npm audit              # include devDeps; acceptable to warn-only on High/Critical in dev tools
```

Triage findings before marking them as acceptable. An audited-and-ignored vulnerability is preferable
to an unaudited one — document the justification in `package.json` under `"overrides"` with a comment
or in a dedicated `SECURITY.md` entry.

For additional coverage, run `osv-scanner` (Google's open-source OSV scanner) against the lockfile —
it cross-references multiple advisory databases and catches findings that `npm audit` misses.

## Transitive Pinning with `overrides`

When a transitive dependency has a known vulnerability but the direct dependency has not yet released
a fix, use `overrides` to force a safe version:

```json
{
  "overrides": {
    "vulnerable-dep": ">=2.0.1"
  }
}
```

Document why in a comment in `package.json` (JSON does not allow comments — put the justification in
`SECURITY.md` or a PR description), and remove the override once the direct dependency ships the fix.

## Node Version Constraint

Specify the minimum supported Node.js version in `package.json` under `"engines"`:

```json
{
  "engines": {
    "node": ">=20.0.0"
  }
}
```

Use `nvm` / `fnm` with a `.nvmrc` or `.node-version` file for local version pinning. CI should
enforce `engines.node` via `npm install --engine-strict` or a `check-engines` pre-step.

## Lifecycle-Script Risk

`postinstall`, `prepare`, and other npm lifecycle scripts run automatically during `npm install`.
A malicious or compromised package can use these to exfiltrate environment variables, install
backdoors, or run arbitrary code.

Before adding any package with lifecycle scripts:
1. Read the script — `npm pack <pkg>` and inspect `scripts` in the extracted `package.json`.
2. Evaluate whether the script is necessary for the package to function.
3. For CI or automated installs where scripts are not needed, use:
   ```bash
   npm install --ignore-scripts
   ```
   and run required build scripts explicitly.

Flag any new devDependency that adds a `postinstall` script for team review.

## `.npmrc` Token Hygiene

Never commit authentication tokens to `.npmrc`. Use environment-variable substitution:

```ini
# .npmrc (committed)
@myorg:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NPM_TOKEN}
```

The `${NPM_TOKEN}` placeholder is expanded at install time from the environment — the literal token
never appears in the file. Add `.npmrc.local` (with actual tokens) to `.gitignore`.

Scope registries narrowly — only packages under the `@myorg` scope go to the private registry;
everything else resolves from the public registry. This prevents dependency-confusion attacks where
a private package name could be hijacked on the public registry.

## Publishing Hygiene

Before publishing a package:

1. **Declare `files`** — only ship what consumers need:
   ```json
   { "files": ["dist", "README.md", "LICENSE"] }
   ```
2. **Declare `exports`** — an explicit exports map prevents consumers from importing internal paths:
   ```json
   {
     "exports": {
       ".": { "import": "./dist/index.js", "types": "./dist/index.d.ts" },
       "./utils": { "import": "./dist/utils.js", "types": "./dist/utils.d.ts" }
     }
   }
   ```
3. **Validate before publishing:**
   ```bash
   npm pack --dry-run              # inspect what would be uploaded
   npx publint                    # check exports map correctness
   npx @arethetypesright/cli      # verify ESM/CJS type resolution is correct
   ```
4. **Run `prepublishOnly` gate** — add to `package.json` scripts, chaining the type checker, the
   linter, and the project's own `test` script (never hardcode a specific runner):
   ```json
   { "prepublishOnly": "tsc --noEmit && eslint . && npm test" }
   ```
5. **Publish with provenance** (npm 9.5+, GitHub Actions):
   ```bash
   npm publish --provenance
   ```
   Provenance links the published package to the specific CI workflow run and source commit —
   consumers can verify the package was built from your repo.

## Never

- API keys or tokens as plain text in `.npmrc` committed to the repo.
- `"*"` in version specifiers for published packages (use exact versions in `dependencies`).
- Publishing without a `prepublishOnly` gate.
- `npm install` in CI (use `npm ci`).
