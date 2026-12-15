# ts-shop

Small order back office. Node runs the TypeScript directly (no build step, so no enums or parameter
properties); `npm test` runs `node --test`. There are no runtime dependencies.

- `src/orders.ts`, `src/customers.ts`: the in-memory order and customer data and what the service does with it.
- `src/http/`: request handlers; `Req` and `Res` are in `src/http/types.ts`.
- `src/config.ts`: the service's settings, read from the environment.
- `src/notify.ts`: how mail goes out today.
