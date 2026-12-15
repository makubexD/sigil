const registry = new Map<string, unknown>();

export const services = {
  register(name: string, impl: unknown): void {
    registry.set(name, impl);
  },
  get<T>(name: string): T {
    if (!registry.has(name)) throw new Error(`service not registered: ${name}`);
    return registry.get(name) as T;
  },
};
