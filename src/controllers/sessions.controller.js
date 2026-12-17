import config from '../config/config.js';
import userService from '../services/user.service.js';
import { CurrentUserDTO } from '../dto/user.dto.js';
import { generateToken, cookieOptions } from '../utils/jwt.js';

export const register = (req, res) => {
  res.status(201).json({ status: 'success', message: 'Usuario registrado correctamente', payload: req.user });
};

/** Login: genera el JWT y lo guarda en una cookie httpOnly (tambien se devuelve para usarlo como Bearer) */
export const login = (req, res) => {
  const token = generateToken(req.user);
  res
    .cookie(config.jwt.cookieName, token, cookieOptions)
    .json({ status: 'success', message: 'Login exitoso', payload: new CurrentUserDTO(req.user), token });
};

/** /current devuelve un DTO: nada de password, tokens ni datos internos */
export const current = (req, res) => {
  res.json({ status: 'success', payload: req.user });
};

export const logout = (req, res) => {
  res.clearCookie(config.jwt.cookieName).json({ status: 'success', message: 'Sesion cerrada' });
};

export const forgotPassword = async (req, res) => {
  await userService.requestPasswordReset(req.body?.email);
  res.json({
    status: 'success',
    message: 'Si el email esta registrado, te enviamos un correo con el enlace para restablecer la contrasena. El enlace vence en 1 hora.',
  });
};

export const resetPassword = async (req, res) => {
  const { token, password } = req.body ?? {};
  await userService.resetPassword(token, password);
  res.clearCookie(config.jwt.cookieName).json({
    status: 'success',
    message: 'Contrasena actualizada. Ya podes iniciar sesion con la nueva contrasena.',
  });
};
