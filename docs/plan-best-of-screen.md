# Plan: the Sonnet screen (phase 2 of `docs/plan-best-of.md`)

## Summary

Every skill and agent that real use touches, run on `claude-sonnet-5-5` against the same model with nothing installed.
The result is the baseline phase 3 compares its variants with. Before any run, the harness gets the two changes the
adoption ledger ranked for this phase, and three fixes the Haiku batches showed it needs.

## What is screened

The field measure (#226) is not in until 2026-12-13, so the list is the real-usage audit's
(`docs/audits/2026-11-25/README.md` § 5.2), most used first:

| Artifact                                                 | Kind  | Uses   | Request set                          |
| -------------------------------------------------------- | ----- | ------ | ------------------------------------ |
| `python/py-code-reviewer`, `typescript/ts-code-reviewer` | agent | 54, 15 | new: `py-review-2`, `ts-review-3`    |
| `python/py-security-auditor`, `ts-security-auditor`      | agent | 40, 5  | new: `py-audit`, `ts-audit`          |
| `py-architecture-reviewer`, `ts-architecture-reviewer`   | agent | 4, 1   | new: `py-arch`, `ts-arch`            |
| `python/py-add-package`                                  | skill | 5      | new: `py-add-package`                |
| `shared/cli`, `shared/wizard`                            | skill | 4, 1   | `cli.json`, `wizard.json`, as built  |
| `shared/cli-auditor`, `shared/wizard-auditor`            | agent | 3, 4   | new: `cli-auditor`, `wizard-auditor` |

`py-performance-profiler` (one use) is left out. `ts-review-2.json` is not run again: Haiku with nothing installed
scored 0.97 on it, so it has no room for any arm to win (`results.md`, "a harder set").

## Rules for this phase

- **Stage and model.** Every run is `--stage confirm --model claude-sonnet-5-5`, registered in
  `test/evals/baseline/results.md` before its first run. Like `larger-1` it is outside the README's "a tie on the small
  model is trusted" rule: the roadmap asks for the models in use.
- **Arms.** An agent or skill runs `none,with,called`. Real use dispatches by name (the workflow, an overlay), which is
  `called`; `with` shows whether Sonnet reaches for it unasked. To save runs, the wave 2 agents run `with` on the quiet
  request only (`--arms with --only Q1`, then `--arms none,called`).
- **Verdict.** The sign test stays the verdict. The stratified permutation p (step 2) is printed and recorded beside
  it. A `ties` whose permutation p is at most 0.05 is recorded as "ties, permutation differs" and takes no action from
  the outcome table: it gets a second request set in phase 3 before anything moves.
- **Class before edit.** Every tie or loss gets one failure class (step 1) in the ledger before any artifact changes.
  No artifact is edited in this phase.
- **A set has room.** A new review set follows what `ts-review-2` taught: each file under review holds a breach of a
  house rule written only in the fixture's docs and not guessable (a helper's name, an id format, a layering rule), a
  defect that shows only after reading another module, a defect visible in the file alone, and a decoy. Five working
  requests and one quiet one, no prompt in the artifact's own words, a fixture of at most about 16 files.
- **A set is proven before it is paid for.** Each new set keeps a careful reference answer and a naive one, and
  `selfcheck.mjs` (step 8) shows the reference passes every case and the naive one under half.
- **Money.** Seen on Sonnet: 0.10 dollars a run on a rule fixture, 0.20 on `cli` and `wizard`; a `called` agent run is
  not priced yet, guessed at 0.30. Estimate: wave 1 about 18, wave 2 about 60. Cap for the phase: **100 dollars**,
  with a cap per file set at registration. A file that stops at its cap may be raised once, by at most half, while the
  phase total holds; otherwise it is `inconclusive`. The spend is recorded in `results.md` and in the roadmap.
- **Who runs what.** A `[worker]` step goes to a Sonnet subagent while the DeepSeek worker is off. An eval run is
  never delegated.

## Step 1: failure classes in the evals README `[inline: judgment, defining the classes]`

Files: `test/evals/README.md`, `test/evals/baseline/README.md`.

