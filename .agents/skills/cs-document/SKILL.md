---
name: cs-document
description: "Generate or update XML doc comments and module-level documentation following the project's documented docstring style (.NET / C#)"
allowed-tools: "Read Edit Write Bash Grep Glob"
---

## When to Use

Run via `/cs-document [file]` when public members are missing XML doc comments — e.g. "document this class", "find undocumented public API". Omit the argument to scan the whole source for undocumented symbols.

**Arguments:** [file-or-class] (optional)

# Document

**Target:** the request you were given

## Step 1 — Resolve target

**If `the request you were given` is provided:** treat it as the target file or class.

**If `the request you were given` is empty:**
1. Discover the source root from `.sln`, `Directory.Build.props`, or common roots.
2. Scan for public members that lack `///` doc comments:
   ```bash
   grep -rn "public\s" src/ --include="*.cs" -l
   ```
3. List the top candidates (most undocumented symbols) and ask the user to choose.

## Step 2 — Discover documentation style

Do **not** assume a style. Discover it:
- Read `AGENTS.md` and any rules files present.
- Check `Directory.Build.props` for `<GenerateDocumentationFile>true</GenerateDocumentationFile>`.
- Check `.editorconfig` for `dotnet_diagnostic.CS1591.severity` (missing XML comment).
- Read 2–3 existing doc comments in the project to identify the in-use style and level of detail.
- If no style is declared, default to **full XML doc comments** (`<summary>`, `<param>`, `<returns>`,
  `<exception>` where appropriate).

## Step 3 — Read the target

Read the target file fully. Identify:
- Public types, constructors, methods, properties, and indexers **missing** `///` doc comments.
- Public items with **incomplete** comments (missing `<param>`, `<returns>`, or `<exception>` sections).
- `interface` types: is the behavioral contract documented?
- `record` / `record struct` properties: are non-obvious properties documented?

Do not touch `private` or `internal` members unless their purpose is genuinely non-obvious.
Use `<inheritdoc/>` for explicit interface implementations — never duplicate the interface doc.

## Step 4 — Write documentation

**One-liner (trivial member):**
```csharp
/// <summary>Returns <see langword="true"/> if <paramref name="d"/> falls on Saturday or Sunday.</summary>
public static bool IsWeekend(DateOnly d) => d.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday;
```

**Full doc comment (non-trivial method):**
```csharp
/// <summary>Merges calendar rows and developer-activity rows into a unified daily timeline.</summary>
/// <param name="calendarRows">Calendar rows in chronological order; preserved verbatim in the output.</param>
/// <param name="devRows">Developer-activity rows used to fill remaining time up to the daily cap.</param>
/// <returns>A merged list sorted by start time, never <see langword="null"/>.</returns>
/// <exception cref="ArgumentNullException">Thrown when either parameter is <see langword="null"/>.</exception>
public async Task<IReadOnlyList<TimesheetRow>> MergeAsync(
    IReadOnlyList<TimesheetRow> calendarRows, IReadOnlyList<DevDayRow> devRows)
```

**`interface` contract:**
```csharp
/// <summary>
/// Parses an ICS stream into a sequence of calendar events.
/// </summary>
/// <remarks>
/// Implementations must handle both rich export (ATTENDEE/PARTSTAT) and free/busy export
/// (METHOD:PUBLISH) formats. See <see cref="StatusSource"/> for the detection logic.
/// </remarks>
public interface ICalendarParser
```

**Rules:**
- Never restate the member name (`ParseAsync` + `<summary>Parses async.</summary>` adds nothing).
- Document *what contract*, not *how* (implementation details drift).
- Keep the `<summary>` line ≤ 72 characters.
- `<exception>` entries only for exceptions the caller must handle; not internal `ArgumentException`
  on non-nullable NRT parameters (the compiler already enforces those).
- Use `<see cref="…"/>` for cross-references to related types and members.
- For async members, document the `CancellationToken` parameter if it is meaningful to callers.

## Step 5 — Run and report

Run `dotnet build` to verify no CS1591 warnings remain on documented public members:

```bash
dotnet build --no-restore 2>&1 | grep "CS1591"
```

```
## Documentation Report

Target: <file-or-class>
Doc comments added: <N>
Doc comments updated: <N>
Still undocumented: <N> (list them)
Build: ✅ 0 CS1591 warnings / ❌ <N> CS1591 warnings remain
```

---

## Coding guidelines to apply

### Documentation (.NET / C#)

## XML Docs

- Every public type and member has a `///` comment whose `<summary>` is a full sentence. Add `<param>`,
  `<returns>` and `<exception>` when the contract is not obvious from the signature.
- A library project sets `<GenerateDocumentationFile>true</GenerateDocumentationFile>`, so CS1591 flags the gaps.
- An interface documents the contract implementers must keep; an implementation uses `<inheritdoc/>`, with
  `<remarks>` for its own constraints.
- Don't restate the member name, the types, or implementation steps that will drift. No `<exception>` for an
  `ArgumentNullException` on a non-nullable parameter. A `//` comment says why, not what.
- Deprecate a public member with `[Obsolete("Use X instead.")]` and keep it working for at least one release.
- A project README covers what it does, install and quickstart, required environment variable and secret names
  (never values), and the test and quality-gate commands.
- When a signature, return contract or thrown exception changes, update the doc comment in the same commit;
  update the README when install steps, CLI usage or configuration change.
