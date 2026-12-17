import config from '../config/config.js';
import { userRepository, cartRepository } from '../repositories/index.js';
import { CurrentUserDTO, RegisterUserDTO } from '../dto/user.dto.js';
import { createHash, isValidPassword, generateResetToken, hashToken } from '../utils/hash.js';
import { CustomError } from '../utils/customError.js';
import { ROLES } from '../constants/roles.js';
import mailService from './mail.service.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 6;

const validatePassword = (password) => {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD) {
    throw CustomError.badRequest(`La contrasena debe tener al menos ${MIN_PASSWORD} caracteres`);
  }
};

class UserService {
  constructor({ users, carts, mailer }) {
    this.users = users;
    this.carts = carts;
    this.mailer = mailer;
  }

  /** Registro: siempre con rol "user" y con un carrito propio */
  async register(body) {
    const data = new RegisterUserDTO(body);

    const missing = ['first_name', 'last_name', 'email', 'password'].filter((f) => !data[f]);
    if (missing.length) throw CustomError.badRequest(`Faltan campos obligatorios: ${missing.join(', ')}`);
    if (!EMAIL_REGEX.test(data.email)) throw CustomError.badRequest('El email no tiene un formato valido');
    if (data.age !== undefined && (!Number.isInteger(data.age) || data.age < 0)) {
      throw CustomError.badRequest('La edad debe ser un numero entero positivo');
    }
    validatePassword(data.password);

    const exists = await this.users.getByEmail(data.email);
    if (exists) throw CustomError.conflict('Ya existe un usuario registrado con ese email');

    const cart = await this.carts.create();
    try {
      const user = await this.users.create({
        ...data,
        password: createHash(data.password),
        cart: cart._id,
        role: ROLES.USER,
      });
      return new CurrentUserDTO(user);
    } catch (error) {
      await this.carts.delete(cart._id); // no dejar carritos huerfanos
      if (error.code === 11000) throw CustomError.conflict('Ya existe un usuario registrado con ese email');
      throw error;
    }
  }

  /** Devuelve la entidad si las credenciales son correctas (la usa la estrategia "login") */
  async validateCredentials(email, password) {
    if (!email || !password) throw CustomError.badRequest('Email y contrasena son obligatorios');
    const user = await this.users.getByEmail(email);
    if (!user || !isValidPassword(password, user.password)) {
      throw CustomError.unauthorized('Email o contrasena incorrectos');
    }
    return user;
  }

  async getCurrent(id) {
    const user = await this.users.getCurrent(id);
    if (!user) throw CustomError.unauthorized('El usuario de la sesion ya no existe');
    return user;
  }

  getAll() {
    return this.users.getAllPublic();
  }

  /**
   * Paso 1 de la recuperacion: genera un token aleatorio, guarda su hash con
   * vencimiento (1 hora) y envia el mail con el boton. La respuesta es la
   * misma exista o no el email, para no revelar que cuentas existen.
   */
  async requestPasswordReset(email) {
    if (!email || !EMAIL_REGEX.test(String(email).trim())) throw CustomError.badRequest('Ingresa un email valido');

    const user = await this.users.getByEmail(email);
    if (!user) return;

    const token = generateResetToken();
    const expiresAt = new Date(Date.now() + config.resetPassword.expiresMinutes * 60 * 1000);
    await this.users.setResetToken(user._id, hashToken(token), expiresAt);

    const link = `${config.baseUrl}/reset-password?token=${token}`;
    await this.mailer.sendResetPassword({ to: user.email, name: user.first_name, link });
  }

  /** Verifica que el token exista y no haya vencido */
  async validateResetToken(token) {
    if (!token) throw CustomError.badRequest('Falta el token de recuperacion');
    const user = await this.users.getByResetToken(hashToken(token));
    if (!user || !user.resetPasswordExpires || new Date(user.resetPasswordExpires).getTime() < Date.now()) {
      throw CustomError.badRequest('El enlace de recuperacion es invalido o expiro. Solicita uno nuevo.');
    }
    return user;
  }

  /** Paso 2: cambia la contrasena. No permite reutilizar la anterior. El token es de un solo uso. */
  async resetPassword(token, newPassword) {
    const user = await this.validateResetToken(token);
    validatePassword(newPassword);

    if (isValidPassword(newPassword, user.password)) {
      throw CustomError.badRequest('La nueva contrasena no puede ser igual a la anterior');
    }

    await this.users.updatePassword(user._id, createHash(newPassword));
  }
}

export default new UserService({ users: userRepository, carts: cartRepository, mailer: mailService });