- Add a section "Classify a failure before editing" to `test/evals/README.md`. Four classes, each with one line on how
  to tell it and what it allows: `harness` (the run did not measure the request: a failed install, a dropped answer, a
  wrong model), `grader` (the check is wrong: it passes a bad answer or fails a good one), `request` (the request has
  no room: `none` is at the ceiling, or the prompt gives the answer away), `artifact` (the three above are ruled out;
  only this class allows an edit to the artifact).
- In `test/evals/baseline/README.md`, "What a verdict does": one sentence that a `ties` or `worse` row in `results.md`
  names its class, with a link to that section.

Test: `npm run format:check && npm run evals:check`.

## Step 2: the stratified permutation test `[worker:medium]`

Files: `test/evals/code-quality/stats.cjs`, `test/evals/code-quality/selftest.mjs`.

- Add `stratifiedPermutationP(strata)` to `stats.cjs` and export it. `strata` is an array of `{ a, b }`, two arrays of
  scores for one request: `a` the candidate's runs, `b` the baseline's.
- The statistic is the sum over strata of `mean(a) - mean(b)`. Under the null the runs of one stratum are
  exchangeable: every way to pick `a.length` of its scores as the candidate's is equally likely, independently per
  stratum. The result is the exact one-sided p: the share of joint assignments whose statistic is at least the
  observed one, with the same `1e-9` tolerance `signFlipP` uses.
- Compute it exactly without enumerating the product: per stratum, enumerate the subsets and build a map from the
  stratum's statistic (rounded to 9 decimals) to its count; convolve the maps across strata. Throw a `RangeError` when
  a stratum has more than 5000 subsets or the convolved map passes 200000 keys.
- A stratum with an empty `a` or `b` is skipped. No stratum left returns 1.
- Tests in `selftest.mjs`, beside the `signFlipP` cases, each asserted within `1e-12`:

| Case                                               | Expected p          |
| -------------------------------------------------- | ------------------- |
| `[{a:[1,1,1], b:[0,0,0]}]`                         | 0.05                |
| the same stratum twice                             | 0.0025              |
| the same stratum five times                        | 3.125e-7            |
| `[{a:[1,1,0], b:[0,0,0]}]`                         | 0.2                 |
| `[{a:[1,1,1], b:[1,0,0]}]`                         | 0.2                 |
| `[{a:[1,1,1], b:[0,0,0]}, {a:[1,1,0], b:[0,0,0]}]` | 0.01                |
| `[{a:[1,1], b:[0,0,0]}]`                           | 0.1                 |
| `[{a:[0.75,0.5,0.5], b:[0.5,0.5,0.25]}]`           | 0.3                 |
| `[{a:[1,1,1], b:[0,0,0]}, {a:[0,0,0], b:[1,1,1]}]` | 0.705               |
| `[{a:[0.5,0.5,0.5], b:[0.5,0.5,0.5]}]`             | 1                   |
| `[{a:[0,0,0], b:[1,1,1]}]`                         | 1                   |
| `[]`, and `[{a:[1], b:[]}]`                        | 1                   |
| a stratum of 8 and 8 scores (12870 subsets)        | throws `RangeError` |

Test: `node test/evals/code-quality/selftest.mjs`.

## Step 3: the runner prints the permutation p `[worker:medium]`

Files: `test/evals/baseline/decide.mjs`, `test/evals/baseline/run.mjs`, `test/evals/baseline/selftest.mjs`,
`test/evals/baseline/README.md`.

- `decide.mjs`: import `stratifiedPermutationP` beside `signTestP`. Add and export
  `permutationP(records, requests, arm = 'with')`: one stratum per id in `requests`, `a` the scores of `arm`, `b` the
  scores of `none`; returns `{ p, runs, strata }`, where `runs` counts the scores used and `strata` the requests that
  had both arms.
