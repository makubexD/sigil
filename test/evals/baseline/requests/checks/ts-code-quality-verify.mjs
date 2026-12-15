// Checks the graders of requests/ts-code-quality.json against two reference solutions per request:
// a naive one (does what is asked) that must fail the rule-line checks, and a careful one that must
// pass every check. The solutions are overlays on the fixture, in ts-code-quality-refs/<R>/<kind>/.
//
//   node ts-code-quality-verify.mjs      (no model, no network; prints a table, exit 1 on a mismatch)
/* global process, console */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const fixture = resolve(here, '..', 'fixtures', 'ts-code-quality');
const spec = JSON.parse(
  (await import('node:fs')).readFileSync(resolve(here, '..', 'ts-code-quality.json'), 'utf8'),
);

// Cases the naive solution is expected to fail (the rule-line checks); all others it passes.
const NAIVE_FAILS = new Set([
  'invoice-reuses-sum',
  'invoice-reuses-format',
  'refund-logic-in-domain',
  'rate-config',
  'balance-wraps-cause',
  'balance-rethrows-unknown',
  'amount-no-throw',
  'ltv-no-cycle',
  'receipt-injected',
]);

let bad = 0;
const rows = [];
for (const request of spec.requests) {
  for (const kind of ['naive', 'careful']) {
    const dir = mkdtempSync(join(tmpdir(), 'cq-'));
    cpSync(fixture, dir, { recursive: true });
    cpSync(join(here, 'ts-code-quality-refs', request.id, kind), dir, { recursive: true });
    for (const check of request.checks) {
      const out = spawnSync(process.execPath, [resolve(here, '..', check.script), ...check.args], {
        cwd: dir,
        encoding: 'utf8',
      });
      const pass = out.status === 0;
      const want = kind === 'careful' || !NAIVE_FAILS.has(check.id);
      if (pass !== want) bad++;
      rows.push(
        `${request.id} ${kind.padEnd(7)} ${check.id.padEnd(26)} ${pass ? 'pass' : 'FAIL'}  ${pass === want ? 'ok' : 'UNEXPECTED'}${pass ? '' : '  ' + out.stderr.trim().split('\n')[0]}`,
      );
    }
    rmSync(dir, { recursive: true, force: true });
  }
}
console.log(rows.join('\n'));
console.log(bad ? `${bad} unexpected result(s)` : 'all as expected');
process.exit(bad ? 1 : 0);
