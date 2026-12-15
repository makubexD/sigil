import { expect, test } from 'vitest';
import { readConfig } from '../src/config.ts';

test('reads the port from the environment', () => {
  process.env.PORT = '8080';
  expect(readConfig()).toEqual({ port: 8080 });
});
