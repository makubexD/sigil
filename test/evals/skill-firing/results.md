# Results

## Hypothesis (registered 2026-10-19, before any run)

**Probe S0**: catalog at master on the day of the run, prompts F1–F9 and Q1–Q9 × 3 runs (54
runs), `claude-opus-5-5`, Claude Code 2.1.301 or the version recorded with the row.

- **H13**: every model-invocable skill fires when it should and stays quiet when it should not.
  - A skill **fires** when its `Fn` prompt's first skill call names it in at least 2 of 3 runs. A
    built-in skill called first counts as a miss: the catalog skill lost the request.
  - A skill **stays quiet** when its `Qn` prompt calls no catalog skill in at least 2 of 3 runs. A
    built-in skill on a quiet prompt is reported, not counted.
- **Decision rule**: edits change only `description` or `whenToUse`, never a skill body, and only
  where the probe found a miss.
  - A skill that does not fire gets one trigger clause in its `whenToUse`, in the user's words
    from the missed prompt's situation (not the prompt's text).
  - A quiet prompt that fires a catalog skill gets one "Not for …" clause in that skill's
    `whenToUse`, naming the case.
  - If every skill fires and stays quiet, H13 holds and no listing changes.
- **A clause is accepted** when a fresh probe of all 18 prompts (3 runs) gets the missed prompt
  right in at least 2 of 3 runs, and no other prompt loses more than one correct run.
- Reported, not gated: tool calls before the skill fired, and which built-in skills fired.
- Limits, stated in advance: one model, TypeScript only, prompts written by someone who has read the
  listings (each avoids the quoted trigger phrases, but not the ideas behind them).

**Probe S1** (registered 2026-11-26, before any run): the `Fn` prompts of S0 unchanged, 3 runs each,
`claude-haiku-5-5`, catalog at master on the day of the run. Prompts whose skill has since become
user-invoked only are left out.

- **H14**: Haiku fires each skill in at least 2 of 3 runs, as Opus did in S0.
- Why: in the baseline gate (`../baseline/results.md`) Haiku called `ts-generate-tests` in 3 of 15
  runs that had it installed. S1 says whether that is the model or those prompts.
- **Decision rule**: no listing changes from S1 alone. If H14 fails, the miss is reported per skill
  and a wording change is tried only where Opus and Haiku both miss.
- The quiet prompts are not run: a model that fires less cannot fail them.

**Probe S2** (registered 2026-11-29, before any run): F8, Q8, F9 and Q9 (`cli` and `wizard`), 3 runs
each, `claude-sonnet-5-5`, catalog at master on the day of the run.

- **H15**: Sonnet fires `cli` and `wizard` on F8 and F9 in at least 2 of 3 runs each, and stays quiet
  on Q8 and Q9 in at least 2 of 3.
- Why: the baseline gate (`../baseline/results.md`, `shared-2`) found both skills help only when
  they are read, and Haiku never starts them. Opus did in S0. The open question is whether they
  should become user-invoked only, which would end firing on every model.
- **Decision rule**: if Sonnet and Opus both fire on F8 and F9, model invocation stays: the listing
  line is earning its place on the larger models. If neither does, the plan recommends user-invoked
  only. A split is reported to the owner as it stands.

**Probe S3** (registered 2026-12-17, before any run): change requests on an existing CLI, the case S2
left out. F10, F11, F12 and Q10 on the `launch` fixture (`../wizard/fixture`), 3 runs each,
`claude-opus-5-5`, in two arms: (a) the catalog at master, (b) the same catalog plus the always-loaded
`shared/cli-routing` and `shared/wizard-routing` rules, with F8, Q8, F9 and Q9 too.

- **H16**: on master, Opus fires `cli` on F10 and F11 and `wizard` on F12 in at least 2 of 3 runs
  each, and Q10 calls no catalog skill in at least 2 of 3.
- **H17**: arm (b) gets F10, F11 and F12 right in at least as many runs as arm (a), and no prompt of
  F8 to Q10 loses more than one correct run against its last recorded row.
- Why: a field report (one project, one long Opus session) found `cli` and `wizard` never called
  while a command was added and wizard prompts were discussed, the trigger words in the requests
  included. That session had been summarized about twelve times; the probe cannot test that part.
- **Decision rule**: the routing rules ship if H17 holds. If arm (a) misses a prompt that arm (b)
  gets right, that is their evidence; if both arms get everything right, they ship only as the
  post-summary safeguard, said so in the row. If both arms miss a prompt, its skill gets one
  `whenToUse` clause per the S0 rule, and a fresh arm (b) probe accepts it.
