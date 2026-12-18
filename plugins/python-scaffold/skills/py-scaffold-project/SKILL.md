---
name: py-scaffold-project
description: "Scaffold a new Python package in an empty directory with src layout, pyproject.toml, uv-managed venv, ruff/mypy config, and a starter test"
when_to_use: "Use when starting a brand-new Python package from scratch. Fires for \"scaffold a new Python package\", \"create a new Python project\", or \"set up a Python package called X\". Not for adding a package to an existing repo or monorepo (use py-add-project) or a feature to an existing project."
allowed-tools: Read, Edit, Write, Bash, Grep, Glob
argument-hint: "<package-name>"
disable-model-invocation: true
---

# Scaffold Project

**Package name:** $ARGUMENTS

## Step 1 — Confirm the target directory is empty

If the target directory already contains a `pyproject.toml` or `.git/`, stop and ask before
overwriting — this skill is for a genuinely new package, not retrofitting an existing one.

## Step 2 — Create the project structure

```
<package-name>/
  pyproject.toml
  README.md
  .gitignore
  src/
    <package_name>/
      __init__.py
  tests/
    __init__.py
```

Use the snake_case form of the package name for the importable package directory
(`sigil-metrics` → `src/sigil_metrics/`), matching `py-project-layout`'s src-layout convention.

## Step 3 — Configure tooling

### Write `pyproject.toml`

```toml
[project]
name = "<package-name>"
version = "0.1.0"
description = ""
requires-python = ">=3.11"
dependencies = []

[dependency-groups]
dev = ["pytest>=8.0", "ruff>=0.6", "mypy>=1.11"]

[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"

[tool.ruff]
line-length = 100

[tool.mypy]
strict = true

[tool.pytest.ini_options]
testpaths = ["tests"]
```

### Initialize the environment

```bash
cd <package-name>
uv venv
uv sync --group dev
```

## Step 4 — Write a starter test and README

```python
# tests/test_smoke.py — confirms the package imports cleanly; replace once real functionality exists
def test_package_imports():
    import <package_name>  # noqa: F401
```

Write `.gitignore` per `py-git`'s standard additions, and a minimal `README.md`: package name,
one-sentence description, install command (`uv sync`), and how to run tests (`uv run pytest`).

## Step 5 — Verify

```bash
uv run ruff check . && uv run mypy . && uv run pytest
```

## Step 6 — Report

```
## Scaffold Report

Package: <package-name>
Layout: src layout, package src/<package_name>/

### Created
- pyproject.toml, README.md, .gitignore
- src/<package_name>/__init__.py
- tests/test_smoke.py

### Verification
✅ ruff, mypy, pytest all pass on the scaffold
```

---

## Applied Rules

### Project Layout (Python)

## Project Layout

- A package uses the `src/` layout (`src/<pkg>/`, `tests/` beside it); a flat root is only for a small script.
- `pyproject.toml` is the one manifest: metadata, dependencies and `[tool.*]` config. Don't add `setup.py`,
  `setup.cfg`, `.flake8`, `mypy.ini` or `pytest.ini`.
- Dependencies point inward: `domain/` never imports `api/` or `infrastructure/`; only `core/` (config, wiring)
  is imported everywhere.
- Configuration is one typed `pydantic-settings` object (or Django settings) validated at startup, not
  `os.environ[...]` read inside business logic.
- Console scripts go in `[project.scripts]`.
- One virtual environment per project (`uv venv` + `uv sync` from `uv.lock`); never the system Python.
- `tests/` mirrors the package: `src/<pkg>/domain/pricing.py` is tested in `tests/unit/domain/test_pricing.py`.
