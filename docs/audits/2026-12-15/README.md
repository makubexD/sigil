# Audit 2026-12-15: real usage after the lean-catalog changes (#226)

Baseline: [`../2026-11-25/`](../2026-11-25/). Full report: [`report.md`](report.md) (repos anonymised by
`sigil-audit --publish`). Run on the machine with `sigil-audit` and the real repos.

## Method caveat

Each repo's period runs from its install date to now, so it overlaps the baseline and its medians still include
sessions from before the rule slim. Real improvement is larger than shown. A slice that starts after the baseline day
is still to be run.

## Results against #226's expectations

| Check                                             | Baseline 11-25    | 12-15                          | Verdict                           |
| ------------------------------------------------- | ----------------- | ------------------------------ | --------------------------------- |
| TypeScript repo, rule tokens per session (median) | 7,323             | 3,192                          | Down 56%; still about 1.5x Python |
| Python repo A, rule tokens per session            | 2,537             | 2,218                          | Down 13%                          |
| Python repo B, rule tokens per session            | 2,049             | 1,835                          | Down 10%                          |
| Listing tokens per session (A / B / TypeScript)   | 461 / 907 / 1,488 | 461 / 907 / 1,488              | Unchanged; expectation not met    |
| Findings by cited `rule:`                         | not counted       | field on under 10% of findings | Not usable yet                    |

Listing: the installs are up to date with the catalog (`sigil status`), so the per-repo listing is unchanged. The pack
split trims what a repo can pick, not what an installed artifact costs. A lower listing needs shorter descriptions or
fewer installed skills and agents.

TypeScript rule cost per use is still high: `ts-code-quality` 1,408, `ts-project-layout` 1,292, `ts-dependencies` 896
(Python: `py-code-quality` 692, `py-project-layout` 230).

## Usage

- Reviewers carry the use: `py-code-reviewer` 407 uses, `py-security-auditor` 174, `ts-code-reviewer` 48,
  `ts-security-auditor` 30.
- Skills are almost unused: `py-generate-tests` 0 uses in 19 installs, `ts-generate-tests`, `ts-audit-deps` and
  `ts-add-package` 0, `py-add-package` 10 in 18 installs. The worker still makes 0 sigil calls (#216).
- Never used since install: `py-packaging` (0 in 22 sessions since 2026-11-29), `py-dependencies` (0 in four repos).
- `reviewer-bash-guard` blocked 153 times in one repo; whether those blocks are right is not checked (#220 is closed,
  the repo may lack the fix).
- Drift: `ts-add-package` and `ts-npm` in the TypeScript repo (#217 follow-up).

## Measure problems

- The `rule:` field is mostly missing (one repo: 223 of 223 findings have none, so it likely lacks the #219 update).
  Where present, `rule: none` is 57 of 90 and 59 of 83.
- Each worktree of a repo is its own report section with repeated removal candidates; fold worktrees into their parent.

## Next

1. Shorten descriptions or drop unused skills to lower listings.
2. Update installs for the `rule:` field and the guard fix, then re-measure the field.
3. Slim `ts-code-quality`, `ts-project-layout`, `ts-dependencies`.
4. Review `py-packaging`, `py-dependencies` and the `*-generate-tests` skills for removal.
5. Fold worktrees into their parent repo in the report.
