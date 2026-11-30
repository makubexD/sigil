# Roadmap: the best of every example catalog, kept by measurement

## Why

The catalog was slimmed (`docs/plan-catalog-slim.md`, `docs/plan-lean-catalog.md`) and screened on Haiku, where every
artifact tied with "nothing installed". Two of the owner's goals are still open:

- **Benchmarks under the models in use.** Nothing is measured on Sonnet or Opus beyond a firing probe and one
  "no rules" batch.
- **The best of the example catalogs.** Six catalogs were read twice (2026-10-14 to 10-19, 2026-11-25). What was taken,
  refused or left open is spread over two audits and one plan, with no single list.

Decided with the owner on 2026-11-29: do both, in the order below, and keep whatever wins a measured comparison.
All model work runs on Claude models; the DeepSeek worker is off for now.

## Phases

Each phase gets its own step-level plan, `docs/plan-best-of-<phase>.md`, written when the phase starts.

| Phase | Plan                            | What it produces                                                                                                                               | Status |
| ----- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 1     | `docs/plan-best-of-ledger.md`   | The adoption ledger: every idea from the six catalogs as adopted, rejected or open, and a ranked list of open candidates                       | done   |
| 2     | `docs/plan-best-of-screen.md`   | A Sonnet screen of the skills and agents in real use, each against the same model with nothing installed: the baseline                         | later  |
| 3     | `docs/plan-best-of-variants.md` | Each phase 1 candidate built as a variant and run through the phase 2 screen against the current artifact and against nothing; keep the winner | later  |

Phase 1 is done: the ledger is [`docs/decisions/adoption-ledger.md`](decisions/adoption-ledger.md). Its "Candidates"
section gives phase 2 two harness changes (failure classes, a stratified permutation test) and phase 3 three artifact
variants (an opt-in or absent family member, "do not use for" clauses on skills, mutation thinking in `generate-tests`).
Two ideas are not measurable in the lab; one of them, the reviewers' evidence bar, waits for the field measure.

## Rules for every phase

- A comparison has three arms where a candidate exists: nothing installed, the current artifact, the variant. An
  artifact or variant is kept only if it beats "nothing"; a variant replaces the current one only if it beats it.
- The harness is `test/evals/baseline/` with its sign test and spend caps. A new arm is added there, not in a new
  harness.
- Phase 2 screens only artifacts that real use touches. The list comes from the field measure (#226, due 2026-12-13)
  when it is in, else from the 2026-11-20 audit run.
- Spend is the owner's; start with the smallest run that can decide, and record the spend in the phase plan.
- An eval or probe run is never delegated to a worker model: the result is the model's own behaviour.
- Nothing is deleted from the catalog on a tie on one model. Deletion needs the field measure to agree.

## Not in this roadmap

- `docs/plan-wizard-removed-fragment.md` (#277) is separate and ready: `/next docs/plan-wizard-removed-fragment.md`.
- The field measure itself (#226) and what it settles (#216, #218, #225) stay in `docs/plan-lean-catalog.md` step 8.
- The plugin-rules-as-references eval stays parked until plugin token cost hurts in real use.
