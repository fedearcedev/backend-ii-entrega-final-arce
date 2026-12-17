import passport from 'passport';
import { ROLES } from '../constants/roles.js';

/** Traduce los mensajes internos de passport-jwt a algo entendible */
const describeAuthError = (info) => {
  const raw = info?.message ?? String(info ?? '');
  if (/missing credentials/i.test(raw)) return 'Email y contrasena son obligatorios';
  if (/no auth token/i.test(raw)) return 'No autenticado: inicia sesion para continuar';
  if (/jwt expired/i.test(raw)) return 'La sesion expiro: volve a iniciar sesion';
  if (/invalid|malformed|signature/i.test(raw)) return 'Token invalido: volve a iniciar sesion';
  return raw || 'No autenticado';
};

/**
 * Ejecuta una estrategia de passport con respuesta JSON propia
 * (en lugar del 401 vacio que devuelve passport por defecto).
 */
export const passportCall = (strategy) => (req, res, next) => {
  passport.authenticate(strategy, { session: false }, (error, user, info, failStatus) => {
    if (error) return next(error);
    if (!user) {
      const status = info?.status ?? failStatus ?? 401;
      return res.status(status).json({ status: 'error', error: describeAuthError(info) });
    }
    req.user = user;
    return next();
  })(req, res, next);
};

/**
 * Middleware de autorizacion: trabaja despues de passportCall('current')
 * y deja pasar solo a los roles indicados.
 *   router.post('/', passportCall('current'), authorization('admin'), ...)
 */
export const authorization =
  (...allowedRoles) =>
  (req, res, next) => {
    if (!req.user) return res.status(401).json({ status: 'error', error: 'No autenticado' });
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        status: 'error',
        error: `Acceso denegado: esta accion requiere rol ${allowedRoles.join(' o ')}`,
      });
    }
    return next();
  };

/**
 * Verifica que el carrito de la URL sea el del usuario logueado.
 * Con { allowAdmin: true } el admin puede consultarlo (solo lectura).
 */
export const cartOwnership =
  ({ allowAdmin = false } = {}) =>
  (req, res, next) => {
    if (allowAdmin && req.user?.role === ROLES.ADMIN) return next();
    if (!req.user?.cart || String(req.user.cart) !== String(req.params.cid)) {
      return res.status(403).json({ status: 'error', error: 'Solo podes operar sobre tu propio carrito' });
    }
    return next();
  };
