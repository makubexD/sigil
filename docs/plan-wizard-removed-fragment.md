# Plan: the wizard and the drift line say the truth about a removed config fragment (#277)

## Summary

Follow-up to #273 (PR #276), which fixed `sigil status`. Two places still word the same state wrongly:

- The wizard's pickers show every `drifted` entry as "you edited this", including one whose only drift is a config
  fragment taken out of a file.
- The per-file line under a status row reads `(fragment missing — restorable via 'sigil update')` even where `update`
  skips the file.

## Decision

Decided on 2026-11-29 from the code and the review of #276, not asked.

- **One predicate.** `isRemovedFragment` moves from `src/commands/status-steps.ts` to `src/manifest/`, so `status` and
  the wizard read the same rule. No behaviour change in `status`.
- **The wizard word makes no promise.** It says `removed from its config file`, which is a fact about the file. The
  put-back step stays in `sigil status`.
- **The drift line follows `canRestore`.** Where `update` skips the file the line says so. An entry that is no longer
  in the catalog counts as not restorable in the same place, so the special case added in #276 goes away.
- The text for a restorable fragment and for a changed value stays as it is; `test/commands/antigravity-hooks-install.test.ts`
  pins it.

## Step 1: tests for the drift line `[worker:medium]`

Files: `test/manifest-status-config.test.ts`.

Add the cases below to `describe('computeStatus restorableFiles')`, with the helpers that file already has
(`configEntry`, `MCP_RECORD`, `manifestOf`, `writeJson`). The first two fail before step 2 on the assertion, not on setup.

| Case                                                               | Expected                                                                              |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| mcp fragment gone from an existing file, `canRestore: () => false` | `driftedFiles` is `[".mcp.json (fragment missing — 'sigil update' skips this file)"]` |
| mcp fragment gone, entry id not in `catalogIds` (orphaned)         | `driftedFiles` is the same line; `restorableFiles` is absent                          |
| mcp fragment gone, no `canRestore` hook, id in `catalogIds`        | `driftedFiles` is `[".mcp.json (fragment missing — restorable via 'sigil update')"]`  |
| mcp value changed, `canRestore: () => false`                       | `driftedFiles` is `[".mcp.json (values changed — needs 'sigil update --force')"]`     |

Test: `npm run build && npm run build:test && node --test test-compiled/manifest-status-config.test.js` (the first two
new cases fail, everything else passes).

## Step 2: the drift line follows `canRestore` `[worker:medium]`

Files: `src/manifest/status-config-check.ts`, `src/manifest/status.ts`.

- `driftLabel(file, drift, canRestore)`: for `missing` with `canRestore` false it returns
  `${file} (fragment missing — 'sigil update' skips this file)`. The other two texts are unchanged.
- `checkOneConfigFile` passes the `canRestore` flag it already receives to `driftLabel`.
- In `src/manifest/status.ts`, the `canRestore` handed to `checkConfigFiles` is false for an entry whose id is not in
  `catalogIds`, else `extras.canRestore?.(entry, file) ?? true`. Then remove the `result.status !== 'orphaned'`
  condition on `restorableFiles` in `statusForEntry`, since the list is already empty for such an entry.
- Keep every function under the 20-line lint limit; extract a helper if needed.

Callers outside these files (`src/freshness.ts`, `src/install-state.ts`, `src/wizard/installed-picker.ts`) must keep
compiling unchanged; stop if one needs an edit.

Test: `npm run build && npm run build:test && node --test test-compiled/manifest-status-config.test.js test-compiled/commands/status-wording.test.js test-compiled/commands/antigravity-hooks-install.test.js`
(all pass), then `npm run lint`.

## Step 3: tests for the wizard wording `[worker:medium]`

Files: `test/wizard/state-display.test.ts`, `test/wizard/installed-picker.test.ts`, `test/install-state.test.ts`.

Build each fixture the way the file's existing cases do. Read new fields and new parameters through a local cast so the
test build compiles before steps 4 and 5; no `@ts-ignore`, no `@ts-expect-error`. The cases marked "new" fail before
step 5 on the assertion.

