import { expect, test } from 'vitest';
import { systemClock } from './clock.js';

test('systemClock returns a date', () => {
  expect(systemClock.now()).toBeInstanceOf(Date);
});
