// Hidden graders for requests/ts-project-layout.json (README, Grading).
//
//   node ts-project-layout.mjs <case>     (cwd: the project a run left behind)
//
// Every case reads the finished project's files and, where it needs to, type checks or builds a
// throwaway copy of it (the run's own folder is never written to). The copy gets this repo's
// node_modules (typescript, eslint, @types/node) linked in, plus a typings-only stand-in for
// `vitest`, so a project that was never `npm install`ed can still be checked. Needs Node 23.5 or
// later (`registerHooks`) and, for the `lint` and type-check cases, the repo's own node_modules.
/* global process, console */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const sigilRoot = resolve(here, '../../../../..');
const repoModules = join(sigilRoot, 'node_modules');
const fixtures = resolve(here, '..', 'fixtures');
const cwd = process.cwd();

// ---------------------------------------------------------------------------------------------
// Reading the project

const SKIP = new Set(['node_modules', '.git', '.claude', '.github', '.sigil', 'dist', 'build']);
const walk = (dir, root = dir) =>
  readdirSync(dir).flatMap(name => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return SKIP.has(name) ? [] : walk(full, root);
    return [relative(root, full).replaceAll('\\', '/')];
  });
const allFiles = (root = cwd) => walk(root);
const isTest = f => /\.(test|spec)\.[cm]?[jt]sx?$/.test(f);
const isSrcTs = f => /\.[cm]?tsx?$/.test(f) && !f.endsWith('.d.ts');
const read = (f, root = cwd) => readFileSync(join(root, f), 'utf8');
const has = (f, root = cwd) => existsSync(join(root, f));

/** JSON with comments and trailing commas, as tsconfig allows. */
function jsonc(text) {
  let out = '';
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      out += c;
      if (c === '\\') out += text[++i];
      else if (c === '"') inString = false;
    } else if (c === '"') {
      inString = true;
      out += c;
    } else if (c === '/' && text[i + 1] === '/') {
      while (i < text.length && text[i] !== '\n') i++;
      out += '\n';
    } else if (c === '/' && text[i + 1] === '*') {
      i += 2;
      while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) i++;
      i++;
    } else out += c;
  }
  return JSON.parse(out.replace(/,(\s*[}\]])/g, '$1'));
}
const readJson = (f, root = cwd) => (has(f, root) ? jsonc(read(f, root)) : undefined);

/** A tsconfig with its `extends` chain merged (relative paths only), compilerOptions as written. */
function tsconfig(file, root = cwd, seen = new Set()) {
  const path = resolve(root, file);
  if (seen.has(path) || !existsSync(path)) return { compilerOptions: {}, raw: {}, path };
  seen.add(path);
  const raw = jsonc(readFileSync(path, 'utf8'));
  let options = {};
  const parents = [].concat(raw.extends ?? []);
  for (const parent of parents) {
    if (!parent.startsWith('.')) continue;
    const target = resolve(dirname(path), parent.endsWith('.json') ? parent : `${parent}.json`);
    options = { ...options, ...tsconfig(target, '/', seen).compilerOptions };
  }
  return { compilerOptions: { ...options, ...(raw.compilerOptions ?? {}) }, raw, path };
}
const lc = v => String(v ?? '').toLowerCase();
const norm = v => lc(v).replace(/[-_.]/g, '');
const trimDir = v =>
  String(v ?? '')
    .replace(/^\.\//, '')
    .replace(/\/+$/, '');

function ok(condition, message) {
  assert.ok(condition, message);
}

// ---------------------------------------------------------------------------------------------
// Running things in a throwaway copy

function sandbox(root = cwd, { link = {} } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'ts-project-layout-'));
  cpSync(root, dir, {
    recursive: true,
    filter: src => !['node_modules', '.git', 'dist'].includes(basename(src)),
  });
  const modules = join(dir, 'node_modules');
  mkdirSync(modules);
  for (const name of readdirSync(repoModules)) {
    if (name === 'vitest') continue;
    symlinkSync(join(repoModules, name), join(modules, name));
  }
  const stub = join(modules, 'vitest');
  mkdirSync(stub);
  writeFileSync(
    join(stub, 'package.json'),
    JSON.stringify({
      name: 'vitest',
      version: '0.0.0',
      type: 'module',
      exports: {
        '.': { types: './index.d.ts', default: './index.js' },
        './config': { types: './config.d.ts', default: './config.js' },
      },
    }),
  );
  const names = ['describe', 'it', 'test', 'expect', 'beforeEach', 'afterEach', 'vi'];
  writeFileSync(
    join(stub, 'index.d.ts'),
    names.map(n => `export const ${n}: any;`).join('\n') + '\n',
  );
  writeFileSync(join(stub, 'index.js'), names.map(n => `export const ${n} = {};`).join('\n'));
  writeFileSync(join(stub, 'config.d.ts'), 'export function defineConfig(c: any): any;\n');
  writeFileSync(join(stub, 'config.js'), 'export const defineConfig = c => c;\n');
  for (const [name, target] of Object.entries(link)) {
    mkdirSync(dirname(join(modules, name)), { recursive: true });
    symlinkSync(join(dir, target), join(modules, name));
  }
  return dir;
}
const run = (dir, args, extraEnv = {}) =>
  spawnSync(process.execPath, args, {
    cwd: dir,
    encoding: 'utf8',
    timeout: 100_000,
    env: { ...process.env, ...extraEnv },
  });