| Case                                                                                                  | Expected                                                             |
| ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `stateHintSuffix('drifted', true)` (new)                                                              | Holds `removed from its config file`, not `edited`                   |
| `stateHintSuffix('drifted')` and `stateHintSuffix('drifted', false)`                                  | Hold `you edited this`, as today                                     |
| `stateHintSuffix('up-to-date', true)`                                                                 | Holds `installed`: the flag only matters for `drifted`               |
| `installedOptions`, a `drifted` status with `restorableFiles` as long as `driftedFiles` (new)         | The hint holds `removed from its config file`, not `you edited this` |
| `installedOptions`, a `drifted` status with two `driftedFiles` and one `restorableFiles`              | The hint holds `you edited this`                                     |
| `computeInstallStates`, an installed mcp artifact whose server key is gone from its config file (new) | State `drifted`, `removedFragment` is `true`                         |
| `computeInstallStates`, the existing "drifted" whole-file case                                        | `removedFragment` is absent                                          |

For the `computeInstallStates` mcp case use a real catalog mcp id on target `claude` with `.mcp.json`, as
`test/commands/status-wording.test.ts` does with `shared/context-mode`.

Test: `npm run build && npm run build:test && node --test test-compiled/wizard/state-display.test.js test-compiled/wizard/installed-picker.test.js test-compiled/install-state.test.js`
(the three new cases fail, everything else passes).

## Step 4: one predicate, carried into the install state `[worker:medium]`

Files: `src/manifest/removed-fragment.ts` (new), `src/manifest/index.ts`, `src/commands/status-steps.ts`,
`src/install-state.ts`.

- Move `isRemovedFragment` unchanged, with its TSDoc, to `src/manifest/removed-fragment.ts` (short file-level header)
  and export it from `src/manifest/index.ts`. `src/commands/status-steps.ts` imports it from `../manifest` and no
  longer defines it; `src/commands/status.ts` keeps importing it from `./status-steps` through a re-export there, so
  that file is not touched.
- `ArtifactInstallState` gets `removedFragment?: true`, with TSDoc: set when the entry is drifted only because a config
  fragment was taken out of a file. `buildInstallStateEntry` sets it when `isRemovedFragment(sr)`.
- Do not add anything to `src/index.ts`.

Test: `npm run build && npm run build:test && node --test test-compiled/install-state.test.js test-compiled/commands/status-wording.test.js`
(the `computeInstallStates` case from step 3 passes now), then `npm run lint`.

## Step 5: the wizard words a removed fragment `[worker:medium]`

Files: `src/wizard/state-display.ts`, `src/wizard/installed-picker.ts`, `src/wizard/steps/add/options.ts`.

- `stateLabelParts(state, removedFragment = false)` and `stateHintSuffix(state, removedFragment = false)`: for
  `drifted` with the flag set, glyph `↩` and label `removed from its config file` (the hint is
  `pc.yellow('↩ removed from its config file')`). Every other state ignores the flag. Update the TSDoc.
- `toArtifactOption` passes `is?.removedFragment === true`.
- `installedOptions` keeps the whole `StatusResult` per id and passes `isRemovedFragment(status)`; `stateText` takes
  the flag through. The `orphaned` text is unchanged.
- `renderStateLegend` is unchanged.

Test: `npm run build && npm run build:test && node --test test-compiled/wizard/state-display.test.js test-compiled/wizard/installed-picker.test.js test-compiled/install-state.test.js`
(all pass), then `npm run lint`.

## Step 6: docs `[inline: user-facing copy]`

Files: `docs/reference/config-kinds.md`, `src/wizard/CLAUDE.md`, `CHANGELOG.md`.

- `config-kinds.md`, "Drift and repair": the per-file line for a fragment `update` skips, and the wizard's word.
- `src/wizard/CLAUDE.md`, where the state glyphs are listed: add `↩ removed from its config file`.
- `CHANGELOG.md`: one line under the unreleased fixes.

Test: `npm run format:check && npm run check-doc-comments`.

## Finish

`npm run ci:local`, PR "fix(wizard): a removed config fragment is not called an edit", closes #277.