- **S3c** (registered 2026-12-17, after S3b and before its own runs): review made the routing rules
  conditional ("the `cli` skill is this project's standard for its command-line interface, existing or
  planned", where they said "this project has …"). Arm (b) runs again, all eight prompts, on that text;
  H17 must hold again for it to ship. Arm (b) ran from an uncommitted tree on `4271f70`, so its records
  carry arm (a)'s SHA; S3c runs from a commit.

## Runs

| Date       | Probe                                                            | Commit                                                                  | Model               | Result                                                                                                                                                              |
| ---------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-10-19 | S0 (`runs/s0.jsonl`), Claude Code 2.1.301                        | catalog `3b96e03`, runner `4cd25fe`                                     | `claude-opus-5-5`   | **H13 holds**: 54 of 54 runs correct; each of F1–F9 fired its skill 3 of 3, each of Q1–Q9 stayed quiet 3 of 3                                                       |
| 2026-11-26 | S1 (`runs/s1-haiku.jsonl`)                                       | catalog `e215772` plus the unmerged baseline request files              | `claude-haiku-5-5`  | **H14 fails**: 13 of 21 runs fired. 3 of 3: `ts-audit-deps`, `ts-document`, `ts-sync-tests`. 1 of 3: `ts-generate-tests`. 0 of 3: `ts-add-package`, `cli`, `wizard` |
| 2026-11-29 | S2 (`runs/s2-sonnet.jsonl`)                                      | catalog `b5a4dd3`                                                       | `claude-sonnet-5-5` | **H15 holds**: 12 of 12 runs correct; F8 fired `cli` and F9 fired `wizard` 3 of 3, Q8 and Q9 stayed quiet 3 of 3                                                    |
| 2026-12-17 | S3a (`runs/s3a-opus-master.jsonl`), Claude Code 2.1.352          | catalog `4271f70` (master)                                              | `claude-opus-5-5`   | **H16 fails**: F10 fired `cli` 1 of 3, F11 0 of 3; F12 fired `wizard` 3 of 3; Q10 quiet 3 of 3                                                                      |
| 2026-12-17 | S3b (`runs/s3b-opus-routing.jsonl`), Claude Code 2.1.352         | catalog `4271f70` plus `shared/cli-routing` and `shared/wizard-routing` | `claude-opus-5-5`   | **H17 holds**: 24 of 24 correct; F10 and F11 fired `cli` 3 of 3, F8 to Q10 all 3 of 3                                                                               |
| 2026-12-17 | S3c (`runs/s3c-opus-routing-revised.jsonl`), Claude Code 2.1.352 | branch `fix/skill-routing` at `90371ae` (conditional routing rules)     | `claude-opus-5-5`   | **H17 holds again**: 24 of 24 correct, every prompt 3 of 3                                                                                                          |

**S0.** No listing changes, per the decision rule. Reported, not gated:

- Tool calls before the skill fired: 0 in 20 runs, 1 in 7 (F1, F2 and one F7 run read a file first); mean 0.26.
- No built-in skill fired on any prompt, fire or quiet.
- The quiet runs called no skill at all: 15 reached the 6-tool-call cap, and 12 finished first (all of Q2, Q3 and
  Q8, and one run each of Q4, Q5 and Q6).
- 24 runs (F6–Q9) were first rejected by a session usage limit and re-run after the reset, as the protocol requires.
  The runner change in `4cd25fe` only creates the records folder; the catalog under test is master `3b96e03`.
- What this does not show: firing on other models, in other languages' skills, or on prompts written by someone who
  has not read the listings (see Limits).

**S3.** The routing rules ship, per its decision rule: arm (a) missed F10 and F11, arm (b) got them right.

- On master, Opus starts `cli` for a new tool's design (F8) but not for a change to an existing one: in 5 of 6
  runs it read the code and began the change. That is the field report's failure, reproduced in a fresh
  session; the summarized-session part stays untested.
- `wizard` fired on F12 in both arms: a guided start reads as a wizard request even on an existing CLI.
- S3c repeated arm (b) on the reviewed, conditional wording: 24 of 24 again, so the shipped text is
  the tested text.
- No `whenToUse` clause was tried: the decision rule edits a listing only when both arms miss.
- Not recorded: cost, as in S1. Runs stop at the first skill call.

**S2.** Model invocation stays for `cli` and `wizard`, per its decision rule: Sonnet and Opus both
start them on a design request, and both stay quiet on the neighbouring one. Only Haiku does not.

- So the listing line earns its place on the larger models, which is where a design request is
  most likely to be sent. The baseline gate showed the body helps once read (`shared-2`).
- Not run: Opus on a change request (adding a command to an existing CLI, as the baseline `cli`
  requests do). It could not change the decision, so the money was kept.
- Not recorded: cost, as in S1. Runs stop at the first skill call.

**S1.** No listing changes, per its decision rule: Opus fired all seven of these in S0, so no skill is
missed by both models.

- Haiku does call a skill when the request sits close to its listing: three skills fired in every run.
- The four it missed are requests where it could start on the task directly (add a library, write
  tests, build a command-line tool, build a wizard). It began the work in the first six tool calls
  without calling the skill.
- This explains most of the baseline gate's low count for `ts-generate-tests` (3 of 15): the same
  model fires it 1 of 3 here, on a prompt written to match its listing.
- Not recorded: cost (a run is stopped before its result event) and the model each run reported. Runs
  of this length cost under a cent on Haiku in the baseline gate.