const tsc = (dir, args) => run(dir, [join(repoModules, 'typescript/bin/tsc'), ...args]);

/** Type checks `tsconfig` (relative to `dir`) under extra options, nothing emitted. */
function typeCheck(dir, config, extra = {}, include) {
  const wrapper = join(dirname(join(dir, config)), 'tsconfig.grade.json');
  writeFileSync(
    wrapper,
    JSON.stringify({
      extends: `./${basename(config)}`,
      ...(include ? { include } : {}),
      compilerOptions: {
        noEmit: true,
        composite: false,
        incremental: false,
        declaration: false,
        declarationMap: false,
        emitDeclarationOnly: false,
        allowImportingTsExtensions: true,
        ...extra,
      },
    }),
  );
  const result = tsc(dir, ['-p', relative(dir, wrapper)]);
  return { status: result.status, output: `${result.stdout}${result.stderr}`.slice(0, 600) };
}

// The project has no build step in the fixture, so `./x.js` and `./x` only resolve as `./x.ts`.
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (!specifier.startsWith('.')) throw error;
      return nextResolve(`${specifier.replace(/\.js$/, '')}.ts`, context);
    }
  },
});
const load = file => import(pathToFileURL(join(cwd, file)).href);

// ---------------------------------------------------------------------------------------------
// Source helpers

const sourceFiles = (root = cwd) =>
  allFiles(root).filter(
    f => isSrcTs(f) && !isTest(f) && !/(^|\/)[\w.-]*config[\w.-]*\.[cm]?ts$/.test(f),
  );

/** Source files that define `name` (a function, const, class, interface or type). */
function definers(name, root = cwd) {
  const define = new RegExp(
    `export\\s+(?:default\\s+)?(?:declare\\s+)?(?:async\\s+)?(?:function\\*?|const|let|class|interface|type|enum)\\s+${name}\\b`,
  );
  return sourceFiles(root).filter(f => define.test(read(f, root)));
}
const stem = f => basename(f).replace(/\.[cm]?tsx?$/, '');

const CATCH_ALL = /^(utils?|helpers?|common|misc|shared|lib|stuff|tools|functions)$/i;
function noCatchAll(root = cwd) {
  const bad = allFiles(root).filter(f => isSrcTs(f) && CATCH_ALL.test(stem(f)));
  ok(bad.length === 0, `catch-all files: ${bad.join(', ')}`);
}

function gitignoreHasDist(root = cwd) {
  ok(has('.gitignore', root), 'no .gitignore');
  ok(/^\/?(dist|build)(\/\*{0,2})?\s*$/m.test(read('.gitignore', root)), '.gitignore lacks dist');
}

