---
id: shared/wizard-routing
kind: rule
title: Wizard Skill Routing
description: >-
  An always-loaded pointer that sends every setup-wizard change to the wizard skill: load it in
  full before adding or changing a question, step, prompt, or the prompt layer, and finish with the
  wizard-auditor. Unscoped on purpose, because wizard work often starts in files no glob can name.
tags:
  - cli
  - wizard
  - shared
---


This project has an interactive setup wizard with its own standard: the `wizard` skill. Load that
skill in full before you add or change a question, a step, a prompt, the review, or the prompt
layer, and before you design or audit one. Do it when the task never says "wizard", whichever files
the change touches, and again after a long conversation was summarized. A wizard change is done
when the `wizard-auditor` agent, or the skill's `references/auditor.md` run as a separate step, has
reviewed it.
