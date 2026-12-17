import { cartRepository, productRepository, ticketRepository } from '../repositories/index.js';
import { productIdOf } from '../repositories/cart.repository.js';
import mailService from './mail.service.js';
import { CustomError } from '../utils/customError.js';

const validateQuantity = (quantity) => {
  const parsed = Number(quantity);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw CustomError.badRequest('La cantidad (quantity) debe ser un numero entero mayor o igual a 1');
  }
  return parsed;
};

const round = (value) => Math.round(value * 100) / 100;

class CartService {
  constructor({ carts, products, tickets, mailer }) {
    this.carts = carts;
    this.products = products;
    this.tickets = tickets;
    this.mailer = mailer;
  }

  create() {
    return this.carts.create();
  }

  async getById(cid) {
    const cart = await this.carts.getById(cid);
    if (!cart) throw CustomError.notFound(`No existe un carrito con el id ${cid}`);
    return cart;
  }

  async #getExistingProduct(pid) {
    const product = await this.products.getById(pid);
    if (!product) throw CustomError.notFound(`No existe un producto con el id ${pid}`);
    return product;
  }

  async addProduct(cid, pid, quantity = 1) {
    const qty = validateQuantity(quantity);
    const cart = await this.getById(cid);
    const product = await this.#getExistingProduct(pid);
    if (!product.status) throw CustomError.badRequest(`El producto "${product.title}" no esta disponible`);

    const items = cart.products.filter((i) => i.product);
    const item = items.find((i) => productIdOf(i) === String(pid));
    if (item) item.quantity += qty;
    else items.push({ product: pid, quantity: qty });

    return await this.carts.saveItems(cid, items);
  }

  /** Reemplaza todos los productos del carrito con un arreglo [{ product, quantity }] */
  async replaceProducts(cid, products) {
    if (!Array.isArray(products)) {
      throw CustomError.badRequest('El body debe ser un arreglo de productos con el formato [{ product, quantity }]');
    }
    await this.getById(cid);

    const normalized = [];
    for (const raw of products) {
      const pid = raw?.product ?? raw?.pid ?? raw?._id;
      const qty = validateQuantity(raw?.quantity ?? 1);
      await this.#getExistingProduct(pid);

      const duplicated = normalized.find((i) => i.product === String(pid));
      if (duplicated) duplicated.quantity += qty;
      else normalized.push({ product: String(pid), quantity: qty });
    }
    return await this.carts.saveItems(cid, normalized);
  }

  async updateQuantity(cid, pid, quantity) {
    const qty = validateQuantity(quantity);
    const cart = await this.getById(cid);
    const items = cart.products.filter((i) => i.product);
    const item = items.find((i) => productIdOf(i) === String(pid));
    if (!item) throw CustomError.notFound(`El producto ${pid} no se encuentra en el carrito ${cid}`);
    item.quantity = qty;
    return await this.carts.saveItems(cid, items);
  }

  async removeProduct(cid, pid) {
    const cart = await this.getById(cid);
    const items = cart.products.filter((i) => i.product);
    const remaining = items.filter((i) => productIdOf(i) !== String(pid));
    if (remaining.length === items.length) {
      throw CustomError.notFound(`El producto ${pid} no se encuentra en el carrito ${cid}`);
    }
    return await this.carts.saveItems(cid, remaining);
  }

  async clear(cid) {
    await this.getById(cid);
    return await this.carts.clear(cid);
  }

  /**
   * Logica de compra (POST /api/carts/:cid/purchase)
   * 1. Recorre el carrito y, por cada producto, intenta descontar el stock
   *    de forma atomica (solo si alcanza).
   * 2. Los que tienen stock se suman al ticket con el precio del momento.
   * 3. Los que no tienen stock suficiente NO se compran y quedan en el carrito.
   * 4. Se genera el Ticket (code, purchase_datetime, amount, purchaser).
   * 5. El carrito queda solo con los productos no procesados.
   * Si no se pudo comprar nada, no se genera ticket y se informa el motivo.
   */
  async purchase(cid, user) {
    const cart = await this.getById(cid);
    const items = cart.products.filter((i) => i.product); // descarta productos que ya no existen
    if (!items.length) throw CustomError.badRequest('El carrito esta vacio: no hay nada para comprar');

    const purchased = [];
    const notProcessed = [];

    for (const item of items) {
      const pid = productIdOf(item);
      const updated = await this.products.decrementStock(pid, item.quantity);
      if (updated) {
        purchased.push({
          product: pid,
          title: item.product.title,
          price: item.product.price,
          quantity: item.quantity,
          subtotal: round(item.product.price * item.quantity),
        });
      } else {
        notProcessed.push(item);
      }
    }

    const notProcessedIds = notProcessed.map(productIdOf);

    if (!purchased.length) {
      throw CustomError.conflict('Ningun producto del carrito tiene stock suficiente. No se genero el ticket.', {
        notProcessed: notProcessedIds,
      });
    }

    let ticket;
    try {
      ticket = await this.tickets.create({
        amount: round(purchased.reduce((acc, p) => acc + p.subtotal, 0)),
        purchaser: user.email,
        products: purchased,
      });
    } catch (error) {
      // Si falla la creacion del ticket se devuelve el stock descontado
      await Promise.all(purchased.map((p) => this.products.incrementStock(p.product, p.quantity)));
      throw error;
    }

    const updatedCart = await this.carts.saveItems(cid, notProcessed);

    // El mail no bloquea la compra: si falla, solo se registra el error
    this.mailer
      .sendPurchaseConfirmation({ to: user.email, name: user.first_name, ticket, notProcessed: notProcessedIds })
      .catch((error) => console.error('No se pudo enviar el mail de compra:', error.message));

    return {
      status: notProcessed.length ? 'incomplete' : 'complete',
      ticket,
      notProcessed: notProcessedIds,
      cart: updatedCart,
    };
  }
}

export default new CartService({
  carts: cartRepository,
  products: productRepository,
  tickets: ticketRepository,
  mailer: mailService,
});
