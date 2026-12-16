# Plan: close the review leftovers from the usage follow-ups

Drafted 2026-12-15, edited after the Opus review. Source: the "Review fixes" section of
[`docs/decisions/usage-followups-2026-12.md`](decisions/usage-followups-2026-12.md) (PR #284) and the 1%-budget gap in
[`docs/decisions/claude-code-best-practice-reference-2026-12.md`](decisions/claude-code-best-practice-reference-2026-12.md).
Aim: make the evidence behind the #226 cuts checkable, and make the guard bullet true for every target. No catalog rule
is cut or restored here; only agent wording, eval tooling and records change.

Order against `plan-usage-followups` step 5 (the field measure): steps 9 and 10 change agent text, and the three repos
in that measure were updated on 2026-12-15 with the old guard text. Ship steps 9 and 10 before that measure's install,
or restart its measuring window after they ship.

## Summary

| Step | What                                                                     | Issue |
| ---- | ------------------------------------------------------------------------ | ----- |
| 1    | Run records carry a hash of the installed artifact files                 | #226  |
| 2    | Reference solutions and answer texts for `ts-dependencies`               | #226  |
| 3    | Flag checks that pass by default; per-check tally and `tally.mjs`        | #226  |
| 4    | Re-decide the past cuts with the flags                                   | #226  |
| 5    | Python fixture for the dispatch probe                                    | #226  |
| 6    | Python dispatch probe: prompts, `--language`, `--list`                   | #226  |
| 7    | Run the Python dispatch probe and record the result                      | #226  |
| 8    | Confirm the 1% listing budget on the docs page (main session)            | #226  |
| 9    | Guard bullet wording in the four reviewer and auditor agents             | #283  |
| 10   | Update snapshot, docs, changelog and baselines for the agent text change | #283  |
| 11   | `listing-load` reports each group's share of the 1% listing budget       | #226  |

## Step 1: run records carry a hash of the installed artifact files `[worker]` (#226)

Files: `test/evals/baseline/artifact-hash.mjs` (new), `test/evals/baseline/run.mjs`, `test/evals/baseline/selftest.mjs`.
Change: `.sigil/manifest.json` has `installedAt`, so hashing it or the whole install changes on every run. Hash only the
files: in `artifact-hash.mjs` export `artifactHash(dir)`, which reads the manifest's `entries[].files[]` (`path` and
sha256 pairs), sorts them by path, and returns the first 12 hex characters of a SHA-256 over those `path:sha256` lines;
the manifest itself is excluded. `run.mjs` exits at top level, so it only imports the helper: in `run.mjs`, next to
`sha`, add `artifactSha` to the record. The `with` arm and a `called` arm (the artifact is installed) get the hash; the
`bare` and `none` arms get `null`. Older run files are not rewritten. In `selftest.mjs`, unit-test `artifactHash` on a
temp dir holding a hand-made manifest and files: 12 hex characters; a changed `installedAt` leaves it unchanged; one
changed file byte changes it; a missing manifest returns `null`.
Test: `npm run build && node test/evals/baseline/selftest.mjs`.

## Step 2: reference solutions and answer texts for `ts-dependencies` `[inline: what a careful solution does is judgment]` (#226)

Files: `test/evals/baseline/requests/checks/ts-dependencies-verify.mjs`,
`test/evals/baseline/requests/checks/ts-dependencies-refs/`, `test/evals/baseline/results.md`.
Change: follow `ts-code-quality-verify.mjs` and its `-refs` folder: for each request, a naive and a careful solution. The
`ts-dependencies` checks read the run's final answer from stdin, so each solution also needs an `answer.txt`, the final
answer text it would give. The refs must cover the "no package added" check and the quiet request (Q1). The script
prints, per check, whether it passes on the naive solution and on the careful one. Then correct the sentence in
`results.md` that says all three request sets were checked this way.
Test: `node test/evals/baseline/requests/checks/ts-dependencies-verify.mjs` prints "all as expected".

## Step 3: flag checks that pass by default; per-check tally and `tally.mjs` `[worker]` (#226)

