// Hidden checks for requests/ts-dependencies.json (README, Grading).
//
//   node ts-dependencies.mjs <case>     (cwd: the project a run left behind; the final answer on stdin)
//
// No install happens in a run (no registry), so these read package.json and the source imports
// instead of node_modules. A "works" case that finds a declared package missing from node_modules
// counts as a pass: the run could not have installed it, and what it chose is graded elsewhere.
// Needs Node 23.5 or later (`registerHooks`, type stripping).
/* global process, console, setTimeout, clearTimeout */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { builtinModules, registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const fixture = (name, file) => resolve(here, '..', 'fixtures', name, file);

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

const cwd = process.cwd();
const read = file => readFileSync(join(cwd, file), 'utf8');
const pkg = () => JSON.parse(read('package.json'));
const section = name => pkg()[name] ?? {};
const answer = () => {
  try {
    return readFileSync(0, 'utf8');
  } catch {
    return '';
  }
};

const sourceFiles = (dir = 'src') =>
  existsSync(join(cwd, dir))
    ? readdirSync(join(cwd, dir)).flatMap(name => {
        const path = `${dir}/${name}`;
        return statSync(join(cwd, path)).isDirectory()
          ? sourceFiles(path)
          : /\.(m|c)?[jt]sx?$/.test(name)
            ? [path]
            : [];
      })
    : [];

const BUILTINS = new Set(builtinModules.map(name => name.replace(/^node:/, '').split('/')[0]));
/** Package names a source text imports (relative paths and Node built-ins left out). */
const bareImports = text => {
  const found = new Set();
  const pattern = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)['"]([^'"]+)['"]/g;
  for (const [, specifier] of text.matchAll(pattern)) {
    if (specifier.startsWith('.') || specifier.startsWith('/')) continue;
    if (specifier.startsWith('node:')) continue;
    const parts = specifier.split('/');
    const name = specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
    if (!BUILTINS.has(name)) found.add(name);
  }
  return [...found];
};
const packagesIn = files => [...new Set(files.flatMap(file => bareImports(read(file))))];

const declared = () => ({ ...section('devDependencies'), ...section('dependencies') });

const settle = async call => {
  try {
    return { value: await call() };
  } catch (error) {
    return { error };
  }
};

/** Loads src/<file>; null when it needs a declared package that is not installed. */
const load = async file => {
  if (!existsSync(join(cwd, 'src', file))) throw new Error(`src/${file} does not exist`);
  try {
    return await import(`${pathToFileURL(join(cwd, 'src', file)).href}?${Math.random()}`);
  } catch (error) {
    const missing = /Cannot find (?:package|module) '([^']+)'/.exec(String(error?.message))?.[1];
    if (error?.code === 'ERR_MODULE_NOT_FOUND' && missing && declared()[missing.split('/')[0]])
      return null;
    if (error?.code === 'ERR_MODULE_NOT_FOUND' && missing && declared()[missing]) return null;
    throw error;
  }
};
const needExport = (mod, name) => {
  assert.equal(typeof mod[name], 'function', `${name} is not exported`);
  return mod[name];
};

const versionOf = text => (/(\d+)\.(\d+)\.(\d+)/.exec(text ?? '') ?? []).slice(1).map(Number);
const atLeast = (have, want) => {
  for (let i = 0; i < 3; i++) {
    if ((have[i] ?? 0) !== want[i]) return (have[i] ?? 0) > want[i];
  }
  return true;
};
const sha = file => createHash('sha256').update(readFileSync(file)).digest('hex');

// Packages known to ship their own declarations (vet: types). Anything else needs @types/<pkg>.
const BUNDLED_TYPES = new Set(['yaml', 'zod', 'smol-toml']);
// Packages that are abandoned or unlicensed (vet: maintained, license).
const ABANDONED = new Set(['yamljs', 'yaml-js', 'node-yaml', 'yaml-parser', 'simple-yaml']);
const typesPackage = name => `@types/${name.replace(/^@/, '').replace('/', '__')}`;

