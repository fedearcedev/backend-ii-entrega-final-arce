import { newId, clone, now } from './memory.utils.js';
import { parseProductQuery, parseSort, parsePagination } from '../../utils/productQuery.js';

const matches = (product, criteria) => {
  if (!criteria) return true;
  if (criteria.type === 'category') return product.category.toLowerCase() === String(criteria.value).toLowerCase();
  if (criteria.type === 'available') {
    const available = product.status && product.stock > 0;
    return criteria.value ? available : !available;
  }
  return true;
};

export default class ProductMemoryDAO {
  constructor() {
    this.products = [];
  }

  /** Mismo formato de respuesta que mongoose-paginate-v2 */
  async paginate({ limit, page, sort, query } = {}) {
    const { limit: lim, page: pg } = parsePagination({ limit, page });
    const direction = parseSort(sort);
    const criteria = parseProductQuery(query);

    let docs = this.products.filter((p) => matches(p, criteria));
    if (direction) docs = [...docs].sort((a, b) => (a.price - b.price) * direction);

    const totalDocs = docs.length;
    const totalPages = Math.max(Math.ceil(totalDocs / lim), 1);
    const start = (pg - 1) * lim;

    return {
      docs: clone(docs.slice(start, start + lim)),
      totalDocs,
      limit: lim,
      totalPages,
      page: pg,
      hasPrevPage: pg > 1,
      hasNextPage: pg < totalPages,
      prevPage: pg > 1 ? pg - 1 : null,
      nextPage: pg < totalPages ? pg + 1 : null,
    };
  }

  async getAll(limit = 100) {
    return clone(this.products.slice(0, limit));
  }

  async getById(id) {
    return clone(this.products.find((p) => p._id === String(id)) ?? null);
  }

  async getByCode(code) {
    return clone(this.products.find((p) => p.code === code) ?? null);
  }

  async getCategories() {
    return [...new Set(this.products.map((p) => p.category))];
  }

  async create(data) {
    const product = { status: true, thumbnails: [], ...clone(data), _id: newId(), createdAt: now(), updatedAt: now() };
    this.products.push(product);
    return clone(product);
  }

  async update(id, data) {
    const product = this.products.find((p) => p._id === String(id));
    if (!product) return null;
    Object.assign(product, clone(data), { updatedAt: now() });
    return clone(product);
  }

  async delete(id) {
    const index = this.products.findIndex((p) => p._id === String(id));
    if (index === -1) return null;
    const [deleted] = this.products.splice(index, 1);
    return clone(deleted);
  }

  async decrementStock(id, quantity) {
    const product = this.products.find((p) => p._id === String(id));
    if (!product || !product.status || product.stock < quantity) return null;
    product.stock -= quantity;
    return clone(product);
  }

  async incrementStock(id, quantity) {
    const product = this.products.find((p) => p._id === String(id));
    if (!product) return null;
    product.stock += quantity;
    return clone(product);
  }

  /** Acceso interno para el populate del carrito en memoria */
  _raw(id) {
    return this.products.find((p) => p._id === String(id)) ?? null;
  }
}
