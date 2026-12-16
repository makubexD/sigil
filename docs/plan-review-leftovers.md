# Plan: close the review leftovers from the usage follow-ups

Drafted 2026-12-15. Source: the "Review fixes" section of
[`docs/decisions/usage-followups-2026-12.md`](decisions/usage-followups-2026-12.md) (PR #284) and the 1%-budget gap in
[`docs/decisions/claude-code-best-practice-reference-2026-12.md`](decisions/claude-code-best-practice-reference-2026-12.md).
Aim: make the evidence behind the #226 cuts checkable, and make the guard bullet true for every target. No catalog rule
is cut or restored here; only agent wording, eval tooling and records change.

## Summary

| Step | What                                                                       | Issue |
| ---- | -------------------------------------------------------------------------- | ----- |
| 1    | Run records carry a hash of the installed artifact text                    | #226  |
| 2    | Checks that pass by default are flagged and counted apart from real passes | #226  |
| 3    | Python dispatch probe: prompts and a `--language` option                   | #226  |
| 4    | Run the Python dispatch probe and record the result                        | #226  |
| 5    | Reference-solution check for `ts-dependencies`                             | #226  |
| 6    | Guard bullet wording works on every target and agrees with "make no edits" | #283  |
| 7    | `listing-load` reports each group's share of the 1% listing budget         | #226  |

## Step 1: run records carry a hash of the installed artifact text `[worker]` (#226)

Files: `test/evals/baseline/run.mjs`, `test/evals/baseline/selftest.mjs`.
Change: in `run.mjs`, next to `sha`, compute `artifactSha`: the first 12 hex characters of a SHA-256 over the bytes of
every file the run installs for the artifact under test (the files the arm `with` copies in), in sorted path order; for
arm `none` it is `null`. Add it to the record. In `selftest.mjs`, assert the field exists, is 12 hex characters on a
`with` run and is `null` on a `none` run, and that changing one installed byte changes it. Older run files are not
rewritten.
Test: `node test/evals/baseline/selftest.mjs`.

## Step 2: reference-solution check for `ts-dependencies` `[inline: what a careful solution does is judgment]` (#226)

Files: `test/evals/baseline/requests/checks/ts-dependencies-verify.mjs`,
`test/evals/baseline/requests/checks/ts-dependencies-refs/`, `test/evals/baseline/results.md`.
Change: follow `ts-code-quality-verify.mjs` and its `-refs` folder: for each request, a naive and a careful solution; the
script prints, per check, whether it passes on the naive one. Then correct the sentence in `results.md` that says all
three request sets were checked this way.
Test: `node test/evals/baseline/requests/checks/ts-dependencies-verify.mjs` prints "all as expected".

## Step 3: checks that pass on a naive solution are flagged; past cuts are re-decided `[worker]` (#226)

Files: `test/evals/baseline/requests/ts-project-layout.json`, `test/evals/baseline/requests/ts-dependencies.json`,
`test/evals/baseline/decide.mjs`, `test/evals/baseline/selftest.mjs`.
Change: the flags come from steps 2 and the existing `ts-project-layout` references, not from a fixed list: add
`"passesByDefault": true` to every check that passes on the naive solution of its request (the reviewer named
`r3-js-extension`, `r2-verbatim-clean`, `reports-license`, `reports-maintained` as suspects; `r3-js-extension` only passes
by default unless a run picks NodeNext, so follow the reference result). In `decide.mjs`, print a flagged check as
`k of n (all by default)` and count none of its passes toward a cut; this conservative rule is the only one. Selftest: a
flagged check passing 3 of 3 supports no cut. Then rerun `decide.mjs` over the existing `usage-1`, `cut-7` and `cut-8`
run files and list in `test/evals/baseline/results.md`, under a dated heading, every cut that loses support.
Test: `node test/evals/baseline/selftest.mjs`.

## Step 4: Python fixture for the dispatch probe `[worker]` (#226)

Files: `test/evals/code-quality/fixture-review-py/orders.py`, `test/evals/code-quality/fixture-review-py/README.md`.
Change: no Python fixture exists (`fixture-review` is TypeScript only, `src/orders.ts`). Port `src/orders.ts` to a small
`orders.py` with the same functions, bugs and names, so the same prompts apply; a short README says it mirrors
`fixture-review`.
Test: `python3 -m py_compile test/evals/code-quality/fixture-review-py/orders.py`.

## Step 5: Python dispatch probe, prompts and a `--language` option `[worker]` (#226)

Files: `test/evals/agent-dispatch/prompts.json`, `test/evals/agent-dispatch/probe.mjs`,
`test/evals/agent-dispatch/coverage.md`.
Change: give each prompt in `prompts.json` an optional `language` (default `typescript`). Add Python prompts P9 to P16,
one per pair that P1 to P8 cover, worded the same way (no agent named, same boundaries). In `probe.mjs`, add
`--language typescript|python` (default `typescript`): it filters the prompts, installs `kind:agent --language <language>`
and copies `fixture-review-py` for Python. In `coverage.md` list the phrase of each Python agent description that tells
it apart, exactly as it appears in the catalog.
Test: `npm run evals:check` and `node test/evals/agent-dispatch/probe.mjs --help`.

## Step 6: run the Python dispatch probe `[inline: runs a model; the result is the model's own behavior]` (#226)

Files: `test/evals/agent-dispatch/runs/py-1.jsonl`, `test/evals/agent-dispatch/results.md`, `test/evals/agent-dispatch/README.md`.
Change: from the agent-dispatch folder, `node probe.mjs --sigil <checkout> --language python --out runs/py-1.jsonl
--runs 3` on `claude-haiku-5-5`, after `npm run build`. Check `probe.mjs --help` for the cost flags it needs; the
earlier TypeScript run (`runs/`) shows the cost per run to expect, and the cap is twice the expected total. Add a dated
row to `results.md` with the picks per prompt, and document `--language` in the README. Expected: the right agent in at
least 22 of 24 runs. A misdispatch is reported with its picked agent; no description changes in this plan.
Test: the run file has 24 records and `npm run evals:check` passes.

## Step 7: guard bullet works on every target `[worker]` (#283)

Files: `catalog/languages/python/agents/py-code-reviewer.agent.md`, `py-security-auditor.agent.md`,
`catalog/languages/typescript/agents/ts-code-reviewer.agent.md`, `ts-security-auditor.agent.md`.
Change: replace the bullet "Write scratch files only in Claude Code's temp folder, with a literal absolute path (no
`$VARS`, no `..`). Don't run inline code (`python -c`, `node -e`); use Read and Grep, or a script file in the temp
folder." with "If your tool blocks shell commands that use variables, `..` or inline code (`python -c`, `node -e`), use a
literal absolute path and a script file in its scratch or temp folder, or use the file-read and search tools. Scratch
files are the only files you may write." In the closing line "Make no edits, writes, or git commands." keep the meaning
but name the exception: "Make no edits and run no git commands; the only files you write are scratch files." Then
update what the repo's checks name for an agent text change (output snapshot, `docs/reference/artifacts.md`, changelog,
and the `rule-load` and `listing-load` baselines if they move).
Test: `npm run test:built` and `npm run evals:check`.

## Step 8: `listing-load` reports the skills' share of the 1% budget `[worker]` (#226)

Files: `scripts/listing-load.cjs`, `test/listing-load.test.ts`, `docs/reference/architecture.md`.
Change: the docs (https://code.claude.com/docs/en/skills, read 2026-12-15, from a partly truncated fetch) set the skill
listing budget at 1% of the model's context window, with a cap of 1,536 characters per entry
(`skillListingBudgetFraction`, `SLASH_COMMAND_TOOL_CHAR_BUDGET`); the worker does not re-fetch it. The budget covers
skills, not agents, so compute the share over each group's skills only. Print, per group,
`skills <bytes> B = <share>% of the listing budget` for two windows, 200k and 1M tokens, at 4 bytes per token (8,000 B
and 40,000 B), say the assumption in the output, and add `budgetShare: { w200k, w1m }` to `--json`. The baseline check
is unchanged. Tests: a skills total of 4,000 B gives 50.0% and 10.0%; the fields are in `--json`; agents are not
counted. Describe it in the listing section of `architecture.md`.
Test: `npm run test:built` (the `listing-load` tests).
