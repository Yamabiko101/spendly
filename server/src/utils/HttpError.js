// An error that knows which HTTP status code to send.
// Throw it anywhere (service, controller, middleware); errorHandler turns it into JSON.
export class HttpError extends Error {
  constructor(status, message, details = []) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }

  static badRequest(message, details) {
    return new HttpError(400, message, details);
  }

  static unauthorized(message = 'You need to log in') {
    return new HttpError(401, message);
  }

  static forbidden(message = 'You cannot do this') {
    return new HttpError(403, message);
  }

  static notFound(what = 'Resource') {
    return new HttpError(404, `${what} not found`);
  }

  static conflict(message) {
    return new HttpError(409, message);
  }
}
