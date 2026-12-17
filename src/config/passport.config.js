import passport from 'passport';
import { Strategy as LocalStrategy } from 'passport-local';
import { Strategy as JwtStrategy, ExtractJwt } from 'passport-jwt';

import config from './config.js';
import userService from '../services/user.service.js';
import { userRepository } from '../repositories/index.js';

/** El JWT puede venir en la cookie httpOnly (navegador) o como Bearer (Postman) */
const cookieExtractor = (req) => req?.cookies?.[config.jwt.cookieName] ?? null;

/** Convierte un CustomError en el "info" que passport le pasa al callback */
const toInfo = (error) => ({ message: error.message, status: error.status ?? 500 });

export const initializePassport = () => {
  // Registro de usuarios
  passport.use(
    'register',
    new LocalStrategy({ usernameField: 'email', passReqToCallback: true, session: false }, async (req, _email, _password, done) => {
      try {
        const user = await userService.register(req.body);
        return done(null, user);
      } catch (error) {
        if (error.status) return done(null, false, toInfo(error));
        return done(error);
      }
    })
  );

  // Login con email y contrasena
  passport.use(
    'login',
    new LocalStrategy({ usernameField: 'email', session: false }, async (email, password, done) => {
      try {
        const user = await userService.validateCredentials(email, password);
        return done(null, user);
      } catch (error) {
        if (error.status) return done(null, false, toInfo(error));
        return done(error);
      }
    })
  );

  // Estrategia "current": valida el JWT y carga el usuario (como DTO, sin datos sensibles)
  passport.use(
    'current',
    new JwtStrategy(
      {
        jwtFromRequest: ExtractJwt.fromExtractors([cookieExtractor, ExtractJwt.fromAuthHeaderAsBearerToken()]),
        secretOrKey: config.jwt.secret,
      },
      async (payload, done) => {
        try {
          const user = await userRepository.getCurrent(payload.id);
          if (!user) return done(null, false, { message: 'El usuario de la sesion ya no existe', status: 401 });
          return done(null, user);
        } catch (error) {
          return done(error);
        }
      }
    )
  );
};

export default passport;
