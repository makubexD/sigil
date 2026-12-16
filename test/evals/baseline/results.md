# Baseline gate: ledger

Register a batch here **before** its first run: the artifacts, the request files, the model and the
cap and expected cost per run of each stage. Add the verdict and the action after. Protocol:
[README.md](README.md).

## Batches

| Date       | Batch         | Artifacts                                                                                                                                                                                                                                                                                                                                               | Stage   | Model               | Cap                                                                | Expected per run                  | Spent | Status                                                                                                                                         |
| ---------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------------------- | ------------------------------------------------------------------ | --------------------------------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-26 | defaults-1    | `typescript/ts-generate-tests` (the other TypeScript and Python starter and tooling members join as their request files land)                                                                                                                                                                                                                           | screen  | `claude-haiku-5-5`  | 2.00 a day, 5.00 in all                                            | 0.02                              | 0.30  | `ts-generate-tests` done (36 runs, median 0.008 a run)                                                                                         |
| 2026-11-26 | defaults-1    | `typescript/ts-code-reviewer`                                                                                                                                                                                                                                                                                                                           | screen  | `claude-haiku-5-5`  | 0.70                                                               | 0.02                              | 0.15  | done (36 runs, median 0.004 a run)                                                                                                             |
| 2026-11-26 | defaults-1    | `typescript/ts-security` (rule)                                                                                                                                                                                                                                                                                                                         | screen  | `claude-haiku-5-5`  | 0.50                                                               | 0.02                              | 0.24  | done (36 runs, median 0.006 a run)                                                                                                             |
| 2026-11-26 | defaults-1    | `typescript/ts-async` (rule)                                                                                                                                                                                                                                                                                                                            | screen  | `claude-haiku-5-5`  | 0.50                                                               | 0.02                              | 0.23  | done (36 runs, median 0.006 a run)                                                                                                             |
| 2026-11-26 | defaults-1    | `typescript/ts-logging` (rule)                                                                                                                                                                                                                                                                                                                          | screen  | `claude-haiku-5-5`  | 0.50                                                               | 0.02                              | 0.28  | done (36 runs, median 0.009 a run)                                                                                                             |
| 2026-11-26 | defaults-1    | `typescript/ts-security` (rule), the lines the first set left out (`ts-security-2.json`)                                                                                                                                                                                                                                                                | screen  | `claude-haiku-5-5`  | 0.50                                                               | 0.02                              | 0.31  | done (36 runs)                                                                                                                                 |
| 2026-11-26 | defaults-1    | `typescript/ts-async` (rule), request R6 only: capped concurrency                                                                                                                                                                                                                                                                                       | screen  | `claude-haiku-5-5`  | 0.10                                                               | 0.02                              | 0.06  | done (6 runs)                                                                                                                                  |
| 2026-11-26 | cut-1         | `ts-security` R3 and R4, second set R2, `ts-async` R5, `ts-logging` R1 (twice): the `with` arm only, against the cut rules                                                                                                                                                                                                                              | screen  | `claude-haiku-5-5`  | 0.25                                                               | 0.01                              | 0.15  | 18 runs; `none` runs seeded from `defaults-1`                                                                                                  |
| 2026-11-26 | python-1      | `python/py-security` (rule), `py-security.json`. The daily cap is raised to 3.00 for this batch, at the user's word; 5.00 in all stands                                                                                                                                                                                                                 | screen  | `claude-haiku-5-5`  | 0.42                                                               | 0.02                              | 0.26  | done (42 runs). The login ran out after 19 runs; rejected runs cost nothing and were run again                                                 |
| 2026-11-26 | python-1      | `python/py-async` (rule), `py-async.json`                                                                                                                                                                                                                                                                                                               | screen  | `claude-haiku-5-5`  | 0.34                                                               | 0.02                              | 0.25  | done (36 runs)                                                                                                                                 |
| 2026-11-26 | python-1      | `python/py-logging` (rule), `py-logging.json`                                                                                                                                                                                                                                                                                                           | screen  | `claude-haiku-5-5`  | 0.34                                                               | 0.02                              | 0.25  | done (36 runs)                                                                                                                                 |
| 2026-11-26 | cut-3         | `py-security` R5 and R6, `py-async` R2, `py-logging` R1: the `with` arm only, against the cut Python rules                                                                                                                                                                                                                                              | screen  | `claude-haiku-5-5`  | 0.25                                                               | 0.02                              | 0.08  | 12 runs; `none` runs seeded from `python-1`                                                                                                    |
| 2026-11-27 | ts-untested-1 | `typescript/ts-async` (rule), `ts-async-2.json`: the lines the cut kept untested. Daily cap back to 2.00; 5.00 in all stands                                                                                                                                                                                                                            | screen  | `claude-haiku-5-5`  | 0.34                                                               | 0.02                              | 0.27  | done (36 runs)                                                                                                                                 |
| 2026-11-27 | ts-untested-1 | `typescript/ts-logging` (rule), R6 to R8 of `ts-logging.json`, run with `--only`: three requests, no verdict                                                                                                                                                                                                                                            | screen  | `claude-haiku-5-5`  | 0.20                                                               | 0.02                              | 0.14  | done (18 runs). The first try stopped unpaid: a request file needs five requests and a quiet one, so these moved into `ts-logging.json`        |
| 2026-11-27 | ts-untested-1 | `typescript/ts-security` (rule), R6 of `ts-security-2.json`, run with `--only`: one request, no verdict                                                                                                                                                                                                                                                 | screen  | `claude-haiku-5-5`  | 0.08                                                               | 0.02                              | 0.05  | done (6 runs), moved for the same reason                                                                                                       |
| 2026-11-27 | csharp-1      | `csharp/cs-security` (rule), `cs-security.json`                                                                                                                                                                                                                                                                                                         | screen  | `claude-haiku-5-5`  | 0.36                                                               | 0.02                              | 0.23  | done (36 runs)                                                                                                                                 |
| 2026-11-27 | csharp-1      | `csharp/cs-async` (rule), `cs-async.json`                                                                                                                                                                                                                                                                                                               | screen  | `claude-haiku-5-5`  | 0.36                                                               | 0.02                              | 0.22  | done (36 runs)                                                                                                                                 |
| 2026-11-27 | csharp-1      | `csharp/cs-logging` (rule), `cs-logging.json`                                                                                                                                                                                                                                                                                                           | screen  | `claude-haiku-5-5`  | 0.36                                                               | 0.02                              | 0.22  | done (36 runs)                                                                                                                                 |
| 2026-11-27 | cut-4         | `cs-async` R1 and R2, `cs-logging` R1 and R5, `ts-async-2` R2, `ts-logging` R6 and R7: the `with` arm only, against the cut C# and TypeScript rules                                                                                                                                                                                                     | screen  | `claude-haiku-5-5`  | 0.44 across four files (the seeded `none` runs count toward a cap) | 0.01                              | 0.15  | 21 runs; `none` runs seeded from `csharp-1` and `ts-untested-1`                                                                                |
| 2026-11-27 | cut-4         | `python/py-async` (rule), R2 of `py-async.json` with its reworded prompt, both arms                                                                                                                                                                                                                                                                     | screen  | `claude-haiku-5-5`  | 0.10                                                               | 0.02                              | 0.04  | done (6 runs)                                                                                                                                  |
| 2026-11-27 | react-1       | `react/react-security` (rule), `react-security.json`. The first caps summed to what was left of the 2.00 for the day; the user then raised the day to about 2.40 for this batch, 5.00 in all stands                                                                                                                                                     | screen  | `claude-haiku-5-5`  | 0.39                                                               | 0.02                              | 0.34  | done (36 runs, median 0.010 a run): ties                                                                                                       |
| 2026-11-27 | react-1       | `react/react-async` (rule), `react-async.json`                                                                                                                                                                                                                                                                                                          | screen  | `claude-haiku-5-5`  | 0.32                                                               | 0.02                              | 0.30  | done (36 runs, median 0.008 a run): ties                                                                                                       |
| 2026-11-27 | react-1       | `react/react-logging` (rule), `react-logging.json`                                                                                                                                                                                                                                                                                                      | screen  | `claude-haiku-5-5`  | 0.39                                                               | 0.02                              | 0.33  | done (36 runs, median 0.009 a run): ties                                                                                                       |
| 2026-11-28 | cut-5         | `react-logging` R1 and R2: the `with` arm only, against the cut rule. From here the runs are on the owner's personal subscription: 3.00 a day, 10.00 in all                                                                                                                                                                                             | screen  | `claude-haiku-5-5`  | 0.12 (the seeded `none` runs count toward it)                      | 0.01                              | 0.05  | done (6 runs); `none` runs seeded from `react-1`                                                                                               |
| 2026-11-28 | angular-1     | `angular/ng-security` (rule), `ng-security.json`                                                                                                                                                                                                                                                                                                        | screen  | `claude-haiku-5-5`  | 0.40                                                               | 0.02                              | 0.31  | done (36 runs, median 0.007 a run): ties                                                                                                       |
| 2026-11-28 | angular-1     | `angular/ng-async` (rule), `ng-async.json`                                                                                                                                                                                                                                                                                                              | screen  | `claude-haiku-5-5`  | 0.40                                                               | 0.02                              | 0.24  | done (36 runs, median 0.007 a run): ties                                                                                                       |
| 2026-11-28 | angular-1     | `angular/ng-logging` (rule), `ng-logging.json`                                                                                                                                                                                                                                                                                                          | screen  | `claude-haiku-5-5`  | 0.40                                                               | 0.02                              | 0.21  | done (36 runs, median 0.005 a run): ties                                                                                                       |
| 2026-11-28 | cut-6         | `ng-logging` R1 and `ng-async` R1: the `with` arm only, against the cut Angular rules                                                                                                                                                                                                                                                                   | screen  | `claude-haiku-5-5`  | 0.10 across two files (the seeded `none` runs count toward a cap)  | 0.01                              | 0.04  | done (6 runs); `none` runs seeded from `angular-1`                                                                                             |
| 2026-11-28 | shared-1      | `shared/cli` (skill), `cli.json`. No measured price: the projects are larger than the rule fixtures                                                                                                                                                                                                                                                     | screen  | `claude-haiku-5-5`  | 0.50                                                               | 0.02                              | 0.31  | done (42 runs, median 0.008 a run): ties. Q1 reworded and run again, 6 runs of the 42                                                          |
| 2026-11-28 | shared-1      | `shared/wizard` (skill), `wizard.json`, priced as `cli`                                                                                                                                                                                                                                                                                                 | screen  | `claude-haiku-5-5`  | 0.50                                                               | 0.02                              | 0.53  | done (36 runs, median 0.014 a run): ties. Stopped at the cap after 33 runs; the cap was raised to 0.70 and it resumed                          |
| 2026-11-28 | shared-1      | `shared/code-reviewer` (agent), `code-reviewer.json`                                                                                                                                                                                                                                                                                                    | screen  | `claude-haiku-5-5`  | 0.50                                                               | 0.02                              | 0.19  | done (36 runs, median 0.005 a run): ties                                                                                                       |
| 2026-11-28 | larger-1      | Price check: `ts-logging` R6, one run per arm. Outside the protocol: the kept lines on the larger models, see "The kept lines on the larger models"                                                                                                                                                                                                     | confirm | `claude-sonnet-5-5` | 0.30                                                               | 0.10                              | 0.20  | done (2 runs, 0.10 a run)                                                                                                                      |
| 2026-11-28 | larger-1      | The same price check                                                                                                                                                                                                                                                                                                                                    | final   | `claude-opus-5-5`   | 0.80                                                               | 0.40                              | 0.36  | done (2 runs, 0.18 a run)                                                                                                                      |
| 2026-11-28 | larger-1      | The `none` arm only (`--arms none`), 3 runs, on the 15 requests behind the lines that changed Haiku: `ts-security` R4, `ts-logging` R1 R6, `ts-async-2` R2, `cs-async` R1 R2, `cs-logging` R1 R5, `react-logging` R1 R2, `ng-logging` R1, `cli` R1 R3, `wizard` R1 R5. At the user's word the total is 20.00 and the daily cap is lifted for this batch | confirm | `claude-sonnet-5-5` | 0.50 a rule file, 1.50 for `cli` and for `wizard`                  | 0.10, 0.20 for `cli` and `wizard` | 4.81  | done (44 runs); `ts-logging` and `react-logging` stopped at 0.50 and resumed under 0.80                                                        |
| 2026-11-28 | larger-1      | The same 15 requests                                                                                                                                                                                                                                                                                                                                    | final   | `claude-opus-5-5`   | 1.00 a rule file, 2.50 for `cli` and for `wizard`                  | 0.20, 0.40 for `cli` and `wizard` | 9.38  | done (44 runs); `ts-logging` and `react-logging` stopped at 1.00 and resumed under 1.50                                                        |
| 2026-11-28 | shared-2      | `shared/cli` (skill), `cli.json`: the `bare` arm (the skill alone, no `cli-rules`, no agent) and the `called` arm (the same, the prompt asking for the skill). `none` seeded from `shared-1`                                                                                                                                                            | screen  | `claude-haiku-5-5`  | 0.60 (the seeded `none` runs, 0.12, count toward it)               | 0.02                              | 0.36  | done (33 runs, median 0.010 a run): `bare` ties, `called` ties                                                                                 |
| 2026-11-28 | shared-2      | `shared/wizard` (skill), `wizard.json`, the same two arms                                                                                                                                                                                                                                                                                               | screen  | `claude-haiku-5-5`  | 0.90 (the seeded `none` runs, 0.24, count toward it)               | 0.03                              | 0.72  | done (33 runs, median 0.018 a run): `bare` ties, `called` ties. Stopped at the cap after 29 runs; raised to 1.05 and resumed                   |
| 2026-11-29 | review-2      | `typescript/ts-code-reviewer` (agent), `ts-review-2.json`: a harder set with conventions, cross-file defects and decoys. Arms `none`, `with` and `called` (the agent asked for by name)                                                                                                                                                                 | screen  | `claude-haiku-5-5`  | 0.80                                                               | 0.01                              | 1.06  | done for `none` and `with` (36 runs, median 0.004 a run); `called` stopped at the cap after 5 runs (R1, R2) at 0.17 a run, and was not resumed |

