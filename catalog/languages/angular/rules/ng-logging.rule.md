---
id: angular/ng-logging
kind: rule
title: Logging (Angular)
description: Angular logging conventions — the project's injectable logger, never console; no log per item on a hot stream
language: angular
appliesTo:
  - "**/*.ts"
tags:
  - angular
  - logging
appliesToRationale: Scoped to TypeScript source because logging calls only occur in component/service code; templates and config files never log.
---

## Logging

- Diagnostics go through the project's injectable logger service, never `console.*`, even in a file that already
  uses `console`. Raw `console` output only behind `isDevMode()`.
- No log in a per-item `tap` on a hot stream.
