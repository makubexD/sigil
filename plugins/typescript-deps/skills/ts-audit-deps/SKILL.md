---
name: ts-audit-deps
description: "Audit npm dependencies — known CVEs, outdated versions, deprecated packages, unused references, and license compliance (TypeScript)"
when_to_use: "Use before releases, when adding new dependencies, or as a periodic maintenance check — or when the user asks \"are my dependencies up to date\", \"any known CVEs\", \"audit my deps\", or \"check for outdated packages\". Produces a read-only report; no dependency changes are made. Complements ts-security-auditor, which handles code-level (not dependency-level) vulnerabilities."
allowed-tools: Read, Bash, Grep, Glob
argument-hint: "(no arguments)"
context: fork
---

# Audit Dependencies

This skill produces a **read-only npm dependency health report** — it makes no changes. To act on
findings, use `/ts-add-package` to add or update a package, or remove unused deps from `package.json`
manually and run `npm install`.

## Step 1 — Discover dependency manifest

Identify all dependency sources:
- `package.json` — direct `dependencies`, `devDependencies`, `peerDependencies`, `optionalDependencies`.
- `package-lock.json` — resolved transitive graph (if present).
- Workspaces: if `package.json` declares `workspaces`, collect `package.json` from each workspace
  member and report per-workspace counts.

Summarize:
- Total direct runtime dependencies (name + version).
- Total direct dev/test dependencies.
- Total transitive dependency count (from lock file if available).
- Node.js version constraint from `"engines"`.

## Step 2 — Run available tooling

Run all available commands; skip gracefully if not installed:

```bash
# CVE / vulnerability scan (built into npm)
npm audit --omit=dev 2>&1
npm audit 2>&1

# Outdated versions
npm outdated 2>&1

# Unused dependencies (if depcheck is installed)
npx depcheck 2>&1 || echo "depcheck not installed"

# Unused / stale exports (if knip is installed)
npx knip 2>&1 || echo "knip not installed"

# License compliance (if license-checker is installed)
npx license-checker --summary 2>&1 || echo "license-checker not installed"
```

Include all output verbatim in the "Tooling" section.

## Step 3 — Manual review

For each direct runtime dependency not already flagged by tooling, check: version pinned in the
lock file (and is the lock file committed?); maintenance status (last release, open critical
issues, archived/deprecated on npm); transitive footprint (could a Node built-in replace it?);
types availability (bundled `.d.ts` or `@types/*` — missing types force `any` casts, flag as a
risk); ESM/CJS compatibility with the project's module system; and CVEs in the past 12 months.

## Step 4 — Report

```
## Dependency Audit Report

Manifest: package.json  <workspace member list if applicable>
Node.js version: <from engines or .nvmrc>
Direct runtime deps: <N>
Direct dev/test deps: <N>
Transitive deps: <N from lock file>  /  "lock file not present"
Lock file: <committed / missing>

### CVEs / Security vulnerabilities
<npm audit output, or "no vulnerabilities detected">

### Outdated packages
<npm outdated output, or "all up to date">

### Unused dependencies
<depcheck / knip output, or "tool not installed — manual review needed">

### License compliance
<license-checker summary, or "tool not installed — manual review needed">

### Manual findings

#### High
- `<package>@<version>` — <issue>. **Recommendation:** <action>.

#### Medium
- …

#### Low
- …

### Summary
<N> high issues requiring immediate action.
<N> medium issues recommended before next release.
<N> low / informational notes.
```

Omit tiers with no findings.

---

## Applied Rules

### Dependencies (TypeScript)

## Lockfile

Commit `package-lock.json` (or the project's lock file) and use `npm ci` in CI. Never hand-edit the
lockfile. To pin a transitive dependency, use `overrides` in `package.json`:

```json
{
  "overrides": {
    "vulnerable-transitive-dep": ">=2.1.0"
  }
}
```

See `ts-npm` for the full lockfile + security workflow. Optional peer deps go in `peerDependencies` or
`optionalDependencies`.

## Prefer Node Built-Ins

For files, paths, streams, URLs and assertions use the built-ins (`node:fs`, `node:path`,
`node:stream`, `URL`, `node:assert`) rather than a package. If a built-in covers ≥ 80% of the use
case, prefer it.

## Vet Before Adding

After adding a package, run `npm audit` and check the advisory database. Confirm the `exports` map
supports your module system, and preview what else it pulls in with `npm install <pkg> --dry-run`.
See `/ts-add-package` to run the vet-and-wire flow interactively.

## Dependency Updates

Automated update PRs (Dependabot, Renovate) that run the full test suite are the lowest-friction path.
Never merge a dependency update without running the project's full quality gate — discover it from
`package.json` scripts (`check`/`validate`/`ci`), or fall back to type-check + lint + `scripts.test`
(whatever runner that resolves to; never assume Vitest specifically). A major-version bump is a
code-change opportunity, not just a version bump — read the migration guide before merging.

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

### Security (TypeScript)

## Security

- No secrets in source, committed config, logs, error messages or `JSON.stringify` output. Commit `.env.example`
  with placeholders, never `.env`.
- Compare secrets with `crypto.timingSafeEqual` after a length check, never `===`.
- Always set a request timeout. Use `AbortSignal.timeout(ms)` on every outbound `fetch`.
- YAML: `js-yaml` 4+ `load`; upgrade from 3.x.
