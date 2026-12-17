import mongoose from 'mongoose';
import { CartModel } from '../models/cart.model.js';

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

export default class CartMongoDAO {
  async create() {
    const cart = await CartModel.create({ products: [] });
    return cart.toObject();
  }

  /** Devuelve el carrito con los productos completos (populate automatico del modelo) */
  async getById(id) {
    if (!isValidId(id)) return null;
    return await CartModel.findById(id).lean();
  }

  /** Reemplaza el arreglo de productos: [{ product: <id>, quantity }] */
  async updateProducts(id, products) {
    if (!isValidId(id)) return null;
    return await CartModel.findByIdAndUpdate(id, { products }, { new: true }).lean();
  }

  async delete(id) {
    if (!isValidId(id)) return null;
    return await CartModel.findByIdAndDelete(id).lean();
  }
}
