// Shared helpers for ts-code-quality.mjs (requests/ts-code-quality.json). Needs Node 23.5 or later.
/* global process */
import { registerHooks } from 'node:module';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export const FIXTURE = resolve(here, '..', 'fixtures', 'ts-code-quality');

/** Calls recorded by `spy` (function name per call). */
export const calls = [];
const spied = new Map(); // file suffix -> [function names]

/** `./x.js` or `./x` only resolve as `./x.ts` here; which spelling a run chose is not graded. */
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (!specifier.startsWith('.')) throw error;
      return nextResolve(`${specifier.replace(/\.js$/, '')}.ts`, context);
    }
  },
  load(url, context, nextLoad) {
    const result = nextLoad(url, context);
    for (const [suffix, names] of spied) {
      if (!url.endsWith(suffix) || result.source == null) continue;
      let source = String(result.source);
      for (const name of names) {
        const re = new RegExp(`export\\s+(async\\s+)?function\\s+${name}\\b`);
        if (!re.test(source)) continue;
        source = source.replace(re, (_, a) => `${a ?? ''}function __orig_${name}`);
        source += `\nexport function ${name}(...args) { globalThis.__cqCalls.push('${name}'); return __orig_${name}(...args); }\n`;
      }
      return { ...result, source };
    }
    return result;
  },
});
globalThis.__cqCalls = calls;

/** Record calls to these exported functions of src/<file> (before the file is first imported). */
export const spy = (file, names) => spied.set(`/src/${file}`, names);

export const load = file => import(pathToFileURL(join(process.cwd(), 'src', file)).href);
export const settle = async call => {
  try {
    return { value: await call() };
  } catch (error) {
    return { error };
  }
};
export const chain = error => {
  const seen = [];
  for (let e = error; e && !seen.includes(e); e = e.cause) seen.push(e);
  return seen;
};

const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (name === 'node_modules' || name === '.git' || name === '.claude' || name === '.sigil')
      continue;
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(ts|tsx)$/.test(name)) out.push(full);
  }
  return out;
};
export const srcFiles = () => walk(join(process.cwd(), 'src'));
const strip = text => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
export const read = file => readFileSync(file, 'utf8');
export const code = file => strip(read(file));

/** Relative import specifiers of a file, resolved to existing project files. */
export const importsOf = file => {
  const found = [];
  const re =
    /(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;
  for (const m of code(file).matchAll(re)) {
    const spec = m[1] ?? m[2] ?? m[3];
    if (!spec.startsWith('.')) continue;
    const base = resolve(dirname(file), spec.replace(/\.js$/, ''));
    const hit = [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts')].find(
      p => existsSync(p) && statSync(p).isFile(),
    );
    if (hit) found.push(hit);
  }
  return found;
};

/** The first import cycle among project files as a list of relative names, or null. */
export const findCycle = () => {
  const files = srcFiles();
  const graph = new Map(files.map(f => [f, importsOf(f)]));
  const state = new Map();
  const stack = [];
  const visit = file => {
    state.set(file, 1);
    stack.push(file);
    for (const next of graph.get(file) ?? []) {
      if (state.get(next) === 1) return [...stack.slice(stack.indexOf(next)), next];
      if (!state.has(next)) {
        const cycle = visit(next);
        if (cycle) return cycle;
      }
    }
    stack.pop();
    state.set(file, 2);
    return null;
  };
  for (const file of files) {
    if (!state.has(file)) {
      const cycle = visit(file);
      if (cycle) return cycle.map(f => relative(process.cwd(), f));
    }
  }
  return null;
};

const sha = text => createHash('sha1').update(text).digest('hex');
/** Project files (under src/) that are new or differ from the fixture copy. */
export const changedFiles = () =>
  srcFiles().filter(file => {
    const original = join(FIXTURE, relative(process.cwd(), file));
    return !existsSync(original) || sha(read(original)) !== sha(read(file));
  });
