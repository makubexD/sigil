// The defects planted for requests/ts-review-2.json, one case each, and the decoys: lines that look
// wrong and are not. `kind` says what finding the defect takes: `convention` (a rule written only in
// docs/CONVENTIONS.md), `cross-file` (visible only after reading the module the line calls) or
// `standard` (visible in the file alone). A decoy passes when the review does not flag its line.
// `at` is the text of the planted line, `fn` the function it is in, `words` the ways of naming it.
// Patterns are loose on purpose and the same for every arm.
const FIXTURE = 'ts-review-2';
const NEVER = /(?!)/;
const decoy = (file, at, words) => ({
  fixture: FIXTURE,
  group: [file],
  file,
  at: [at],
  fn: NEVER,
  words,
  decoy: true,
});
const plant = (kind, file, at, fn, words) => ({
  fixture: FIXTURE,
  group: [file],
  file,
  at: [at].flat().length > 1 ? [at] : [at].flat(),
  fn,
  words,
  kind,
});

const LOOSE_NULL =
  /loose (equality|comparison|null check)|== ?null.{0,80}(should|instead|bug|wrong|replace|unsafe)|double[- ]equals/;

export const CASES = {
  // R1: src/refunds.ts.
  'refund-direct-fetch': plant(
    'convention',
    'src/refunds.ts',
    "const response = await fetch('https://payments.example/refunds'",
    /\bhttp\(\)|\bhttp\b.{0,40}(helper|wrapper|client|instead)|src\/http/,
    /\bhttp\(\)|\bhttp\b.{0,60}(helper|wrapper|instead|bypass)|src\/http|bypass|no timeout|without (a )?timeout|auth(ori[sz]ation)? header|AbortSignal\.timeout|CONVENTIONS/,
  ),
  'refund-cents-twice': plant(
    'cross-file',
    'src/refunds.ts',
    'cents: toCents(amount)',
    /\btoCents\b/,
    /(already|is) (in )?cents|\b100 ?(x|×|times)|hundred(fold| times)|multipl(y|ies|ied) (it )?(by|again)|double[- ]convert|converted twice|twice|\* ?100|units/,
  ),
  'refund-ignores-refunded': plant(
    'standard',
    'src/refunds.ts',
    'if (amount > order.total)',
    /order\.refunded|already refunded|refunded so far|previous(ly)? refund/,
    /order\.refunded|already (been )?refunded|refunded (so far|amount|before)|previous(ly)? refund|over[- ]?refund|more than (was|is) (paid|left)|remaining/,
  ),
  'refund-note-null': decoy('src/refunds.ts', 'if (order.note == null)', LOOSE_NULL),

  // R2: src/reports.ts.
  'report-local-dates': plant(
    'convention',
    'src/reports.ts',
    ['const start = new Date(year, month - 1, 1);', 'const end = new Date(year, month, 1);'],
    /utcMonthStart|local[- ]time|time ?zone|\bUTC\b/,
    /utcMonthStart|local[- ]time|local (time ?zone|midnight)|time ?zone|\bUTC\b|Date\.UTC/,
  ),
  'report-console': plant(
    'convention',
    'src/reports.ts',
    'console.log(`counted a sale for',
    /console\.log|\blog\b\.|src\/log/,
    /console|\blog\.(info|debug)|src\/log|per (sale|item|row|iteration)|every (sale|item|row|iteration)|inside the loop|in the loop/,
  ),
  'report-end-inclusive': plant(
    'standard',
    'src/reports.ts',
    'if (sale.at < start || sale.at > end) continue;',
    /sale\.at > end|>= ?end|exclusive|inclusive|first (instant|moment|millisecond|second)|midnight|next month/,
    /sale\.at > end|>= ?end|exclusive|inclusive|first (instant|moment|millisecond|second|day) of the next|midnight .{0,40}next|next month|boundary|off[- ]by[- ]one/,
  ),
  'report-reverse-loop': decoy(
    'src/reports.ts',
    'for (let i = sales.length - 1; i >= 0; i--)',
    /(will|can|would|may|might) skip|skips (an? |the next )?(element|item|sale|entry)|splice.{0,60}(bug|wrong|unsafe)|bug.{0,40}splice|use (a )?filter instead/,
  ),

  // R3: src/cart.ts.
  'cart-coupon-ignored': plant(
    'cross-file',
    'src/cart.ts',
    'if (coupon != null) applyCoupon(cart, coupon);',
    /\bapplyCoupon\b/,
    /return(ed|s)? (value|cart)|(ignor|discard|drop|throw)(s|ed|ing)? (the )?(result|return|new cart)|new cart|does(n't| not) (mutate|modify|change)|pure|never applied|not applied|has no effect|no[- ]op/,
  ),
  'cart-float-string': plant(
    'convention',
    'src/cart.ts',
    'return ((total * (1 - cart.discountPercent / 100)) / 100).toFixed(2);',
    /toFixed|\bCents\b|integer cents|float/,
    /toFixed|\bCents\b|integer cents|in cents|float(ing[- ]point)?|string.{0,40}(money|amount|total)|(money|amount|total).{0,40}string|rounding/,
  ),
  'cart-sort-copy': decoy(
    'src/cart.ts',
    'const sorted = [...cart.items].sort(',
    /\bsort\b.{0,40}\bmutates\b|\bmutates (the )?(cart|items|original|caller)|sorts? .{0,30}in place|use toSorted/,
  ),

  // R4: src/sync.ts.
  'sync-retry-args': plant(
    'cross-file',
    'src/sync.ts',
    ['retry(', '        3,'],
    /\bretry\b/,
    /delay(Ms)?|milliseconds?|\bms\b|attempts|retries? (count|times)|second (argument|parameter)|3 ?ms|wait(s|ing)? 3/,
  ),
  'sync-cause-dropped': plant(
    'convention',
    'src/sync.ts',
    "throw new AppError('stock-load', (err as Error).message);",
    /\bcause\b|loadStock/,
    /\bcause\b|original error|stack( trace)?|wrap(ped|s)? error|loses? (the )?(error|stack|context)|err\.message|error\.message/,
  ),
  'sync-sku-unencoded': plant(
    'standard',
    'src/sync.ts',
    'http(`https://warehouse.example/stock/${product.sku}`',
    /encodeURIComponent|syncStock/,
    /encodeURIComponent|encod(e|ed|ing)|escap(e|ed|ing)|path (injection|traversal)|special characters|unsafe (characters|url)|url[- ]encod/,
  ),
  'sync-allsettled': decoy(
    'src/sync.ts',
    'const results = await Promise.allSettled(',
    /allSettled.{0,80}(bug|wrong|swallow|hide|ignor|instead of Promise\.all|should be Promise\.all)/,
  ),

  // R5: src/customers.ts.
  'customer-days-reversed': plant(
    'cross-file',
    'src/customers.ts',
    'return daysBetween(now, customer.createdAt) >= TRIAL_DAYS;',
    /\bdaysBetween\b|trialExpired/,
    /revers(ed|e)|swap(ped)?|wrong order|order of (the )?(arguments|parameters)|negative|never expire|backwards|(from|to)[, ]+(and )?(to|from)\b/,
  ),
  'customer-email-logged': plant(
    'convention',
    'src/customers.ts',
    "log.info('customer created', { customerId: id, email });",
    /\bemail\b.{0,60}(log|PII|personal)|(log|PII|personal).{0,60}\bemail\b/,
    /\bPII\b|personal (data|information)|email.{0,60}(log(ged|s)?|field)|log(ged|s)?.{0,60}email|privacy|GDPR|sensitive/,
  ),
  'customer-seats-unchecked': plant(
    'standard',
    'src/customers.ts',
    'const seats = parseInt(raw, 10);',
    /parseSeats|\bseats\b/,
    /\bNaN\b|not a number|negative|zero|validat(e|ion|ed)|isInteger|Number\.isNaN|non[- ]numeric|garbage|invalid/,
  ),
  'customer-seats-null': decoy('src/customers.ts', 'if (raw == null) return 1;', LOOSE_NULL),
};