Files: `test/evals/baseline/requests/ts-project-layout.json`, `test/evals/baseline/requests/ts-dependencies.json`,
`test/evals/baseline/requests/ts-code-quality.json`, `test/evals/baseline/decide.mjs`, `test/evals/baseline/tally.mjs`
(new), `test/evals/baseline/selftest.mjs`.
Change: the flags come from step 2 and the existing `ts-project-layout` and `ts-code-quality` references, not from a
fixed list. Add `"passesByDefault": true` to every check that passes on the naive solution of its request; the review
named `r3-js-extension`, `r2-verbatim-clean`, `reports-license`, `reports-maintained` and `ts-code-quality`'s
`rate-failure-visible` (passes on the naive solution) as suspects. `r3-js-extension` only passes by default unless a run
picks NodeNext, so follow the reference result. A `*-works` check and a quiet-request (Q1) check are flagged only if the
reference run shows the naive solution passes it. `decide.mjs` is pure logic with no per-check tally, so add two pure
exports: `checkTally(records, requestId)` returns, per check id, `{ passes, n, flagged }` from the run records and the
request JSON flags, and `supportsCut(tally)` is true only when at least one unflagged check passes and no flagged pass
is counted. `tally.mjs` is a command-line entry point: `node tally.mjs <request.json> <runs.jsonl>...` prints each
check as `k of n` or `k of n (all by default)` and the `supportsCut` result. Selftest: a flagged check passing 3 of 3
supports no cut; an unflagged check passing 3 of 3 does; the printed form for both.
Test: `node test/evals/baseline/selftest.mjs`.

## Step 4: re-decide the past cuts with the flags `[inline: judgment over results; touches results.md]` (#226)

Files: `test/evals/baseline/results.md`.
Change: run `node tally.mjs` over the existing `usage-1`, `cut-7` and `cut-8` run files and the flagged requests. Under a
dated heading in `results.md`, list every cut whose support came only from flagged checks, with the new `k of n` for the
checks that remain. Do not change the catalog. If a cut loses support, open a follow-up issue naming it; restoring the
rule is a separate decision.
Test: the new heading lists each of `usage-1`, `cut-7` and `cut-8`, and `git diff --stat` shows only `results.md`.

## Step 5: Python fixture for the dispatch probe `[worker]` (#226)

Files: `test/evals/code-quality/fixture-review-py/orders.py`, `test/evals/code-quality/fixture-review-py/pyproject.toml`,
`test/evals/code-quality/fixture-review-py/README.md`.
Change: no Python fixture exists (`fixture-review` is TypeScript only, `src/orders.ts`). Port `src/orders.ts` to a small
`orders.py` with the same functions, bugs and names, so the same prompts apply; a minimal `pyproject.toml` names the
project; a short README says it mirrors `fixture-review`.
Test: `python3 -m py_compile test/evals/code-quality/fixture-review-py/orders.py`.

## Step 6: Python dispatch probe: prompts, `--language`, `--list` `[worker]` (#226)

Files: `test/evals/agent-dispatch/prompts.json`, `test/evals/agent-dispatch/probe.mjs`,
`test/evals/agent-dispatch/coverage.md`.
Change: give each prompt in `prompts.json` an optional `language` (default `typescript`). Add Python prompts P9 to P16,
one per pair that P1 to P8 cover, worded the same way (no agent named, same boundaries); the prompts name the fixture
path `fixture-review-py/orders.py`. In `probe.mjs`, add `--language typescript|python` (default `typescript`): it
filters the prompts, installs `kind:agent --language <language>` and copies `fixture-review-py` for Python. Record
`language` in each run record. Add `--list`, which prints the selected prompts' ids and exits 0 without running anything
(`probe.mjs` has no `--help`). In `coverage.md` list the phrase of each Python agent description that tells it apart,
exactly as it appears in the catalog.
Test: `npm run evals:check` and `node test/evals/agent-dispatch/probe.mjs --language python --list` prints P9 to P16
and exits 0.

## Step 7: run the Python dispatch probe `[inline: runs a model; the result is the model's own behavior]` (#226)

