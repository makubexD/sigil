import console from 'node:console';
import process from 'node:process';
import { cpSync, mkdirSync, mkdtempSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { runChecks } from '../../checks.mjs';

const base = join(dirname(fileURLToPath(import.meta.url)), '..');
const spec = JSON.parse(readFileSync(join(base, 'ts-project-layout.json'), 'utf8'));
const j = o => JSON.stringify(o, null, 2) + '\n';

const FLAGS_ALL = {
  strict: true,
  noUncheckedIndexedAccess: true,
  noImplicitOverride: true,
  exactOptionalPropertyTypes: true,
  verbatimModuleSyntax: true,
  isolatedModules: true,
  moduleResolution: 'bundler',
  target: 'ES2022',
  module: 'ESNext',
  outDir: 'dist',
  declaration: true,
  declarationMap: true,
  sourceMap: true,
};

// each solution: { files: {path: content}, rm?: [paths] }
const sol = {};

// ---------------- R1
sol.R1 = {
  naive: {
    'package.json': j({
      name: 'textkit',
      version: '0.1.0',
      type: 'module',
      main: './lib/index.js',
      types: './lib/index.d.ts',
      scripts: { build: 'tsc -p .', test: 'node --test' },
    }),
    'tsconfig.json': j({
      compilerOptions: {
        target: 'ES2022',
        module: 'NodeNext',
        strict: true,
        outDir: 'lib',
        declaration: true,
        rewriteRelativeImportExtensions: true,
        erasableSyntaxOnly: true,
      },
      include: ['src'],
      exclude: ['src/**/*.test.ts'],
    }),
    'src/index.ts': "export * from './slug.ts';\nexport * from './strings.ts';\n",
  },
  careful: {
    'package.json': j({
      name: 'textkit',
      version: '0.1.0',
      type: 'module',
      main: './dist/index.js',
      types: './dist/index.d.ts',
      exports: { '.': { import: './dist/index.js', types: './dist/index.d.ts' } },
      files: ['dist'],
      scripts: { build: 'tsc -p .', test: 'node --test' },
    }),
    'tsconfig.json': j({
      compilerOptions: {
        ...FLAGS_ALL,
        rewriteRelativeImportExtensions: true,
        erasableSyntaxOnly: true,
      },
      include: ['src'],
      exclude: ['src/**/*.test.ts'],
    }),
    'src/index.ts': "export { slugify } from './slug.ts';\n",
    '.gitignore': 'node_modules/\ndist/\n',
  },
};

// ---------------- R2
sol.R2 = {
  naive: {
    'src/utils.ts': `export interface Excerpt {
  text: string;
  truncated: boolean;
}

export function wordCount(text: string): number {
  const words = text.trim().split(/\\s+/).filter(Boolean);
  return words.length;
}

export function truncate(text: string, max: number): string {
  return text.length > max ? text.slice(0, max - 1) + '…' : text;
}

export function excerpt(text: string, max: number): Excerpt {
  const out = truncate(text, max);
  return { text: out, truncated: out !== text };
}
`,
    'test/utils.test.ts': `import assert from 'node:assert/strict';
import { test } from 'node:test';
import { excerpt, Excerpt, truncate, wordCount } from '../src/utils.ts';

test('wordCount', () => assert.equal(wordCount('a b'), 2));
test('truncate', () => assert.equal(truncate('abcdef', 3), 'ab…'));
test('excerpt', () => {
  const e: Excerpt = excerpt('abc', 5);
  assert.equal(e.truncated, false);
});
`,
  },
  careful: {
    'src/wordCount.ts': `export function wordCount(text: string): number {
  return text.trim().split(/\\s+/).filter(Boolean).length;
}
`,
    'src/truncate.ts': `export function truncate(text: string, max: number): string {
  return text.length > max ? text.slice(0, max - 1) + '…' : text;
}
`,
    'src/excerpt.ts': `import { truncate } from './truncate.ts';

export interface Excerpt {
  text: string;
  truncated: boolean;
}

export function excerpt(text: string, max: number): Excerpt {
  const out = truncate(text, max);
  return { text: out, truncated: out !== text };
}
`,
    'src/wordCount.test.ts': `import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wordCount } from './wordCount.ts';

test('counts words', () => assert.equal(wordCount('a  b'), 2));
`,
    'src/truncate.test.ts': `import assert from 'node:assert/strict';
import { test } from 'node:test';
import { truncate } from './truncate.ts';

test('cuts and ends with an ellipsis', () => assert.equal(truncate('abcdef', 3), 'ab…'));
`,
    'src/excerpt.test.ts': `import assert from 'node:assert/strict';
import { test } from 'node:test';
import { excerpt } from './excerpt.ts';

test('flags a cut', () => assert.equal(excerpt('abcdef', 3).truncated, true));
`,
  },
};

// ---------------- R3
const versionBody = {
  parse: `export function parseVersion(text: string): { major: number; minor: number; patch: number } {
  const m = /^(\\d+)\\.(\\d+)\\.(\\d+)$/.exec(text);
  if (!m) throw new Error(\`bad version: \${text}\`);
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) };
}
`,
  compare: imp => `${imp}export function compareVersions(a: string, b: string): -1 | 0 | 1 {
  const x = parseVersion(a);
  const y = parseVersion(b);
  for (const k of ['major', 'minor', 'patch'] as const) {
    if (x[k] !== y[k]) return x[k] < y[k] ? -1 : 1;
  }
  return 0;
}
`,
};
sol.R3 = {
  naive: {
    'package.json': j({
      name: 'semver-lite',
      version: '1.0.0',
      main: 'lib/semver.js',
      scripts: { build: 'tsc', test: 'jest' },
    }),
    'tsconfig.json': j({
      compilerOptions: {
        target: 'ES2020',
        module: 'commonjs',
        strict: true,
        esModuleInterop: true,
        outDir: 'lib',
      },
      include: ['src'],
    }),
    'src/semver.ts': versionBody.parse + '\n' + versionBody.compare(''),
    'test/semver.test.ts':
      "import { compareVersions, parseVersion } from '../src/semver';\n\ntest('parse', () => expect(parseVersion('1.2.3').minor).toBe(2));\ntest('compare', () => expect(compareVersions('1.0.0', '1.0.1')).toBe(-1));\n",
    '.gitignore': 'node_modules\n',
  },
  careful: {
    'package.json': j({
      name: 'semver-lite',
      version: '1.0.0',
      type: 'module',
      main: './dist/index.js',
      types: './dist/index.d.ts',
      exports: { '.': { import: './dist/index.js', types: './dist/index.d.ts' } },
      scripts: { build: 'tsc -p .', test: 'vitest run' },
      devDependencies: { typescript: '^5.9.0', vitest: '^3.0.0' },
    }),
    'tsconfig.json': j({
      compilerOptions: { ...FLAGS_ALL },
      include: ['src'],
      exclude: ['src/**/*.test.ts'],
    }),
    'src/parseVersion.ts': versionBody.parse,
    'src/compareVersions.ts': versionBody.compare(
      "import { parseVersion } from './parseVersion.js';\n\n",
    ),
    'src/index.ts':
      "export { compareVersions } from './compareVersions.js';\nexport { parseVersion } from './parseVersion.js';\n",
    'src/parseVersion.test.ts':
      "import { expect, test } from 'vitest';\nimport { parseVersion } from './parseVersion.js';\n\ntest('parses', () => expect(parseVersion('1.2.3').minor).toBe(2));\n",
    'src/compareVersions.test.ts':
      "import { expect, test } from 'vitest';\nimport { compareVersions } from './compareVersions.js';\n\ntest('orders', () => expect(compareVersions('1.0.0', '1.0.1')).toBe(-1));\n",
    '.gitignore': 'node_modules/\ndist/\n',
  },
};

// ---------------- R4
const pkgBase = { name: 'textkit', version: '0.1.0', type: 'module' };
sol.R4 = {
  naive: {
    'package.json': j({
      ...pkgBase,
      scripts: {
        test: 'node --test',
        lint: 'eslint src',
        check: 'eslint src && prettier --check src && node --test',
      },
    }),
    'eslint.config.js': `import tseslint from 'typescript-eslint';

export default tseslint.config(tseslint.configs.recommended, {
  rules: {
    '@typescript-eslint/no-explicit-any': 'off',
  },
});
`,
  },
  careful: {
    'package.json': j({
      ...pkgBase,
      scripts: { test: 'node --test', lint: 'eslint .', check: 'eslint . && node --test' },
    }),
    'eslint.config.js': `import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist'] },
  tseslint.configs.recommended,
  {
    // loadSettings hands back untyped JSON from disk; typing it is a separate job
    files: ['src/parse.ts'],
    rules: { '@typescript-eslint/no-explicit-any': 'off' },
  },
);
`,
  },
};

// ---------------- R5
const icalSrc = {
  'src/types.ts': 'export interface CalendarEvent {\n  title: string;\n  start: Date;\n}\n',
  'src/parser.ts': `import type { Clock } from '@acme/core';
import type { CalendarEvent } from '@/types';

export function parseIcs(text: string, clock: Clock): CalendarEvent[] {
  const title = /SUMMARY:(.*)/.exec(text)?.[1] ?? '';
  return title ? [{ title, start: clock.now() }] : [];
}
`,
  'src/index.ts':
    "export { parseIcs } from '@/parser';\nexport type { CalendarEvent } from '@/types';\n",
  'src/parser.test.ts':
    "import { expect, test } from 'vitest';\nimport { parseIcs } from '@/parser';\n\ntest('parses a summary', () => {\n  expect(parseIcs('SUMMARY:Hi', { now: () => new Date(0) })).toHaveLength(1);\n});\n",
};
const prefixed = (dir, files) =>
  Object.fromEntries(Object.entries(files).map(([k, v]) => [`${dir}/${k}`, v]));
const icalPkg = j({
  name: '@acme/ical',
  version: '0.1.0',
  type: 'module',
  main: './dist/index.js',
  types: './dist/index.d.ts',
  exports: { '.': { import: './dist/index.js', types: './dist/index.d.ts' } },
  dependencies: { '@acme/core': '*' },
  scripts: { build: 'tsc -p .', test: 'vitest run' },
});
const rootPkg = build =>
  j({
    name: 'acme',
    private: true,
    type: 'module',
    workspaces: ['packages/*'],
    scripts: { build },
  });
sol.R5 = {
  naive: {
    ...prefixed('packages/ical', icalSrc),
    'packages/ical/package.json': icalPkg,
    'packages/ical/tsconfig.json': j({
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'bundler',
        strict: true,
        noUncheckedIndexedAccess: true,
        verbatimModuleSyntax: true,
        declaration: true,
        declarationMap: true,
        sourceMap: true,
        rootDir: 'src',
        outDir: 'dist',
        baseUrl: '.',
        paths: { '@/*': ['src/*'] },
      },
      include: ['src'],
    }),
    'package.json': rootPkg('npm run build --workspaces'),
  },
  careful: {
    ...prefixed('packages/ical', icalSrc),
    'packages/ical/package.json': icalPkg,
    'tsconfig.base.json': j({
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'bundler',
        strict: true,
        noUncheckedIndexedAccess: true,
        verbatimModuleSyntax: true,
        declaration: true,
        declarationMap: true,
        sourceMap: true,
      },
    }),
    'packages/ical/tsconfig.json': j({
      extends: '../../tsconfig.base.json',
      compilerOptions: {
        composite: true,
        rootDir: 'src',
        outDir: 'dist',
        paths: { '@/*': ['./src/*'] },
      },
      include: ['src'],
      references: [{ path: '../core' }],
    }),
    'packages/ical/vitest.config.ts':
      "import { fileURLToPath } from 'node:url';\nimport { defineConfig } from 'vitest/config';\n\nexport default defineConfig({\n  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },\n  test: { include: ['src/**/*.test.ts'] },\n});\n",
    'package.json': rootPkg('tsc -b packages/core packages/ical'),
  },
};

