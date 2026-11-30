# Plan: the adoption ledger (phase 1 of `docs/plan-best-of.md`)

## Summary

One document that lists every idea taken from, refused from or left open in the six example catalogs, so "the best of
every world" is a list to pick from. No code and no model runs in this phase.

The six catalogs: ECC, dotnet/skills, agent-skills, ponytail, superpowers, CLI-Anything.

## Sources

- `docs/audits/2026-10-14/README.md` and `docs/audits/2026-10-16/README.md` ("Benchmark v2"): each capability with a
  verdict (have, adopt, adapt, strengthen, reject), the eval items E1 to E8 and the guidance fixes F5 to F20.
- `docs/audits/2026-11-25/` and `docs/plan-lean-catalog.md` (the six catalogs read on 2026-11-25, "Not in this plan",
  "Decisions", "Step 6 so far").
- `test/evals/README.md`, `test/evals/baseline/README.md` and `test/evals/baseline/results.md` for what was built and
  measured. Read the long files in parts; do not skip them.
- `git log` and closed issues for the PR that adopted or dropped an idea.

## Step 1: the ledger, one row per idea `[inline: judgment, reading the audits]`

Files: `docs/decisions/adoption-ledger.md` (new), `docs/index.md`.

- Write `docs/decisions/adoption-ledger.md`: a short intro, then one table per catalog with the columns Idea, Verdict
  then (and its date and source), Status now, Evidence.
- Status now is one of: `adopted` (name the file, test or PR), `rejected` (the reason, in a few words), `open` (never
  decided or decided and never done), `superseded` (by what).
- Every row has evidence a reader can open: a path, a PR or issue number, or the audit section. A row whose status
  cannot be shown is `open`, never `adopted`.
- Add one line for the ledger to `docs/index.md`, in the section that lists decisions.

Test: `npm run format:check`.

## Step 2: settle the unverified October items `[inline: judgment, checking the evals against the audit]`

Files: `docs/decisions/adoption-ledger.md`.

- For E1 (task-level statistics), E2 (trap tasks) and E3 (the bad-reference selftest) from the 2026-10-16 benchmark,
  read the harness under `test/evals/` and state for each whether it exists, with the file and the test that proves it.
- Do the same for every other P0 or P1 item of that benchmark that step 1 left `open` for lack of evidence, and for the
  guidance fixes F5 to F20.
- Update the rows. Nothing is built in this step.

Test: `npm run format:check`.

## Step 3: rank the open ideas as candidates `[inline: judgment, ranking candidates]`

Files: `docs/decisions/adoption-ledger.md`, `docs/plan-best-of.md`.

- Add a section "Candidates" to the ledger: the `open` rows worth trying, ranked. For each: what the variant would be
  (which artifact or harness part changes), what a win would look like in the phase 2 screen, and a rough cost in runs.
- Rank by expected effect on real use first (ideas that touch artifacts the 2026-11-20 audit shows in use), then by
  cost. An idea with no way to measure it goes to a short "Not measurable" list with the reason.
- Split the list in two: candidates that change a catalog artifact (they go to phase 3) and candidates that change the
  eval harness itself (they go into the phase 2 plan, since a better harness should come before the screen).
- In `docs/plan-best-of.md`, mark phase 1 done and note how many candidates each later phase gets.

Test: `npm run format:check`.

## Finish

`npm run ci:local`, PR "docs: the adoption ledger for the example catalogs". Then draft
`docs/plan-best-of-screen.md` from the roadmap.
