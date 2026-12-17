import { Router } from 'express';
import * as controller from '../controllers/users.controller.js';
import { passportCall, authorization } from '../middlewares/auth.middleware.js';
import { asyncHandler } from '../utils/customError.js';
import { ROLES } from '../constants/roles.js';

const router = Router();

// Listado de usuarios (como DTO, sin datos sensibles): solo admin
router.get('/', passportCall('current'), authorization(ROLES.ADMIN), asyncHandler(controller.getUsers));

export default router;
