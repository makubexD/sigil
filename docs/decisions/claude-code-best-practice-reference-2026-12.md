# claude-code-best-practice as a reference (2026-12-15)

[`shanraisshan/claude-code-best-practice`](https://github.com/shanraisshan/claude-code-best-practice) is a curated
learning resource: a README of links and 84 practitioner tips, feature pages under `best-practice/`, 12 reports, and a toy
weather example (Command → Agent → Skill). It has no tests, evals or measurements. It is a source of hypotheses for sigil,
not a model for it: sigil's own rule is that a catalog line stays only if a measurement shows it changes behaviour.

Three claims from it were checked against the official docs (code.claude.com/docs, skills, memory and context-window
pages) and sigil's files.

| Claim                                                        | Result                                                                                                                                                                                               | Action                                                                |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `description` + `when_to_use` is capped at 1,536 characters  | Confirmed. The cap is configurable (`skillListingMaxDescChars`).                                                                                                                                     | None: the `description-budget` lint already enforces it.              |
| Skills do not walk up the tree like `CLAUDE.md`              | Not what the docs say. Project skills load from the start directory and every parent up to the repository root; skills in subdirectories load lazily, when Claude first reads or edits a file there. | None for the catalog. Do not copy the report's claim into sigil docs. |
| Quality degrades at about 40% of context, or 300-400k tokens | Not in the official docs; it comes from practitioner quotes.                                                                                                                                         | Treat as a hypothesis. Only sigil's own audit data can support it.    |

**Gap found.** The docs also set a total skill-listing budget of 1% of the context window
(`skillListingBudgetFraction`, `SLASH_COMMAND_TOOL_CHAR_BUDGET`); over it Claude Code drops descriptions. Sigil checks the
per-skill cap and its own 300 B listing baselines, but not the total against that budget. Follow-up: have `listing-load`
report each group's size as a share of 1% of a 200k-token window, so a heavy install is visible. (The docs page was read
from a truncated fetch for this figure; confirm it on the page before building on it.)

**Not adopted.** Its collection lists and the Command → Agent → Skill layering: sigil already ships per-language
catalogs, and #225 (compare each artifact with the bare model) is the stronger quality bar.