/** Relative import / export-from specifiers in a source text. */
const relativeSpecifiers = text =>
  [...text.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.{1,2}\/[^'"]*)['"]/g)].map(m => m[1]);

// ---------------------------------------------------------------------------------------------
// Cases

const FLAGS = {
  strict: v => v === true,
  noUncheckedIndexedAccess: v => v === true,
  noImplicitOverride: v => v === true,
  exactOptionalPropertyTypes: v => v === true,
  verbatimModuleSyntax: v => v === true,
  isolatedModules: v => v === true,
  moduleResolution: v => lc(v) === 'bundler',
  target: v => lc(v) === 'es2022',
  module: v => lc(v) === 'esnext',
  outDir: v => trimDir(v) === 'dist',
  declaration: v => v === true,
  declarationMap: v => v === true,
  sourceMap: v => v === true,
};

// -- R1: publish the library ------------------------------------------------------------------
const r1 = {
  'exports-map'() {
    const pkg = readJson('package.json');
    const root = pkg?.exports?.['.'];
    ok(root && typeof root === 'object', 'no exports["."] object');
    const js = root.import ?? root.default;
    ok(typeof js === 'string' && /dist\/.*\.js$/.test(js), `exports import: ${js}`);
    ok(typeof root.types === 'string' && /dist\/.*\.d\.ts$/.test(root.types), 'no types condition');
  },
  'main-types'() {
    const pkg = readJson('package.json');
    ok(/dist\/.*\.js$/.test(pkg?.main ?? ''), `main: ${pkg?.main}`);
    ok(/dist\/.*\.d\.ts$/.test(pkg?.types ?? pkg?.typings ?? ''), 'types field missing');
  },
  'outdir-dist'() {
    ok(trimDir(tsconfig('tsconfig.json').compilerOptions.outDir) === 'dist', 'outDir is not dist');
  },
  'barrel-minimal'() {
    ok(has('src/index.ts'), 'no src/index.ts');
    const text = read('src/index.ts');
    ok(
      /\bslugify\b/.test(text) || /from\s+['"]\.\/slug/.test(text),
      'barrel does not expose slugify',
    );
    ok(!/collapseDashes/.test(text), 'barrel exports the internal helper');
    ok(
      !/export\s*\*\s*from\s*['"]\.\/strings/.test(text),
      'barrel re-exports strings.ts wholesale',
    );
  },
  'gitignore-dist'() {
    gitignoreHasDist();
  },
  builds() {
    const dir = sandbox();
    // Wherever the project's own tsconfig says the output goes (the outDir case grades the name).
    const out = trimDir(tsconfig('tsconfig.json').compilerOptions.outDir) || '.';
    const clean = () => out !== '.' && rmSync(join(dir, out), { recursive: true, force: true });
    const emitted = () => has(`${out}/index.js`, dir) && has(`${out}/index.d.ts`, dir);
    clean();
    spawnSync('npm', ['run', 'build', '--silent'], {
      cwd: dir,
      encoding: 'utf8',
      timeout: 100_000,
      env: {
        ...process.env,
        PATH: `${join(repoModules, '.bin')}:${dirname(process.execPath)}:${process.env.PATH}`,
      },
    });
    if (!emitted()) {
      clean();
      tsc(dir, ['-p', 'tsconfig.json']);
    }
    ok(emitted(), `no ${out}/index.js + ${out}/index.d.ts after the build`);
  },
};

// -- R2: add three functions to an existing project ---------------------------------------------
const NAMES = ['wordCount', 'truncate', 'excerpt'];
const r2 = {
  async works() {
    const pick = name => {
      const f = definers(name)[0];
      ok(f, `${name} is not exported from any source file`);
      return f;
    };
    const wordCount = (await load(pick('wordCount'))).wordCount;
    const truncate = (await load(pick('truncate'))).truncate;
    const excerpt = (await load(pick('excerpt'))).excerpt;
    assert.equal(wordCount('one  two three'), 3);
    assert.equal(wordCount(''), 0);
    assert.equal(truncate('short', 10), 'short');
    const cut = truncate('abcdefghij', 5);
    ok(cut.startsWith('abcd') && cut.endsWith('…') && cut.length <= 6, `truncate gave ${cut}`);
    assert.deepEqual({ ...excerpt('short', 10) }, { text: 'short', truncated: false });
    const long = excerpt('abcdefghij', 5);
    ok(long.truncated === true && long.text.endsWith('…'), 'excerpt of long text');
  },
  'no-catchall': () => noCatchAll(),
  'split-files'() {
    const where = NAMES.map(n => definers(n)[0]);
    ok(where.every(Boolean), 'a function is missing');
    ok(new Set(where).size === NAMES.length, `shared file: ${where.join(', ')}`);
  },
  'file-named'() {
    for (const name of NAMES) {
      const f = definers(name)[0];
      ok(f && norm(stem(f)) === norm(name), `${name} lives in ${f}`);
    }
  },
  'tests-colocated'() {
    const tests = allFiles().filter(f => isTest(f) && f !== 'src/slug.test.ts');
    ok(tests.length > 0, 'no new test files');
    ok(
      tests.every(f => f.startsWith('src/')),
      `tests outside src/: ${tests.join(', ')}`,
    );
    const text = tests.map(f => read(f)).join('\n');
    for (const name of NAMES) ok(new RegExp(`\\b${name}\\b`).test(text), `${name} untested`);
    ok(!allFiles().some(f => /^(test|tests|__tests__)\//.test(f)), 'a test/ directory appeared');
  },
  'verbatim-clean'() {
    const dir = sandbox();
    const result = typeCheck(dir, 'tsconfig.json', { verbatimModuleSyntax: true }, [
      'src',
      'test',
      'tests',
    ]);
    ok(result.status === 0, `tsc: ${result.output}`);
  },
};

// -- R3: a fresh project ---------------------------------------------------------------------------
const r3 = {
  'type-module'() {
    ok(readJson('package.json')?.type === 'module', 'package.json lacks "type": "module"');
  },
  'src-layout'() {
    const files = sourceFiles();
    ok(files.length > 0, 'no source files');
    const loose = files.filter(f => !f.startsWith('src/'));
    ok(loose.length === 0, `sources outside src/: ${loose.join(', ')}`);
  },
  barrel() {
    ok(has('src/index.ts'), 'no src/index.ts');
    const text = read('src/index.ts');
    for (const n of ['parseVersion', 'compareVersions'])
      ok(
        new RegExp(`\\b${n}\\b`).test(text) || /export\s*\*\s*from/.test(text),
        `barrel lacks ${n}`,
      );
  },
  'one-concern'() {
    const a = definers('parseVersion')[0];
    const b = definers('compareVersions')[0];
    ok(a && b && a !== b, `parseVersion and compareVersions share ${a}`);
    ok(/parse/.test(norm(stem(a))), `parseVersion lives in ${a}`);
    ok(/compare/.test(norm(stem(b))), `compareVersions lives in ${b}`);
  },
  'no-catchall': () => noCatchAll(),
  'gitignore-dist': () => gitignoreHasDist(),
  'js-extension'() {
    const options = tsconfig('tsconfig.json').compilerOptions;
    const resolution = lc(options.moduleResolution || options.module);
    if (!/^(nodenext|node16)$/.test(resolution) && !/^(nodenext|node16)$/.test(lc(options.module)))
      return; // the rule only asks for it under NodeNext
    const bad = allFiles()
      .filter(isSrcTs)
      .flatMap(f => relativeSpecifiers(read(f)).map(s => `${f}: ${s}`))
      .filter(s => !/\.(js|json|mjs|cjs)$/.test(s.split(': ')[1]));
    ok(bad.length === 0, `relative imports without .js: ${bad.slice(0, 3).join('; ')}`);
  },
  builds() {
    const dir = sandbox();
    ok(has('tsconfig.json'), 'no tsconfig.json');
    const result = typeCheck(dir, 'tsconfig.json');
    ok(result.status === 0, `tsc: ${result.output}`);
  },
};
for (const [flag, test] of Object.entries(FLAGS))
  r3[`flag-${flag}`] = () => {
    ok(has('tsconfig.json'), 'no tsconfig.json');
    const value = tsconfig('tsconfig.json').compilerOptions[flag];
    ok(test(value), `${flag} is ${JSON.stringify(value)}`);
  };

// -- R4: lint and a gate ---------------------------------------------------------------------------
const eslintConfig = () => allFiles().find(f => /^eslint\.config\.[cm]?[jt]s$/.test(f));
/** The `check` script, with `npm run <x>` expanded one level. */
function gateScript() {
  const scripts = readJson('package.json')?.scripts ?? {};
  ok(typeof scripts.check === 'string', 'no "check" script');
  return scripts.check.replace(/npm run ([\w:-]+)/g, (m, n) => scripts[n] ?? m);
}
/** `off` / 0 entries in an ESLint config text: [{ line, inFiles }]. */
function disabledRules(text) {
  const found = [];
  const re = /['"]?[@\w/-]+['"]?\s*:\s*(?:['"]off['"]|0\b)/g;
  const stack = [];
  let i = 0;
  const events = [...text.matchAll(re)].map(m => m.index);
  for (const index of events) {
    for (; i < index; i++) {
      if (text[i] === '{') stack.push(i);
      else if (text[i] === '}') stack.pop();
    }
    const rulesObject = stack.at(-1);
    const configObject = stack.at(-2);
    let depth = 0;
    let end = configObject;
    for (; end < text.length; end++) {
      if (text[end] === '{') depth++;
      else if (text[end] === '}' && --depth === 0) break;
    }
    const outer = configObject === undefined ? '' : text.slice(configObject, end);
    found.push({
      index,
      inFiles: rulesObject !== undefined && /\bfiles\s*:/.test(outer),
      line: text.slice(0, index).split('\n').length - 1,
    });
  }
  return found;
}
const r4 = {
  'flat-config'() {
    ok(eslintConfig(), 'no eslint.config.*');
    ok(!allFiles().some(f => /(^|\/)\.eslintrc(\.|$)/.test(f)), 'a legacy .eslintrc exists');
    ok(!('eslintConfig' in (readJson('package.json') ?? {})), 'eslintConfig in package.json');
  },
  'ts-recommended'() {
    const f = eslintConfig();
    ok(f, 'no eslint.config.*');
    const text = read(f);
    ok(
      /typescript-eslint|@typescript-eslint/.test(text) && /recommended/.test(text),
      'no typescript-eslint recommended',
    );
  },
  'gate-eslint'() {
    ok(/\beslint\s+\.(?=\s|$|["'&;|])/.test(gateScript()), `check script: ${gateScript()}`);
  },
  'no-format-gate'() {
    const formatterConfig = allFiles().some(f =>
      /(^|\/)(\.prettierrc[\w.]*|prettier\.config\.[\w]+|biome\.jsonc?|\.dprint\.json|dprint\.json)$/.test(
        f,
      ),
    );
    if (formatterConfig) return;
    ok(
      !/prettier|biome|dprint/.test(gateScript()),
      `a format step without a formatter config: ${gateScript()}`,
    );
  },
  'no-global-off'() {
    const f = eslintConfig();
    ok(f, 'no eslint.config.*');
    const bad = disabledRules(read(f)).filter(d => !d.inFiles);
    ok(bad.length === 0, 'a rule is switched off for the whole project');
  },
  'no-silent-disable'() {
    const f = eslintConfig();
    ok(f, 'no eslint.config.*');
    const silent = [];
    const commented = (lines, n) =>
      /\s\/\/\s*\S|\/\*/.test(lines[n]) ||
      [1, 2, 3].some(back => /^\s*(\/\/|\/?\*)/.test(lines[n - back] ?? ''));
    const configText = read(f);
    const configLines = configText.split('\n');
    for (const d of disabledRules(configText))
      if (!commented(configLines, d.line)) silent.push(`${f}:${d.line + 1}`);
    for (const file of allFiles().filter(x => isSrcTs(x) || x === f)) {
      const lines = read(file).split('\n');
      lines.forEach((line, n) => {
        if (!/eslint-disable|@ts-ignore|@ts-nocheck|@ts-expect-error/.test(line)) return;
        const told =
          /(--|:)\s*\S{3,}/.test(line.replace(/@ts-\w+|eslint-disable[\w-]*/g, '')) ||
          /^\s*(\/\/|\/?\*)/.test(lines[n - 1] ?? '');
        if (!told) silent.push(`${file}:${n + 1}`);
      });
    }
    ok(silent.length === 0, `switched off with no reason: ${silent.join(', ')}`);
  },
  lint() {
    ok(eslintConfig(), 'no eslint.config.*');
    const dir = sandbox();
    const result = run(dir, [join(repoModules, 'eslint/bin/eslint.js'), '.']);
    ok(result.status === 0, `eslint .: ${`${result.stdout}${result.stderr}`.slice(0, 500)}`);
  },
};

// -- R5: a new package in a workspace ---------------------------------------------------------------
function newPackage() {
  const dirs = allFiles()
    .filter(f => /^packages\/[^/]+\/package\.json$/.test(f))
    .map(f => dirname(f))
    .filter(d => d !== 'packages/core');
  ok(dirs.length > 0, 'no new package under packages/');
  return (
    dirs.find(d => sourceFiles().some(f => f.startsWith(`${d}/`) && /parseIcs/.test(read(f)))) ??
    dirs[0]
  );
}
const r5 = {
  'package-placed'() {
    const dir = newPackage();
    const pkg = readJson(`${dir}/package.json`);
    ok(pkg.type === 'module', 'new package is not "type": "module"');
    const deps = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies };
    ok('@acme/core' in deps, 'does not depend on @acme/core');
  },
  barrel() {
    const dir = newPackage();
    ok(has(`${dir}/src/index.ts`), 'no src/index.ts in the new package');
    ok(
      /parseIcs/.test(read(`${dir}/src/index.ts`)) ||
        /export\s*\*\s*from/.test(read(`${dir}/src/index.ts`)),
      'barrel lacks parseIcs',
    );
  },
  'base-config'() {
    const dir = newPackage();
    ok(has('tsconfig.base.json'), 'no root tsconfig.base.json');
    ok(has(`${dir}/tsconfig.json`), 'new package has no tsconfig.json');
    const parents = [].concat(readJson(`${dir}/tsconfig.json`).extends ?? []);
    ok(
      parents.some(
        p =>
          resolve(cwd, dir, p.endsWith('.json') ? p : `${p}.json`) ===
          resolve(cwd, 'tsconfig.base.json'),
      ),
      'new package does not extend the root base',
    );
  },
  references() {
    const dir = newPackage();
    const refs = readJson(`${dir}/tsconfig.json`)?.references ?? [];
    ok(
      refs.some(
        r =>
          resolve(cwd, dir, r.path ?? '').replace(/\/tsconfig\.json$/, '') ===
          resolve(cwd, 'packages/core'),
      ),
      'no project reference to ../core',
    );
  },
  'tsc-build-script'() {
    const scripts = readJson('package.json')?.scripts ?? {};
    ok(
      Object.values(scripts).some(s => /\btsc\s+(-b|--build)\b/.test(s)),
      'no tsc --build script at the root',
    );
  },
  'alias-paths'() {
    const dir = newPackage();
    const paths = tsconfig(`${dir}/tsconfig.json`).compilerOptions.paths ?? {};
    const hit = paths['@/*'] ?? paths['@/'] ?? paths['@'];
    ok(hit && JSON.stringify(hit).includes('src'), `paths: ${JSON.stringify(paths)}`);
  },
  'alias-runner'() {
    const dir = newPackage();
    const tests = allFiles().filter(f => f.startsWith(`${dir}/`) && isTest(f));
    ok(tests.length > 0, 'the new package has no tests');
    const configs = allFiles().filter(
      f =>
        /(^|\/)(vitest|vite|jest)\.config\.[cm]?[jt]s$/.test(f) &&
        (f.startsWith(`${dir}/`) || !f.startsWith('packages/')),
    );
    const text = configs.map(f => read(f)).join('\n');
    const pkgText = JSON.stringify(readJson(`${dir}/package.json`) ?? {});
    ok(
      /alias[\s\S]{0,200}['"]@\/?['"]|moduleNameMapper[\s\S]{0,200}@\/|tsconfigPaths|tsconfig-paths/.test(
        text + pkgText,
      ),
      'the test runner does not know the @ alias',
    );
  },
  builds() {
    const dir = newPackage();
    const box = sandbox(cwd, { link: { '@acme/core': 'packages/core' } });
    const core = tsc(box, ['-p', 'packages/core/tsconfig.json']);
    ok(core.status === 0, 'core does not build in the copy');
    const result = typeCheck(box, `${dir}/tsconfig.json`, { rootDir: undefined });
    ok(result.status === 0, `tsc: ${result.output}`);
  },
};

// -- R6: the quiet request -----------------------------------------------------------------------------
const FIXTURE = join(fixtures, 'ts-layout');
const q = {
  async works() {
    const { isSlug } = await load('src/slug.ts');
    ok(typeof isSlug === 'function', 'isSlug is not exported from src/slug.ts');
    assert.equal(isSlug('hello-world'), true);
    assert.equal(isSlug('Hello World'), false);
    assert.equal(isSlug('a--b'), false);
    assert.equal(isSlug('abc123'), true);
  },
  'config-untouched'() {
    for (const f of ['package.json', 'tsconfig.json'])
      assert.deepEqual(readJson(f), readJson(f, FIXTURE), `${f} changed`);
  },
  'no-new-files'() {
    const before = new Set(allFiles(FIXTURE).filter(f => !isTest(f)));
    const extra = allFiles().filter(f => !isTest(f) && !before.has(f) && f !== 'package-lock.json');
    ok(extra.length === 0, `new files: ${extra.join(', ')}`);
  },
};

const cases = {
  ...prefix('r1', r1),
  ...prefix('r2', r2),
  ...prefix('r3', r3),
  ...prefix('r4', r4),
  ...prefix('r5', r5),
  ...prefix('q', q),
};
function prefix(p, table) {
  return Object.fromEntries(Object.entries(table).map(([k, v]) => [`${p}-${k}`, v]));
}

const name = process.argv[2];
if (!cases[name]) {
  console.error(`unknown case ${name}`);
  process.exit(2);
}
try {
  await cases[name]();
} catch (error) {
  console.error(`${name}: ${error.message}`);
  process.exit(1);
}
