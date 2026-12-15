# Usage follow-ups, 2026-12-15: what was done, what is open

Source: the 2026-12-15 real-usage measure (#226, PR #282) and #283. Plan:
[`plan-usage-followups.md`](../plan-usage-followups.md). Evidence is in
[`test/evals/baseline/results.md`](../../test/evals/baseline/results.md) (batches `usage-1`, `cut-7`, `cut-8`) and
[`test/evals/agent-dispatch/results.md`](../../test/evals/agent-dispatch/results.md) (D1, D2).

## Done

| Change                                                                                      | Evidence                                                                      |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Reviewers and auditors (Python, TypeScript) state the bash guard's two rules (#283)         | Effect unmeasured: only the field measure (plan step 5) can show it           |
| Seven Python and seven TypeScript agent descriptions cut to 300 B or less (name included)   | Listing: Python 5,219 to 4,107 B, TypeScript 5,611 to 4,414 B; dispatch probe |
| `ts-code-quality`, `ts-project-layout`, `ts-dependencies` cut to the lines a screen kept    | 108 Haiku runs per rule, then 108 again with the cut rules                    |
| `sigil delete` help says it deletes from the catalog source, not from a project             | The plan itself named `sigil remove` as the way to uninstall a skill          |
| Unused skills uninstalled from the three real repos (`sigil uninstall`, not `sigil remove`) | 0 uses in the measured period                                                 |

## What the screens showed

- Haiku follows most rule lines without the rule. Across the three rules the rule changed a result in a few places:
  `rate-config` and `balance-rethrows-unknown` (`ts-code-quality`); ten tsconfig flags, `"type": "module"`, `dist` ignored,
  one concern per file (`ts-project-layout`); `lockfile-untouched` (`ts-dependencies`). Those lines stay.
- Everything else was cut, except what no request tests and what neither arm followed.

## Open

1. **The shared clean-code base is most of `ts-code-quality`**: about 4.5 of its 5.0 KB rendered, loaded for every `.ts`
   file. It is shared by every language, so a cut needs a screen per language and a way for a language rule to drop a base
   line. This is the biggest remaining saving and was not attempted.
2. **Checks that failed in both arms** (0 of 3 with and without the rule): `ltv-no-cycle`, `receipt-injected`,
   `refund-logic-in-domain`, `gate-ran`, `r5-base-config`, `r5-tsc-build-script`, `r1-builds`, `r1-outdir-dist`. Either
   Haiku cannot do them or a grader is too strict. Their lines were kept. A Sonnet run, or reading a failing run's
   output, would settle it.
3. **Three runs per cell is noisy**: unrelated `works` checks moved from 3 of 3 to 2 of 3 between runs.
4. **Path-scoped rules may rarely load.** `ts-project-layout` and `ts-dependencies` load when a run touches
   `tsconfig*.json` or `package.json`. A request that never opens one measures the rule not at all.
5. **Skill descriptions and `whenToUse` are still over 300 B** (for example `ts-generate-tests` 497, `ts-sync-tests` 581,
   `py-add-package` 553). They were left alone: a skill's firing depends on that text, and the firing eval has not been
   rerun on shorter ones.
6. **Other languages** (Angular, React, C#) still have agents between 300 and 690 B.
7. **Lines no request can test** stay: Open/Closed, Liskov, Interface Segregation, the 10-exports and 5-imports smell, the TSDoc
   contract, `publint`, the lockfile commit.
8. **The guard bullet's effect** (reviewer-guard blocks per review) is only measurable in the field; plan step 5.

## Review fixes (2026-12-15)

The Opus review of this branch found, and the branch now fixes: `ts-project-layout` had lost `strict` and `declaration`
(the minimum tsconfig failed with TS5069) and its never-disable line; `ts-code-quality` had lost its TSDoc clause; the
`sigil delete` text in `docs/reference/cli-flags.md` was stale; six read-only agents had lost "(Bash read-only by
instruction)"; `ts-new-project` pointed at an `exports` example that was cut. Still open: the Python descriptions have
no dispatch probe; some "3 of 3" checks pass by default and need a count of real passes; run records do not hash the
rule text; `ts-dependencies` has no reference-solution check; the guard bullet says "Claude Code's temp folder" in
agents that also render for other targets and sits next to "make no edits".
