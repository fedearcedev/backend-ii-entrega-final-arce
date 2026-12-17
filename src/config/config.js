import dotenv from 'dotenv';

dotenv.config({ quiet: true });

/**
 * Configuracion centralizada: todo lo que depende del entorno se lee aca
 * y el resto del servidor importa este objeto (nunca process.env directo).
 */
const config = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 8080,
  baseUrl: process.env.BASE_URL || `http://localhost:${process.env.PORT || 8080}`,

  // mongo | memory  (memory se usa para los tests automaticos)
  persistence: (process.env.PERSISTENCE || 'mongo').toLowerCase(),
  mongoUrl: process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/ecommerce',

  jwt: {
    secret: process.env.JWT_SECRET || 'cambiar-este-secreto',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
    cookieName: process.env.COOKIE_NAME || 'coderCookie',
  },

  resetPassword: {
    // El enlace del mail expira a la hora de enviado
    expiresMinutes: Number(process.env.RESET_TOKEN_EXPIRES_MINUTES) || 60,
  },

  mail: {
    service: process.env.MAIL_SERVICE || 'gmail',
    user: process.env.MAIL_USER || '',
    pass: process.env.MAIL_PASS || '',
    from: process.env.MAIL_FROM || `Almacen Node <${process.env.MAIL_USER || 'no-reply@almacen.node'}>`,
  },

  admin: {
    email: process.env.ADMIN_EMAIL || 'adminCoder@coder.com',
    password: process.env.ADMIN_PASSWORD || 'adminCod3r123',
  },
};

export default config;
