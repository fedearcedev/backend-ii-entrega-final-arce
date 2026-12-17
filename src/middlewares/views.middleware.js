import config from '../config/config.js';
import { verifyToken } from '../utils/jwt.js';
import { userRepository } from '../repositories/index.js';

/**
 * Para las vistas: si hay una cookie valida, deja el usuario (DTO) en
 * req.user y res.locals.user para que Handlebars arme el menu segun el rol.
 * No corta la request si no hay sesion.
 */
export const attachUser = async (req, res, next) => {
  try {
    const payload = verifyToken(req.cookies?.[config.jwt.cookieName]);
    if (payload) {
      const user = await userRepository.getCurrent(payload.id);
      if (user) {
        req.user = user;
        res.locals.user = user;
        res.locals.isAdmin = user.role === 'admin';
      }
    }
  } catch {
    // sin sesion: se sigue como visitante
  }
  next();
};

/** Vistas privadas: sin sesion redirige al login; con rol incorrecto muestra error */
export const requireViewRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) return res.redirect(`/login?next=${encodeURIComponent(req.originalUrl)}`);
    if (roles.length && !roles.includes(req.user.role)) {
      return res.status(403).render('error', { title: 'Acceso denegado', message: 'No tenes permisos para ver esta pagina.' });
    }
    return next();
  };

/** Si ya esta logueado no tiene sentido mostrar login/registro */
export const redirectIfLogged = (req, res, next) => (req.user ? res.redirect('/profile') : next());
