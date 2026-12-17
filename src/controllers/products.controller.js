import productService from '../services/product.service.js';

/** Arma el link absoluto a una pagina conservando limit, sort y query */
const buildLink = (req, page) => {
  if (!page) return null;
  const params = new URLSearchParams();
  const { limit, sort, query } = req.query;
  if (limit) params.set('limit', limit);
  if (sort) params.set('sort', sort);
  if (query) params.set('query', query);
  params.set('page', page);
  return `${req.protocol}://${req.get('host')}${req.baseUrl}?${params.toString()}`;
};

/** Refresca la vista de productos en tiempo real (websockets) */
const emitProducts = async (req) => {
  const io = req.app.get('io');
  if (!io) return;
  io.emit('products', await productService.getAll(100));
};

export const getProducts = async (req, res) => {
  const { limit = 10, page = 1, sort, query } = req.query;
  const result = await productService.getPaginated({ limit, page, sort, query });

  res.json({
    status: 'success',
    payload: result.docs,
    totalPages: result.totalPages,
    prevPage: result.prevPage,
    nextPage: result.nextPage,
    page: result.page,
    hasPrevPage: result.hasPrevPage,
    hasNextPage: result.hasNextPage,
    prevLink: result.hasPrevPage ? buildLink(req, result.prevPage) : null,
    nextLink: result.hasNextPage ? buildLink(req, result.nextPage) : null,
  });
};

export const getProductById = async (req, res) => {
  const product = await productService.getById(req.params.pid);
  res.json({ status: 'success', payload: product });
};

export const createProduct = async (req, res) => {
  const product = await productService.create(req.body);
  await emitProducts(req);
  res.status(201).json({ status: 'success', payload: product });
};

export const updateProduct = async (req, res) => {
  const product = await productService.update(req.params.pid, req.body);
  await emitProducts(req);
  res.json({ status: 'success', payload: product });
};

export const deleteProduct = async (req, res) => {
  const product = await productService.delete(req.params.pid);
  await emitProducts(req);
  res.json({ status: 'success', payload: product });
};
