/**
 * Patron Repository: la logica de negocio (services) habla con el
 * repository y nunca con el DAO directamente. Si manana cambia la
 * persistencia, solo cambia el DAO que se le inyecta.
 */
export default class ProductRepository {
  constructor(dao) {
    this.dao = dao;
  }

  getPaginated(params) {
    return this.dao.paginate(params);
  }

  getAll(limit) {
    return this.dao.getAll(limit);
  }

  getById(id) {
    return this.dao.getById(id);
  }

  getByCode(code) {
    return this.dao.getByCode(code);
  }

  getCategories() {
    return this.dao.getCategories();
  }

  create(productDTO) {
    return this.dao.create({ ...productDTO });
  }

  update(id, productDTO) {
    return this.dao.update(id, { ...productDTO });
  }

  delete(id) {
    return this.dao.delete(id);
  }

  decrementStock(id, quantity) {
    return this.dao.decrementStock(id, quantity);
  }

  incrementStock(id, quantity) {
    return this.dao.incrementStock(id, quantity);
  }
}
