---
name: py-generate-tests
description: "Write or review unit and integration tests in a Python project — project layout, fixtures, parametrize, mocking, and async test patterns."
allowed-tools: "Read Edit Write Bash Grep Glob"
---

## When to Use

Use when adding, updating, or reviewing tests in a Python project — e.g. "write tests for this service", "add pytest fixtures", "review my test coverage".

**Arguments:** [file-or-module] (optional)

# Generate Tests (Python)

**Target:** the request you were given

## Step 1 — Resolve target

If `the request you were given` is provided, use it as the target module or package. If empty, find source
modules under `src/` (or the package root in `pyproject.toml`) that have no matching
`tests/**/test_<module>.py`; present the top candidates and ask the user to choose before proceeding.

## Step 2 — Discover the runner and layout

Read what the project uses rather than assuming: `[tool.pytest.ini_options]` in `pyproject.toml`,
`pytest.ini` or `setup.cfg`, an existing `conftest.py`, and 2–3 existing test files for the real
layout, fixture style and assertion idioms.

## Step 3 — Read the target

Identify every public function, class and method (the test subjects), the external dependencies
(network, filesystem, clock, environment — the mock boundaries), and the branches, edge cases and
error paths that need coverage.

## Step 4 — Write tests

Follow the pytest conventions in `py-testing` (layout, fixtures and scopes, Arrange / Act / Assert,
parametrize, mocking, async tests, expected exceptions), adapted to what Step 2 found in the repo.

- Write to the mirrored path (`src/myapp/services/user_service.py` →
  `tests/services/test_user_service.py`); create the containing directory if it does not exist.
- Give each public subject from Step 3 a happy-path test, then one test (or `parametrize` case) per
  branch, edge case and error path.
- Mock only the boundaries Step 3 identified; reuse fixtures from an existing `conftest.py` before
  adding new ones, and add a new fixture to `conftest.py` only when a second test file needs it.
- Skip private helpers, trivial properties and third-party internals.

```python
# Example — mirror the fixture and assertion style Step 2 found.
@pytest.fixture
def user_service(user_repo: FakeUserRepository) -> UserService:
    return UserService(repo=user_repo)

def test_get_user_returns_user_when_found(user_service, user_repo):
    # Arrange
    user_repo.add(User(id=42, name="Alice"))

    # Act
    result = user_service.get_user(42)

    # Assert
    assert result.name == "Alice"
```

## Step 5 — Run and report

Run the discovered test command for the new file (`pytest <path> -q`, or the project's own script).
If a new test fails, decide whether the test or the code is wrong: fix a wrong test, but never weaken an assertion to make it pass; report a suspected bug instead. Then emit:

```
## Test Generation Report

Target: <source module>
Tests written to: <test file>
Tests written: <N>
Result: ✅ <N> passed  /  ❌ <detail>
```

---

## Coding guidelines to apply

### Testing (Python)

## Testing (pytest)

- `tests/` mirrors the source tree, one `test_<module>.py` per module; shared fixtures live in `conftest.py`,
  which is never imported.
- Name tests `test_<unit>_<condition>_<outcome>`; one behavior per test, arrange-act-assert.
- Setup is a pytest fixture, not `TestCase.setUp`; `yield` when it needs teardown. Use the narrowest scope that
  works: wider than `function` only for read-only or reset state. `autouse` only for cross-cutting resets.
  A factory fixture when a test needs several instances; `tmp_path` instead of writing to the working tree.
- Same logic with different inputs is one `@pytest.mark.parametrize` test, not copies.
- Mock only boundaries you own (an HTTP client, a repository), never third-party internals or the unit under
  test. `mocker`/`AsyncMock` for patches, `monkeypatch` for env and module settings, a frozen or injected clock
  instead of `datetime.now()`.
- Async tests: `@pytest.mark.asyncio`, or `asyncio_mode = "auto"` in `[tool.pytest.ini_options]`.
- `with pytest.raises(Error, match="...")`, so the wrong message fails too.
- Tests pass in any order and under `pytest -n auto`; order dependence is a shared-state bug.
- Don't test third-party internals, private functions or trivial `__repr__`s.
- Read the coverage floor from `[tool.coverage.report] fail_under`; don't assume one. Use
  `pytest --cov=src --cov-report=term-missing` to find real gaps first.
