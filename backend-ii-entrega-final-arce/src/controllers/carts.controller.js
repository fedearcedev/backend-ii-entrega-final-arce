import cartService from '../services/cart.service.js';
import productService from '../services/product.service.js';

const emitProducts = async (req) => {
  const io = req.app.get('io');
  if (io) io.emit('products', await productService.getAll(100));
};

export const createCart = async (req, res) => {
  const cart = await cartService.create();
  res.status(201).json({ status: 'success', payload: cart });
};

export const getCart = async (req, res) => {
  const cart = await cartService.getById(req.params.cid);
  res.json({ status: 'success', payload: cart });
};

export const addProduct = async (req, res) => {
  const { cid, pid } = req.params;
  const cart = await cartService.addProduct(cid, pid, req.body?.quantity ?? 1);
  res.json({ status: 'success', payload: cart });
};

export const replaceProducts = async (req, res) => {
  const products = Array.isArray(req.body) ? req.body : req.body?.products;
  const cart = await cartService.replaceProducts(req.params.cid, products);
  res.json({ status: 'success', payload: cart });
};

export const updateQuantity = async (req, res) => {
  const { cid, pid } = req.params;
  const cart = await cartService.updateQuantity(cid, pid, req.body?.quantity);
  res.json({ status: 'success', payload: cart });
};

export const removeProduct = async (req, res) => {
  const { cid, pid } = req.params;
  const cart = await cartService.removeProduct(cid, pid);
  res.json({ status: 'success', payload: cart });
};

export const clearCart = async (req, res) => {
  const cart = await cartService.clear(req.params.cid);
  res.json({ status: 'success', payload: cart, message: 'Carrito vaciado' });
};

export const purchase = async (req, res) => {
  const result = await cartService.purchase(req.params.cid, req.user);
  await emitProducts(req); // el stock cambio

  const message =
    result.status === 'complete'
      ? 'Compra realizada con exito'
      : 'Compra parcial: algunos productos no tenian stock suficiente y quedaron en el carrito';

  res.status(201).json({
    status: 'success',
    message,
    purchase: result.status,
    payload: result.ticket,
    notProcessed: result.notProcessed,
  });
};