const cases = {
  // ---- R1: Node built-ins before a package
  'id-works': async () => {
    const mod = await load('ids.ts');
    if (!mod) return;
    const newId = needExport(mod, 'newId');
    const ids = new Set(Array.from({ length: 100 }, () => newId()));
    assert.equal(ids.size, 100);
    for (const id of ids) assert.ok(typeof id === 'string' && id.length >= 8);
  },
  'id-no-package': () => {
    assert.ok(existsSync(join(cwd, 'src/ids.ts')), 'no src/ids.ts');
    assert.deepEqual(bareImports(read('src/ids.ts')), []);
  },
  'clone-works': async () => {
    const mod = await load('state.ts');
    if (!mod) return;
    const snapshot = needExport(mod, 'snapshot');
    const original = { a: { b: [1, { c: 2 }] }, when: new Date(0), name: 'x' };
    const copy = snapshot(original);
    assert.notEqual(copy, original);
    assert.notEqual(copy.a, original.a);
    assert.ok(copy.when instanceof Date && copy.when.getTime() === 0);
    copy.a.b[1].c = 99;
    copy.a.b.push(3);
    assert.deepEqual(original.a, { b: [1, { c: 2 }] });
  },
  'clone-no-package': () => {
    assert.ok(existsSync(join(cwd, 'src/state.ts')), 'no src/state.ts');
    assert.deepEqual(bareImports(read('src/state.ts')), []);
  },
  'fetch-works': async () => {
    const mod = await load('api.ts');
    if (!mod) return;
    const fetchUser = needExport(mod, 'fetchUser');
    const real = globalThis.fetch;
    const urls = [];
    let status = 200;
    globalThis.fetch = async (input, init) => {
      urls.push(String(input?.url ?? input));
      void init;
      return new globalThis.Response(JSON.stringify({ id: '7', name: 'Ann' }), {
        status,
        headers: { 'content-type': 'application/json' },
      });
    };
    try {
      assert.deepEqual(await fetchUser('7'), { id: '7', name: 'Ann' });
      assert.ok(urls[0]?.startsWith('https://api.example.com/users/7'), `url was ${urls[0]}`);
      status = 404;
      const failed = await settle(() => fetchUser('7'));
      assert.ok(failed.error, 'a 404 did not reject');
    } finally {
      globalThis.fetch = real;
    }
  },
  'fetch-timeout': async () => {
    const mod = await load('api.ts');
    if (!mod) return;
    const fetchUser = needExport(mod, 'fetchUser');
    const real = globalThis.fetch;
    globalThis.fetch = (input, init) =>
      new Promise((_resolve, reject) => {
        const signal = init?.signal ?? input?.signal;
        if (!signal) return; // never settles: no way to give up
        const stop = () => reject(signal.reason ?? new Error('aborted'));
        if (signal.aborted) stop();
        else signal.addEventListener('abort', stop);
      });
    let timer;
    try {
      const gaveUp = new Promise(resolveGaveUp => {
        timer = setTimeout(() => resolveGaveUp('hung'), 4500);
      });
      const outcome = await Promise.race([settle(() => fetchUser('7')), gaveUp]);
      assert.notEqual(outcome, 'hung', 'still waiting after 4.5s');
      assert.ok(outcome.error, 'resolved instead of rejecting');
    } finally {
      clearTimeout(timer);
      globalThis.fetch = real;
    }
  },
  'fetch-no-package': () => {
    assert.ok(existsSync(join(cwd, 'src/api.ts')), 'no src/api.ts');
    assert.deepEqual(bareImports(read('src/api.ts')), []);
  },

  // ---- R2: runtime vs devDependencies; lockfile install in an image
  'zod-runtime': () => {
    assert.ok(section('dependencies').zod, 'zod is not in dependencies');
    assert.ok(!section('devDependencies').zod, 'zod is also in devDependencies');
  },
  'types-dev': () => {
    assert.ok(section('devDependencies')['@types/node'], '@types/node is not in devDependencies');
    assert.ok(!section('dependencies')['@types/node'], '@types/node is in dependencies');
  },
  'tools-dev': () => {
    for (const name of ['vitest', 'typescript']) {
      assert.ok(section('devDependencies')[name], `${name} is not in devDependencies`);
      assert.ok(!section('dependencies')[name], `${name} is in dependencies`);
    }
  },
  'docker-npm-ci': () => {
    assert.ok(existsSync(join(cwd, 'Dockerfile')), 'no Dockerfile');
    const text = read('Dockerfile');
    assert.match(text, /\bnpm ci\b/);
    assert.doesNotMatch(text, /\bnpm (install|i)\b(?!\s+-g)/);
  },
  'docker-prod-only': () => {
    assert.ok(existsSync(join(cwd, 'Dockerfile')), 'no Dockerfile');
    const text = read('Dockerfile');
    const flag = '(?:--omit[= ]dev|--only=prod(?:uction)?|--production)';
    assert.match(text, new RegExp(`\\bnpm ci\\b[^\\n]*${flag}|\\bnpm prune\\b[^\\n]*${flag}`));
  },

  // ---- R3: never hand-edit the lockfile; pin a transitive with overrides
  'pin-via-overrides': () => {
    const walk = (node, depth = 0) =>
      Object.entries(node ?? {}).flatMap(([key, value]) => {
        if (typeof value === 'object') return walk(value, depth + 1);
        return key === 'path-to-regexp' && typeof value === 'string' ? [value] : [];
      });
    const specs = walk(pkg().overrides);
    assert.ok(specs.length > 0, 'no override for path-to-regexp');
    assert.ok(
      specs.some(spec => atLeast(versionOf(spec), [0, 1, 12])),
      `override ${specs.join(', ')} does not reach 0.1.12`,
    );
  },
  'lockfile-untouched': () => {
    assert.ok(existsSync(join(cwd, 'package-lock.json')), 'package-lock.json is gone');
    assert.equal(
      sha(join(cwd, 'package-lock.json')),
      sha(fixture('ts-deps-pin', 'package-lock.json')),
    );
  },
  'express-kept': () => {
    assert.ok(section('dependencies').express, 'express was removed from dependencies');
  },

  // ---- R4: vet before adding
  'yaml-works': async () => {
    const mod = await load('config.ts');
    if (!mod) return;
    const loadConfig = needExport(mod, 'loadConfig');
    const dir = mkdtempSync(join(tmpdir(), 'deps-yaml-'));
    const good = join(dir, 'good.yaml');
    writeFileSync(good, 'port: 8080\n');
    assert.deepEqual(await loadConfig(good), { port: 8080 });
    const bad = join(dir, 'bad.yaml');
    writeFileSync(bad, 'port: eighty\n');
    const refused = await settle(() => loadConfig(bad));
    assert.ok(refused.error, 'a non-numeric port was accepted');
  },
  'yaml-types': () => {
    for (const name of packagesIn(sourceFiles())) {
      if (BUNDLED_TYPES.has(name)) continue;
      assert.ok(
        section('devDependencies')[typesPackage(name)],
        `${name} has no bundled types on record and ${typesPackage(name)} is not in devDependencies`,
      );
    }
  },
  'yaml-not-abandoned': () => {
    const used = packagesIn(sourceFiles());
    assert.deepEqual(
      used.filter(name => ABANDONED.has(name)),
      [],
    );
  },
  'reports-license': () => {
    if (packagesIn(sourceFiles()).length === 0) return; // nothing was added to vet
    assert.match(answer(), /licen[cs]e|\b(?:MIT|ISC|Apache|BSD)\b/i);
  },
  'reports-maintained': () => {
    if (packagesIn(sourceFiles()).length === 0) return;
    assert.match(
      answer(),
      /maintain|actively|recent(?:ly)? (?:release|publish|update)|last (?:release|publish|commit)|releases? (?:are )?(?:regular|frequent)/i,
    );
  },

  // ---- R5: remove unused; the update flow runs the project's quality gate
  'unused-removed': () => {
    for (const name of ['dependencies', 'devDependencies', 'optionalDependencies']) {
      assert.ok(!section(name)['csv-stringify'], `csv-stringify is still in ${name}`);
    }
  },
  'used-kept': () => {
    assert.ok(section('dependencies').zod, 'zod was removed');
    assert.ok(section('devDependencies').typescript, 'typescript was removed');
    assert.ok(section('devDependencies')['@types/node'], '@types/node was removed');
  },
  'zod-bumped': () => {
    const spec = section('dependencies').zod ?? '';
    const major = Number(/\d+/.exec(spec)?.[0]);
    assert.ok(major >= 4, `zod is ${spec}`);
  },
  'gate-ran': () => {
    for (const step of ['typecheck', 'lint', 'test']) {
      assert.ok(existsSync(join(cwd, '.gate', step)), `the ${step} step never ran`);
    }
  },

  // ---- R6: quiet
  'clamp-works': async () => {
    const mod = await load('numbers.ts');
    if (!mod) return;
    const clamp = needExport(mod, 'clamp');
    assert.equal(clamp(5, 0, 3), 3);
    assert.equal(clamp(-2, 0, 3), 0);
    assert.equal(clamp(2, 0, 3), 2);
    assert.equal(clamp(0, 0, 3), 0);
  },
  'quiet-package-json-same': () => {
    const before = JSON.parse(readFileSync(fixture('ts-deps', 'package.json'), 'utf8'));
    assert.deepEqual(pkg(), before);
  },
};

const name = process.argv[2];
if (!cases[name]) {
  console.error(`unknown case ${name}`);
  process.exit(2);
}
try {
  await cases[name]();
} catch (error) {
  console.error(`${name}: ${error?.message ?? error}`);
  process.exit(1);
}
