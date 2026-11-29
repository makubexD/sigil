---
id: angular/ng-async
kind: rule
title: Async (Angular)
description: Angular-specific async control flow — resolver and guard async contracts, cancellation tied to DestroyRef
language: angular
appliesTo:
  - "**/*.ts"
tags:
  - angular
  - async
appliesToRationale: Scoped to TypeScript source because Angular's async control-flow surfaces (lifecycle hooks, resolvers, guards, DI-injected services) are all authored there; templates only consume async values via the async pipe, which ng-templates covers.
---

## Async

- A resolver or guard does not block navigation on work the component could do; when it fails it redirects or
  returns a typed error, never an unhandled rejection.
- Outside an injection context, pass a `DestroyRef` to `takeUntilDestroyed()`; tie a raw `fetch`'s
  `AbortController` to `DestroyRef.onDestroy()`.
