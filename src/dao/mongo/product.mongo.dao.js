import mongoose from 'mongoose';
import { ProductModel } from '../models/product.model.js';
import { parseProductQuery, parseSort, parsePagination } from '../../utils/productQuery.js';

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const escapeRegex = (text = '') => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Traduce el criterio neutral de productQuery a un filtro de Mongo */
const toMongoFilter = (criteria) => {
  if (!criteria) return {};
  if (criteria.type === 'category') {
    return { category: { $regex: `^${escapeRegex(criteria.value)}$`, $options: 'i' } };
  }
  if (criteria.type === 'available') {
    return criteria.value ? { status: true, stock: { $gt: 0 } } : { $or: [{ status: false }, { stock: { $lte: 0 } }] };
  }
  return {};
};

export default class ProductMongoDAO {
  async paginate({ limit, page, sort, query } = {}) {
    const pagination = parsePagination({ limit, page });
    const direction = parseSort(sort);
    return await ProductModel.paginate(toMongoFilter(parseProductQuery(query)), {
      ...pagination,
      sort: direction ? { price: direction } : {},
      lean: true,
    });
  }

  async getAll(limit = 100) {
    return await ProductModel.find().limit(limit).lean();
  }

  async getById(id) {
    if (!isValidId(id)) return null;
    return await ProductModel.findById(id).lean();
  }

  async getByCode(code) {
    return await ProductModel.findOne({ code }).lean();
  }

  async getCategories() {
    return await ProductModel.distinct('category');
  }

  async create(data) {
    const created = await ProductModel.create(data);
    return created.toObject();
  }

  async update(id, data) {
    if (!isValidId(id)) return null;
    return await ProductModel.findByIdAndUpdate(id, data, { new: true, runValidators: true }).lean();
  }

  async delete(id) {
    if (!isValidId(id)) return null;
    return await ProductModel.findByIdAndDelete(id).lean();
  }

  /**
   * Descuenta stock de forma atomica: solo actualiza si hay stock suficiente,
   * asi dos compras simultaneas no pueden dejar el stock en negativo.
   * Devuelve el producto actualizado o null si no alcanzo el stock.
   */
  async decrementStock(id, quantity) {
    if (!isValidId(id)) return null;
    return await ProductModel.findOneAndUpdate(
      { _id: id, status: true, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } },
      { new: true }
    ).lean();
  }

  async incrementStock(id, quantity) {
    if (!isValidId(id)) return null;
    return await ProductModel.findByIdAndUpdate(id, { $inc: { stock: quantity } }, { new: true }).lean();
  }
}
