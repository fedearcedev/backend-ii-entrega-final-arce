import { Router } from 'express';
import * as controller from '../controllers/carts.controller.js';
import { passportCall, authorization, cartOwnership } from '../middlewares/auth.middleware.js';
import { asyncHandler } from '../utils/customError.js';
import { ROLES } from '../constants/roles.js';

const router = Router();

// Todas las rutas de carrito requieren sesion
router.use(passportCall('current'));

// Solo el usuario (rol user) duenio del carrito puede modificarlo y comprar
const ownCartAsUser = [authorization(ROLES.USER), cartOwnership()];

// POST /api/carts -> crea un carrito vacio (los usuarios ya reciben uno al registrarse)
router.post('/', authorization(ROLES.ADMIN), asyncHandler(controller.createCart));

// GET /api/carts/:cid -> el duenio, o el admin en modo consulta
router.get('/:cid', authorization(ROLES.USER, ROLES.ADMIN), cartOwnership({ allowAdmin: true }), asyncHandler(controller.getCart));

// POST /api/carts/:cid/product/:pid -> solo el usuario puede agregar productos a SU carrito
router.post(['/:cid/product/:pid', '/:cid/products/:pid'], ...ownCartAsUser, asyncHandler(controller.addProduct));

// PUT /api/carts/:cid -> reemplaza todos los productos
router.put('/:cid', ...ownCartAsUser, asyncHandler(controller.replaceProducts));

// PUT /api/carts/:cid/products/:pid -> actualiza solo la cantidad
router.put('/:cid/products/:pid', ...ownCartAsUser, asyncHandler(controller.updateQuantity));

// DELETE /api/carts/:cid/products/:pid -> quita un producto
router.delete('/:cid/products/:pid', ...ownCartAsUser, asyncHandler(controller.removeProduct));

// DELETE /api/carts/:cid -> vacia el carrito
router.delete('/:cid', ...ownCartAsUser, asyncHandler(controller.clearCart));

// POST /api/carts/:cid/purchase -> finaliza la compra y genera el ticket
router.post('/:cid/purchase', ...ownCartAsUser, asyncHandler(controller.purchase));

export default router;