Files: `test/evals/agent-dispatch/runs/py-1.jsonl`, `test/evals/agent-dispatch/results.md`, `test/evals/agent-dispatch/README.md`.
Change: after `npm run build`, from the agent-dispatch folder: `node probe.mjs --sigil <checkout> --language python
--out runs/py-1.jsonl --runs 3 --model claude-opus-5-5`. `probe.mjs` defaults to `claude-opus-5-5`, and the earlier
TypeScript runs (D0 to D2) used Opus, so use Opus to stay comparable; the probe has no cost flags. Add a dated row to
`results.md` with the picks per prompt, and document `--language` and `--list` in the README. Expected: the right agent
in at least 22 of 24 runs. A misdispatch is reported with its picked agent; no description changes in this plan.
Test: the run file has 24 records and `npm run evals:check` passes.

## Step 8: confirm the 1% listing budget on the docs page `[inline: reads a live page; the worker does not fetch]` (#226)

Files: `docs/decisions/claude-code-best-practice-reference-2026-12.md`.
Change: fetch https://code.claude.com/docs/en/skills in full (the 2026-12-15 fetch was partly truncated) and confirm the
skill listing budget is 1% of the context window, the 1,536-character cap per entry, and the setting names
(`skillListingBudgetFraction`, `SLASH_COMMAND_TOOL_CHAR_BUDGET`). Record the confirmed figures, with the read date, in
the decision doc. If any figure differs, stop and change step 11 before running it.
Test: `git diff --stat` shows only the decision doc.

## Step 9: guard bullet works on every target `[worker]` (#283)

Files: `catalog/languages/python/agents/py-code-reviewer.agent.md`, `py-security-auditor.agent.md`,
`catalog/languages/typescript/agents/ts-code-reviewer.agent.md`, `ts-security-auditor.agent.md`.
Change: in each of the four, find what the agent actually says; do not assume the four match. Replace the bullet "Write
scratch files only in Claude Code's temp folder, with a literal absolute path (no `$VARS`, no `..`). Don't run inline
code (`python -c`, `node -e`); use Read and Grep, or a script file in the temp folder." with "If your tool blocks shell
commands that use variables, `..` or inline code (`python -c`, `node -e`), use a literal absolute path and a script file
in its scratch or temp folder, or use the file-read and search tools. Scratch files are the only files you may write,
and only in the tool's scratch or temp folder, never in the project." The closing line "Make no edits, writes, or git
commands." exists only in `ts-code-reviewer.agent.md` (line 116); there change it to "Make no edits and run no git
commands; the only files you write are scratch files." Also in that file, line 34 says "never make edits or writes",
which contradicts scratch writes: reword it to match. Where the other three have a similar closing or "never write"
line, reword it the same way; where they have none, add nothing.
Test: `grep -rn "Make no edits, writes" catalog/languages` prints nothing, and `npm run build` passes.

## Step 10: update snapshot, docs, changelog and baselines `[worker]` (#283)

Files: the output snapshot that names these agents, `docs/reference/artifacts.md`, `CHANGELOG.md`, and the `rule-load`
and `listing-load` baselines if they move.
Change: run `npm run test:built`; update exactly what it reports as stale for the step 9 text change (snapshot,
baselines), add the `artifacts.md` entry for the agent wording, and add a `CHANGELOG.md` line referring to #283. Change
nothing the tests do not name.
Test: `npm run test:built` and `npm run evals:check`.

## Step 11: `listing-load` reports the skills' share of the 1% budget `[worker]` (#226)

Files: `scripts/listing-load.cjs`, `test/listing-load.test.ts`, `docs/reference/architecture.md`.
Change: step 8 confirmed the budget: 1% of the model's context window, with a cap of 1,536 characters per entry; the
worker does not re-fetch it. The budget covers skills, not agents, so compute the share over each group's skills only.
Print, per group, `skills <bytes> B = <share>% of the listing budget` for two windows, 200k and 1M tokens, at 4 bytes per
token (8,000 B and 40,000 B), and say the assumption in the output. Add to `--json`, per group
(`groups[g]`): `skillBytes` and `budgetShare: { w200k, w1m }`, each a percent number (50.0, not 0.5). The baseline check
is unchanged. Tests: a skills total of 4,000 B gives 50.0% and 10.0%; the fields are in `--json`; agents are not
counted. `architecture.md` has no listing section (only a mention near line 205), so add a short "### Listing load"
subsection after "### Emit specs: how a kind renders on one provider" that describes the output and the assumption.
Test: `npm run test:built` (the `listing-load` tests).
