---
name: react-document
description: "Add or update TSDoc comments for a React component's exported components/hooks and their props, following the project's documented conventions"
allowed-tools: "Read Edit Write Grep Glob"
---

## When to Use

Use when a component or hook's exported symbols lack TSDoc, or existing docs are stale relative to the current props/return shape. Fires for "document this component", "add docs", or "update the docs for this hook".

**Arguments:** <file-or-component>

# Document

**Target:** the request you were given

## Step 1 — Resolve target

If `the request you were given` is provided, use it as the target file or component. If empty, ask the user
which component or hook to document before proceeding.

## Step 2 — Discover documentation style

Check existing components for TSDoc style and whether Storybook is configured (`.storybook/` present
— stories are part of the documentation surface for shared components; see `react-documentation`).

## Step 3 — Read the target

For the target file, list every exported component, hook, and its `Props`/return type. For each:
- **Missing TSDoc** — no `/** ... */` above the export.
- **Stale TSDoc** — described props don't match the current `Props` interface, or a documented
  return shape no longer matches the hook's actual return.
- **Adequate** — skip; do not touch documentation that already matches the code.

## Step 4 — Write documentation

For each exported component, document what it renders and any non-obvious prop contract:

```tsx
/**
 * Renders a user's avatar with a fallback to their initials when no image is set.
 *
 * @param size - Diameter in pixels. Defaults to 40.
 * @param user - Must include at least `name`; `avatarUrl` is optional.
 */
export function Avatar({ user, size = 40 }: AvatarProps): React.ReactElement { ... }
```

For each exported hook, document the contract the caller must uphold (call-order rules, cleanup
requirements):

```tsx
/**
 * Subscribes to real-time presence updates for a room.
 *
 * Must be called inside a component that stays mounted for the room's lifetime —
 * unmounting tears down the subscription.
 */
export function usePresence(roomId: string): PresenceState { ... }
```

Add inline TSDoc on individual `Props` fields whose purpose isn't obvious from the name/type alone.

### Update or add a Storybook story (shared components only)

If the component is a shared/design-system component with an existing story, verify it still
matches the current props — update it if it references a removed/renamed prop. Do not create a new
story for a one-off, page-specific component.

## Step 5 — Run and report

```bash
npx tsc --noEmit   # confirm the edit introduced no type errors
```
Re-read each edited doc comment against the actual current props/return type.

```
## Documentation Report

### Documented
- `Component`/`useHook` — <what was added/updated>

### Skipped (already adequate)
- `Component`/`useHook`

### Still undocumented: <N>
- `Component`/`useHook` — <why it was left (e.g. intent unclear from the code)>

### Verification
Type check: clean
```

---

## Coding guidelines to apply

### Documentation (React)

## TSDoc

- Every exported component and custom hook has a TSDoc comment: what it renders or does, and any prop contract
  the types don't show. A hook documents what the caller must keep (call order, mount lifetime, cleanup).
- Accurate prop types (a literal union, not `string`) come before prose; don't restate them or the component name.
- A shared or design-system component has a Storybook story when the project uses Storybook; a one-off page
  component does not need one.
- Deprecate an exported component or hook with `@deprecated Use X instead.`, keep it working for at least one
  release, and mark its story deprecated.
- A README covers install, the dev-server command, required environment variable names (never values), and how to
  run tests and the build; a component library adds a usage example per major export.
- When props, a hook's return shape or its side effects change, update the TSDoc and the story in the same commit.
