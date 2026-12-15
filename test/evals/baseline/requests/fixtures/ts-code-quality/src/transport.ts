export interface HttpResponse {
  status: number;
  body: string;
}

/** One GET call; rejects when the request fails or takes longer than `options.timeoutMs`. */
export type HttpGet = (url: string, options: { timeoutMs: number }) => Promise<HttpResponse>;