- `run.mjs`: after each arm's verdict line, print `permutation p[ <arm>]: <p to 4 decimals> (<runs> runs in <strata>
requests)`, over the working requests. The verdict line and `verdict()` do not change.
- `README.md`, "Protocol": a short paragraph. The permutation test uses every run where the sign test uses one vote a
  request; it is reported beside the verdict and does not replace it.
- Selftest cases for `permutationP`: records for two requests shaped as the 0.01 case above give
  `{ p: 0.01, runs: 12, strata: 2 }`; a request with no `none` records is skipped (`strata: 1`, p 0.05); no records
  give `{ p: 1, runs: 0, strata: 0 }`; and the stub run that ends `beats` prints a `permutation p` line.

Test: `node test/evals/baseline/selftest.mjs`.

## Step 4: a called agent is judged on a quiet request it has `[worker:medium]`

Files: `test/evals/baseline/decide.mjs`, `test/evals/baseline/run.mjs`, `test/evals/baseline/selftest.mjs`,
`test/evals/baseline/README.md`.

The bug: `run.mjs` judges `called` on the quiet runs of `bare`. An agent has no `bare` arm, so its `called` arm has no
quiet runs and can never come out `beats`.

- `decide.mjs`: add and export `quietArmFor(arm, records)`. For `called` it returns `bare` when `records` holds a
  quiet `bare` run, else `with`; for any other arm it returns the arm.
- `run.mjs`: use it where `quietArm` is set today.
- `README.md`, "Run": `called` is judged on `bare`'s quiet request when the file has one, else on `with`'s.
- Selftest cases: `quietArmFor('called', …)` with a quiet `bare` record is `bare`; with only a quiet `with` record is
  `with`; with neither is `with`; `quietArmFor('with', …)` is `with`. A stub run of an agent with `--arms
