import { Router } from 'express';
import productService from '../services/product.service.js';
import cartService from '../services/cart.service.js';
import ticketService from '../services/ticket.service.js';
import userService from '../services/user.service.js';
import { requireViewRole, redirectIfLogged } from '../middlewares/views.middleware.js';
import { asyncHandler } from '../utils/customError.js';
import { ROLES } from '../constants/roles.js';

const router = Router();

/** Link a una pagina de la vista /products conservando los filtros activos */
const buildViewLink = (queryParams, page) => {
  if (!page) return null;
  const params = new URLSearchParams();
  const { limit, sort, query } = queryParams;
  if (limit) params.set('limit', limit);
  if (sort) params.set('sort', sort);
  if (query) params.set('query', query);
  params.set('page', page);
  return `/products?${params.toString()}`;
};

router.get('/', (req, res) => res.redirect('/products'));

// ---------- Catalogo ----------
router.get(
  '/products',
  asyncHandler(async (req, res) => {
    const { limit = 10, page = 1, sort = '', query = '' } = req.query;
    const result = await productService.getPaginated({ limit, page, sort, query });
    const categories = await productService.getCategories();

    const pages = Array.from({ length: result.totalPages }, (_, i) => ({
      number: i + 1,
      link: buildViewLink(req.query, i + 1),
      active: i + 1 === result.page,
    }));

    res.render('index', {
      title: 'Productos',
      products: result.docs,
      categories,
      filters: { limit, sort, query },
      pagination: {
        totalPages: result.totalPages,
        page: result.page,
        hasPrevPage: result.hasPrevPage,
        hasNextPage: result.hasNextPage,
        prevLink: result.hasPrevPage ? buildViewLink(req.query, result.prevPage) : null,
        nextLink: result.hasNextPage ? buildViewLink(req.query, result.nextPage) : null,
        pages,
      },
    });
  })
);

router.get(
  '/products/:pid',
  asyncHandler(async (req, res) => {
    const product = await productService.getById(req.params.pid);
    res.render('productDetail', { title: product.title, product });
  })
);

// ---------- Carrito y compras (solo rol user) ----------
router.get(
  '/carts/:cid',
  requireViewRole(ROLES.USER),
  asyncHandler(async (req, res) => {
    if (String(req.user.cart) !== String(req.params.cid)) {
      return res.status(403).render('error', { title: 'Acceso denegado', message: 'Solo podes ver tu propio carrito.' });
    }
    const cart = await cartService.getById(req.params.cid);

    const items = cart.products
      .filter((item) => item.product)
      .map((item) => ({
        ...item,
        subtotal: item.product.price * item.quantity,
        lowStock: item.quantity > item.product.stock,
      }));

    res.render('cart', {
      title: 'Mi carrito',
      cartId: cart._id,
      items,
      total: items.reduce((acc, item) => acc + item.subtotal, 0),
      units: items.reduce((acc, item) => acc + item.quantity, 0),
      isEmpty: items.length === 0,
    });
  })
);

router.get(
  '/tickets',
  requireViewRole(ROLES.USER, ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const tickets = await ticketService.listFor(req.user);
    res.render('tickets', { title: 'Mis compras', tickets, isEmpty: tickets.length === 0 });
  })
);

router.get(
  '/tickets/:tid',
  requireViewRole(ROLES.USER, ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const ticket = await ticketService.getForUser(req.params.tid, req.user);
    res.render('ticket', { title: `Ticket ${ticket.code}`, ticket });
  })
);

// ---------- Administracion ----------
router.get(
  '/realtimeproducts',
  requireViewRole(ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const products = await productService.getAll(100);
    res.render('realTimeProducts', { title: 'Productos en tiempo real', products });
  })
);

// ---------- Sesion ----------
router.get('/login', redirectIfLogged, (req, res) => res.render('login', { title: 'Iniciar sesion', next: req.query.next || '' }));
router.get('/register', redirectIfLogged, (req, res) => res.render('register', { title: 'Crear cuenta' }));
router.get('/profile', requireViewRole(), (req, res) => res.render('profile', { title: 'Mi perfil' }));
router.get('/forgot-password', (req, res) => res.render('forgotPassword', { title: 'Recuperar contrasena' }));

// Link que llega por mail: si vencio, se ofrece generar uno nuevo
router.get(
  '/reset-password',
  asyncHandler(async (req, res) => {
    const { token } = req.query;
    try {
      await userService.validateResetToken(token);
      res.render('resetPassword', { title: 'Nueva contrasena', token });
    } catch (error) {
      res.status(400).render('forgotPassword', { title: 'Recuperar contrasena', expired: true, message: error.message });
    }
  })
);

export default router;
