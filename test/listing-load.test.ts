/**
 * scripts/listing-load.cjs measures the skill and agent listing a session carries before the first
 * prompt, per language. The listing is paid on every session, so it is held to a recorded baseline
 * the way rule bytes are (test/rule-load.test.ts).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { CATALOG_DIR } from './helpers/catalog';

interface ListedItem {
  id: string;
  kind: string;
  bytes: number;
}
interface BudgetShare {
  w200k: number;
  w1m: number;
}
interface GroupLoad {
  items: ListedItem[];
  bytes: number;
  skillBytes: number;
  budgetShare: BudgetShare;
}
interface ListingLoadReport {
  groups: Record<string, GroupLoad>;
}

interface Baseline {
  bytes: number;
  reason: string;
}

const SCRIPT = path.join(CATALOG_DIR, '..', 'scripts', 'listing-load.cjs');

const { listingLoad, budgetShare, BASELINE_PATH, SLACK_BYTES } = require(SCRIPT) as {
  listingLoad: (catalogDir: string) => Promise<ListingLoadReport>;
  budgetShare: (skillBytes: number) => BudgetShare;
  BASELINE_PATH: string;
  SLACK_BYTES: number;
};

function runScript(args: string[]): string {
  const result = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf-8' });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

describe('scripts/listing-load.cjs', () => {
  it('counts skills and agents only, and leaves out skills the model cannot invoke', async () => {
    const { groups } = await listingLoad(CATALOG_DIR);
    const items = Object.values(groups).flatMap(group => group.items);
    assert.ok(items.length > 0);
    assert.deepEqual([...new Set(items.map(item => item.kind))].sort(), ['agent', 'skill']);
    const ids = items.map(item => item.id);
    assert.ok(ids.includes('typescript/ts-generate-tests'));
    assert.ok(!ids.includes('shared/feature'), 'shared/feature sets disableModelInvocation');
  });

  it('reports a total equal to the sum of its items, for every group', async () => {
    const { groups } = await listingLoad(CATALOG_DIR);
    for (const [group, load] of Object.entries(groups)) {
      const sum = load.items.reduce((total, item) => total + item.bytes, 0);
      assert.equal(load.bytes, sum, group);
      assert.ok(load.bytes > 0, group);
    }
  });

  it('reports a skills total of 4,000 B as 50.0% and 10.0% of the listing budget', () => {
    const share = budgetShare(4_000);
    assert.equal(share.w200k, 50);
    assert.equal(share.w1m, 10);
    assert.equal(share.w200k.toFixed(1), '50.0');
    assert.equal(share.w1m.toFixed(1), '10.0');
  });

  it('counts skills only in skillBytes and the budget share, never agents', async () => {
    const { groups } = await listingLoad(CATALOG_DIR);
    for (const [group, load] of Object.entries(groups)) {
      const skillSum = load.items
        .filter(item => item.kind === 'skill')
        .reduce((total, item) => total + item.bytes, 0);
      assert.equal(load.skillBytes, skillSum, group);
      assert.deepEqual(load.budgetShare, budgetShare(skillSum), group);
      assert.ok(load.skillBytes <= load.bytes, group);
      if (load.items.some(item => item.kind === 'agent')) {
        assert.ok(load.skillBytes < load.bytes, `${group}: agent bytes must not count as skills`);
      }
    }
  });

  it('includes skillBytes and budgetShare percent numbers in --json output', () => {
    const report = JSON.parse(runScript(['--json'])) as ListingLoadReport;
    const groups = Object.entries(report.groups);
    assert.ok(groups.length > 0);
    for (const [group, load] of groups) {
      assert.equal(typeof load.skillBytes, 'number', group);
      assert.equal(typeof load.budgetShare.w200k, 'number', group);
      assert.equal(typeof load.budgetShare.w1m, 'number', group);
      assert.equal(
        load.budgetShare.w200k,
        Math.round((load.skillBytes / 8_000) * 1000) / 10,
        group,
      );
      assert.equal(load.budgetShare.w1m, Math.round((load.skillBytes / 40_000) * 1000) / 10, group);
    }
  });

  it('prints each group’s share of the 200k and 1M listing budgets and states the assumption', () => {
    const report = JSON.parse(runScript(['--json'])) as ListingLoadReport;
    const output = runScript([]);
    assert.match(output, /1% of the context window/);
    assert.match(output, /4 bytes per token/);
    for (const [group, load] of Object.entries(report.groups)) {
      const line200k = `skills ${load.skillBytes} B = ${load.budgetShare.w200k.toFixed(1)}% of the listing budget (200k tokens, 8000 B)`;
      const line1m = `skills ${load.skillBytes} B = ${load.budgetShare.w1m.toFixed(1)}% of the listing budget (1M tokens, 40000 B)`;
      assert.ok(output.includes(`${group}:`), group);
      assert.ok(output.includes(line200k), `${group}: missing "${line200k}"`);
      assert.ok(output.includes(line1m), `${group}: missing "${line1m}"`);
    }
  });

  // Growth needs a recorded reason; a drop must lower the baseline so the room cannot be refilled
  // silently.
  it('keeps every group within its recorded listing-load baseline', async () => {
    const { groups } = await listingLoad(CATALOG_DIR);
    const baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8')) as Record<string, Baseline>;
    const fix = 'npm run listing-load -- --baseline "<why>"';
    for (const [group, load] of Object.entries(groups)) {
      const recorded = baseline[group];
      assert.ok(recorded?.reason, `${group}: no baseline with a reason; run ${fix}`);
      assert.ok(
        load.bytes <= recorded.bytes,
        `${group} grew ${recorded.bytes} -> ${load.bytes} bytes; if intended, run ${fix}`,
      );
      assert.ok(
        recorded.bytes - load.bytes <= SLACK_BYTES,
        `${group} shrank ${recorded.bytes} -> ${load.bytes} bytes; lower the baseline: ${fix}`,
      );
    }
  });
});
