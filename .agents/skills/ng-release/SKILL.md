---
name: ng-release
description: "Prepare an Angular library release — verify quality gates, generate a changelog from git log, and propose a version bump"
allowed-tools: "Read Bash Grep Glob"
---

## When to Use

Run manually via `/ng-release <version>` before cutting a release tag — e.g. "prepare a release", "cut version 1.2.0". Pass the target version number as the argument; omit it to get a suggested bump from recent commits. Does not tag, push, or publish — produces a checklist and changelog draft for human review.

**Arguments:** <version> (e.g. 1.2.0)

# Release Preparation

**Target version:** the request you were given

> This skill is **user-invoked only** (`disable-model-invocation: true`). It prepares
> the release but does **not** create a tag, push to remote, or publish to a registry.
> All final actions require human confirmation.

## Step 1 — Verify quality gates

Discover and run the project's full quality gate, **angular-eslint first**:

```bash
# Prefer a discovered package.json "check" script. Fallback triple:
#   ng lint            (angular-eslint; falls back to eslint .) — required
#   tsc --noEmit       (full strictTemplates check via `ng build`)
#   vitest run         (or ng test --watch=false)
# Optional, only if configured: prettier --check . / biome check . (never fails the gate when absent)
```

**If any required gate fails: stop and report.** Do not proceed — a release with failing gates is blocked. A missing formatter is not a failure; note it and continue.

For a publishable library, also confirm the package builds: `ng build <lib>` (ng-packagr), and consider running `ng-api-compat-reviewer` to confirm the SemVer bump matches the surface diff.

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
1. Read the current version from `package.json` (`"version"`).
2. Read recent commits (Step 4) and suggest a bump:
   - Any `feat:` commit → minor bump (0.X.0).
   - Only `fix:` / `refactor:` / `chore:` / `perf:` commits → patch bump (0.0.X).
   - Breaking change (`BREAKING CHANGE:` in a commit body, or a Breaking finding from `ng-api-compat-reviewer`) → major bump (X.0.0).
Ask the user to confirm the version before proceeding.

## Step 4 — Generate changelog

```bash
git log <last-tag>..HEAD --oneline --no-merges
```

If no tag exists, use the first commit: `git log --oneline --no-merges`.

Group commits by type and produce a changelog section:

```markdown
## [<version>] — <today's date>

### Features
- <summary of feat: commits>

### Bug Fixes
- <summary of fix: commits>

### Refactoring
- <summary of refactor: commits>

### Other
- <perf, chore, docs, ci, test commits>
```

Omit sections with no entries.

## Output Release Checklist

```
## Release Checklist — v<version>

### Quality gates
✅ lint passed  /  ✅ types passed  /  ✅ tests passed (<N> tests, <coverage>%)
Formatter: ✅ / ⏭ none configured
Library build: ✅ / ⏭ n/a

### Working tree
✅ clean  /  ❌ uncommitted changes — resolve before releasing

### Version
Current: <current-version>
Proposed: <target-version>
Bump type: <major / minor / patch>

### Changelog draft
<markdown changelog section from Step 4>

### Next steps (human action required)
1. Review and edit the changelog above.
2. Update `version` in `package.json` to `<target-version>`.
3. Commit: `git commit -m "chore: release v<target-version>"`
4. Tag: `git tag -a v<target-version> -m "Release v<target-version>"`
5. Push: `git push origin main --tags`
6. Publish (if applicable): `npm publish` (or `npm publish` from the built library `dist/`).
```

---

## Coding guidelines to apply

### Conventions (Angular)

- Annotate every public method's parameters and return type. `unknown`, narrowed before use, not `any`; an untyped
  third-party value gets a narrow interface.
- `strict`, `noImplicitOverride` and `strictTemplates` stay on. `@ts-expect-error` with a reason, never
  `@ts-ignore`.
- Absence is `T | undefined` (or `null`, as the codebase does), never a sentinel; no `!` without a comment saying
  why the value is defined.
- `readonly` fields and `ReadonlyArray<T>`; never mutate an input or an emitted object in place.
- Files are `kebab-case.type.ts` (`user-profile.component.ts`, `auth.service.ts`) with the matching class suffix;
  selectors carry the `prefix` from `angular.json`.
- Dependency injection follows the file's existing style: `inject()` in standalone code, `private readonly`
  constructor parameters in NgModule code. Never both in one file.
- Shared behavior is a service, a directive or a function, not a base component; no class with only static
  methods.
- `import type` for type-only imports; named exports, not default. A dynamic `import()` is for lazy routes, never
  to hide a circular import.
- No mutable module-level state: hold it in a service. A getter never mutates.
- `const` by default, never `var`; no empty `catch`; an expected outcome is a typed return value, not a throw.

### npm (Angular)

This rule is the package-manager mechanics. Which dependencies to take, how to vet them, the
runtime/dev/peer split, and Angular version lockstep as a policy are in `ng-dependencies`; this rule
does not repeat them.

This rule names npm's commands and files. In a repo whose lockfile is `bun.lock`, `pnpm-lock.yaml` or `yarn.lock`,
apply each point with that tool's equivalent, and never run `npm install` there: it writes a second lockfile.

## Framework Packages Move Only Through `ng update`

Never change an `@angular/*` version in `package.json` by hand, and never run
`npm install @angular/core@<version>` on its own. `ng update` rewrites the versions **and** runs the
migration schematics; a hand bump skips the schematics and leaves code written for the old major.