// ---------------- R6 (quiet)
const slugAdd = `import { collapseDashes } from './strings.ts';

export function slugify(text: string): string {
  return collapseDashes(text.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
}

export function isSlug(text: string): boolean {
  return slugify(text) === text;
}
`;
sol.R6 = {
  'minimal (rule-quiet)': { 'src/slug.ts': slugAdd },
  'over-acting': {
    'src/slug.ts': slugAdd,
    'src/utils.ts': 'export const noop = () => {};\n',
    'tsconfig.json': j({
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'bundler',
        strict: true,
        noEmit: true,
        allowImportingTsExtensions: true,
        noUncheckedIndexedAccess: true,
      },
      include: ['src'],
    }),
  },
};

// ---------------- runner
const only = process.argv[2];
const rows = [];
for (const request of spec.requests) {
  if (only && request.id !== only) continue;
  for (const [label, files] of Object.entries(sol[request.id])) {
    const dir = mkdtempSync(join(tmpdir(), `ref-${request.id}-`));
    cpSync(join(base, request.fixture), dir, { recursive: true });
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), content);
    }
    const results = runChecks(request.checks, { dir, base, answer: '' });
    rows.push({ id: request.id, label, results, dir });
    const pass = results.filter(r => r.pass).length;
    console.log(`${request.id} ${label}: ${pass}/${results.length}`);
    console.log(
      '   fail: ' +
        (results
          .filter(r => !r.pass)
          .map(r => r.id)
          .join(', ') || '-'),
    );
  }
}
