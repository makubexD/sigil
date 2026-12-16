export const snapshot = <T>(state: T): T => structuredClone(state);
