---
name: ts-document
description: "Generate or update TSDoc on exported symbols following the project's documented documentation style (TypeScript)"
allowed-tools: "Read Edit Write Bash Grep Glob"
---

## When to Use

Use when exported functions, classes, interfaces, or type aliases are missing TSDoc, or after adding new public API surface — "document this", "add TSDoc", "write docs for this module". Pass a target file; omit to scan for undocumented public exports across the source.

**Arguments:** [file-or-module] (optional)

# Document

**Target:** the request you were given

## Step 1 — Resolve target

If `the request you were given` is provided, use it as the target file or module. If empty, discover the source root
from `package.json`. Scan for exported symbols missing TSDoc:

```bash
grep -rn "^export " src/ --include="*.ts" --include="*.tsx" -l
```

List the top candidates by undocumented export count and ask the user to choose before proceeding.

## Step 2 — Discover documentation style

Do not assume. Read in order:
1. `AGENTS.md` and any rules files present for stated documentation conventions.
2. `package.json` for TypeDoc or API Extractor configuration.
3. 2–3 existing TSDoc comments in the codebase to determine the project's style and tag usage.

Default to standard TSDoc tags (`@param`, `@returns`, `@throws`, `@remarks`, `@deprecated`) if no
style is documented.

## Step 3 — Read the target

Identify exported functions/classes/interfaces/type aliases/constants missing TSDoc (`/** … */`)
or with incomplete TSDoc (missing `@param`/`@returns`/`@throws` where relevant); interfaces that
define behavioral contracts (document the invariants implementers must uphold); and whether a
file-level module comment is needed. Do not touch private/internal symbols unless genuinely
non-obvious.

## Step 4 — Write documentation

For each symbol needing documentation:

**One-liner (trivial cases):**
```typescript
/** The default timezone used when none is specified in config. */
export const DEFAULT_TIMEZONE = "UTC";
```

**Full TSDoc (non-trivial functions and interfaces):**
```typescript
/**
 * Normalizes raw calendar events into timesheet rows for the given date window.
 *
 * Applies deduplication (same-start events → longest retained), local-timezone
 * conversion, status filtering, and daily-cap rounding. The returned rows are
 * sorted by start time within each day.
 *
 * @param events - Raw calendar events, all in UTC.
 * @param config - Normalization settings including timezone and accepted statuses.
 * @param from - First day of the window (inclusive), in config timezone.
 * @param to - Last day of the window (inclusive), in config timezone.
 * @returns Normalized rows sorted by date and start time.
 * @throws {ConfigError} If config.timezone is not a valid IANA zone name.
 */
export function normalize(
  events: readonly CalendarEvent[],
  config: Config,
  from: Date,
  to: Date,
): TimesheetRow[] { … }
```

Rules:
- Never restate the function name as the entire summary (`/** Get the user. */` for `getUser`).
- Document **why** or **what the contract is**, not how the implementation works.
- `@param` for every non-obvious parameter (units, ranges, formats, side effects).
- `@returns` when the return value has a contract beyond the type (e.g. "sorted ascending").
- `@throws` only for exceptions the **caller** needs to handle.
- `@deprecated` with a migration note when a symbol is being phased out.
- Summary line ≤ 72 characters.

## Step 5 — Run and report

Run ESLint on the target (if a tsdoc/jsdoc plugin is configured) and `tsc --noEmit` to catch any
import/type errors introduced by the edits. Emit:

```
## Documentation Report

Target: <file>
Doc comments added: <N>
Doc comments updated: <N>
Still undocumented: <N> (list them)
Lint: ✅ passed  /  ❌ <error>  /  ⏭ not configured
Type check: ✅ passed  /  ❌ <error>
```

---

## Coding guidelines to apply

### Documentation (TypeScript)

## TSDoc

- Every exported symbol has a TSDoc comment (`/** ... */`) in the style of the project's doc tool (TypeDoc, API
  Extractor). One line for an obvious function; `@param`, `@returns` and `@throws` when units, ranges, side effects
  or the caller's contract are not obvious from the types.
- An interface that is a behavioral contract documents the invariants implementers must keep.
- Don't restate the name (`/** Get the user. */`), the types, or implementation steps that will drift. A comment
  says why, not what.
- A module with non-obvious scope gets a one- or two-sentence header ending in `@module`.
- Deprecate an exported symbol with `@deprecated Use X instead.` and keep it working for at least one release.
- A package README covers what it does, install and quickstart, required environment variable names (never
  values), and the test and quality-gate commands.
- When a signature, return type or thrown error changes, update the TSDoc in the same commit; update the README
  when install steps, CLI flags or required environment variables change.
