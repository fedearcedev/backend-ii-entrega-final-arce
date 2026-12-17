import bcrypt from 'bcrypt';
import crypto from 'crypto';

const SALT_ROUNDS = 10;

export const createHash = (password) => bcrypt.hashSync(password, bcrypt.genSaltSync(SALT_ROUNDS));

export const isValidPassword = (plain, hashed) => {
  if (!plain || !hashed) return false;
  return bcrypt.compareSync(plain, hashed);
};

/** Token aleatorio para el link de recuperacion (se envia por mail) */
export const generateResetToken = () => crypto.randomBytes(32).toString('hex');

/** En la base se guarda solo el hash del token, nunca el token en claro */
export const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');
