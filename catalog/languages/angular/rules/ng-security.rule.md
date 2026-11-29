---
id: angular/ng-security
kind: rule
title: Security (Angular)
description: Angular security invariants — no client-side secrets, why a bypassSecurityTrust call is trusted, no code built from user data, allowlisted URLs, server-side authorization
language: angular
appliesTo:
  - "**/*.ts"
  - "**/*.html"
severity: required
tags:
  - angular
  - security
appliesToRationale: Scoped to TypeScript and HTML because the two threat surfaces this rule covers are split across them — secret handling and HTTP construction live in TypeScript, while XSS-relevant bindings live in templates.
---

## Security

- Everything in the bundle is public: no credentials, tokens or keys in source, `environment*.ts`, logs or error
  messages. The client gets short-lived tokens from a server at runtime.
- Any `bypassSecurityTrust*` call carries a comment saying why the content is trusted.
- No `eval`, `new Function(...)` or template compilation from user data; no `element.innerHTML =` or
  `document.write`.
- A URL or host built from user input is allowlisted before a request or a redirect. Tokens are attached by an
  HTTP interceptor.
- A route guard or an `@if` on a role is UX only; the server authorizes every privileged operation.