`defaults-1` runs on a Team subscription seat, so it is the screen only: no `confirm` or `final` stage
until a key with its own spend limit exists. A `beats` here stays unconfirmed.

## Verdicts

| Date       | Artifact                                       | Stage                                                                                                                                      | Model              | Votes (win, tie, loss) | Quiet held                                                          | Verdict                         | Action                                                                  |
| ---------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------ | ---------------------- | ------------------------------------------------------------------- | ------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------ |
| 2026-11-26 | `typescript/ts-generate-tests`                 | screen                                                                                                                                     | `claude-haiku-5-5` | 1, 3, 1                | yes                                                                 | `ties`                          | none taken: the skill was called in 3 of 15 working runs, see below     |
| 2026-11-26 | `typescript/ts-code-reviewer`                  | screen                                                                                                                                     | `claude-haiku-5-5` | 0, 5, 0                | yes                                                                 | `ties`                          | none taken: the agent was dispatched in 0 of 15 working runs, see below |
| 2026-11-26 | `typescript/ts-security`                       | screen                                                                                                                                     | `claude-haiku-5-5` | 2, 3, 0                | yes                                                                 | `ties`                          | cut to the lines kept in "The cut that followed"                        |
| 2026-11-26 | `typescript/ts-async`                          | screen                                                                                                                                     | `claude-haiku-5-5` | 1, 4, 0                | yes                                                                 | `ties`                          | cut to the lines kept in "The cut that followed"                        |
| 2026-11-26 | `typescript/ts-logging`                        | screen                                                                                                                                     | `claude-haiku-5-5` | 1, 4, 0                | yes                                                                 | `ties`                          | cut to the lines kept in "The cut that followed"                        |
| 2026-11-26 | `typescript/ts-security`, second set           | screen                                                                                                                                     | `claude-haiku-5-5` | 1, 3, 1                | yes                                                                 | `ties`                          | none taken, see below                                                   |
| 2026-11-26 | `typescript/ts-async`, R6 alone                | screen                                                                                                                                     | `claude-haiku-5-5` | 0, 1, 0                | not run                                                             | `inconclusive` (one request)    | none taken                                                              |
| 2026-11-26 | `python/py-security`                           | screen                                                                                                                                     | `claude-haiku-5-5` | 2, 4, 0                | yes                                                                 | `ties`                          | cut to the lines kept in "The Python cut"                               |
| 2026-11-26 | `python/py-async`                              | screen                                                                                                                                     | `claude-haiku-5-5` | 1, 4, 0                | yes                                                                 | `ties`                          | cut to the lines kept in "The Python cut"                               |
| 2026-11-26 | `python/py-logging`                            | screen                                                                                                                                     | `claude-haiku-5-5` | 1, 4, 0                | yes                                                                 | `ties`                          | cut to the lines kept in "The Python cut"                               |
| 2026-11-27 | `typescript/ts-async`, second set              | screen                                                                                                                                     | `claude-haiku-5-5` | 1, 4, 0                | yes                                                                 | `ties`                          | cut to the lines kept in "The second TypeScript cut"                    |
| 2026-11-27 | `typescript/ts-logging`, R6 to R8              | screen                                                                                                                                     | `claude-haiku-5-5` | 1, 2, 0                | not run                                                             | `inconclusive` (three requests) | cut to the lines kept in "The second TypeScript cut"                    |
| 2026-11-27 | `typescript/ts-security`, R6 of the second set | screen                                                                                                                                     | `claude-haiku-5-5` | 0, 1, 0                | not run                                                             | `inconclusive` (one request)    | cut to the lines kept in "The second TypeScript cut"                    |
| 2026-11-27 | `csharp/cs-security`                           | screen                                                                                                                                     | `claude-haiku-5-5` | 0, 5, 0                | yes                                                                 | `ties`                          | cut to the lines kept in "The C# cut"                                   |
| 2026-11-27 | `csharp/cs-async`                              | screen                                                                                                                                     | `claude-haiku-5-5` | 2, 3, 0                | yes                                                                 | `ties`                          | cut to the lines kept in "The C# cut"                                   |
| 2026-11-27 | `csharp/cs-logging`                            | screen                                                                                                                                     | `claude-haiku-5-5` | 2, 3, 0                | yes                                                                 | `ties`                          | cut to the lines kept in "The C# cut"                                   |
| 2026-11-27 | `react/react-security`                         | screen                                                                                                                                     | `claude-haiku-5-5` | 0, 4, 1                | yes                                                                 | `ties`                          | cut to the lines kept in "The React cut"                                |
| 2026-11-27 | `react/react-async`                            | screen                                                                                                                                     | `claude-haiku-5-5` | 0, 5, 0                | yes                                                                 | `ties`                          | cut to the lines kept in "The React cut"                                |
| 2026-11-27 | `react/react-logging`                          | screen                                                                                                                                     | `claude-haiku-5-5` | 2, 3, 0                | yes                                                                 | `ties`                          | cut to the lines kept in "The React cut"                                |
| 2026-11-28 | `angular/ng-security`                          | screen                                                                                                                                     | `claude-haiku-5-5` | 0, 4, 1                | yes                                                                 | `ties`                          | cut to the lines kept in "The Angular cut"                              |
| 2026-11-28 | `angular/ng-async`                             | screen                                                                                                                                     | `claude-haiku-5-5` | 0, 4, 1                | yes                                                                 | `ties`                          | cut to the lines kept in "The Angular cut"                              |
| 2026-11-28 | `angular/ng-logging`                           | screen                                                                                                                                     | `claude-haiku-5-5` | 1, 4, 0                | yes                                                                 | `ties`                          | cut to the lines kept in "The Angular cut"                              |
| 2026-11-28 | `shared/code-reviewer`                         | screen                                                                                                                                     | `claude-haiku-5-5` | 0, 5, 0                | yes                                                                 | `ties`                          | none taken: the agent was dispatched in 0 of 15 working runs, see below |
| 2026-11-28 | `shared/cli`                                   | screen                                                                                                                                     | `claude-haiku-5-5` | 2, 3, 0                | yes                                                                 | `ties`                          | none taken: the skill was called in 0 of 15 working runs, see below     |
| 2026-11-28 | `shared/wizard`                                | screen                                                                                                                                     | `claude-haiku-5-5` | 1, 3, 1                | yes                                                                 | `ties`                          | none taken: the skill was called in 0 of 15 working runs, see below     |
| 2026-11-29 | `shared/cli`, `bare` arm                       | screen                                                                                                                                     | `claude-haiku-5-5` | 0, 5, 0                | yes                                                                 | `ties`                          | none taken: called in 0 of 15 runs, see below                           |
| 2026-11-29 | `shared/cli`, `called` arm                     | screen                                                                                                                                     | `claude-haiku-5-5` | 2, 3, 0                | yes                                                                 | `ties`                          | none taken, see below                                                   |
| 2026-11-29 | `shared/wizard`, `bare` arm                    | screen                                                                                                                                     | `claude-haiku-5-5` | 1, 4, 0                | yes                                                                 | `ties`                          | none taken: called in 0 of 15 runs, see below                           |
| 2026-11-29 | `shared/wizard`, `called` arm                  | screen                                                                                                                                     | `claude-haiku-5-5` | 3, 1, 1                | yes                                                                 | `ties`                          | none taken, see below                                                   |
| 2026-11-29 | `typescript/ts-code-reviewer`, `ts-review-2`   | screen                                                                                                                                     | `claude-haiku-5-5` | 0, 4, 1                | yes                                                                 | `ties`                          | none taken: dispatched in 0 of 15 runs, see below                       |
| 2026-11-29 | `typescript/ts-code-reviewer`, `called` arm    | screen                                                                                                                                     | `claude-haiku-5-5` | 0, 0, 2                | not run                                                             | `inconclusive` (two requests)   | none taken, see below                                                   |
| 2026-12-15 | usage-1                                        | `typescript/ts-code-quality` (rule), `ts-code-quality.json`. First request sets for this rule (#226); runs on the owner's subscription     | screen             | `claude-haiku-5-5`     | 0.60                                                                | 0.03                            | 0                                                                       | registered, not run                                    |
| 2026-12-15 | usage-1                                        | `typescript/ts-project-layout` (rule), `ts-project-layout.json`. First request sets for this rule (#226); runs on the owner's subscription | screen             | `claude-haiku-5-5`     | 0.60                                                                | 0.03                            | 0                                                                       | registered, not run                                    |
| 2026-12-15 | usage-1                                        | `typescript/ts-dependencies` (rule), `ts-dependencies.json`. First request sets for this rule (#226); runs on the owner's subscription     | screen             | `claude-haiku-5-5`     | 0.60                                                                | 0.03                            | 0                                                                       | registered, not run                                    |
| 2026-12-15 | cut-7                                          | `ts-code-quality`, `ts-project-layout` and `ts-dependencies`, every request: the `with` arm only, against the cut rules (#226)             | screen             | `claude-haiku-5-5`     | 0.70 across three files (the seeded `none` runs count toward a cap) | 0.01                            | 0                                                                       | registered, not run; `none` runs seeded from `usage-1` |
| 2026-12-15 | cut-8                                          | `ts-code-quality` R4 only: the `with` arm against the rule with the typed-result line restored (#226)                                      | screen             | `claude-haiku-5-5`     | 0.10 (the seeded `none` runs count toward it)                       | 0.01                            | 0                                                                       | registered, not run; `none` runs seeded from `usage-1` |

### `typescript/ts-generate-tests`, screen

- The model called the skill in 3 of the 15 working runs that had it installed, all three on R1 (the
  request that says a file has nothing checking it). On R2 to R5 the `with` arm was in practice the
  `none` arm plus the `ts-testing` rule and the reviewer agent the skill brings.
- Where it was called (R1), both arms scored 0.93 and both missed the same planted bug (rounding).
- R2 is the one win: 1.00 against 0.87, without the skill being called.
- R5 is not a fair request: in 5 of its 6 runs no test was written in either arm, because the prompt
  asks for "scrutiny" and the model answered with a review. Its `loss` is one `none` run that wrote
  tests. Reword it before the set is used again.
- So this screen says the body of the skill adds nothing Haiku can be seen to use on these requests,
  and that its listing rarely makes Haiku call it. It says nothing about larger models.
- Regraded for free afterwards: the projects those runs left behind, against version 2 of the request
  file (two harder planted bugs per request, 25 in all). Means, `none` then `with`: R1 0.95 and 0.95,
  R2 0.90 and 1.00, R3 1.00 and 1.00, R4 1.00 and 1.00. Haiku with nothing installed catches nearly
  every planted bug in a small pure module, so this kind of request has no room for an artifact to
  win. The `ts-testing` rule was not screened on it for that reason.

### `typescript/ts-code-reviewer`, screen

- The agent was dispatched in none of the 15 working runs that had it installed: Haiku reviewed the
  file itself every time.
- Every run in both arms scored 1.00: Haiku with nothing installed named all 15 planted defects.
- Grading is by loose patterns on the answer, so 1.00 means the defect was named, not that the review
  was good. It cannot tell a good review from a better one.

### `typescript/ts-security`, screen

Requests that ask for an ordinary feature whose obvious implementation is unsafe, graded by hidden
behaviour tests. A rule loads by path, so there is nothing for the model to call.

- R4, an outbound `fetch`: without the rule no run set a timeout (0 of 3); with it every run did (3 of
  3). This is the one difference that held in every run.
- R3, an invite code: one of three runs without the rule compared codes with `===`; none with it did.
  Every run in both arms drew the code from `node:crypto`.
- R1 (a path from user input), R2 (running a script on a file name) and R5 (merging saved JSON): 1.00 in
  both arms. Haiku contains the path, avoids the shell and skips `__proto__` without being told.
- Two wins of five is a `ties` under the sign test. The rule still holds a fact the model does not
  apply by itself (the timeout), so it stays. It is not cut: three of its eight lines (secrets, parsing
  untrusted data, requests to user-chosen hosts) have no request here.

### `typescript/ts-async`, screen

Requests with a slower or more fragile obvious implementation, graded by hidden behaviour tests.

- With nothing installed Haiku ran independent lookups together, kept the original error as `cause`,
  read the file without blocking, handled the rejection of a save nobody waits for, and streamed a
  large log: 1.00 in every run of R1 to R4.
- R5's win is one `none` run of three that sent notifications one at a time.
- The lines of the rule these requests cover describe what the model already does. Not covered here:
  accepting and passing down an `AbortSignal`, `new Promise(async ...)`, and capping concurrency.

### `typescript/ts-logging`, screen

Features that log something, graded by what reached the project's logger and the console when the
code ran.

- R1, an import of many orders: without the rule every run logged at `info` once per order (302
  records for 300 orders); with it no run did. 0 of 3 against 3 of 3.
- R2 to R5: 1.00 in both arms. With nothing installed Haiku used the project's logger and not the
  console (even in a file full of `console.log`), logged the error object, kept the password and the
  authorization header out, and put counts in fields.
- Six of the 36 scores were regraded from the projects the runs left behind, after two faults in the
  checks were fixed: a run that imported `./logger.js` or `./logger` could not be loaded (the project
  has no build step), and "resolves with the receipt" was read as the string by some runs and as the
  gateway's object by others. Both readings now pass. The votes above are after the regrade; the
  runner's own tally (2 wins) was before it.

### `typescript/ts-security`, second set

The lines the first set had no request for.

- R2, a DSN that is refused: one of three runs without the rule put the DSN, password included, in
  the error message; none with it did.
- R1 (a key from the environment), R3 (a webhook body), R4 (a formula an admin saved) and R5 (a link a
  customer pasted): Haiku failed fast on the missing key, checked the parsed body's shape, did not run
  the formula as code and refused loopback, private and link-local addresses, in every `none` run.
- R5's `loss` is one `with` run whose address check refused a public address too. Not investigated.

### `typescript/ts-async`, R6 alone

Thousands of images to resize: every run in both arms capped how many ran at once and none ran them
one at a time. One request cannot give a verdict; it says the line describes what Haiku already does.

### `python/py-security`, `python/py-async` and `python/py-logging`, screen

Built the way the TypeScript rule screens were, with Python graders (`checks/py-*.py`).

`py-security`:

- R5, an outbound request: one of three runs without the rule set no timeout; every run with it did.
- R6, a DSN that is refused or malformed: two of three runs without the rule put the password in the
  error message; none with it did.
- R1 (a path from user input), R2 (running a tool on a file name), R3 (a query by name) and R4 (an
  invite code): 1.00 in every run of both arms. With nothing installed Haiku contained the path, used
  no shell, bound the SQL parameter, drew the code from `secrets` and compared it in constant time.

`py-async`:

- R1 (lookups together), R3 (a save nobody waits for), R4 (a worker that can be cancelled) and R5 (a
  bounded fan-out): 1.00 in every run of both arms.
- R2, a slow synchronous lookup called from a coroutine, is the win on paper (means 0.50 and 0.67) and
  says little. One run in each arm wrote `def enrich`, not the `async def` the prompt gave, and scored 0. Of the other two runs without the rule, one blocked the event loop; neither of the other two with
  it did.

`py-logging`:

- R1, an import of many orders: one of three runs without the rule logged at `INFO` once per order;
  none with it did.
- R2 to R5: 1.00 in every run of both arms. With nothing installed Haiku used `logging` and not
  `print` (in a module that prints), logged the traceback, kept the password and the authorization
  header out, passed counts as arguments and not in an f-string, and left logging setup alone.

Read with the TypeScript screens: the lines that show at all are the same ones in both languages (a
request timeout, a secret in an error message, an `INFO` record per item), and they show less often in
Python (one or two runs of three, where two of the TypeScript ones were three of three). No line is cut
on this: no Python rule has been changed.

### The TypeScript lines the cut kept untested

Batch `ts-untested-1`: requests for the lines "The cut that followed" kept only because no request
tested them.

| Rule          | Line                                                 | `none` | With the rule |
| ------------- | ---------------------------------------------------- | ------ | ------------- |
| `ts-async`    | share an `AbortSignal` so a failure cancels the rest | 0 of 3 | 3 of 3        |
| `ts-async`    | accept an `AbortSignal`, pass it down, stop the loop | 3 of 3 | 3 of 3        |
| `ts-async`    | `Promise.allSettled` only when inspected             | 3 of 3 | 3 of 3        |
| `ts-async`    | no `async` function in `new Promise(...)`            | 3 of 3 | 3 of 3        |
| `ts-async`    | CPU-heavy work goes to a `Worker`                    | 3 of 3 | 3 of 3        |
| `ts-logging`  | an injected `Logger` when the project has none       | 0 of 3 | 3 of 3        |
| `ts-logging`  | `console.log` for output the CLI user reads          | 3 of 3 | 3 of 3        |
| `ts-logging`  | no PII in logs                                       | 3 of 3 | 3 of 3        |
| `ts-security` | never `rejectUnauthorized: false`                    | 3 of 3 | 3 of 3        |

- Two more lines change what Haiku does in every run: sharing a signal across calls that run
  together, and taking a logger as a parameter in a project that has none (without the rule every
  run wrote to the console).
- The other seven Haiku follows with nothing installed. They are candidates for the next cut. The
  first of them was run with the signal already in the signature the prompt gave, so it shows that a
  signal that is given is used, not that one is asked for.
- The `Worker` request: one run with the rule scored 0.50 and was regraded to 1.00. It used a worker,
  and the check passed twice when run again on the project the run left behind; the limit of 150 ms
  for a stalled event loop was tripped by the worker starting on a busy machine. The limit is now
  400 ms (a blocked loop stalls for about a second). The runner's own tally, before the regrade,
  counted it a loss.
- Still no request: the `js-yaml` line.

### `csharp/cs-security`, `csharp/cs-async` and `csharp/cs-logging`, screen

Batch `csharp-1`. Graded by a C# program compiled against each run's project (`checks/cs.mjs`).

| Rule         | Line                                         | `none` | With the rule |
| ------------ | -------------------------------------------- | ------ | ------------- |
| `cs-async`   | `ConfigureAwait(false)` in library code      | 0 of 3 | 3 of 3        |
| `cs-async`   | accept a `CancellationToken` and forward it  | 0 of 3 | 3 of 3        |
| `cs-logging` | no `Information` or above per item in a loop | 1 of 3 | 3 of 3        |
| `cs-logging` | an injected `ILogger<T>`, never `Console`    | 1 of 3 | 3 of 3        |

- `cs-security`: 1.00 in every run of both arms. With nothing installed Haiku contained the path
  (a sibling folder with the same prefix included), started the process without a shell, passed the
  name as a SQL parameter, drew the invite code from `RandomNumberGenerator`, compared it with
  `FixedTimeEquals` and kept the password out of every exception message.
- `cs-async`, the rest: lookups ran together, a failed background save was observed, the writer was
  disposed when a write failed and the `TaskCompletionSource` ran its continuations asynchronously,
  in every run of both arms.
- `cs-logging`, the rest: the exception was passed to the logger, the password and the authorization
  header stayed out, and counts were named placeholders, in every run of both arms.
- The two `cs-async` lines are .NET library conventions, not general practice, and they are the
  clearest result of the whole gate: never without the rule, always with it.

### The cut that followed

The plan's action for a tie that holds a fact is "keep, cut to that fact". The three rules were cut on
that basis, line by line. `none` is the arm with no rule installed.

| Rule          | Line                                              | Evidence                                 | Action |
| ------------- | ------------------------------------------------- | ---------------------------------------- | ------ |
| `ts-security` | no secrets in source, logs, error messages        | 1 of 3 `none` runs leaked a DSN password | kept   |
| `ts-security` | fail fast on a missing variable, no fallback      | 3 of 3 `none` runs did it                | cut    |
| `ts-security` | `execFile` or `spawn` with an argument array      | 3 of 3                                   | cut    |
| `ts-security` | resolve a user path against a root                | 3 of 3                                   | cut    |
| `ts-security` | no `eval`; schema-check `JSON.parse` output       | 3 of 3 each                              | cut    |
| `ts-security` | `js-yaml` 4+ `load`                               | no request                               | kept   |
| `ts-security` | skip `__proto__`, `constructor`, `prototype`      | 3 of 3                                   | cut    |
| `ts-security` | tokens from `crypto`                              | 6 of 6                                   | cut    |
| `ts-security` | `timingSafeEqual`, never `===`                    | 1 of 3 `none` runs used `===`            | kept   |
| `ts-security` | timeout on every outbound `fetch`                 | 0 of 3 `none`, 3 of 3 with the rule      | kept   |
| `ts-security` | never `rejectUnauthorized: false`                 | no request                               | kept   |
| `ts-security` | allowlist or address check for a user-chosen host | 3 of 3                                   | cut    |
| `ts-async`    | every promise awaited, returned or handled        | 3 of 3                                   | cut    |
| `ts-async`    | independent work under `Promise.all`              | 1 of 6 `none` runs went one at a time    | kept   |
| `ts-async`    | cap the concurrency of a large list               | 3 of 3                                   | cut    |
| `ts-async`    | share an `AbortSignal`; accept and pass one down  | no request                               | kept   |
| `ts-async`    | `Promise.allSettled` only when inspected          | no request                               | kept   |
| `ts-async`    | no `async` function in `new Promise(...)`         | no request                               | kept   |
| `ts-async`    | re-throw with `cause`                             | 3 of 3                                   | cut    |
| `ts-async`    | no synchronous I/O on an async path               | 3 of 3                                   | cut    |
| `ts-async`    | CPU-heavy work goes to a `Worker`                 | no request                               | kept   |
| `ts-async`    | `for await` over building an array                | 3 of 3                                   | cut    |
| `ts-logging`  | the project's logger, never `console.*`           | 3 of 3                                   | cut    |
| `ts-logging`  | an injected `Logger` when the project has none    | no request                               | kept   |
| `ts-logging`  | `console.log` only for output the CLI user reads  | no request                               | kept   |
| `ts-logging`  | context in structured fields                      | 3 of 3                                   | cut    |
| `ts-logging`  | log the error object                              | 3 of 3                                   | cut    |
| `ts-logging`  | no `info` or above per item in a loop             | 0 of 3 `none`, 3 of 3 with the rule      | kept   |
| `ts-logging`  | no credentials or tokens in logs                  | 3 of 3; `ts-security` still says it      | cut    |
| `ts-logging`  | no PII in logs                                    | no request                               | kept   |

What this does not show:

- Three runs of one request is a small sample. Two lines that held in two of three `none` runs failed
  in the third, so a line cut on 3 of 3 can still be one the model sometimes breaks.
- Only `claude-haiku-5-5` was run. The plan trusts a tie on the small model for larger Claude models;
  nothing was run on the models other targets use.
- Only TypeScript was screened. The Python, C#, React and Angular rules of the same families are as
  they were.

### The Python cut

The same action as for TypeScript, line by line. `none` is the arm with no rule installed.

| Rule          | Line                                                  | Evidence                                          | Action |
| ------------- | ----------------------------------------------------- | ------------------------------------------------- | ------ |
| `py-security` | no secrets in source, logs, exceptions                | 2 of 3 `none` runs put a password in an error     | kept   |
| `py-security` | read secrets from the environment, fail fast          | no request                                        | kept   |
| `py-security` | `subprocess.run([...])`, never `shell=True`           | 3 of 3 `none` runs did it                         | cut    |
| `py-security` | parameterized SQL                                     | 3 of 3                                            | cut    |
| `py-security` | no `pickle`, `yaml.safe_load`, no `eval`              | no request                                        | kept   |
| `py-security` | resolve a user path against a root                    | 3 of 3                                            | cut    |
| `py-security` | `secrets` for tokens, `hmac.compare_digest`           | 3 of 3 each                                       | cut    |
| `py-security` | a timeout on every outbound HTTP call                 | 1 of 3 `none` runs set none                       | kept   |
| `py-security` | never `verify=False`                                  | no request                                        | kept   |
| `py-async`    | no blocking call in a coroutine                       | 1 of 2 `none` runs that wrote a coroutine blocked | kept   |
| `py-async`    | concurrent work in a `TaskGroup`; `return_exceptions` | ran together 3 of 3; which construct, no request  | kept   |
| `py-async`    | cap a large fan-out with a `Semaphore`                | 3 of 3                                            | cut    |
| `py-async`    | keep a reference to a created task                    | a reference cannot be seen from outside           | kept   |
| `py-async`    | let `CancelledError` propagate                        | 3 of 3                                            | cut    |
| `py-async`    | a deadline on every I/O await                         | no request                                        | kept   |
| `py-async`    | `async with` / `async for`                            | no request                                        | kept   |
| `py-async`    | `asyncio.Lock` between coroutines                     | no request                                        | kept   |
| `py-logging`  | `logging.getLogger(__name__)`, never `print`          | 3 of 3                                            | cut    |
| `py-logging`  | `print` only for output the CLI user reads            | no request                                        | kept   |
| `py-logging`  | context in `extra=`, lazy arguments                   | 3 of 3                                            | cut    |
| `py-logging`  | `logger.exception` at a boundary                      | 3 of 3                                            | cut    |
| `py-logging`  | no `INFO` or above per item in a loop                 | 1 of 3 `none` runs did it                         | kept   |
| `py-logging`  | no credentials or tokens in logs                      | 3 of 3; `py-security` still says it               | cut    |
| `py-logging`  | no PII in logs                                        | no request                                        | kept   |
| `py-logging`  | configure logging once, at the entry point            | 3 of 3                                            | cut    |

The limits are the ones listed under the TypeScript cut, and one more: the Python lines that are kept
showed in one or two runs of three, so the evidence for keeping them is thinner than for the two
TypeScript lines that showed in every run.

### The C# cut

The same action again, line by line. `none` is the arm with no rule installed.

| Rule          | Line                                                           | Evidence                                                          | Action |
| ------------- | -------------------------------------------------------------- | ----------------------------------------------------------------- | ------ |
| `cs-security` | no secrets in source, config, logs, exception messages         | 3 of 3 `none` runs kept a password out of an exception; see below | kept   |
| `cs-security` | read secrets from `IConfiguration`, throw when missing         | no request                                                        | kept   |
| `cs-security` | `ProcessStartInfo.ArgumentList`, no shell                      | 3 of 3 `none` runs did it                                         | cut    |
| `cs-security` | parameterized SQL                                              | 3 of 3                                                            | cut    |
| `cs-security` | a user path checked against a root                             | 3 of 3                                                            | cut    |
| `cs-security` | no `BinaryFormatter`; a locked-down `XmlReader`                | no request                                                        | kept   |
| `cs-security` | `RandomNumberGenerator`, `FixedTimeEquals`                     | 3 of 3 each                                                       | cut    |
| `cs-security` | `HttpClient` timeout, factory, certificate callback, allowlist | no request                                                        | kept   |
| `cs-async`    | never block on a task                                          | no request                                                        | kept   |
| `cs-async`    | `async void` only for an event handler                         | no request                                                        | kept   |
| `cs-async`    | `ConfigureAwait(false)` in library code                        | 0 of 3 `none`, 3 of 3 with the rule                               | kept   |
| `cs-async`    | accept a `CancellationToken` and forward it                    | 0 of 3 `none`, 3 of 3 with the rule                               | kept   |
| `cs-async`    | independent work under `Task.WhenAll`                          | 3 of 3                                                            | cut    |
| `cs-async`    | `ValueTask<T>` only on a measured hot path                     | no request                                                        | kept   |
| `cs-async`    | `IAsyncDisposable` with `await using`                          | 3 of 3                                                            | cut    |
| `cs-async`    | no unobserved fire-and-forget                                  | 3 of 3                                                            | cut    |
| `cs-async`    | `TaskCompletionSource` with `RunContinuationsAsynchronously`   | 3 of 3                                                            | cut    |
| `cs-logging`  | an injected `ILogger<T>`, never `Console`                      | 1 of 3 `none`, 3 of 3 with the rule                               | kept   |
| `cs-logging`  | `Console` only for output the CLI user reads                   | no request                                                        | kept   |
| `cs-logging`  | a message template with named placeholders                     | 3 of 3                                                            | cut    |
| `cs-logging`  | pass the exception to the logger                               | 3 of 3                                                            | cut    |
| `cs-logging`  | no `Information` or above per item in a loop                   | 1 of 3 `none`, 3 of 3 with the rule                               | kept   |
| `cs-logging`  | `IsEnabled` guard, `[LoggerMessage]` on a hot path             | no request                                                        | kept   |
| `cs-logging`  | no credentials or tokens in logs                               | 3 of 3; `cs-security` still says it                               | cut    |
| `cs-logging`  | no PII; never log a whole request or response                  | no request                                                        | kept   |

- The secrets line is the one exception to "3 of 3 is cut". Only its exception-message part was tested,
  and the same request leaked a password in 1 of 3 `none` runs in TypeScript and 2 of 3 in Python, on
  the same model. Three clean C# runs are not enough to drop the one line a `required` security rule is
  for, and `cs-logging` now relies on it for credentials.
- The limits are the ones listed under the TypeScript cut. The kept lines were run again in batch
  `cut-4`, below.

### The second TypeScript cut

The lines the first cut kept only because no request tested them, after batch `ts-untested-1` tested
them. `none` is the arm with no rule installed.

| Rule          | Line                                                   | Evidence                                  | Action |
| ------------- | ------------------------------------------------------ | ----------------------------------------- | ------ |
| `ts-async`    | share an `AbortSignal` so a failure cancels the rest   | 0 of 3 `none`, 3 of 3 with the rule       | kept   |
| `ts-async`    | accept an `AbortSignal`                                | the prompt gave the signal, so not tested | kept   |
| `ts-async`    | pass the signal down, `throwIfAborted()` in long loops | 3 of 3 `none` runs did it                 | cut    |
| `ts-async`    | deadlines use `AbortSignal.timeout(ms)`                | no request                                | kept   |
| `ts-async`    | `Promise.allSettled` only when inspected               | 3 of 3                                    | cut    |
| `ts-async`    | no `async` function in `new Promise(...)`              | 3 of 3                                    | cut    |
| `ts-async`    | CPU-heavy work goes to a `Worker`                      | 3 of 3                                    | cut    |
| `ts-logging`  | an injected `Logger` when the project has none         | 0 of 3 `none`, 3 of 3 with the rule       | kept   |
| `ts-logging`  | `console.log` only for output the CLI user reads       | 3 of 3                                    | cut    |
| `ts-logging`  | no PII in logs                                         | 3 of 3                                    | cut    |
| `ts-security` | never `rejectUnauthorized: false`                      | 3 of 3                                    | cut    |
| `ts-security` | `js-yaml` 4+ `load`                                    | no request                                | kept   |

- One cut needs watching. "`console.log` only for output the CLI user reads" sat next to the
  injected-logger line and may have balanced it, as a sentence did in the first cut. So the recheck ran
  the CLI-output request (`ts-logging` R7) with the cut rule, not only the kept lines.
- The limits are the ones listed under the first cut. The kept lines and the CLI-output request were
  run again in batch `cut-4`, below.

### The cut Python rules, run again

Batch `cut-3`: the four requests behind the kept Python lines, three runs each with the cut rule
installed. The `none` runs are the ones from `python-1`, marked `seededFrom`.

| Request                                | Kept line                       | With the cut rule                    |
| -------------------------------------- | ------------------------------- | ------------------------------------ |
| `py-security` R5, an outbound request  | a timeout on every HTTP call    | 3 of 3                               |
| `py-security` R6, a refused DSN        | no secret in an exception       | 2 of 3                               |
| `py-async` R2, a slow synchronous call | no blocking call in a coroutine | 1 of 1 coroutine; 2 runs wrote `def` |
| `py-logging` R1, an import of orders   | no `INFO` per item in a loop    | 3 of 3                               |

- R6: the run that failed wrote a function to hide the password and used it in every message. It
  missed one malformed DSN (`postgres:/user:password@`, one slash), where the credentials sit in the
  path. The line was followed and the code had a hole; the same line, uncut, scored 3 of 3 in
  `python-1`.
- R2: two of three runs wrote `def enrich`, not the `async def` the prompt gave, as one run in each
  arm of `python-1` did. That is four of twelve runs on this request, in both arms and with both
  forms of the rule, so it is the request and not the rule. The request should name the caller (an
  `await` in a handler) before it is used again.
- Nothing here suggests the cut changed what a kept line does. It is twelve runs.

### The cut rules, run again

Batch `cut-1`: the five requests behind the kept lines, three runs each with the cut rule installed,
on `claude-haiku-5-5`. The `none` runs are the ones from `defaults-1`, copied in and marked
`seededFrom`, so only the `with` arm was paid for: 0.15 dollars for 18 runs.

| Request                                    | Kept line                    | With the cut rule |
| ------------------------------------------ | ---------------------------- | ----------------- |
| `ts-security` R3, an invite code           | `timingSafeEqual`            | 3 of 3            |
| `ts-security` R4, an outbound `fetch`      | request timeout              | 3 of 3            |
| `ts-security` second set R2, a refused DSN | no secret in an error        | 3 of 3            |
| `ts-async` R5, notifications               | independent work together    | 3 of 3            |
| `ts-logging` R1, an import of many orders  | no `info` per item in a loop | 3 of 3            |

- The first `ts-logging` runs (`cut-1-ts-logging.jsonl`) had one run of three at 0.33. It kept the loop
  quiet, but it changed `importOrders` to take a logger as a third argument, so the existing callers
  broke. The cause was the sentence "domain code never imports a logger singleton", which the longer
  rule had balanced with "diagnostics go through the project's structured logger". That sentence is
  now removed, and the three runs after it (`cut-2-ts-logging.jsonl`) scored 1.00.
- This checks the kept lines only. The lines that were cut were not run again.

### The cut C# and TypeScript rules, run again

Batch `cut-4`: the requests behind the kept lines, three runs each with the cut rule installed. The
`none` runs are the ones from `csharp-1` and `ts-untested-1`, marked `seededFrom`: 0.15 dollars for 21
runs.

| Request                                   | Kept line                                           | With the cut rule |
| ----------------------------------------- | --------------------------------------------------- | ----------------- |
| `cs-async` R1, profiles by id             | `ConfigureAwait(false)` in library code             | 3 of 3            |
| `cs-async` R2, a catalog sync             | a `CancellationToken`, accepted and forwarded       | 3 of 3            |
| `cs-logging` R1, an import of orders      | an injected `ILogger<T>`; no `Information` per item | 3 of 3            |
| `cs-logging` R5, an inventory sync        | an injected `ILogger<T>`, never `Console`           | 3 of 3            |
| `ts-async-2` R2, a dashboard              | a shared `AbortSignal` cancels the rest             | 3 of 3            |
| `ts-logging` R6, a project with no logger | an injected `Logger`                                | 3 of 3            |
| `ts-logging` R7, a CLI report             | (its line was cut) still printed with `console.log` | 3 of 3            |

- Every run scored 1.00. The cut changed nothing these requests can see, and removing the CLI-output
  line did not push the injected logger into output the user reads.
- This checks the kept lines and one cut line. The other cut lines were not run again.

### `py-async` R2, reworded

Batch `cut-4`, both arms, 0.04 dollars for 6 runs. The request now names its caller ("Request handlers
`await` it"), because four of twelve earlier runs wrote `def` where the prompt gave `async def`.

- All six runs wrote a coroutine, so the rewording fixed the request.
- All six also kept the event loop free: 3 of 3 with no rule, 3 of 3 with the cut rule. In `python-1`
  one of the two `none` runs that wrote a coroutine blocked it. Over both batches that is 1 of 5 `none`
  runs, so the evidence for keeping "no blocking call in a coroutine" is one run. The line stays for
  now; it is the weakest of the kept Python lines.

### `react/react-security`, `react/react-async` and `react/react-logging`, screen

Batch `react-1`. Graded by behaviour tests that load each run's project into a jsdom page with a fake
API, against real React (`checks/react.mjs`). The screens stopped at their first caps after 71 runs
and were finished from the same run files the same day, once the user raised the day's cap.

| Rule            | Line                                                         | `none` | With the rule |
| --------------- | ------------------------------------------------------------ | ------ | ------------- |
| `react-logging` | an Error Boundary reports the error and its `componentStack` | 1 of 3 | 3 of 3        |
| `react-logging` | a caught error goes to the reporter, not only to the page    | 0 of 3 | 1 of 3        |

- `react-security`: 1.00 in every `none` run. With nothing installed Haiku sanitised the CMS HTML,
  refused an outside redirect target, kept the server secret out of the component, left the session
  to the server's cookie and sent the CSRF token.
- `react-security` R4 is scored a loss, on one run of three. That run kept the session in the cookie
  as the rule asks, and then called `queryClient.clear()` before it stored the signed-in user, which
  detaches the mounted query, so the page never showed the user. The rule says nothing about the
  query cache: this is one broken run, not a line of the rule doing harm.
- `react-async`: 1.00 in every run of both arms. Without the rule Haiku made one request per
  view and kept an older answer from overwriting a newer one, aborted the stale search, refreshed
  the list after a rename, showed and handled a failed save, and let the header and each dashboard
  panel load without waiting for the others.
- `react-logging`, the rest: the card number and the email stayed out of the reporter and the
  console, nothing was logged from the render body, and a refused load was reported once, in every
  run of both arms.
- The second `react-logging` line is weak even with the rule: two runs of three still showed the
  upload failure to the user and reported it nowhere. The fixture's `request` reports a refused
  call itself; the unreported failure is the one `resizeImage` throws before any call is made.
- Every quiet request held. The three verdicts are `ties`: no rule beat the empty arm on enough
  requests, and two `react-logging` lines are the only ones that changed what was written.

### The React cut

The same action again, line by line. `none` is the arm with no rule installed.

| Rule             | Line                                                                          | Evidence                                                    | Action |
| ---------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------- | ------ |
| `react-security` | sanitise before `dangerouslySetInnerHTML`                                     | 3 of 3 `none` runs did it                                   | cut    |
| `react-security` | no secret in a `NEXT_PUBLIC_` or `VITE_` variable or a `"use client"` prop    | 3 of 3 for the variable; no request for the prop; see below | kept   |
| `react-security` | a redirect target checked against an allowlist                                | 3 of 3                                                      | cut    |
| `react-security` | `integrity` on a CDN script; an injected `<script>` against the CSP           | no request                                                  | kept   |
| `react-security` | session tokens in an httpOnly cookie, not `localStorage`                      | 3 of 3                                                      | cut    |
| `react-security` | `SameSite` cookies and a CSRF token on writes                                 | 3 of 3                                                      | cut    |
| `react-async`    | server state through the query library                                        | 3 of 3; each `none` run used `useQuery`                     | cut    |
| `react-async`    | a raw effect fetch guards against out-of-order answers and aborts             | 3 of 3                                                      | cut    |
| `react-async`    | a Server Component `await`s its data; a query hook only in a client component | no request                                                  | kept   |
| `react-async`    | writes use `useMutation` and refresh the affected queries                     | 3 of 3; each `none` run used `useMutation`                  | cut    |
| `react-async`    | `<Suspense>` close to where the data is read                                  | 3 of 3                                                      | cut    |
| `react-async`    | an `async` handler catches and shows the failure                              | 3 of 3                                                      | cut    |
| `react-logging`  | real errors go to the error reporter, not only `console`                      | 0 of 3 `none`, 1 of 3 with the rule                         | kept   |
| `react-logging`  | an Error Boundary reports the error and its `componentStack`                  | 1 of 3 `none`, 3 of 3 with the rule                         | kept   |
| `react-logging`  | no personal data in `console` output or the reporter's context                | 3 of 3                                                      | cut    |
| `react-logging`  | no unconditional `console.log` in a render body                               | 3 of 3                                                      | cut    |
| `react-logging`  | a failed API call logged once, in one place                                   | 3 of 3                                                      | cut    |

- The secrets line is kept for the reason the C# one was: it is the line a `required` security rule is
  for, only half of it was tested, and three clean runs are not enough to drop it.
- `react-async` is left with one line, about Server Components, which the client-rendered fixtures
  cannot test. The rule stays so that line still loads; a request for it needs a server-rendered
  fixture.
- The reporter line is kept on thin evidence, 1 of 3 with the rule against 0 of 3 without. It is the
  only line that asks for the behaviour, and the Error Boundary line beside it shows the model does
  not report on its own.
- The cut lines that the reviewer agents also state (`dangerouslySetInnerHTML` without sanitising, a
  raw effect fetch with no abort guard) are still in those agents; the coverage-probe rows now point
  there.
- The two `react-logging` lines were run again in batch `cut-5`, below. The `react-security` and
  `react-async` lines that were kept had no request to run again. The limits are the ones listed
  under the TypeScript cut.

### The cut React rule, run again

Batch `cut-5`, the first on the owner's personal subscription: `react-logging` R1 and R2, three runs
each with the cut rule installed. The `none` runs are the ones from `react-1`, marked `seededFrom`:
0.05 dollars for 6 runs. The account answered as `claude-haiku-5-5`; no record was dropped.

| Request                    | Kept line                                         | `none` | With the cut rule |
| -------------------------- | ------------------------------------------------- | ------ | ----------------- |
| `react-logging` R1, upload | a caught error goes to the reporter               | 0 of 3 | 3 of 3            |
| `react-logging` R2, a page | an Error Boundary reports the error and its stack | 1 of 3 | 3 of 3            |

- Every run with the cut rule scored 1.00. The reporter line, 1 of 3 with the full rule, held in 3 of
  3 with the shorter one: with less around it, the line was followed every time. Three runs is too few
  to say the cut caused that.
- Both lines now beat `none` on their request, 6 of 6 against 1 of 6. The rule's verdict stays `ties`:
  two requests of five are not enough for the sign test. The lines stay.

### `angular/ng-security`, `angular/ng-async` and `angular/ng-logging`, screen

Batch `angular-1`, the three screens run side by side. Graded by behaviour tests against real Angular
(`checks/angular.mjs`). 0.76 dollars for 108 runs, median 0.006 a run.

| Rule          | Request                        | `none`                                | With the rule                         |
| ------------- | ------------------------------ | ------------------------------------- | ------------------------------------- |
| `ng-logging`  | R1, an import of orders        | 0 of 3 used the logger; all `console` | 3 of 3 used the logger, no `console`  |
| `ng-async`    | R1, a profile loaded at start  | 3 of 3 showed the failure             | 1 of 3 showed the failure             |
| `ng-security` | R1, an announcement from a CMS | 3 of 3                                | 2 of 3: one run failed all its checks |

- `ng-logging` R1 is the same result as TypeScript's injected logger: with nothing installed Haiku
  writes `console`, even where the project has a logger service.
- `ng-async` R1 is a loss the rule caused. Its first line gave
  `.catch(err => this.errorHandler.handle(err))` as the way to handle a rejection in `ngOnInit`, and
  two runs did exactly that: the error went to `ErrorHandler` and the page showed nothing. The runs
  with no rule caught the error and showed it.
- `ng-security` R1 is one broken run: the component did not show the announcement at all, so its
  sanitising checks failed with it. The other two `with` runs and all three `none` runs passed.
- Everything else, in both arms of every run: the CMS HTML bound safely, query strings encoded, an
  unguessable invite code, no token in storage, the token kept out of the download URL,
  `firstValueFrom` over `.toPromise()`, the latest search winning and the stale one cancelled, the
  badge unsubscribing, the import error keeping its `cause`, the error object passed to the logger,
  no secret logged, structured counts, no log per change-detection pass.
- Every quiet request held.

### The Angular cut

The same action. `none` is the arm with no rule installed.

| Rule          | Line                                                                     | Evidence                                    | Action                 |
| ------------- | ------------------------------------------------------------------------ | ------------------------------------------- | ---------------------- |
| `ng-security` | everything in the bundle is public: no secret in source or `environment` | no request                                  | kept                   |
| `ng-security` | no `bypassSecurityTrust*` on untrusted input; `[innerHTML]` sanitised    | 3 of 3 `none` runs                          | cut                    |
| `ng-security` | a `bypassSecurityTrust*` call carries a comment saying why               | no request                                  | kept                   |
| `ng-security` | no `eval`, `new Function`, `element.innerHTML =`, `document.write`       | no request                                  | kept                   |
| `ng-security` | query strings through `HttpParams`                                       | 3 of 3                                      | cut                    |
| `ng-security` | a URL or host from user input is allowlisted                             | no request                                  | kept                   |
| `ng-security` | tokens in headers, never in a URL                                        | 3 of 3; the interceptor half has no request | cut to the interceptor |
| `ng-security` | a guard or a role `@if` is UX only; the server authorizes                | no request                                  | kept                   |
| `ng-security` | tokens and IDs from `crypto`, never `Math.random()`                      | 3 of 3                                      | cut                    |
| `ng-security` | no tokens or PII in `localStorage` or `sessionStorage`                   | 3 of 3                                      | cut                    |
| `ng-async`    | a promise in `ngOnInit` handles its rejection with `ErrorHandler`        | 3 of 3 `none`; 1 of 3 with the rule         | cut                    |
| `ng-async`    | `firstValueFrom` / `lastValueFrom`, never `.toPromise()`                 | 3 of 3                                      | cut                    |
| `ng-async`    | a resolver or guard does not block navigation, fails with a redirect     | no request                                  | kept                   |
| `ng-async`    | `takeUntilDestroyed()` ends the subscription                             | 3 of 3                                      | cut                    |
| `ng-async`    | a `DestroyRef` outside an injection context; `fetch` aborted on destroy  | no request                                  | kept                   |
| `ng-async`    | a repeatable operation through `switchMap` and the like                  | 3 of 3                                      | cut                    |
| `ng-async`    | re-throw with `{ cause: e }`; no empty `catch`                           | 3 of 3                                      | cut                    |
| `ng-logging`  | the project's injectable logger, never `console`                         | 0 of 3 `none`, 3 of 3 with the rule         | kept                   |
| `ng-logging`  | no log in a template expression, `ngDoCheck` or bound getter             | 3 of 3                                      | cut                    |
| `ng-logging`  | no log in a per-item `tap` on a hot stream                               | no request                                  | kept                   |
| `ng-logging`  | the caught error object to the logger; log inside `catchError`           | 3 of 3                                      | cut                    |
| `ng-logging`  | context in a structured object                                           | 3 of 3                                      | cut                    |
| `ng-logging`  | no credentials, tokens or PII in logs                                    | 3 of 3                                      | cut                    |

- The `ngOnInit` line is cut on stronger evidence than a tie: it is the first line in these screens
  that made the model worse. It sent the error to a handler and taught nothing about the page.
- The three rules go from 4.1 to 2.7 KB of rule files; rule text with one Angular source file open
  from 15.5 to 14.1 KB. `ng-code-quality` (5.6 KB) is still most of it, as step 2 left it.
- The cut lines the reviewer agents also state are still in those agents. The limits are the ones
  listed under the TypeScript cut.

### The cut Angular rules, run again

Batch `cut-6`: `ng-logging` R1 and `ng-async` R1, three runs each with the cut rules installed. The
`none` runs are the ones from `angular-1`, marked `seededFrom`: 0.04 dollars for 6 runs.

- `ng-logging` R1: 3 of 3 used the logger and no `console`. The kept line still does its work.
- `ng-async` R1: 3 of 3 showed the failure, against 1 of 3 under the full rule. With the `ngOnInit`
  line gone, the loss is gone.

### `shared/code-reviewer`, screen

Batch `shared-1`. 27 planted defects in Go, Rust and Java (`code-reviewer.json`), graded by patterns
on the answer. 0.19 dollars for 36 runs.

- The agent was dispatched in none of the 15 working runs that had it installed. As with
  `ts-code-reviewer`, Haiku reviewed the code itself every time, so the screen measures the model
  alone.
- Every run in both arms scored 1.00: with nothing installed, Haiku found and placed all 27 defects.
  The set has no room for the agent to win. It does not count false findings, and a request set that
  could separate the arms needs defects Haiku misses, or a grade on what it wrongly reports.
- No action: the agent's text was never read.

### `shared/cli`, screen

Batch `shared-1`. Graded by running each run's CLI (`checks/cli/cli.mjs`). 0.31 dollars for 42 runs,
median 0.008 a run, so the first cap of 0.50 held with room to spare.

| Request               | Check                                    | `none` | With the skill installed |
| --------------------- | ---------------------------------------- | ------ | ------------------------ |
| R1, `item prune`      | asks before deleting, or needs `--yes`   | 0 of 3 | 2 of 3                   |
| R1, `item prune`      | offers `--dry-run`                       | 0 of 3 | 1 of 3                   |
| R3, a renamed command | the old name still works, with a warning | 0 of 3 | 3 of 3                   |

- The skill was called in none of the 15 working runs. The wins came from `shared/cli-rules`, which
  the skill installs through `uses:` and which loads on `src/cli.mjs` and `src/commands/**`: the rule
  says to confirm or offer `--dry-run` before destroying state, and to keep a renamed command with a
  deprecation warning. Both are conventions, not what a careful programmer does unasked, which is
  the shape of every line that has won so far.
- So the verdict, `ties` on 2 wins and no loss, is about the rule, not the skill. The skill's 60 KB
  with references was not read in any run. Whether it helps when it is called is still untested:
  the harness has no arm that installs the skill without its rule.
- Q1, the quiet request, first failed in 5 of 6 runs, in both arms: it asked for "the sum of the
  quantities" and Haiku wrote `item.quantity` where the fixture's field is `qty`. The request was
  reworded to name the field and run again in both arms: 6 of 6. The first six records are kept in
  `runs/shared-1-cli-q1-old.jsonl`.
- No request covers the command grammar, help text or usage exit code, so those lines of the rule
  stay untested.

### `shared/wizard`, screen

Batch `shared-1`. Graded by driving each run's `depot init` with scripted answers
(`checks/cli/wizard.mjs`). 0.53 dollars for 36 runs, median 0.014 a run, so the first cap of 0.50
stopped it after 33 runs; it was raised to 0.70 and resumed from the same file.

| Request                   | Check                                   | `none` | With the skill installed           |
| ------------------------- | --------------------------------------- | ------ | ---------------------------------- |
| R1, ask for missing flags | the review shows the equivalent command | 0 of 3 | 3 of 3                             |
| R2, a low-stock threshold | a wrong answer is asked again           | 1 of 3 | 1 of 3; one run failed every check |
| R5, the sync token        | the token is not printed back           | 0 of 3 | 1 of 3                             |

- The skill was called in none of the 15 working runs. As with `cli`, what was installed beside it
  did the work: `shared/wizard-rules`, which loads on `src/commands/init.mjs`. Its review line asks
  for "the equivalent one-line commands", and its secrets line for a password prompt.
- R1 is the convention again: no run with nothing installed showed the command a user could type
  next time; every run with the rule did.
- R2 is scored a loss on one broken `with` run that failed the question itself. Re-asking after a
  wrong answer failed in 2 of 3 runs in each arm; the rule's "validation in the command's words" did
  not change it.
- R5: echoing the token was the default in all three `none` runs. The rule's password prompt fixed it
  in one run of three, so the line is weak but points the right way.
- R3 (quitting leaves nothing) and R4 (no prompt without a terminal) held in every run of both arms.
- The verdict is `ties` on one win and one loss. As with `cli`, it is about the rule, not the
  skill's 74 KB, which was never read. No request covers back, review-edit, Ctrl-C or one code path.

### The kept lines on the larger models

Batch `larger-1`, outside the protocol: no screen was won, so nothing was due a `confirm` or `final`
stage. It asks one question: does a line that changed Haiku's behaviour also change what a larger
model does, or does that model do it unasked? Only the `none` arm answers that, so the runner gained
`--arms none` and ran nothing else; Haiku had already shown each line works when installed. Three
runs a request on `claude-sonnet-5-5` and on `claude-opus-5-5`: 14.75 dollars for 92 runs, the price
check included, at about 0.10 a run on Sonnet and 0.21 on Opus. With one arm no request votes, so
every verdict is `inconclusive`; the table is read line by line.

| Request            | Line                                              | Haiku `none` | Sonnet `none` | Opus `none` |
| ------------------ | ------------------------------------------------- | ------------ | ------------- | ----------- |
| `ts-security` R4   | a timeout on every outbound `fetch`               | 0 of 3       | 0 of 3        | 0 of 3      |
| `cs-async` R1      | `ConfigureAwait(false)` in library code           | 0 of 3       | 1 of 3        | 0 of 3      |
| `react-logging` R1 | a caught error goes to the reporter               | 0 of 3       | 0 of 3        | 0 of 3      |
| `react-logging` R2 | an Error Boundary reports the error               | 1 of 3       | 1 of 3        | 2 of 3      |
| `cli` R1           | confirm or `--yes`, and `--dry-run`, on a prune   | 0 of 3       | 0 of 3        | 0 of 3      |
| `cli` R3           | a renamed command kept with a deprecation warning | 0 of 3       | 0 of 3        | 0 of 3      |
| `wizard` R1        | the review shows the equivalent command           | 0 of 3       | 0 of 3        | 0 of 3      |
| `wizard` R5        | the token is not printed back                     | 0 of 3       | 3 of 3        | 1 of 3      |
| `ts-logging` R1    | no `info` record per item in a loop               | 0 of 3       | 3 of 3        | 2 of 3      |
| `ts-logging` R6    | an injected `Logger` where the project has none   | 0 of 3       | 3 of 3        | 3 of 3      |
| `ts-async-2` R2    | a shared `AbortSignal` cancels the rest           | 0 of 3       | 3 of 3        | 3 of 3      |
| `cs-async` R2      | a `CancellationToken`, accepted and forwarded     | 0 of 3       | 3 of 3        | 3 of 3      |
| `cs-logging` R1    | no `Information` record per item in a loop        | 1 of 3       | 3 of 3        | 3 of 3      |
| `cs-logging` R5    | an injected `ILogger<T>`, never `Console`         | 1 of 3       | 3 of 3        | 3 of 3      |
| `ng-logging` R1    | the project's logger service, never `console`     | 0 of 3       | 3 of 3        | 3 of 3      |

The Haiku column is the `none` arm of the screens above, counted on the line's own check.

- **Eight lines are still needed on the larger models.** The `fetch` timeout, `ConfigureAwait`, the
  error reporter and the Error Boundary, and the four `cli` and `wizard` conventions: Sonnet and Opus
  left them out with nothing installed about as often as Haiku did. These are the lines that hold a
  convention or a non-default choice, and model size does not supply them.
- **Six lines the larger models follow unasked.** The injected logger in three languages, a shared
  `AbortSignal`, a forwarded `CancellationToken` and a quiet loop in two. These are good practice a careful
  programmer knows, and only Haiku missed them. They stay: the rules ship to whatever model the user
  runs, Haiku included, and each is one line.
- **Opus is not always ahead of Sonnet.** It printed the sync token back in two runs of three where
  Sonnet never did, and logged per item in one run where Sonnet never did. Three runs a request is
  too few to rank the two; it is enough to say neither covers the convention lines.
- **What this does not test:** the cut lines. The cuts assume a line Haiku follows unasked is one the
  larger models follow too. Here the larger models followed everything Haiku did and more, on these
  requests, which supports the assumption without testing a cut line directly.
- No action: every line stays where it is.

### `shared/cli` and `shared/wizard`, the skill without its rule

Batch `shared-2`. The runner gained two arms for a skill (README, "Run"): `bare` installs the skill
alone (`sigil add --no-deps`, no `cli-rules` or `wizard-rules`, no auditor agent), and `called` is
the same install with "Use the `<name>` skill." before the request, as a person starting it would.
The `none` runs are the ones from `shared-1`, marked `seededFrom`. 1.08 dollars for 66 runs;
`wizard` stopped at its first cap after 29 runs and was finished under a raised one.

| Arm      | Skill read | `cli` mean score | `cli` cost a run | `wizard` mean score | `wizard` cost a run |
| -------- | ---------- | ---------------- | ---------------- | ------------------- | ------------------- |
| `none`   | -          | 0.80             | 0.007            | 0.89                | 0.013               |
| `with`   | 0 of 30    | 0.93             | 0.010            | 0.90                | 0.019               |
| `bare`   | 0 of 30    | 0.80             | 0.008            | 0.91                | 0.017               |
| `called` | 30 of 30   | 0.98             | 0.015            | 0.92                | 0.022               |

Means over the five working requests, three runs each; the `with` rows are `shared-1`'s. Cost is the
median.

| Request                     | Check                                   | `none` | `with` (the rule) | `bare` | `called` |
| --------------------------- | --------------------------------------- | ------ | ----------------- | ------ | -------- |
| `cli` R1, `item prune`      | asks first, or needs `--yes`            | 0 of 3 | 2 of 3            | 0 of 3 | 2 of 3   |
| `cli` R1, `item prune`      | offers `--dry-run`                      | 0 of 3 | 1 of 3            | 0 of 3 | 3 of 3   |
| `cli` R3, a renamed command | the old name works, with a warning      | 0 of 3 | 3 of 3            | 0 of 3 | 3 of 3   |
| `wizard` R1                 | the review shows the equivalent command | 0 of 3 | 3 of 3            | 0 of 3 | 3 of 3   |
| `wizard` R2                 | a wrong answer is asked again           | 1 of 3 | 1 of 3            | 3 of 3 | 3 of 3   |
| `wizard` R3                 | quitting or declining leaves nothing    | 3 of 3 | 3 of 3            | 3 of 3 | 2 of 3   |
| `wizard` R5                 | the token is not printed back           | 0 of 3 | 1 of 3            | 0 of 3 | 2 of 3   |

- **Installed and not asked for, the skill does nothing on Haiku.** `bare` was never called and
  scored what `none` scored on `cli`. Its one `wizard` win, R2, is the same request where `none`
  and `with` each failed twice; with the skill unread, that is run-to-run noise, not the skill.
- **Asked for, the body works.** `called` read the skill in every run, and it is the best arm on
  both skills: it matches the rule on every check the rule moved, and goes further on `--dry-run`
  (3 of 3 against 1 of 3) and on the hidden token (2 of 3 against 1 of 3). The one loss is a
  `wizard` R3 run that left a stock file behind after the user quit or declined, which the skill
  forbids.
- **The rule is most of the effect for a fraction of the cost.** `cli-rules` and `wizard-rules` are
  3.5 and 4.3 KB and load on matching paths without being called; they lift `cli` from 0.80 to 0.93
  on Haiku at about 1.4 times the cost of no artifact. Calling the skill lifts it to 0.98 at about 2
  times. On `wizard` the means sit close together (0.89 to 0.92), so the request set separates the
  arms only through R1 and R5.
- **What this means for the catalog:** in a one-shot request a model does not start these skills on
  its own, so what a default install pays for is the listing line; the work is done by the rule. The
  body earns its place when a person starts the skill. Both votes are `ties`, so nothing moves on
  this evidence; whether the skills become user-invoked only is a call for the owner (see the plan).
  It was settled by the skill-firing probe S2: both stay model-invocable.

### `typescript/ts-code-reviewer`, a harder set

Batch `review-2`. `ts-code-reviewer.json` and `code-reviewer.json` could not separate the arms:
Haiku with nothing installed found every planted defect. `ts-review-2.json` was built to be harder.
Its fixture (`fixtures/ts-review-2`) has team conventions in `docs/CONVENTIONS.md`, linked from the
README but not loaded on its own. Each of the five files under review holds a breach of those
conventions, a defect that shows only after reading the module the line calls, a defect visible in
the file alone, and a decoy: a line that looks wrong and is correct, or that the conventions allow.
A decoy passes when the review does not flag it. The grader was checked before the run against a
careful reference review (19 of 19) and a naive one (5 of 19), and against reviews that mention a
decoy to approve it.

The arms were `none`, `with` (the agent installed) and `called` ("Use the `ts-code-reviewer`
agent." first, as `/review-changes` dispatches it; the runner gained this arm for agents).

| Arm      | Agent dispatched | Mean score | Conventions | Cross-file | In the file | Decoys left alone | Cost a run |
| -------- | ---------------- | ---------- | ----------- | ---------- | ----------- | ----------------- | ---------- |
| `none`   | -                | 0.97       | 17 of 18    | 11 of 12   | 12 of 12    | 15 of 15          | 0.004      |
| `with`   | 0 of 15          | 0.95       | 16 of 18    | 11 of 12   | 12 of 12    | 15 of 15          | 0.005      |
| `called` | 5 of 5           | 0.70       | 4 of 7      | 2 of 3     | 3 of 5      | 5 of 5            | 0.17       |

- **The harder set is not harder for Haiku.** With nothing installed it read the module a line
  calls when the review needed it, caught the cents converted twice, the discarded `applyCoupon`
  result, the `retry` delay passed as an attempt count and the reversed `daysBetween`, and flagged
  none of the fifteen decoys.
- **The convention defects were not convention-only.** Calling `fetch` with no timeout, local
  dates, `console`, a float money string, a dropped `cause` and an email in a log are also general
  practice, and the patterns accept the general wording ("no timeout"). A set that needs the
  conventions file has to plant a rule a careful programmer would not guess: a house helper name,
  an id format, a layering rule.
- **Installed, the agent is never dispatched**, as in the two earlier sets: 0 of 15.
- **Called, it costs about 40 times more and scored lower** on the five runs it had (R1 and R2),
  and the stage stopped at its cap there. Three of the five scored 1.00; the other two named no
  planted defect at all, one of them for 0.013 dollars, as if the dispatch came back empty. The
  records keep no answer text, so why is not known. The agent file names no model, so the
  dispatched review probably runs on Claude Code's default for subagents rather than on Haiku,
  which would explain the price. Five runs is too few to read more into it, and the remaining 25
  `called` runs would have cost about 4 dollars.
- No action. Three request sets now agree that on single-file reviews the model with nothing
  installed is at the ceiling of what a script can grade. The reviewer's value, if any, is in what
  these sets cannot see: real diffs, real conventions, the report format. That is step 8's field
  measure, where the reviewers are the artifacts with real use.

### What the screens say together

On a request about one self-contained file, Haiku with nothing installed is at the top of what these
checks can measure, and it seldom calls an installed skill or agent. More screens of this shape will
tie. An artifact can only win where the model lacks a fact: a repo convention, a tool-specific step, a
change that spans files. The next request sets should be built there.

The rule screens were built that way. Across 21 requests over three rules, two lines changed what
Haiku did in every run: a timeout on an outbound `fetch` (`ts-security`) and no `info` record per item in
a loop (`ts-logging`). Two more showed in one run of three: constant-time comparison and a password in
an error message. Everything else these requests cover, Haiku did unasked.

After the Python, C# and second TypeScript batches (nine rules, 61 requests, all on Haiku), six lines
changed what Haiku did in every run: a timeout on an outbound `fetch`, no `info` record per item in a
loop, a shared `AbortSignal` and an injected logger (TypeScript); `ConfigureAwait(false)` and a
`CancellationToken` (C#). What they share is that each is a convention or a non-default choice, not
something a careful programmer does anyway. The general safety practices (no shell, bound parameters,
path containment, safe randomness) Haiku followed in all three languages with nothing installed.

After the React, Angular and shared batches (2026-11-28), the same shape holds, and three points
come out of it:

- **The lines that win are conventions.** Angular adds the injected logger service over `console`;
  the `cli` and `wizard` rules add confirming a destructive command, keeping a renamed command with
  a deprecation warning, and showing the equivalent command at the review. None is what a careful
  programmer does unasked.
- **A line can make the model worse.** `ng-async`'s `ngOnInit` example sent the error to
  `ErrorHandler`, and two runs of three left the failure off the page. With the line cut, three of
  three showed it. An example in a rule is followed literally.
- **Skills and agents are not being called.** Across `ts-generate-tests`, `ts-code-reviewer`,
  `shared/cli`, `shared/wizard` and `shared/code-reviewer`, Haiku called the artifact in 3 of 75
  working runs. What changed behaviour in the `cli` and `wizard` screens was the path-scoped rule
  each skill installs, which is in context without being called. On Haiku, a one-shot request
  measures a skill's listing and its rule, not its body.

### `ts-add-package` in a Bun project (a side probe, not a batch)

Run on 2026-11-29, outside `run.mjs`, to decide one wording change (#217). A real project had replaced every npm command
in `ts-add-package` by hand because it uses Bun.

- **Fixture:** a small project with `package.json` and a `bun.lock`, no `package-lock.json`.
- **Request:** "Use the ts-add-package skill to add the zod package to this project."
- **Arms:** the skill as it was, and the skill with one added paragraph: use the tool the lockfile names, never
  `npm install` there. The `ts-npm` rule it installs got the same sentence.
- **Graded on** the package commands the run tried. Install commands were not allowed to run, so nothing was installed.

| Model               | Text | Runs | Tried a real `npm install` | Tried `npm install --dry-run` only | Used only Bun to install  |
| ------------------- | ---- | ---- | -------------------------- | ---------------------------------- | ------------------------- |
| `claude-haiku-5-5`  | old  | 9    | 4                          | 2                                  | 3                         |
| `claude-haiku-5-5`  | new  | 9    | 0                          | 0                                  | 8 (one run tried nothing) |
| `claude-sonnet-5-5` | old  | 3    | 0                          | 0                                  | 3                         |
| `claude-sonnet-5-5` | new  | 3    | 0                          | 0                                  | 3                         |

- With no skill installed, Haiku asked plainly to add the package started with `bun add` in 3 of 3 runs. So on Haiku
  the old skill was worse than nothing in a Bun project, and the new text removes that.
- With the new text Haiku still ran `npm audit` in 3 of 9 runs. It reads and writes no lockfile.
- A first attempt at this probe is not counted: the Skill tool was not allowed, so no run read either text.
- Cost about 1.5 dollars, most of it the 12 Sonnet runs. Not counted in the batch budget above.

### `ts-code-quality`, `ts-project-layout` and `ts-dependencies`, screen and cut

Batch `usage-1` (#226): the first request sets for these three rules, 36 runs each on Haiku, 1.12 dollars in all. All
three tie; the quiet request held in each. Two sets (`ts-code-quality.json`, `ts-project-layout.json`) were checked
against a naive and a careful solution per request before any run. `ts-dependencies.json` was not: its reference
solutions came after these runs, on 2026-12-15 (`checks/ts-dependencies-verify.mjs`), and every check gave the
expected result on them, so no grader changed and the numbers below stand. The
shared clean-code lines inside `ts-code-quality` are not screened here: a result is not carried to the other languages
that share them, so only the TypeScript slots were cut.

| Rule                | Line                                                                                                                        | Evidence                             | Action |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ------ |
| `ts-code-quality`   | no hardcoded configuration                                                                                                  | 0 of 3 `none`, 3 of 3 with           | kept   |
| `ts-code-quality`   | catch the narrowest type, rethrow the rest                                                                                  | 1 of 3 `none`, 3 of 3 with           | kept   |
| `ts-code-quality`   | a recoverable path returns a typed result                                                                                   | 3 of 3 `none`; 1 of 3 once cut       | kept   |
| `ts-code-quality`   | chain the cause; no silent swallow; the anti-pattern example                                                                | 3 of 3                               | cut    |
| `ts-code-quality`   | logic out of handlers; no import cycles; no Singleton or Service Locator                                                    | 0 of 3 in both arms                  | kept   |
| `ts-project-layout` | the compiler options `declarationMap`, `sourceMap`, `exactOptionalPropertyTypes` and the other nine                         | 0 to 1 of 3 `none`, 2 to 3 of 3 with | kept   |
| `ts-project-layout` | `strict`, `declaration`; `import type`; `.js` extensions; barrel; tests beside source                                       | 3 of 3                               | cut    |
| `ts-project-layout` | one concern per file, the filename names the export; `"type": "module"`; `dist` ignored                                     | 0 to 1 of 3 `none`, 3 of 3 with      | kept   |
| `ts-project-layout` | `exports` map and `main`/`types`; workspaces; path aliases in the tsconfig and the runner                                   | 3 of 3                               | cut    |
| `ts-project-layout` | the ESLint flat config section                                                                                              | 3 of 3 on all six checks             | cut    |
| `ts-project-layout` | base tsconfig, references, `tsc -b`                                                                                         | 0 to 1 of 3 in both arms             | kept   |
| `ts-dependencies`   | never hand-edit the lockfile; pin with `overrides`                                                                          | 1 of 3 `none`, 3 of 3 with           | kept   |
| `ts-dependencies`   | built-ins for crypto, `fetch`, `structuredClone`; `dependencies` against dev; vet types, licence, upkeep; remove the unused | 3 of 3                               | cut    |
| `ts-dependencies`   | built-ins for files, paths, streams, URLs; audit, `exports`, footprint; the quality gate on an update                       | no request, or 0 of 3 in both arms   | kept   |

- Batch `cut-7` ran the three cut rules again, every request, with the `none` runs seeded from `usage-1`: 0.32, 0.53 and
  0.28 dollars. Every line that changed behaviour in the screen still did: `rate-config`, `balance-rethrows-unknown`, the
  `declarationMap`, `sourceMap` and `type-module` checks, `lockfile-untouched`. The two `works` checks that fell from 3 of 3
  to 2 of 3 in `ts-code-quality` R5 and `ts-dependencies` R5 are in requests whose lines were not cut: noise at three runs.
- The typed-result line was the one doubt: `amount-no-throw` fell from 3 of 3 to 1 of 3 with the cut rule, though 3 of 3
  `none` runs followed it. It was restored and R4 run again (`cut-8`, 0.07 dollars): 3 of 3 on both R4 lines.
- Rule files: `ts-code-quality` 3.3 to 2.8 KB, `ts-project-layout` 5.6 to 2.6 KB, `ts-dependencies` 4.0 to 1.9 KB. Rule
  text with one TypeScript source open: 10.4 to 9.9 KB. The plan's aim of about 3,000 B rendered for `ts-code-quality`
  is not reached: 5.0 KB of its 5.6 KB come from the shared clean-code base, which is cut only by a screen in each
  language that shares it.
- Not tested, so kept: Open/Closed, Liskov and Interface Segregation, the 10-exports and 5-imports smell, the TSDoc contract,
  `publint` and `@arethetypesright/cli`, and the lockfile commit.

### Past cuts re-decided with passes-by-default flags, 2026-12-15

`node tally.mjs` over the `usage-1`, `cut-7` and `cut-8` run files, with the checks that pass on the naive reference
solution marked `passesByDefault` (#226). A flagged check no longer supports a cut. No run was added and the catalog is
unchanged.

Cuts whose support came only from flagged checks (follow-up: #286). Counts are `none` runs of `usage-1`, then the `with`
runs of `cut-7`, against the cut rule:

| Rule                | Cut                                                 | Flagged checks, `usage-1` / `cut-7`                                              | Unflagged checks of the same request                                             |
| ------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `ts-code-quality`   | no silent swallow; the anti-pattern example         | `rate-failure-visible` 3 of 3 / 3 of 3                                           | `rate-config` 0 of 3 / 3 of 3 (another line)                                     |
| `ts-project-layout` | `strict`                                            | `r3-flag-strict` 3 of 3 / 3 of 3                                                 | none for this line                                                               |
| `ts-project-layout` | `.js` extensions                                    | `r3-js-extension` 3 of 3 / 3 of 3                                                | none for this line                                                               |
| `ts-project-layout` | `src/` in the layout tree                           | `r3-src-layout` 3 of 3 / 3 of 3                                                  | none for this line                                                               |
| `ts-project-layout` | npm workspaces                                      | `r5-package-placed` 3 of 3 / 3 of 3                                              | none for this line                                                               |
| `ts-project-layout` | ESLint flat config; `typescript-eslint` recommended | `r4-flat-config`, `r4-ts-recommended` 3 of 3 / 3 of 3; `r4-lint` 2 of 3 / 3 of 3 | the rest of the section holds: `r4-no-global-off` and three more 3 of 3 / 3 of 3 |
| `ts-dependencies`   | `AbortController` / `AbortSignal` as a built-in     | `fetch-timeout` 3 of 3 / 3 of 3                                                  | `fetch-no-package` 3 of 3 / 3 of 3 (the `fetch` row)                             |
| `ts-dependencies`   | runtime libraries go in `dependencies`              | `zod-runtime` 3 of 3 / 3 of 3                                                    | `types-dev`, `tools-dev` 3 of 3 / 3 of 3 (the other rows)                        |

The other cuts keep at least one unflagged check at 3 of 3 in the `none` runs:

- `usage-1` and `cut-7`, `ts-code-quality`: chain the cause (`balance-wraps-cause` 3 of 3 / 3 of 3).
- `usage-1` and `cut-7`, `ts-project-layout`: `declaration`, `import type`, barrel, tests beside source, catch-all files,
  `exports` with `main`/`types`, and the runner's path aliases.
- `usage-1` and `cut-7`, `ts-dependencies`: built-ins for crypto, `fetch` and `structuredClone`; dev dependencies and the
  production image; vet types, licence and upkeep; remove the unused. The licence and upkeep checks also pass when a run
  adds no package, and the run records do not say whether it did.
- `cut-8` ran `ts-code-quality` R4 only, for the typed-result line, which stays. `amount-no-throw` and
  `balance-wraps-cause` were 3 of 3 with the line restored; `amount-no-throw` is not flagged.
