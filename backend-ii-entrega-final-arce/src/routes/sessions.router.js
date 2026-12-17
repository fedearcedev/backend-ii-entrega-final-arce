import { Router } from 'express';
import * as controller from '../controllers/sessions.controller.js';
import { passportCall } from '../middlewares/auth.middleware.js';
import { asyncHandler } from '../utils/customError.js';

const router = Router();

router.post('/register', passportCall('register'), controller.register);
router.post('/login', passportCall('login'), controller.login);
router.get('/current', passportCall('current'), controller.current);
router.post('/logout', controller.logout);

// Recuperacion de contrasena
router.post('/forgot-password', asyncHandler(controller.forgotPassword));
router.post('/reset-password', asyncHandler(controller.resetPassword));

export default router;
