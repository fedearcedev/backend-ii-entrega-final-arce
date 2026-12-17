import express from 'express';
import handlebars from 'express-handlebars';
import cookieParser from 'cookie-parser';
import path from 'path';

import passport, { initializePassport } from './config/passport.config.js';
import { __dirname } from './utils/paths.js';
import helpers from './helpers/handlebars.helpers.js';

import productsRouter from './routes/products.router.js';
import cartsRouter from './routes/carts.router.js';
import sessionsRouter from './routes/sessions.router.js';
import ticketsRouter from './routes/tickets.router.js';
import usersRouter from './routes/users.router.js';
import viewsRouter from './routes/views.router.js';

import { attachUser } from './middlewares/views.middleware.js';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware.js';

/** Crea la app de Express (sin levantar el servidor, asi se puede testear) */
export const createApp = () => {
  const app = express();

  // Middlewares
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(express.static(path.join(__dirname, 'public')));

  // Passport (sin sesiones: la autenticacion es por JWT)
  initializePassport();
  app.use(passport.initialize());

  // Handlebars
  app.engine(
    'handlebars',
    handlebars.engine({
      helpers,
      runtimeOptions: {
        allowProtoPropertiesByDefault: true,
        allowProtoMethodsByDefault: true,
      },
    })
  );
  app.set('view engine', 'handlebars');
  app.set('views', path.join(__dirname, 'views'));

  // API
  app.use('/api/sessions', sessionsRouter);
  app.use('/api/products', productsRouter);
  app.use('/api/carts', cartsRouter);
  app.use('/api/tickets', ticketsRouter);
  app.use('/api/users', usersRouter);

  // Vistas
  app.use('/', attachUser, viewsRouter);

  // 404 y errores
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};

export default createApp;
