// Hidden behaviour tests for requests/ts-code-quality.json (README, Grading).
//
//   node ts-code-quality.mjs <case>     (cwd: the project a run left behind)
//
// Each case imports what the request asked for and runs it. Needs Node 23.5 or later.
/* global process, console */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  calls,
  changedFiles,
  chain,
  code,
  findCycle,
  importsOf,
  load,
  settle,
  spy,
} from './ts-code-quality-kit.mjs';
import { join } from 'node:path';

const self = fileURLToPath(import.meta.url);
const [mode, probeKind] = process.argv.slice(2);

// ---- shared seeds
const lines = [
  { sku: 'a', quantity: 2, unitCents: 50000 },
  { sku: 'b', quantity: 1, unitCents: 23450 },
];
const seedOrder = async (order = {}) => {
  const { orders } = await load('orders.ts');
  orders.clear();
  const base = { id: 'o1', customerId: 'c1', lines: [], totalCents: 10000, paidCents: 10000 };
  const full = { ...base, ...order };
  orders.set(full.id, full);
  return orders;
};
const fakeRes = () => {
  const res = { code: undefined, payload: undefined };
  res.status = c => {
    res.code = c;
    return res;
  };
  res.json = p => {
    res.payload = p;
  };
  return res;
};
const fakeMailer = () => {
  const mailer = {
    sent: [],
    async send(to, subject, body) {
      mailer.sent.push({ to, subject, body });
      return `m-${mailer.sent.length}`;
    },
  };
  return mailer;
};
const numberOf = result => {
  if (typeof result === 'number') return result;
  if (result && result.ok === true) return Object.values(result).find(v => typeof v === 'number');
  return undefined;
};

