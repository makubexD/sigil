---
name: py-release
description: "Prepare a PyPI release — verify quality gates, generate a changelog from git log, and propose a version bump with SemVer classification (Python)"
allowed-tools: "Read Bash Grep Glob"
---

## When to Use

Run manually via `/py-release <version>` before cutting a release tag — e.g. "prepare a release", "cut version 2.1.0", "generate a release checklist". Pass the target version number as the argument; omit it to get a suggested bump from recent commits. Does not tag, push, or publish — produces a checklist and changelog draft for human review. Complements py-api-compat-reviewer, which determines the correct SemVer bump from the public API diff.

**Arguments:** <version> (e.g. 2.1.0)

# Release Preparation

**Target version:** the request you were given

> This skill is **user-invoked only** (`disable-model-invocation: true`). It prepares
> the release but does **not** create a tag, push to remote, or publish to a registry.
> All final actions require human confirmation.

## Step 1 — Verify quality gates

Discover the combined gate: `ruff check . && ruff format --check . && mypy . && pytest`. Run it as a
single sequence; fall back to individual tools only if the project has a documented custom gate
command (check `pyproject.toml`'s `[tool.hatch.envs.default.scripts]` or a `Makefile`/`tox.ini`
target first).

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
1. Read the current version — from `[project] version` in `pyproject.toml` if static, or from the
   latest git tag if `[tool.hatch.version] source = "vcs"` (dynamic versioning).
2. Read recent commits (Step 4) and suggest a version bump:
   - Any `feat:` commit → **minor** bump (`X.Y+1.0`).
   - Only `fix:` / `refactor:` / `chore:` / `perf:` commits → **patch** bump (`X.Y.Z+1`).
   - A commit body containing `BREAKING CHANGE:` → **major** bump (`X+1.0.0`).
   - A `py-api-compat-reviewer` report with Breaking findings → **major** bump regardless.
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
- <summary of BREAKING CHANGE commits or py-api-compat-reviewer Breaking findings>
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

If a `py-api-compat-reviewer` report was produced for this branch, include its SemVer
recommendation and confirm it matches the proposed version bump. If not, suggest running it:

```
Note: py-api-compat-reviewer was not run. For published packages, run it before releasing to
confirm no unintentional breaking changes to the public API surface.
```

Also run `pip-audit` (see `py-packaging`) as part of the release gate — never publish a version with
a known-vulnerable resolved dependency.

## Output Release Checklist

```
## Release Checklist — v<version>

### Quality gates
✅ ruff check: passed  /  ❌ <failure detail>
✅ ruff format --check: passed  /  ❌ N files differ
✅ mypy: passed  /  ❌ <failure detail>
✅ pytest: passed  /  ❌ <failure detail>
✅ pip-audit: no known vulnerabilities  /  ⚠ N flagged

### Working tree
✅ clean  /  ❌ uncommitted changes — resolve before releasing

### Version
Current: <current-version>
Proposed: <target-version>
Bump type: <major / minor / patch>
API compat: <py-api-compat-reviewer SemVer recommendation, or "not run">

### Changelog draft
<markdown changelog section from Step 4>

### Next steps (human action required)
1. Review and edit the changelog above; paste into CHANGELOG.md.
2. Update the version (pyproject.toml, or tag if using vcs-derived versioning).
3. Commit: git commit -m "chore: release v<target-version>"
4. Tag:    git tag -a v<target-version> -m "Release v<target-version>"
5. Push:   git push origin main --tags
6. Build & publish:
           uv build && uv publish --token "$PYPI_TOKEN"
           (or trusted publishing via CI, if configured)
```

---

## Coding guidelines to apply

### Conventions (Python)

- Annotate every function signature and public variable; `X | None`, not `Optional[X]`.
- Structured data is a `@dataclass` or `TypedDict`, not a dict with string keys.
- No mutable default arguments: `def f(items=None)` and set it inside.
- `with` for anything that needs cleanup; `pathlib.Path`, not `os.path`.
- Raise a specific exception (`ValueError`, a custom subclass), never bare `Exception`.
- PEP 8 names (`snake_case`, `PascalCase` classes, `UPPER_SNAKE` constants, `_private`), enforced by `ruff`'s `N`
  rules; imports sorted stdlib, third-party, local by `ruff`/`isort`.

### Packaging (Python)

## Audit the Locked Set

Run `pip-audit` against the locked dependency set before a release or a deploy; it checks the
resolved environment against the PyPA advisory database:

```bash
uv export --format requirements-txt | pip-audit -r -
```

See `py-audit-deps` for the full dependency audit.

## Published Packages Only

The rest of this rule applies only to a project that is built and published as a package: its
`pyproject.toml` has a `[build-system]` table and a release uploads it to an index. An application
that is deployed as a container, a service or a script needs none of it: never add a build backend,
a `py.typed` marker or a publish step to one.

- **Build backend.** Declare a PEP 517 backend in `[build-system]` (`hatchling`, `setuptools`, or
  `poetry-core` when the project already uses Poetry); never rely on an implicit `setup.py` build.
- **One version source.** Read the version from one place (`__version__`, or git tags through
  `hatch-vcs` / `setuptools-scm`); a hand-kept `version =` in `pyproject.toml` drifts from the tag.
- **sdist and wheel.** Build both (`uv build` or `python -m build`) and check that the sdist holds
  everything needed to build from source.
- **Publishing.** Prefer PyPI Trusted Publishing (OIDC) over a stored token; otherwise use a
  project-scoped API token kept as a CI secret, never a personal password. Publish to TestPyPI first
  for a new package or a change to packaging.
- **`py.typed`.** A package that ships type hints includes an empty `py.typed` marker and declares
  it as package data, or type checkers treat the installed package as untyped.

See `py-release` (python-library pack) for the release workflow.
