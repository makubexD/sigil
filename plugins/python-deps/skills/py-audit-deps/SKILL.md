---
name: py-audit-deps
description: "Audit PyPI dependencies — known CVEs (pip-audit), outdated versions, unmaintained packages, unused imports, and license compliance (Python)"
when_to_use: "Use to check for known CVEs, outdated packages, and license issues in a Python project's dependencies. Fires for \"are there any known CVEs\", \"audit dependencies\", \"check for vulnerable packages\", or before a release."
allowed-tools: Read, Bash, Grep, Glob
argument-hint: "(no arguments)"
context: fork
---

# Audit Dependencies

Read-only audit — reports findings, does not modify `pyproject.toml` or the lock file.

## Step 1 — Discover dependency manifest

Locate `pyproject.toml` and the lock file (`uv.lock`/`poetry.lock`). List declared runtime
dependencies from `[project.dependencies]` and dev dependencies from `[dependency-groups]`.

## Step 2 — Run available tooling

### CVE scan

```bash
pip-audit 2>&1
```
If `pip-audit` isn't installed, note that in the report and recommend `uv tool install pip-audit`
(or `pipx install pip-audit`) rather than fabricating results.

If using `uv`:
```bash
uv export --format requirements-txt --no-hashes | pip-audit -r - 2>&1
```

### Outdated packages

```bash
uv pip list --outdated 2>&1   # or: pip list --outdated
```
Flag packages more than 2 major versions behind, or with no release in 18+ months.

### Unused dependencies

```bash
deptry . 2>&1   # cross-references imports against declared dependencies
```
If `deptry` isn't available, cross-reference manually: for each declared dependency, `grep -rn
"^import <pkg>\|^from <pkg>" src/` and flag any with zero matches.

## Step 3 — Manual review

### License compliance

For each direct dependency, check its declared license (via `pip show <pkg>` or the PyPI page).
Flag any GPL/AGPL-licensed dependency for review if the project is proprietary/commercial, and flag
any dependency with no declared license at all.

## Step 4 — Report

```
## Dependency Audit Report

### CVEs / Security vulnerabilities
<pip-audit output, or "None found" / "pip-audit not installed — recommend installing it">

### Outdated packages
- `<package>` — installed <version>, latest <version> [<N> major versions behind / stale since <date>]

### Unused dependencies
- `<package>` — declared but no import found

### License compliance
- `<package>` — <license>, flagged because <reason>

### Manual findings

#### High
- `<package>` — <issue>. **Recommendation:** <action>.

#### Medium
...

#### Low
...

### Summary
<N> critical/high issues requiring immediate action.
<N> medium issues recommended before next release.
<N> low/informational notes.
```

Omit sections and tiers with no findings.

---

## Applied Rules

### Dependencies (Python)

## Prefer the Standard Library Before Adding a Package

Before adding a dependency, check whether the stdlib already covers the need: `pathlib`, `json`,
`dataclasses`, `functools`, `itertools`, `datetime` (with `zoneinfo` for timezones, 3.9+),
`urllib.request` for simple HTTP, `unittest.mock`, `argparse`. A dependency adds supply-chain risk
and install-time cost the stdlib does not.

## Pin Versions and Commit the Lock File

Declare dependencies in `pyproject.toml` under `[project.dependencies]` / `[dependency-groups]`.
Use `uv` or `poetry` to generate and commit a lock file (`uv.lock` / `poetry.lock`) — it pins the
full transitive graph, not just the direct dependencies a loose `requirements.txt` records.

```bash
uv add httpx              # adds + resolves + updates uv.lock
uv sync --locked          # CI: install exactly what the lock file specifies, fail on drift
```

If the project still uses bare `requirements.txt`, pin exact versions (`httpx==0.27.0`, not
`httpx>=0.27`) and generate it with `pip-compile` (from `pip-tools`) rather than hand-editing, so
transitive pins stay reproducible.

## Separate Runtime from Dev Dependencies

Use `pyproject.toml`'s `[dependency-groups]` (PEP 735) or `[project.optional-dependencies]` to keep
test/lint/type-check tooling out of the production install:

```toml
[project]
dependencies = ["httpx>=0.27", "pydantic>=2.0"]

[dependency-groups]
dev = ["pytest>=8.0", "ruff>=0.6", "mypy>=1.11"]
```

Install dev tools with `uv sync --group dev`; production/container installs should use
`uv sync --no-group dev` (or `pip install .` against a wheel with only `dependencies`).

## Vet Before Adding

When adding a new dependency:
1. Confirm it is actively maintained (recent PyPI release, issues addressed, not archived).
2. Check for known CVEs: `pip-audit` (or `uv pip audit` once available) against the resolved set.
3. Review its transitive footprint — a small helper that pulls in a large dependency tree is a cost.
4. Confirm the license is compatible with the project (MIT/BSD/Apache typically fine; GPL/AGPL needs
   review for commercial distribution).
5. Prefer packages that ship type stubs (`py.typed` marker) so `mypy` can check call sites.

See `py-add-package` for an automated vet-and-wire workflow.

## Remove Unused Dependencies

Unused entries in `[project.dependencies]` are dead weight and a supply-chain risk. Audit with
`deptry` (cross-references imports against declared dependencies) periodically, and re-run
`uv sync`/`uv lock` after removing an entry to refresh the lock file.

## Dependency Updates

Keep dependencies reasonably current — unmaintained pins accumulate CVEs. Prefer automated update
PRs (Dependabot, Renovate) that run the full test suite before merging. Never merge a dependency
update without running the quality gate (`ruff check . && mypy . && pytest`) first. A major-version
bump is a code-change opportunity — read the changelog before merging, not just the diff.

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

### Security (Python)

## Security

- No secrets in source, committed config, logs, exceptions or `__repr__`. Read them from the environment
  (`pydantic-settings` or `os.environ["NAME"]`) and fail fast; no `os.environ.get("TOKEN", "dev-token")` fallback.
  Commit `.env.example` with placeholders, never `.env`.
- No `pickle` from outside your control, `yaml.safe_load` (or `Loader=yaml.SafeLoader`), never plain `yaml.load`, no `eval`/`exec` on external data
  (`ast.literal_eval` for literals).
- Every outbound HTTP call sets a timeout; never `verify=False` outside local tests.
