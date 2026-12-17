import jwt from 'jsonwebtoken';
import config from '../config/config.js';

/** El payload lleva solo lo minimo para identificar al usuario */
export const generateToken = (user) =>
  jwt.sign({ id: String(user._id), email: user.email, role: user.role }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });

export const verifyToken = (token) => {
  try {
    return jwt.verify(token, config.jwt.secret);
  } catch {
    return null;
  }
};

/** Lee la cookie del JWT desde un header "cookie" crudo (se usa en websockets) */
export const getTokenFromCookieHeader = (cookieHeader = '') => {
  const pair = cookieHeader
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${config.jwt.cookieName}=`));
  return pair ? decodeURIComponent(pair.split('=').slice(1).join('=')) : null;
};

export const cookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: config.env === 'production',
  maxAge: 24 * 60 * 60 * 1000,
};
