const productIdOf = (item) => String(item.product?._id ?? item.product);

export default class CartRepository {
  constructor(dao) {
    this.dao = dao;
  }

  create() {
    return this.dao.create();
  }

  /** Carrito con productos completos (populate) */
  getById(id) {
    return this.dao.getById(id);
  }

  /**
   * Guarda los items del carrito. Acepta items "populados" o con ids sueltos
   * y siempre persiste el formato minimo { product: <id>, quantity }.
   */
  saveItems(id, items) {
    const products = items.filter((item) => item.product).map((item) => ({ product: productIdOf(item), quantity: item.quantity }));
    return this.dao.updateProducts(id, products);
  }

  clear(id) {
    return this.dao.updateProducts(id, []);
  }

  delete(id) {
    return this.dao.delete(id);
  }
}

export { productIdOf };
