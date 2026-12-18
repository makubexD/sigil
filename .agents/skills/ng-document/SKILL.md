---
name: ng-document
description: "Generate or update TSDoc and module-level documentation for Angular code, following the project's documented documentation style"
allowed-tools: "Read Edit Write Bash Grep Glob"
---

## When to Use

Run via `/ng-document [file]` when public symbols, components, or services are missing TSDoc — e.g. "document this service", "find undocumented public API". Omit the argument to scan the whole source for undocumented symbols.

**Arguments:** [file-or-module] (optional)

# Document

**Target:** the request you were given

## Step 1 — Resolve target

**If `the request you were given` is provided:** treat it as the target file or module.

**If `the request you were given` is empty:**
1. Discover the source root (from `angular.json` or `package.json`).
2. Scan for exported symbols, components, and services that lack TSDoc:
   ```bash
   grep -rn "export \(class\|function\|const\|interface\|type\|enum\)" <source-root> --include="*.ts"
   ```
3. List the top candidates (most undocumented symbols) and ask the user to choose.

## Step 2 — Discover documentation style

Do **not** assume a style. Discover it:
- Read `AGENTS.md` and any rules files present.
- Check for Compodoc config (`.compodocrc*`, a `compodoc` script in `package.json`) and any TSDoc/eslint-jsdoc config.
- Read 2–3 existing doc comments to match the in-use tag conventions.
- If no style is in use, default to **TSDoc** (`@param` / `@returns` / `@throws` / `@remarks` / `@deprecated`).

## Step 3 — Read the target

Read the target file fully. Identify:
- Exported classes, functions, methods, interfaces, types, enums that are **missing** TSDoc — primary targets.
- Component **`@Input`/`@Output`** and signal **`input()`/`output()`/`model()`** — document each contract (range, units, default, required).
- Public service methods and any `InjectionToken` — document what they provide and the expected lifetime.
- Items with **incomplete** docs (missing `@param`, `@returns`, or `@throws`).
- Module/file header: present and accurate, or absent/stale.

Do not touch private helpers unless their purpose is genuinely non-obvious.

## Step 4 — Write documentation

For each missing or incomplete doc comment:

**One-liner (trivial):**
```ts
/** Return true if `d` falls on Saturday or Sunday. */
export function isWeekend(d: Date): boolean { … }
```

**Full TSDoc (non-trivial):**
```ts
/**
 * Merge calendar and dev-activity rows into a unified daily timeline.
 *
 * Calendar rows are preserved verbatim. Dev-activity rows fill the remaining
 * time up to the daily cap, in ticket order; rows crossing the cap are truncated.
 *
 * @param calRows - Ordered calendar rows.
 * @param devRows - Ordered dev-activity rows.
 * @returns A merged list sorted by start time.
 * @throws RangeError if the inputs contain overlapping time ranges.
 */
export function mergeTimeline(calRows: CalRow[], devRows: DevRow[]): TimesheetRow[] { … }
```

**Component contract:**
```ts
/** Current rating, 0–5 inclusive. Values outside the range are clamped. */
readonly value = input.required<number>();
```

**Rules:**
- Never restate the symbol name as the entire summary (`getUser()` + `/** Get the user. */`).
- Document *why* and *what contract*, not *how* (implementation details drift).
- Keep the summary line ≤ 72 characters.
- `@throws`: only document errors the caller must handle.

## Step 5 — Run and report

Run the project's lint/type command to verify the new docs compile and satisfy any doc lint rules
(check `package.json` scripts; fallback `ng lint` / `npx eslint <file>` and `tsc --noEmit`).

```
## Documentation Report

Target: <file-or-module>
Doc comments added: <N>
Doc comments updated: <N>
Still undocumented: <N> (list them)
Lint / type check: ✅ passed / ❌ failed
```

---

## Coding guidelines to apply

### Documentation (Angular)

## TSDoc

- Every exported class, function, method, interface, type and enum has a TSDoc comment with the standard tags
  (`@param`, `@returns`, `@throws`).
- Every `@Input()` / `@Output()` and signal `input()` / `output()` / `model()` states its contract: expected
  values, units, default, and whether it is required. Every `InjectionToken` says what it provides and its
  lifetime.
- Don't restate the symbol name, the types, or implementation steps that will drift. A comment says why, not what.
- A file whose responsibility is not obvious from its name starts with a one-line summary comment.
- Deprecate a public export, selector or input with `@deprecated` and keep it working for at least one release.
- A README covers what the project does, install and quickstart (`npm ci`, `ng serve`), required runtime config
  names (never secret values), and the test and quality-gate commands.
- When a signature, thrown error or a component's input and output surface changes, update the TSDoc in the same
  commit; update the README when install, usage or runtime config change.
