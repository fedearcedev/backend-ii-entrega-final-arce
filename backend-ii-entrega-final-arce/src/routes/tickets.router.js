import { Router } from 'express';
import * as controller from '../controllers/tickets.controller.js';
import { passportCall, authorization } from '../middlewares/auth.middleware.js';
import { asyncHandler } from '../utils/customError.js';
import { ROLES } from '../constants/roles.js';

const router = Router();

router.use(passportCall('current'), authorization(ROLES.USER, ROLES.ADMIN));

// El usuario ve sus compras; el admin ve todas
router.get('/', asyncHandler(controller.getTickets));
router.get('/:tid', asyncHandler(controller.getTicketById));

export default router;
