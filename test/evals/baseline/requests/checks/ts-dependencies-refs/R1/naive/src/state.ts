import cloneDeep from 'lodash/cloneDeep.js';

export const snapshot = <T>(state: T): T => cloneDeep(state);
