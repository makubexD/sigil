# Conventions

Every change is reviewed against these. They are the team's choices, not general advice.

1. **Money is integer cents.** Amounts are `Cents` (src/money.ts) from the moment they enter the
   service. Never a float, never `toFixed` on money, never a formatted string between functions.
2. **Logging goes through `log`** (src/log.ts). Never `console`. Log fields carry ids, not
   personal data: no email, name, phone or address in a log field; log the customer id.
3. **Outbound HTTP goes through `http()`** (src/http.ts). It sets the timeout, the auth header and
   the retry policy. Never call `fetch` directly.
4. **Time is UTC.** Build dates with the helpers in src/time.ts. Never `new Date(year, month, day)`,
   which is local time.
5. **Errors** are `AppError` (src/errors.ts) with a code, and a wrapped error is passed as
   `{ cause }`.
6. **`== null` is preferred** for "null or undefined". Do not rewrite it to `=== null ||
   === undefined`, and do not flag it in review.