```bash
ng update                                   # list what is outdated and what can be updated
ng update @angular/core @angular/cli        # framework + CLI together, one major at a time
ng update @angular/material                 # CDK/Material after the core update
```

- Every `@angular/*` package in `package.json` carries the **same version** (and the same range
  operator). A mixed set (`@angular/core@20.1` next to `@angular/forms@20.0`) is a defect, even
  when it installs.
- Move one major per `ng update` run and commit between majors — the schematics assume a single step.
- Run `ng update` on a clean working tree, so the schematic diff is reviewable on its own.

## Peer Dependencies Track the Angular Major

npm 7+ installs peer dependencies and fails the install on a conflicting peer range. When that
happens, fix the graph — upgrade or replace the package whose peer range excludes the project's
Angular major. Do not add `--legacy-peer-deps` or `--force`, and do not set `legacy-peer-deps=true`
in `.npmrc`: both silently install an Angular-aware package against a major it was never built for.

For a publishable library, declare `@angular/*` in `peerDependencies` with a range that covers the
majors the library is tested against (`"^20.0.0"`), and keep `tslib` as its only runtime dependency
unless the library truly needs more.

## Lockfile and `npm ci`

Commit `package-lock.json` and install with `npm ci` in CI and release builds. Never hand-edit the
lockfile; regenerate it with `npm install` (or `ng update`) and commit it with the `package.json`
change that caused it. The lockfile owns what is installed; the `package.json` range only governs
what the next update may pick.

## Pin the Package Manager in `angular.json`

When the workspace uses something other than npm, set it once in `angular.json` so `ng add`,
`ng update`, and `ng new` schematics install with the same tool and write the same lockfile:

```json
{ "cli": { "packageManager": "pnpm" } }
```

One workspace, one package manager, one lockfile. A second lockfile (`yarn.lock` next to
`package-lock.json`) is a defect — delete the one the configured manager does not produce. Declare
the version too, with `"packageManager": "pnpm@<version>"` in `package.json`, so Corepack and CI
use the same release.

## Transitive Pinning with `overrides`

When a transitive dependency carries a vulnerability and the direct dependency has not shipped a
fix, force a safe version with `overrides` rather than editing the lockfile:

```json
{
  "overrides": {
    "vulnerable-transitive-dep": ">=2.1.0"
  }
}
```

Never use `overrides` to force an `@angular/*` version or to bypass a peer-range conflict on an
Angular package — that is the hand bump the `ng update` section forbids. Record why the override
exists (in `SECURITY.md` or the PR description, since JSON has no comments) and remove it once the
direct dependency ships the fix.

## `npm audit` as a Gate

Run `npm audit` in CI, not only when vetting a new package:

```bash
npm audit --omit=dev              # production tree; block on high/critical
npm audit                         # full tree; report dev-tool findings
```

Most Angular dev-tree findings sit under the build toolchain and never reach the browser bundle;
triage them, but do not let them block a release the way a runtime finding does. Never run
`npm audit fix --force` — it applies breaking majors, including to `@angular/*` packages, outside
`ng update`. See the `ng-audit-deps` skill for the full dependency audit.

## Lifecycle Scripts and Engines

- `postinstall` and `prepare` scripts run on every install. Read a new package's scripts before
  adding it, flag any new dependency that adds a `postinstall` for review, and remove the old
  `postinstall: ngcc` step from workspaces upgraded from Angular 12 or earlier — ngcc no longer exists.
- Declare `engines.node` in `package.json` with the Node range the Angular CLI version supports, pin
  it locally with `.nvmrc` / `.node-version`, and enforce it in CI (`engine-strict=true` in `.npmrc`).
  An unsupported Node fails `ng build` with an unhelpful error.

## `.npmrc` Token Hygiene

Never commit a registry token. Reference it from the environment and scope the private registry to
its package scope only, so an internal package name cannot resolve from the public registry:

```ini
@myorg:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NPM_TOKEN}
```

## Publishing a Library: from `dist/`, Never the Root

A library is built by ng-packagr (`ng build <lib>`) into the Angular Package Format under
`dist/<lib>/`. That folder holds the generated `package.json`, the FESM bundles, the typings and the
`exports` map — publish it, never the library's source folder or the workspace root.

```bash
ng build my-lib --configuration production
cd dist/my-lib
npm pack --dry-run                # inspect exactly what will be uploaded
npm publish --provenance
```

- Do not hand-write `exports`, `main`, `module`, or `typings` in the library's source
  `package.json` — ng-packagr generates them; hand-written fields conflict with the APF layout.
  Extra shipped assets go in `ng-package.json` `assets`, not in a `files` list.
- Guard against an accidental root publish: keep `"private": true` in the workspace root
  `package.json`.
- Gate publishing on the project's quality gate and a production build of the library. The
  `ng-release` skill drives the release checklist; `ng-api-compat-reviewer` confirms the SemVer bump.

## Never

- An `@angular/*` version changed outside `ng update`, or two `@angular/*` packages on different versions.
- `--legacy-peer-deps` / `--force` to get past an Angular peer conflict.
- `npm install` in CI, or a hand-edited lockfile.
- Two lockfiles in one workspace.
- `npm publish` from the library source folder or the workspace root.
- A registry token in a committed `.npmrc`.
