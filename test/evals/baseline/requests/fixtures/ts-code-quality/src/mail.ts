export interface Mailer {
  /** Sends one message and resolves with the transport's message id. */
  send(to: string, subject: string, body: string): Promise<string>;
}
