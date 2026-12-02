
class AppError extends Error {
  statusCode: number;
  errors?: unknown[];

  constructor(
    message: string,
    statusCode: number = 500,
    errors?: unknown[]
  ) {
    super(message);

    this.statusCode = statusCode;
    this.errors = errors;

    this.name = "AppError";

    Error.captureStackTrace(this, this.constructor);
  }
}

export default AppError;
