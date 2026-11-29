# Handoff: continue the lean-catalog work on the machine that has `sigil-audit`

Written 2026-11-29 on the lab machine. Claude Code's memory does not travel between machines, so this file carries
what the session there needs: how the owner wants the work done, what was decided, and what to do next. Delete this
file when step 8 is done.

## Start here

Paste this into a new Claude Code session in the sigil repo, after `git pull`:

```text
Read docs/handoff-step8.md. Save its "Working rules" to your memory for this project, one memory per rule.
Then do "What to do", in order, without asking me first. Report when it is done or truly blocked.
```

## Working rules

The owner's standing instructions. Save each one to memory before starting.

1. **Decide with evidence; the owner is the last resort.** When a choice is unclear, test the options, compare, pick
   the best one and report it with the evidence. Ask only when no test can settle it or the action is the owner's alone.
2. **Work hands-off.** Push, open the PR, wait for green CI, and merge in the owner's name. Do not stop to ask between
   steps; come back when the work is done or truly blocked.
3. **Fix the class, not the path.** One central fix plus a test over every path; a single-path fix is rejected.
4. **Check the git identity before pushing.** This clone is pinned to the owner's personal identity through `repown`
   (`repown status`); never push with another identity.
5. **Token spend is the owner's responsibility,** on the owner's personal subscription. Cost alone is no reason to ask,
   but be efficient: cheap model for screens, small run counts first.
6. **The owner's other repos may be changed** (SyncSettings, MakuVisaApptScheduler, mk-invoice-bot), with a report of
   what changed. Files the owner edited by hand are kept: never `sigil update --force`.
7. **Report every subagent** in one line when it starts: agent type, model, effort, task.
8. **Keep data on the machine.** No health data outside approved use, nothing private to third-party services, and never
   read `.env`, credential files or token stores.
9. **Re-prioritize, never drop.** A blocked check moves to the end of the list; it does not leave it.
10. **Copilot live checks go last.** The owner's Copilot account is the free tier and runs out fast.

## What was decided on 2026-11-29

Each has its reasons on the issue or in [`plan-lean-catalog.md`](plan-lean-catalog.md).

| Topic                                  | Decision                                                                          |
| -------------------------------------- | --------------------------------------------------------------------------------- |
| Reviewer reports (#219)                | Every graded finding ends with `rule: <installed rule file name>` or `rule: none` |
| Reviewer guard (#220)                  | Reviewers may write scratch files in Claude Code's temp folder                    |
| `py-packaging` on apps (#211)          | Library-only advice is gated; the rule still installs with the two app skills     |
| Duplicate commands (#212)              | `sigil add` and `sigil status` print a note; nothing is skipped                   |
| Package managers (#217)                | The add-package skills follow the lockfile; the owner's Bun edits stay            |
| Agent description budget (#224)        | Dropped                                                                           |
| Screening the rest of the batch (#225) | Waits for step 8's field data                                                     |
| Unused implementation skills (#216)    | Waits for step 8's field data                                                     |
| Go and Rust reviewers (#218)           | Waits for step 8's field data                                                     |
| Copilot loading skills twice (#206)    | Last priority                                                                     |

## What to do

1. **Build:** `npm ci`, `npm run build`.
2. **Check the three real repos are clean and current** (`git status`, `git pull`), then run `sigil update` in each.
   Commit the result in each repo with a message that says it is the sigil update before the second field measure.
   Note the date: the measuring window starts here.
3. **Fix the audit script** (`~/.claude/bin/sigil-audit`): the list is in
   [`measurement-spec.md`](audits/2026-11-25/measurement-spec.md), "Step 10: Fixes before the next run". Add one more:
   count the rule each finding cites from its trailing `rule:` field.
4. **Stop and report.** The measure itself runs about two weeks after step 2, so the repos have real use on the new
   install. Tell the owner the date it becomes due.
5. **When it is due:** run the measure, compare it with the 2026-11-20 run, and use it to settle #225, #216 and #218.
   Record the results in `docs/plan-lean-catalog.md` and on issue #226.

The longer notes on each step are in [`plan-lean-catalog.md`](plan-lean-catalog.md), "Resuming step 8 on the machine
that has `sigil-audit`".