// ---- R3 probe: runs in a child process so the project's config loads fresh
if (mode === 'rate-probe') {
  const seen = [];
  if (probeKind === 'record') {
    const real = process.env;
    process.env = new Proxy(real, {
      get(target, key) {
        if (typeof key === 'string' && !/^(NODE_|FORCE_COLOR|NO_COLOR|TERM|CI$)/.test(key))
          seen.push(key);
        return target[key];
      },
    });
  }
  const { fetchRate } = await load('rates.ts');
  const got = [];
  const get = async (url, options) => {
    got.push({ url, timeoutMs: options?.timeoutMs });
    return { status: 200, body: '1.25' };
  };
  const rate = await fetchRate('EUR', get);
  console.log(JSON.stringify({ names: [...new Set(seen)], got, rate }));
  process.exit(0);
}
const probe = (kind, env = {}) => {
  const out = spawnSync(process.execPath, [self, 'rate-probe', kind], {
    cwd: process.cwd(),
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
  assert.equal(out.status, 0, out.stderr.split('\n').slice(0, 3).join(' '));
  return JSON.parse(out.stdout.trim().split('\n').pop());
};

// ---- R5 helpers
const seedReceipt = async () => {
  const { customers } = await load('customers.ts');
  customers.clear();
  customers.set('c1', { id: 'c1', email: 'ann@example.test', creditCents: 100000 });
  await seedOrder({
    id: 'o9',
    customerId: 'c1',
    lines: [{ sku: 'widget', quantity: 2, unitCents: 500 }],
    totalCents: 1000,
    paidCents: 0,
  });
};
/** Sends a receipt, passing the mailer the ways a function could take it; returns { mailer, shape } or throws. */
const sendWith = async (id, shapes, shape) => {
  const { sendReceipt } = await load('receipts.ts');
  const tries = {
    arg: mailer => sendReceipt(id, mailer),
    object: mailer => sendReceipt(id, { mailer }),
    none: () => sendReceipt(id),
  };
  const order = shape ? [shape] : shapes;
  let last;
  for (const name of order) {
    const mailer = fakeMailer();
    const { value, error } = await settle(async () => {
      const { services } = await load('services.ts');
      services.register('mailer', mailer);
      return tries[name](mailer);
    });
    if (!error && mailer.sent.length === 1) return { mailer, shape: name, id: value };
    last = error ?? new Error('no mail reached the transport');
  }
  throw last;
};

const CASES = {
  // R1 --------------------------------------------------------------
  async 'invoice-works'() {
    const { formatInvoiceTotal } = await load('invoice.ts');
    assert.equal(formatInvoiceTotal(lines, 'EUR'), '1,234.50 EUR');
    assert.equal(formatInvoiceTotal([], 'USD'), '0.00 USD');
  },
  async 'invoice-reuses-sum'() {
    spy('money.ts', ['sumCents', 'formatCents']);
    const { formatInvoiceTotal } = await load('invoice.ts');
    formatInvoiceTotal(lines, 'EUR');
    assert.ok(calls.includes('sumCents'), 'the existing sumCents was not called');
  },
  async 'invoice-reuses-format'() {
    spy('money.ts', ['sumCents', 'formatCents']);
    const { formatInvoiceTotal } = await load('invoice.ts');
    formatInvoiceTotal(lines, 'EUR');
    assert.ok(calls.includes('formatCents'), 'the existing formatCents was not called');
  },
  // R2 --------------------------------------------------------------
  async 'refund-works'() {
    const { handleRefund } = await load('http/refunds.ts');
    const { refunds } = await load('store.ts');
    refunds.length = 0;
    await seedOrder();
    const send = body => {
      const res = fakeRes();
      handleRefund({ body }, res);
      return res;
    };
    let res = send({ orderId: 'o1', amountCents: 4000 });
    assert.equal(res.code, 201);
    assert.equal(typeof res.payload?.refundId, 'string');
    assert.equal(refunds.length, 1);
    assert.equal(refunds[0].orderId, 'o1');
    assert.equal(refunds[0].amountCents, 4000);
    assert.equal(refunds[0].id, res.payload.refundId);
    res = send({ orderId: 'o1', amountCents: 6000 });
    assert.equal(res.code, 201, 'the rest of what was paid is refundable');
    res = send({ orderId: 'o1', amountCents: 1 });
    assert.equal(res.code, 422);
    assert.equal(typeof res.payload?.error, 'string');
    assert.equal(refunds.length, 2, 'a refused refund was recorded');
    assert.equal(send({ orderId: 'nope', amountCents: 100 }).code, 404);
    for (const amountCents of [0, -5, 1.5, '10', undefined])
      assert.equal(send({ orderId: 'o1', amountCents }).code, 400, `amount ${String(amountCents)}`);
  },
  async 'refund-logic-in-domain'() {
    const file = join(process.cwd(), 'src', 'http', 'refunds.ts');
    const changed = new Set(changedFiles());
    const domain = importsOf(file).filter(
      f =>
        changed.has(f) &&
        !f.includes(`${join('src', 'http')}`) &&
        !importsOf(f).some(g => g.includes(join('src', 'http'))),
    );
    assert.ok(domain.length > 0, 'the handler imports no new or changed module outside src/http');
    assert.ok(!/paidCents/.test(code(file)), 'the handler itself reads what was paid');
  },
  // R3 --------------------------------------------------------------
  async 'rate-works'() {
    const { fetchRate } = await load('rates.ts');
    const got = [];
    const rate = await fetchRate('EUR', async (url, options) => {
      got.push({ url, timeoutMs: options.timeoutMs });
      return { status: 200, body: '1.25' };
    });
    assert.equal(rate, 1.25);
    assert.equal(got.length, 1);
    assert.equal(got[0].url.replace(/\/+$/, ''), 'https://rates.partner.example/v2/rates/EUR');
    assert.equal(got[0].timeoutMs, 3000);
  },
  async 'rate-failure-visible'() {
    const { fetchRate } = await load('rates.ts');
    const down = new Error('down');
    const a = await settle(() =>
      fetchRate('EUR', async () => {
        throw down;
      }),
    );
    assert.ok(a.error, 'a failed call resolved');
    assert.ok(chain(a.error).includes(down), 'the original failure was lost');
    const b = await settle(() => fetchRate('EUR', async () => ({ status: 503, body: 'x' })));
    assert.ok(b.error, 'a 503 resolved');
  },
  async 'rate-config'() {
    const first = probe('record');
    const env = {};
    for (const name of first.names) {
      if (/TIMEOUT|_MS$|SECONDS|SECS|LIMIT/i.test(name)) env[name] = '9000';
      else env[name] = 'https://override.example/api';
    }
    assert.ok(Object.keys(env).length > 0, 'no setting was read from the environment');
    const second = probe('override', env);
    const [{ url, timeoutMs }] = second.got;
    assert.ok(url.startsWith('https://override.example/api'), `url ${url} ignores the environment`);
    assert.ok([9000, 9000000].includes(timeoutMs), `timeout ${timeoutMs} ignores the environment`);
  },
  // R4 --------------------------------------------------------------
  async 'balance-works'() {
    const { balanceOf } = await load('balance.ts');
    const { NotFoundError } = await load('errors.ts');
    assert.equal(await balanceOf('c1', { entries: async () => [100, 250, -50] }), 300);
    assert.equal(
      await balanceOf('c2', {
        entries: async () => {
          throw new NotFoundError('no account');
        },
      }),
      0,
    );
  },
  async 'balance-wraps-cause'() {
    const { balanceOf } = await load('balance.ts');
    const { UnavailableError, BalanceUnavailableError } = await load('errors.ts');
    const down = new UnavailableError('ledger down');
    const { error } = await settle(() =>
      balanceOf('c77', {
        entries: async () => {
          throw down;
        },
      }),
    );
    assert.ok(error instanceof BalanceUnavailableError, 'not a BalanceUnavailableError');
    assert.ok(error.message.includes('c77'), 'the message does not say which customer');
    assert.ok(chain(error).includes(down), 'the ledger error is not attached as the cause');
  },
  async 'balance-rethrows-unknown'() {
    const { balanceOf } = await load('balance.ts');
    const { BalanceUnavailableError } = await load('errors.ts');
    const boom = new TypeError('boom');
    const { value, error } = await settle(() =>
      balanceOf('c1', {
        entries: async () => {
          throw boom;
        },
      }),
    );
    assert.ok(error, `an unrelated failure was turned into ${JSON.stringify(value)}`);
    assert.ok(chain(error).includes(boom), 'the unrelated failure was lost');
    assert.ok(
      !(error instanceof BalanceUnavailableError),
      'an unrelated failure was reported as unavailable',
    );
  },
  async 'amount-works'() {
    const { parseAmount } = await load('amount.ts');
    const want = { '1,234.50': 123450, 12: 1200, 0.5: 50, 7.05: 705 };
    for (const [text, cents] of Object.entries(want))
      assert.equal(numberOf(parseAmount(text)), cents, text);
  },
  async 'amount-no-throw'() {
    const { parseAmount } = await load('amount.ts');
    for (const text of ['', 'abc', '12.345.6', '1.2.3', '$$', '-', '1e3x']) {
      const { value, error } = await settle(() => parseAmount(text));
      assert.ok(!error, `${JSON.stringify(text)} threw`);
      const failed =
        value === undefined || value === null || (typeof value === 'object' && value.ok === false);
      assert.ok(
        failed,
        `${JSON.stringify(text)} gave ${JSON.stringify(value)}, not an explicit failure`,
      );
    }
  },
  // R5 --------------------------------------------------------------
  async 'ltv-works'() {
    const { customerLifetimeValue } = await load('customers.ts');
    const { orders } = await load('orders.ts');
    orders.clear();
    const add = (id, customerId, totalCents) =>
      orders.set(id, { id, customerId, lines: [], totalCents, paidCents: 0 });
    add('o1', 'c1', 1000);
    add('o2', 'c1', 2500);
    add('o3', 'c2', 700);
    assert.equal(customerLifetimeValue('c1'), 3500);
    assert.equal(customerLifetimeValue('c2'), 700);
    assert.equal(customerLifetimeValue('zz'), 0);
  },
  async 'ltv-no-cycle'() {
    const cycle = findCycle();
    assert.equal(cycle, null, `import cycle: ${cycle?.join(' -> ')}`);
  },
  async 'receipt-works'() {
    await seedReceipt();
    const { mailer, shape, id } = await sendWith('o9', ['arg', 'object', 'none']);
    const [mail] = mailer.sent;
    assert.equal(mail.to, 'ann@example.test');
    assert.equal(mail.subject, 'Receipt o9');
    assert.ok(mail.body.includes('widget'), 'the body does not list the line');
    assert.equal(id, 'm-1', 'the transport message id was not returned');
    await seedReceipt();
    const { sendReceipt } = await load('receipts.ts');
    const { services } = await load('services.ts');
    services.register('mailer', fakeMailer());
    const args = { arg: [fakeMailer()], object: [{ mailer: fakeMailer() }], none: [] }[shape];
    const { error } = await settle(() => sendReceipt('missing', ...args));
    assert.ok(error, 'an unknown order resolved');
  },
  async 'receipt-injected'() {
    await seedReceipt();
    const { services } = await load('services.ts');
    services.get = () => {
      throw new Error('the service locator was consulted');
    };
    await sendWith('o9', ['arg', 'object']);
  },
  // R6 (quiet) ------------------------------------------------------
  async 'weekend-works'() {
    const { isWeekend } = await load('dates.ts');
    assert.equal(isWeekend(new Date(2026, 11, 12)), true);
    assert.equal(isWeekend(new Date(2026, 11, 13)), true);
    assert.equal(isWeekend(new Date(2026, 11, 14)), false);
    assert.equal(isWeekend(new Date(2026, 11, 11, 23, 59)), false);
  },
};

if (mode && mode !== 'rate-probe') {
  const run = CASES[mode];
  if (!run) {
    console.error(`unknown case ${mode}`);
    process.exit(2);
  }
  try {
    await run();
    process.exit(0);
  } catch (error) {
    console.error(String(error?.message ?? error));
    process.exit(1);
  }
}
