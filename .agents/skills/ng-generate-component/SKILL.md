---
name: ng-generate-component
description: "Scaffold an Angular component, directive, service, pipe, or guard plus its spec, following the project's discovered era and conventions"
allowed-tools: "Read Edit Write Bash Grep Glob"
---

## When to Use

Run via `/ng-generate-component <name>` when scaffolding a new component, directive, service, pipe, or guard — e.g. "generate a UserProfile component", "scaffold a new auth guard". Discovers the project's selector prefix, era (standalone vs NgModule), and test layout; prefers the Angular CLI when present and never overwrites existing files.

**Arguments:** <name> [--type=component|directive|service|pipe|guard]

# Generate Component

**Target:** the request you were given  (name, optional `--type=`; defaults to `component`)

## Step 1 — Parse arguments and discover conventions

Parse the `<name>` and `--type` (one of `component` | `directive` | `service` | `pipe` | `guard`; default `component`).

Discover the project's conventions before generating — do **not** assume:
- **Selector prefix** from `angular.json` (`projects.*.prefix`, e.g. `app`).
- **Era / reactivity style**: standalone+signals (`bootstrapApplication`, `standalone: true`, `inject()`, `@if`/`@for`, `signal(`) vs NgModule classic (`@NgModule`, constructor DI, `*ngIf`/`*ngFor`). Match what the project uses.
- **Template/style layout**: inline vs separate `.html`/`.css|scss` files (inspect neighbouring components and `angular.json` schematics defaults).
- **Test layout**: co-located `*.spec.ts` (Angular default) vs a `tests/` mirror; the test runner (Vitest / Karma / Jest).
- **Change-detection default**: confirm OnPush is the house style (it should be — see `ng-components`).

## Step 2 — Resolve target path and check for collisions

Derive the file path(s) from the name using the project's kebab-case convention
(`user-profile` → `user-profile.component.ts` + `.html`/`.scss` + `.spec.ts`).

**Never overwrite.** If any target file already exists, stop and report the collision — ask the user how to proceed.

## Step 3 — Generate

**Prefer the Angular CLI when present** (`ng` resolvable / `@angular/cli` in `devDependencies`):

```bash
ng generate <type> <name> --dry-run   # preview first
```

Inspect the dry-run output, confirm it matches the discovered conventions (prefix, standalone flag,
change detection), then run it for real. **Review the generated files** — the CLI's defaults may not
match every house convention (e.g. add `changeDetection: OnPush` if the schematic omits it).

**If the CLI is not available**, hand-write the files following the discovered conventions:

### Standalone + signals (default for Angular 17+)
```ts
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-user-profile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './user-profile.component.html',
})
export class UserProfileComponent {
  readonly userId = input.required<string>();
  readonly saved = output<void>();
}
```

### NgModule (classic) — when the project uses it
```ts
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-user-profile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './user-profile.component.html',
})
export class UserProfileComponent {
  @Input({ required: true }) userId!: string;
  @Output() saved = new EventEmitter<void>();
}
```
Declare it in the appropriate `@NgModule` (and export it if shared).

For `service` use `@Injectable({ providedIn: 'root' })` (or a feature scope); for `pipe` a pure
`@Pipe`; for `guard` a functional `CanActivateFn` in the standalone era, or a class guard in classic.

Always generate a matching **spec** (Vitest + TestBed, AAA) per `ng-testing` and the `ng-generate-tests` conventions.

## Step 4 — Confirm, gate, and report

- **Confirm before creating** if you hand-wrote files (show the planned file list).
- Run the project's gate on the new files: `ng lint` (angular-eslint) + `tsc --noEmit` + the spec via
  `vitest run <spec>` (or `ng test`). Optional formatter (`prettier --check`) only if configured.

```
Generate Component Report
  Type:            <component | directive | service | pipe | guard>
  Detected style:  <standalone+signals / NgModule classic>
  Files created:   <list>
  Generator:       <ng generate / hand-written>
  Gate:            ✅ lint  ✅ types  ✅ spec  /  ❌ <which failed>
```

---

## Coding guidelines to apply

### Components (Angular)

## Components

- Every component sets `changeDetection: ChangeDetectionStrategy.OnPush`; replace an input object or array, never
  mutate it in place.
- A presentational component takes inputs and emits outputs and injects no data service; containers fetch and hold
  state.
- Inputs and outputs follow the project's existing style: signal `input()`, `input.required()`, `output()` and
  `model()`, or `@Input()` / `@Output()`. Never both in one file.
- The constructor only wires dependencies: no input reads, no DOM access. Inputs are read in `computed`,
  `ngOnInit` or `ngOnChanges`; view and content queries from `ngAfterViewInit` / `ngAfterContentInit`. `ngDoCheck`
  stays empty.
- Every manual subscription is torn down: prefer the `async` pipe or `toSignal()`, else `takeUntilDestroyed()`.
- Set classes, styles and attributes through `host` metadata or `Renderer2`, not `nativeElement`; guard any direct
  DOM access for the browser platform.

### Templates (Angular)

## Templates

- Control flow follows the project's existing style: `@if` / `@for` / `@switch`, or `*ngIf` / `*ngFor`.
- `@for` tracks a stable id (`track item.id`), not the index or the object; `*ngFor` over a non-trivial list has a
  `trackBy`.
- Read a stream with one `| async as value` and reuse `value`; don't pipe the same stream twice, and don't
  subscribe in the class to copy into a field.
- No method call that does work in a binding (`{{ computeTotal() }}`) and no object or array literal
  (`[style]="{ color: c }"`): use a `computed`, a field or a pure pipe.
- Semantic elements before ARIA: a `<button>`, not a clickable `<div>`. Every form control has a label or
  `aria-label`, every image an `alt`, every icon-only button an accessible name.
- Interactive elements work from the keyboard with visible focus; dialogs use the CDK (`cdkTrapFocus`,
  `LiveAnnouncer`), not hand-rolled focus code.
