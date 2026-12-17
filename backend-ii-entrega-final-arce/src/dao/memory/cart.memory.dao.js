import { newId, clone, now } from './memory.utils.js';

export default class CartMemoryDAO {
  /** Recibe el DAO de productos para poder "popular" los items como hace Mongo */
  constructor(productDAO) {
    this.carts = [];
    this.productDAO = productDAO;
  }

  #populate(cart) {
    return clone({
      ...cart,
      products: cart.products.map((item) => ({
        product: this.productDAO._raw(item.product), // null si el producto fue borrado, igual que en Mongo
        quantity: item.quantity,
      })),
    });
  }

  async create() {
    const cart = { _id: newId(), products: [], createdAt: now(), updatedAt: now() };
    this.carts.push(cart);
    return clone(cart);
  }

  async getById(id) {
    const cart = this.carts.find((c) => c._id === String(id));
    return cart ? this.#populate(cart) : null;
  }

  async updateProducts(id, products) {
    const cart = this.carts.find((c) => c._id === String(id));
    if (!cart) return null;
    cart.products = products.map((p) => ({ product: String(p.product), quantity: p.quantity }));
    cart.updatedAt = now();
    return this.#populate(cart);
  }

  async delete(id) {
    const index = this.carts.findIndex((c) => c._id === String(id));
    if (index === -1) return null;
    const [deleted] = this.carts.splice(index, 1);
    return clone(deleted);
  }
}
