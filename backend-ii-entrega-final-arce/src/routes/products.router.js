import { Router } from 'express';
import * as controller from '../controllers/products.controller.js';
import { passportCall, authorization } from '../middlewares/auth.middleware.js';
import { asyncHandler } from '../utils/customError.js';
import { ROLES } from '../constants/roles.js';

const router = Router();

// Publicos: cualquiera puede ver el catalogo
router.get('/', asyncHandler(controller.getProducts));
router.get('/:pid', asyncHandler(controller.getProductById));

// Solo el administrador puede crear, actualizar y eliminar productos
const adminOnly = [passportCall('current'), authorization(ROLES.ADMIN)];

router.post('/', ...adminOnly, asyncHandler(controller.createProduct));
router.put('/:pid', ...adminOnly, asyncHandler(controller.updateProduct));
router.delete('/:pid', ...adminOnly, asyncHandler(controller.deleteProduct));

export default router;
