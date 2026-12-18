---
name: react-scaffold-project
description: "Scaffold a new React application in an empty directory with Vite, TypeScript, feature-based layout, ESLint/Vitest config, and a starter test"
when_to_use: "Use when starting a brand-new React application from scratch. Fires for \"scaffold a new React app\", \"create a new React project\", or \"set up a React app called X\". Not for adding an app or package to an existing workspace (use react-add-project) or a feature to an existing project."
allowed-tools: Read, Edit, Write, Bash, Grep, Glob
argument-hint: "<app-name>"
disable-model-invocation: true
---

# Scaffold Project

**App name:** $ARGUMENTS

## Step 1 — Confirm the target directory is empty

If the target directory already contains a `package.json` or `.git/`, stop and ask before
overwriting — this skill is for a genuinely new app, not retrofitting an existing one.

## Step 2 — Create the project structure

Create via Vite, then restructure:

```bash
npm create vite@latest <app-name> -- --template react-ts
cd <app-name>
```

Restructure the generated `src/` into the feature-based layout from `react-project-layout`:

```
src/
  features/         # feature-local components, hooks, api.ts (empty to start)
  components/       # shared components only
  hooks/            # shared hooks only
  lib/              # framework-agnostic utilities
  main.tsx
```

## Step 3 — Configure tooling

### Add testing dependencies

```bash
npm install --save-dev vitest @testing-library/react @testing-library/user-event jsdom
```

Configure `vite.config.ts`'s `test` block:
```ts
test: {
  environment: "jsdom",
  globals: true,
  setupFiles: "./src/test-setup.ts",
}
```

### ESLint and path alias

Confirm the Vite template's ESLint config includes `eslint-plugin-react-hooks`. Add the `@/*` path
alias to `tsconfig.json`'s `paths` and mirror it in `vite.config.ts`'s `resolve.alias`, per
`react-project-layout`.

## Step 4 — Write a starter test and README

```tsx
// src/App.test.tsx — smoke test confirming the app renders; replace once real features exist
import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders without crashing", () => {
  render(<App />);
  expect(screen.getByRole("heading")).toBeInTheDocument();
});
```

### `.gitignore` and `README.md`

Verify `.gitignore` matches `react-git`'s standard additions (the Vite template's default is close
but confirm `.env*` entries are present). Write a minimal `README.md`: app name, one-sentence
description, dev-server command (`npm run dev`), and how to run tests (`npx vitest run`).

## Step 5 — Verify

```bash
npm install
npx eslint .
npx tsc --noEmit
npx vitest run
npm run build
```

## Step 6 — Report

```
## Scaffold Report

App: <app-name>
Stack: Vite + React + TypeScript, feature-based layout

### Created
- Restructured src/ into features/, components/, hooks/, lib/
- vitest + Testing Library configured
- src/App.test.tsx (starter smoke test)

### Verification
✅ lint, type-check, tests, and build all pass on the scaffold
```

---

## Applied Rules

### Project Layout (React)

## Project Layout

- Group by feature (`src/features/<feature>/` with its own components, hooks, `api.ts`), not by file type. A
  component used by one feature lives in that feature; it moves to shared `components/` when a second one needs it.
- Next.js App Router: `app/` route files (`page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `route.ts`) stay
  thin and import from `src/features/`; no business logic in `page.tsx`. A Vite SPA keeps `src/routes/` thin the
  same way, with `main.tsx` as the only entry point.
- A component is a Server Component unless it needs state, effects, event handlers or a browser API; push
  `"use client"` as far down the tree as possible.
- Import through the `@/*` alias (in `tsconfig.json` `paths` and the bundler config), not deep relative paths.
- Only variables with the framework's public prefix (`NEXT_PUBLIC_*`, `VITE_*`) are readable in client code.
- Code-split a route or a heavy, rarely used component with `next/dynamic` or `React.lazy` inside a `<Suspense>`.
