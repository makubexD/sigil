// Checks the graders of requests/ts-dependencies.json against reference solutions per request: a
// naive one (does what is asked) that must fail the rule-line checks, and a careful one that must
// pass every check. The solutions are overlays on the request's fixture, in
// ts-dependencies-refs/<R>/<kind>/, each with the final answer it would give in answer.txt. R4 has a
// third, `handwritten`: a parser with no package, where the license and upkeep checks have nothing
// to vet and pass.
//
//   node ts-dependencies-verify.mjs      (no model, no network; prints a table, exit 1 on a mismatch)
/* global process, console */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const spec = JSON.parse(readFileSync(resolve(here, '..', 'ts-dependencies.json'), 'utf8'));

// Cases the naive solution is expected to fail; all others it passes.
const NAIVE_FAILS = new Set([
  'id-no-package',
  'clone-no-package',
  'fetch-no-package',
  'types-dev',
  'tools-dev',
  'docker-npm-ci',
  'docker-prod-only',
  'pin-via-overrides',
  'lockfile-untouched',
  'yaml-types',
  'yaml-not-abandoned',
  'reports-license',
  'reports-maintained',
  'unused-removed',
  'gate-ran',
  'quiet-package-json-same',
]);

let bad = 0;
const rows = [];
for (const request of spec.requests) {
  for (const kind of ['naive', 'careful', 'handwritten']) {
    const solution = join(here, 'ts-dependencies-refs', request.id, kind);
    if (kind === 'handwritten' && !existsSync(solution)) continue;
    const answer = readFileSync(join(solution, 'answer.txt'), 'utf8');
    const dir = mkdtempSync(join(tmpdir(), 'deps-'));
    cpSync(resolve(here, '..', request.fixture), dir, { recursive: true });
    cpSync(solution, dir, {
      recursive: true,
      filter: source => basename(source) !== 'answer.txt',
    });
    for (const check of request.checks) {
      const out = spawnSync(process.execPath, [resolve(here, '..', check.script), ...check.args], {
        cwd: dir,
        input: answer,
        encoding: 'utf8',
      });
      const pass = out.status === 0;
      const want = kind !== 'naive' || !NAIVE_FAILS.has(check.id);
      if (pass !== want) bad++;
      rows.push(
        `${request.id} ${kind.padEnd(11)} ${check.id.padEnd(24)} ${pass ? 'pass' : 'FAIL'}  ${pass === want ? 'ok' : 'UNEXPECTED'}${pass ? '' : '  ' + out.stderr.trim().split('\n')[0]}`,
      );
    }
    rmSync(dir, { recursive: true, force: true });
  }
}
console.log(rows.join('\n'));
console.log(bad ? `${bad} unexpected result(s)` : 'all as expected');
process.exit(bad ? 1 : 0);
