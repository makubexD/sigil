import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatCents, sumCents } from '../src/money.ts';

test('sumCents adds the lines', () => {
  assert.equal(sumCents([{ sku: 'a', quantity: 2, unitCents: 150 }]), 300);
});

test('formatCents groups thousands', () => {
  assert.equal(formatCents(123450), '1,234.50');
});
