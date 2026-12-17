/**
 * Error de negocio con codigo HTTP. Los services lanzan estos errores y el
 * middleware errorHandler los transforma en la respuesta JSON correspondiente.
 */
export class CustomError extends Error {
  constructor(message, status = 500, details = undefined) {
    super(message);
    this.name = 'CustomError';
    this.status = status;
    this.details = details;
  }

  static badRequest(message, details) {
    return new CustomError(message, 400, details);
  }

  static unauthorized(message = 'No autenticado') {
    return new CustomError(message, 401);
  }

  static forbidden(message = 'No tenes permisos para realizar esta accion') {
    return new CustomError(message, 403);
  }

  static notFound(message) {
    return new CustomError(message, 404);
  }

  static conflict(message, details) {
    return new CustomError(message, 409, details);
  }
}

/** Envuelve un handler async para que los errores lleguen al errorHandler */
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
