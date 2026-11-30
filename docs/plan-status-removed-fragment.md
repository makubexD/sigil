# Plan: `status` says the truth about a removed config fragment (#273)

## Summary

`sigil status` calls an artifact whose config fragment was taken out of a file "edited by you" and says "Files you edited
are kept". `sigil update` then puts the fragment back without `--force`. Found on 2026-11-29 in a real repo, where five
allow entries removed by hand came back.

## Decision

Decided on 2026-11-29 from a test, not asked.

- **`update` keeps restoring a missing fragment.** That rule exists because a fragment was once lost to an outside
  rewrite and stayed unrepaired (audit 2026-08-21, F14). A removal made on purpose and a lost fragment look the same on
  disk, so `update` cannot tell them apart.
- **The supported way to keep a fragment out is `sigil uninstall <id>`.** Tested in a scratch copy of that repo:
  `sigil uninstall python/py-allow-dev-tools` left `settings.json` as the owner had it and dropped the manifest entry,
  and the next `sigil update` restored nothing. The real repo now has it uninstalled.
- **So the defect is the wording.** `status` must say that `update` puts the fragment back and name the command that
  keeps it out. The machine status in `--json` stays `drifted`; a new field lists the files.

This holds for every config kind and merge strategy: the new field is filled where `classifyConfigDrift` returns
`missing`, the one place every kind goes through.

## Step 1: tests for the wording `[worker:medium]`

Files: `test/commands/status-wording.test.ts`, `test/manifest-status-config.test.ts`.

Add the cases below. Build each fixture the way the file's existing cases do. They must fail before step 2 for the
reason given, not for a setup error.

| Case                                                                                           | Expected                                                                                                             |
| ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `computeStatus`, a settings entry whose `array-union` items are all gone from an existing file | `status` is `drifted`; `restorableFiles` is `['.claude/settings.json']`                                              |
| `computeStatus`, a hook entry (`array-append`) whose fragment is gone from an existing file    | `restorableFiles` holds that file                                                                                    |
| `computeStatus`, an mcp entry (`object-spread`) whose server key is gone                       | `restorableFiles` holds that file                                                                                    |
| `computeStatus`, an entry with one value changed (`modified`)                                  | `restorableFiles` is absent                                                                                          |
| `computeStatus`, a whole-file artifact with an edited file                                     | `restorableFiles` is absent                                                                                          |
| `sigil status`, only the removed-fragment entry is not up to date                              | Its row reads `[removed from its config file]`; the output has no `edited by you` and no `Files you edited are kept` |
| The same run, summary line                                                                     | Holds `1 removed from a config file`                                                                                 |
| The same run, next steps                                                                       | One line: `sigil update puts <id> back in <file>. To keep it out: sigil uninstall <id> --target <target>`            |
| `sigil status`, one removed-fragment entry and one edited whole file                           | Both wordings appear, each on its own entry; `Files you edited are kept` appears once                                |
| `sigil status`, an entry with one file `missing` fragment and another file `modified`          | The row reads `[edited by you]`; the next steps hold both the put-back line and `Files you edited are kept`          |
| `sigil status --json`, the removed-fragment entry                                              | `status` is `drifted`, `restorableFiles` is present                                                                  |
| `statusNextSteps` with no restorable entry                                                     | Output as before this plan                                                                                           |

Test: `npm run build && npm run build:test && node --test test-compiled/commands/status-wording.test.js test-compiled/manifest-status-config.test.js`
(the new cases fail, the old ones pass).

## Step 2: report the files `update` puts back, and word them `[worker:medium]`

Files: `src/manifest/status-config-check.ts`, `src/manifest/status.ts`, `src/manifest/types.ts`,
`src/commands/status.ts`.

- `ConfigFileFindings` gets `restorableFiles: string[]`: the bare file path (no label) of each record whose live file
  exists and whose drift class is `missing`. `checkOneConfigFile` fills it next to the labelled `driftedFiles` entry,
  which stays as it is.
- `StatusResult` gets optional `restorableFiles?: string[]`, set only when the list is not empty, the way `retiredFiles`
  is. `status` and `reason` are unchanged.
- In `src/commands/status.ts`:
  - an entry is "removed" when its status is `drifted` and it has as many `restorableFiles` as `driftedFiles`. Its row
    word is `removed from its config file`, and it is counted in the summary as `N removed from a config file`, not
    under `edited by you`;
  - `statusNextSteps` adds, for each entry with `restorableFiles` and for each such file, the line
    `sigil update puts <id> back in <file>. To keep it out: sigil uninstall <id> --target <target>`;
  - the `Files you edited are kept…` line is added only when some `drifted` entry is not "removed".
- `--json` prints the new field: `src/commands/status-json.ts` lists its row fields one by one, so it gets one line
  next to `retiredFiles`. No machine name changes.
- `src/commands/status.ts` is at the 200-line lint limit, so the next-step functions move to a new
  `src/commands/status-steps.ts`; `status.ts` re-exports `statusNextSteps`. (Both added on 2026-11-29, found while
  running the step.)
- No change to `update`, `classifyConfigDrift` or the `driftLabel` text.

Callers outside these files that read `StatusResult` (`src/wizard/`, `src/install-state.ts`,
`src/commands/restore-missing.ts`) must keep compiling unchanged; stop if one needs an edit.

Test: `npm run build && npm run build:test && node --test test-compiled/commands/status-wording.test.js test-compiled/manifest-status-config.test.js`
(all pass), then `npm run lint`.

## Step 3: docs and the rule line `[inline: user-facing copy]`

Files: `docs/reference/config-kinds.md`, `.claude/rules/repo-config-merge.md`, `CHANGELOG.md`.

- `config-kinds.md`, where drift is described: a removed fragment comes back on `sigil update`; to keep it out, uninstall
  the artifact. Say what `status` prints for it.
- `repo-config-merge.md`, the drift bullet: add that `status` reports a `missing` fragment in `restorableFiles` and never
  words it as an edit that is kept.
- `CHANGELOG.md`: one line under the unreleased fixes.
- Check the wizard's words for the same state (`src/wizard/state-display.ts`); if it calls a removed fragment an edit,
  record it on #273 as a follow-up, do not widen this plan.

Test: `npm run format:check && npm run check-doc-comments`.

## Review round (2026-11-29)

The finish review found the put-back line printed where `update` restores nothing. Fixed on the branch:

- The line is `sigil update --target <target> puts <id> back in <file>. To keep it out: …`, since a plain `update` acts
  on one target only. This replaces the wording in steps 1 and 2.
- `restorableFiles` leaves out a file `update` skips (no catalog op for it, the target refuses the artifact, an install
  variable has no value) and is never set on an `orphaned` entry. `statusHooks` gives `computeStatus` a `canRestore`
  hook next to `canMove`; the scan fills it in `src/freshness-config.ts`.

## Finish

`npm run ci:local`, PR "fix(status): a removed config fragment is not called an edit that is kept", closes #273.
