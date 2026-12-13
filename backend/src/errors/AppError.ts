/** An error with an HTTP status that is safe to show to API clients. */
export class AppError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}