export interface Req {
  body: unknown;
}

export interface Res {
  status(code: number): Res;
  json(payload: unknown): void;
}
