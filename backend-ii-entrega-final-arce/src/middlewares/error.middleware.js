import config from '../config/config.js';

/** Manejo centralizado de errores: los services lanzan CustomError y aca se responden */
// eslint-disable-next-line no-unused-vars
export const errorHandler = (error, req, res, next) => {
  const status = error.status ?? (error.name === 'ValidationError' || error.name === 'CastError' ? 400 : 500);

  if (status >= 500) console.error(error);

  const message = status >= 500 && config.env === 'production' ? 'Error interno del servidor' : error.message;

  if (!req.originalUrl.startsWith('/api')) {
    return res.status(status).render('error', { title: 'Error', message });
  }

  const body = { status: 'error', error: message };
  if (error.details) Object.assign(body, error.details);
  return res.status(status).json(body);
};

export const notFoundHandler = (req, res) => {
  if (req.originalUrl.startsWith('/api')) {
    return res.status(404).json({ status: 'error', error: 'Ruta no encontrada' });
  }
  return res.status(404).render('error', { title: 'No encontrado', message: 'La pagina que buscas no existe.' });
};
