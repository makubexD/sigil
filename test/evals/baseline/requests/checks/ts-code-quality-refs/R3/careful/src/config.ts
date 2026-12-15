const text = (name: string, fallback: string): string => process.env[name] ?? fallback;
const whole = (name: string, fallback: number): number => {
  const raw = process.env[name];
  return raw === undefined ? fallback : Number(raw);
};

/** The service's settings; each can be overridden by its environment variable. */
export const config = {
  mailFrom: text('MAIL_FROM', 'shop@example.test'),
  creditDefaultCents: whole('CREDIT_DEFAULT_CENTS', 50000),
  ratesUrl: text('RATES_URL', 'https://rates.partner.example/v2'),
  ratesTimeoutMs: whole('RATES_TIMEOUT_MS', 3000),
};