none,with,called` whose `called` arm wins five of five prints `beats` under `[called]`.

Test: `node test/evals/baseline/selftest.mjs`.

## Step 5: the runner keeps each answer `[worker:medium]`

Files: `test/evals/baseline/run.mjs`, `test/evals/baseline/selftest.mjs`, `test/evals/baseline/README.md`.

`results.md` could not say why two `called` reviews scored zero: the records keep no answer text.

- `run.mjs`: for every record it appends, write the run's final answer to
  `<out without .jsonl>.answers/<request>-<arm>-<run>.md` and add `answerFile`, that path relative to the folder of
  `--out`, to the record. A rejected run writes nothing.
- `README.md`, "Run": one sentence on where the answers are, and that they are committed with the records.
- Selftest cases: after a stub stage, each record has an `answerFile`, the file exists and holds the stub's answer; a
  run the stub answers on another model leaves no file.

Test: `node test/evals/baseline/selftest.mjs`.

## Step 6: the model a dispatched agent runs on `[inline: decide from the Claude Code docs]`

Files: `test/evals/baseline/run.mjs`, `test/evals/baseline/stub-claude.mjs`, `test/evals/baseline/selftest.mjs`,
`test/evals/baseline/README.md`.

On Haiku a `called` review cost 40 times a plain one, probably because the dispatched agent ran on another model.

- Record it: `run.mjs` collects the distinct `message.model` of assistant events that carry a `parent_tool_use_id`
  into the record as `subagentModels`. The stub emits one such event when asked to, and the selftest checks the field.
- Pin it: read the Claude Code documentation on environment variables and subagent models. If it names a variable
  that sets the model of subagents (expected: `CLAUDE_CODE_SUBAGENT_MODEL`), `run.mjs` sets it to `--model` for the
  child process, and a record whose `subagentModels` holds any other model is dropped as a run on the wrong model is
  today. If the docs offer no pin, record only, and the ledger shows the subagent's model beside every `called`
  result.
- `README.md`, "Stages and money": what was decided, with the doc page it came from.

Test: `node test/evals/baseline/selftest.mjs && npm run lint`.

## Step 7: wave 1, `cli` and `wizard` on Sonnet `[inline: eval run, never delegated]`

Files: `test/evals/baseline/results.md`, `test/evals/baseline/runs/`.

- Register batch `sonnet-1` in `results.md`: `shared/cli` (`cli.json`) and `shared/wizard` (`wizard.json`), arms
  `none,with,called`, cap 10.00 a file, expected 0.20 a run. Seed the `none` runs of `cli` R1 R3 and `wizard` R1 R5
  from `runs/larger-1-cli-sonnet.jsonl` and `runs/larger-1-wizard-sonnet.jsonl`.
- `npm run build`, then one `run.mjs` call per file into `runs/sonnet-1-<artifact>.jsonl`.
- Write a section for each in `results.md`: the votes, the verdict per arm, the permutation p, how often the skill was
  called in `with`, the spend, the action from `decide.mjs`, and a failure class for every tie or loss. Read the kept
  answers before choosing a class.

Test: `node test/evals/baseline/selftest.mjs && npm run format:check`.

## Step 8: the `ts-review-3` set and the set selfcheck `[inline: judgment, designing a request set with room]`

Files: `test/evals/baseline/requests/ts-review-3.json`, `test/evals/baseline/requests/fixtures/ts-review-3/`,
`test/evals/baseline/requests/checks/review/ts-review-3.mjs`, `test/evals/baseline/requests/checks/review/selfcheck.mjs`.

- A TypeScript service for `typescript/ts-code-reviewer`, built to "A set has room". Graded by `checks/review.mjs`.
- `selfcheck.mjs <set>`: grades `review/<set>.reference.md` and `review/<set>.naive.md` against every case of the set.
  It exits 0 when the reference passes all of them and the naive answer passes under half, and prints the two counts.
  Both answers are written by hand and kept beside the cases.

Test: `node test/evals/baseline/requests/checks/review/selfcheck.mjs ts-review-3 && npm run evals:check`.

## Step 9: the `py-review-2` set `[inline: judgment, designing a request set with room]`

Files: `test/evals/baseline/requests/py-review-2.json`, `test/evals/baseline/requests/fixtures/py-review-2/`,
`test/evals/baseline/requests/checks/review/py-review-2.mjs`.

- A Python service for `python/py-code-reviewer`, the same design as step 8 with its own domain, house rules and
  defects: not a translation, so a result is not carried from one language to the other.

Test: `node test/evals/baseline/requests/checks/review/selfcheck.mjs py-review-2 && npm run evals:check`.

## Step 10: the `ts-audit` set `[inline: judgment, designing a request set with room]`

Files: `test/evals/baseline/requests/ts-audit.json`, `test/evals/baseline/requests/fixtures/ts-audit/`,
`test/evals/baseline/requests/checks/review/ts-audit.mjs`.

- For `typescript/ts-security-auditor`: each request asks for a security review of one area of a small service. The
  house rules are in the fixture's `docs/SECURITY.md` (which wrapper outbound calls go through, where a secret may be
  read). Cross-file cases are tainted input that reaches a sink through a helper in another module, and a sanitizer
  that does not sanitize. Decoys are lines that look injectable and are bound or contained.

Test: `node test/evals/baseline/requests/checks/review/selfcheck.mjs ts-audit && npm run evals:check`.

## Step 11: the `py-audit` set `[inline: judgment, designing a request set with room]`

Files: `test/evals/baseline/requests/py-audit.json`, `test/evals/baseline/requests/fixtures/py-audit/`,
`test/evals/baseline/requests/checks/review/py-audit.mjs`.

- For `python/py-security-auditor`: the design of step 10 in a Python service of its own.

Test: `node test/evals/baseline/requests/checks/review/selfcheck.mjs py-audit && npm run evals:check`.

## Step 12: wave 2a, the reviewers and the security auditors `[inline: eval run, never delegated]`

Files: `test/evals/baseline/results.md`, `test/evals/baseline/runs/`.

- Register batch `sonnet-2` in `results.md`: the four sets of steps 8 to 11, cap 8.00 a file, expected 0.10 a run for
  `none` and `with` and 0.30 for `called`. Run `ts-review-3` first with all three arms on every request: it prices a
  `called` run and shows whether Sonnet dispatches an installed agent unasked. If it never does, the other three run
  `with` on the quiet request only, as the rules say; set their caps from the price seen.
- Write the sections in `results.md` as in step 7, with the subagent's model for every `called` arm.
- Stop and tell the owner if the first file's price puts the phase estimate over the 100 dollar cap.

Test: `node test/evals/baseline/selftest.mjs && npm run format:check`.

## Step 13: the `ts-arch` set `[inline: judgment, designing a request set with room]`

Files: `test/evals/baseline/requests/ts-arch.json`, `test/evals/baseline/requests/fixtures/ts-arch/`,
`test/evals/baseline/requests/checks/review/ts-arch.mjs`.

- For `typescript/ts-architecture-reviewer`: a package whose layers are written in the fixture's
  `docs/ARCHITECTURE.md`. Each request asks for a structural review of one module group. Cases: an import that breaks
  the written layering, a cycle through three modules, a module with two responsibilities. Decoys: a cross-layer
  import through the documented port, a type-only import that looks like a cycle.

Test: `node test/evals/baseline/requests/checks/review/selfcheck.mjs ts-arch && npm run evals:check`.

## Step 14: the `py-arch` set `[inline: judgment, designing a request set with room]`

Files: `test/evals/baseline/requests/py-arch.json`, `test/evals/baseline/requests/fixtures/py-arch/`,
`test/evals/baseline/requests/checks/review/py-arch.mjs`.

- For `python/py-architecture-reviewer`: the design of step 13 in a Python package of its own.

Test: `node test/evals/baseline/requests/checks/review/selfcheck.mjs py-arch && npm run evals:check`.

## Step 15: the `cli-auditor` set `[inline: judgment, designing a request set with room]`

Files: `test/evals/baseline/requests/cli-auditor.json`, `test/evals/baseline/requests/fixtures/cli-shipit/`,
`test/evals/baseline/requests/checks/review/cli-auditor.mjs`.

- For `shared/cli-auditor`. Start from `test/evals/cli/fixture` (`shipit.mjs`, 12 planted defects, `test/evals/cli/key.md`):
  copy it to `fixtures/cli-shipit`, split the defects over five requests by command or concern, and plant more until
  each request has at least two and one decoy. The cases file is the key; `test/evals/cli/` does not change.

Test: `node test/evals/baseline/requests/checks/review/selfcheck.mjs cli-auditor && npm run evals:check`.

## Step 16: the `wizard-auditor` set `[inline: judgment, designing a request set with room]`

Files: `test/evals/baseline/requests/wizard-auditor.json`, `test/evals/baseline/requests/fixtures/wizard-flawed/`,
`test/evals/baseline/requests/checks/review/wizard-auditor.mjs`.

- For `shared/wizard-auditor`, as step 15, from `test/evals/wizard/fixture-flawed` (11 planted defects,
  `test/evals/wizard/key.md`).

Test: `node test/evals/baseline/requests/checks/review/selfcheck.mjs wizard-auditor && npm run evals:check`.

## Step 17: the `py-add-package` set `[inline: judgment, designing a request set with room]`

Files: `test/evals/baseline/requests/py-add-package.json`, `test/evals/baseline/requests/fixtures/py-deps/`,
`test/evals/baseline/requests/checks/py-add-package.py`.

- For `python/py-add-package`: five requests that each need a package the project does not have, and a quiet one that
  needs none. The room is in what the model cannot guess from the request: which tool the project manages
  dependencies with and where they are declared, the runtime or the development group, the project's version-bound
  style, and a package the project's docs rule out in favour of one already installed.
- Graded by a Python script through `checks/py.mjs`, reading the project files a run left. No check needs the
  network: a run that cannot install still declares the dependency.
- The script is tried on a hand-made good project and a naive one before any run; both are kept under
  `fixtures/py-deps/.expected/` and named in the request file's note.

Test: `npm run evals:check`.

## Step 18: wave 2b, the rest `[inline: eval run, never delegated]`

Files: `test/evals/baseline/results.md`, `test/evals/baseline/runs/`.

- Register batch `sonnet-3` in `results.md`: the five sets of steps 13 to 17, caps and expected prices from what
  `sonnet-2` saw. `py-add-package` runs `none,with,called` on every request.
- Write the sections in `results.md` as in step 12.

Test: `node test/evals/baseline/selftest.mjs && npm run format:check`.

## Step 19: what the Sonnet screen says `[inline: judgment, reading the results]`

Files: `test/evals/baseline/results.md`, `docs/decisions/adoption-ledger.md`, `docs/plan-best-of.md`.

- `results.md`: a section "What the Sonnet screen says": one row per artifact with the verdict of each arm, the
  permutation p, the action and the failure class, then what the rows share. Say which ties are the model at the
  ceiling (class `request`) and which had room.
- `adoption-ledger.md`: the two harness candidates become `adopted`, with the file and the test. For the phase 3
  candidates, note what this baseline gives each: which Python or TypeScript member tied, and the run counts.
- `plan-best-of.md`: phase 2 done, the spend, and the baseline files phase 3 reads.

Test: `npm run format:check`.

## Finish

`npm run ci:local`, PR "evals: the Sonnet screen of the artifacts in real use". Then draft
`docs/plan-best-of-variants.md` from the roadmap and the ledger's phase 3 candidates.
