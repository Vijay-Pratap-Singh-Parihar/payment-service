export abstract class AppError extends Error {
  abstract statusCode: number;

  constructor(message: string) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export class ValidationError extends AppError {
  statusCode = 400;

  constructor(message: string) {
    super(message);
  }
}

export class NotFoundError extends AppError {
  statusCode = 404;

  constructor(resource: string = 'Resource') {
    super(`${resource} not found`);
  }
}

export class ConflictError extends AppError {
  statusCode = 409;

  constructor(message: string) {
    super(message);
  }
}

export class ServiceUnavailableError extends AppError {
  statusCode = 503;

  constructor(message: string) {
    super(message);
  }
}

