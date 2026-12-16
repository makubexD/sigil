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

## Step 2: checks that pass by default are flagged and counted apart `[worker]` (#226)

Files: `test/evals/baseline/requests/ts-project-layout.json`, `test/evals/baseline/requests/ts-dependencies.json`,
`test/evals/baseline/decide.mjs`, `test/evals/baseline/selftest.mjs`.
Change: add `"passesByDefault": true` to these checks: `r3-js-extension` and `r2-verbatim-clean` in
`ts-project-layout.json`; `reports-license` and `reports-maintained` in `ts-dependencies.json`. In `decide.mjs`, when it
prints a check's passes as `k of n`, print `k of n (j by default)` for a flagged check, where `j` counts the passing runs
of a request in which the check is flagged and the run did not trigger it, or, when that cannot be known, all passes of a
flagged check; and make the cut decision use real passes only (`k - j`). Say in the output which rule is used. Selftest:
a flagged check that passes in 3 of 3 runs gives "0 real passes" and does not support a cut.
Test: `node test/evals/baseline/selftest.mjs`.

## Step 3: Python dispatch probe, prompts and a `--language` option `[worker]` (#226)

Files: `test/evals/agent-dispatch/prompts.json`, `test/evals/agent-dispatch/probe.mjs`,
`test/evals/agent-dispatch/coverage.md`, `test/evals/agent-dispatch/README.md`.
Change: give each prompt in `prompts.json` an optional `language` (default `typescript`). Add Python prompts P9 to P16,
one per Python agent pair that P1 to P8 cover for TypeScript, worded the same way (no agent named, same boundaries) and
pointing at a small Python fixture; reuse `../code-quality/fixture-review` if it has a Python equivalent, else add a
`fixture-review-py` folder with one `orders.py`. In `probe.mjs`, add `--language typescript|python` (default
`typescript`): it filters the prompts, installs `kind:agent --language <language>` and uses the language's fixture. In
`coverage.md` list the Python description phrase each expected agent is told apart by, exactly as it appears in the
catalog. Document the option in the README.
Test: `npm run evals:check` and `node test/evals/agent-dispatch/probe.mjs --help`.

## Step 4: run the Python dispatch probe `[inline: runs a model; the result is the model's own behavior]` (#226)

Files: `test/evals/agent-dispatch/runs/py-1.jsonl`, `test/evals/agent-dispatch/results.md`.
Change: from the agent-dispatch folder, `node probe.mjs --sigil <checkout> --language python --out runs/py-1.jsonl
--runs 3` on Haiku with a dollar cap, after `npm run build`. Add a dated row to `results.md` with the picks per prompt.
Expected: the right agent in at least 22 of 24 runs. A prompt that misdispatches is reported with its picked agent, and
the description is not changed in this plan.
Test: the run file has 24 records and `npm run evals:check` passes.

## Step 5: reference-solution check for `ts-dependencies` `[inline: what a careful solution does is judgment]` (#226)

Files: `test/evals/baseline/requests/checks/ts-dependencies-verify.mjs`,
`test/evals/baseline/requests/checks/ts-dependencies-refs/`, `test/evals/baseline/results.md`.
Change: follow `ts-code-quality-verify.mjs` and its `-refs` folder: for each request, a naive and a careful solution, and
the verify script asserts each check fails on the naive one and passes on the careful one. Where a check passes on both,
flag it `passesByDefault` (step 2). Then correct the sentence in `results.md` that says all three request sets were
checked this way.
Test: `node test/evals/baseline/requests/checks/ts-dependencies-verify.mjs` prints "all as expected".

## Step 6: guard bullet works on every target `[worker]` (#283)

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

## Step 7: `listing-load` reports the share of the 1% budget `[worker]` (#226)

Files: `scripts/listing-load.cjs`, `test/listing-load.test.ts`, `docs/reference/architecture.md`.
Change: before this step, confirm on https://code.claude.com/docs/en/skills that the skill listing budget is 1% of the
context window and that the cap is 1,536 characters per entry; if either differs, stop and report. Then print, per
group, `<bytes> B = <share>% of the listing budget for a 200k-token window` (1% of 200,000 tokens at 4 bytes per token is
8,000 B; say the assumption in the output) and add the same fields to `--json` as `budgetShare`. A group's baseline check
is unchanged. Tests: the share for a group of 4,000 B is 50.0%; the field is in `--json`. Describe it in the listing
section of `architecture.md`.
Test: `npm run test:built` (the `listing-load` tests).
