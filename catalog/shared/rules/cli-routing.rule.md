---
id: shared/cli-routing
kind: rule
title: CLI Skill Routing
description: >-
  An always-loaded pointer that sends every command-line change to the cli skill: load it in full
  before adding or changing a command, option, help, output, or exit code, and finish with the
  cli-auditor. Unscoped on purpose, because command work often starts in files no glob can name.
tags:
  - cli
  - shared
---


The `cli` skill is this project's standard for its command-line interface, existing or planned.
Load that skill in full before you add, rename, or change a command, an option, help text, output,
or an exit code, and before you design or audit one. Do it when the task never says "CLI", whichever files the
change touches, and again after a long conversation was summarized. A command change is done when
the `cli-auditor` agent, or the skill's `references/auditor.md` run as a separate step, has
reviewed it.
