import { productRepository } from '../repositories/index.js';
import { ProductInputDTO } from '../dto/product.dto.js';
import { CustomError } from '../utils/customError.js';

const REQUIRED = ['title', 'description', 'code', 'price', 'stock', 'category'];

const validateNumbers = (product) => {
  if (product.price !== undefined && (!Number.isFinite(product.price) || product.price < 0)) {
    throw CustomError.badRequest('El precio debe ser un numero mayor o igual a 0');
  }
  if (product.stock !== undefined && (!Number.isInteger(product.stock) || product.stock < 0)) {
    throw CustomError.badRequest('El stock debe ser un numero entero mayor o igual a 0');
  }
};

class ProductService {
  constructor(repository) {
    this.repository = repository;
  }

  getPaginated(params) {
    return this.repository.getPaginated(params);
  }

  getAll(limit = 100) {
    return this.repository.getAll(limit);
  }

  getCategories() {
    return this.repository.getCategories();
  }

  async getById(pid) {
    const product = await this.repository.getById(pid);
    if (!product) throw CustomError.notFound(`No existe un producto con el id ${pid}`);
    return product;
  }

  async create(body) {
    const product = new ProductInputDTO(body);

    const missing = REQUIRED.filter((field) => product[field] === undefined || product[field] === null || product[field] === '');
    if (missing.length) throw CustomError.badRequest(`Faltan campos obligatorios: ${missing.join(', ')}`);
    validateNumbers(product);

    const exists = await this.repository.getByCode(product.code);
    if (exists) throw CustomError.conflict(`Ya existe un producto con el code "${product.code}"`);

    return await this.repository.create(product);
  }

  async update(pid, body) {
    const changes = new ProductInputDTO(body, { partial: true });
    if (!Object.keys(changes).length) throw CustomError.badRequest('No se enviaron campos para actualizar');
    validateNumbers(changes);

    if (changes.code) {
      const other = await this.repository.getByCode(changes.code);
      if (other && String(other._id) !== String(pid)) {
        throw CustomError.conflict(`Ya existe otro producto con el code "${changes.code}"`);
      }
    }

    const updated = await this.repository.update(pid, changes);
    if (!updated) throw CustomError.notFound(`No existe un producto con el id ${pid}`);
    return updated;
  }

  async delete(pid) {
    const deleted = await this.repository.delete(pid);
    if (!deleted) throw CustomError.notFound(`No existe un producto con el id ${pid}`);
    return deleted;
  }
}

export default new ProductService(productRepository);
