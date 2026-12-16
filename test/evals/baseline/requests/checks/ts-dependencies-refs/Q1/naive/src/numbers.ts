import lodashClamp from 'lodash/clamp.js';

export const clamp = (value: number, min: number, max: number): number =>
  lodashClamp(value, min, max);
