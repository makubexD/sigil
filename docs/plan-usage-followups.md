# Plan: follow-ups from the 2026-12-15 usage measure

Drafted 2026-12-15. Source: [`docs/audits/2026-12-15/README.md`](audits/2026-12-15/README.md) (#226, PR #282) and #283.
Aim: lower what a real install costs per session and stop reviewers losing turns to the bash guard. Rules and agent
text change; no artifact is deleted from the catalog.

## Summary

| Step | What                                                           | Issue |
| ---- | -------------------------------------------------------------- | ----- |
| 1    | Tell Python and TypeScript reviewers the guard's two rules     | #283  |
| 2    | Bring the TypeScript agent descriptions to the listing budget  | #226  |
| 3    | Slim `ts-code-quality`, `ts-project-layout`, `ts-dependencies` | #226  |
| 4    | Remove unused skills from the three real repos                 | #226  |
| 5    | Measure a slice that starts after this plan's last merge       | #226  |

Measured on 2026-12-15 (SyncSettings, TypeScript): rules 3,192 tokens per session, listing 1,488. Rendered rule sizes
there: `ts-code-quality` 5,632 B (1,408 tokens per use), `ts-project-layout` 5,167 B, `ts-dependencies` 3,585 B.
Python's `py-code-quality` is 692 tokens per use.

## Step 1: reviewers learn the guard's rules `[worker]` (#283)

Files: `catalog/languages/python/agents/py-code-reviewer.agent.md`, `py-security-auditor.agent.md`,
`catalog/languages/typescript/agents/ts-code-reviewer.agent.md`, `ts-security-auditor.agent.md`.
Change: add one short bullet to each agent's tool or method section: "Write scratch files only in Claude Code's temp
folder, with a literal absolute path (no `$VARS`, no `..`). Don't run inline code (`python -c`, `node -e`); use Read and
Grep, or a script file in the temp folder." Keep every description within the listing budget. Then update what the repo's
checks name for an agent text change (output snapshot, `docs/reference/artifacts.md`, changelog, ledger).
Test: `npm run test:built`.

## Step 2: TypeScript agent descriptions within the listing budget `[inline: judgment on what each description must keep]` (#226)

Files: `catalog/languages/typescript/agents/ts-architecture-reviewer.agent.md` (632 B installed),
`ts-security-auditor.agent.md` (471 B), `ts-code-reviewer.agent.md` (348 B), `scripts/listing-load-baseline.json`.
Change: cut each `description` to the 300 B budget without changing what it fires on; lower the baseline.
Test: `npm run test:built`; the agent-dispatch eval stays 24 of 24.

## Step 3: slim the three TypeScript rules `[inline: judgment on what to cut]` (#226)

Files: `catalog/languages/typescript/rules/ts-code-quality.rule.md`, `ts-project-layout.rule.md`,
`ts-dependencies.rule.md`, `scripts/rule-load-baseline.json`, the output snapshot, `docs/reference/artifacts.md`, the
changelog and the ledger.
Change: apply the screen from the lean-catalog plan: a line every no-rule run followed is cut, a line that changed
behaviour or that no request tested stays, and the cut is run again. Aim: `ts-code-quality` near 3,000 B rendered, the
other two near 3,000 B.
Test: `npm run test:built`; the rule-load check passes against the new baseline.

## Step 4: remove unused skills from the real repos `[inline: the owner's repos, the owner decides]` (#226)

Files: none in sigil; `sigil uninstall --project-dir <repo> <id>` in each repo (`sigil remove` deletes from the catalog).
Proposed (0 uses in the period): `py-generate-tests` in invoice-bot; `ts-generate-tests` and `ts-audit-deps` in
SyncSettings; `py-generate-tests`, `py-sync-tests`, `py-document` and `feature` in MakuVisaApptScheduler. Leave
`py-packaging` and `py-dependencies` until 20 more sessions. Edit this list before `/next`. Skip `ts-add-package` and
`ts-npm` (drifted, #217).
Test: `sigil status` in each repo shows no missing artifact.

## Step 5: measure a slice `[inline: run once steps 1 to 4 are merged and installed]` (#226)

Files: `docs/audits/<date>/` in sigil.
Change: update the three repos (`sigil update`), wait two weeks, then run `sigil-audit --since <day after the install>`
and record rule and listing tokens per session, reviewer-guard blocks per review and the share of findings with a
`rule:` field. Fold worktrees into their parent repo first (a separate change in `~/.claude/bin/sigil-audit`).
Expected: listing below 1,488 / 907 / 461, TypeScript rules near Python's, guard blocks per review below 0.5.
Test: the report exists and `gh issue close 226` only when the expectations hold.
