const ALLOWED_FIELDS = ['title', 'description', 'code', 'price', 'stock', 'category', 'status', 'thumbnails'];

const toBoolean = (value) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') return !['false', '0', 'no', 'off', ''].includes(value.toLowerCase());
  return Boolean(value);
};

/**
 * DTO de entrada de productos: filtra campos desconocidos (ej: _id, createdAt)
 * y normaliza tipos. Con partial=true solo incluye los campos que vinieron
 * en el body (para el PUT).
 */
export class ProductInputDTO {
  constructor(body = {}, { partial = false } = {}) {
    for (const field of ALLOWED_FIELDS) {
      if (partial && body[field] === undefined) continue;
      this[field] = body[field];
    }

    if (this.price !== undefined && this.price !== '') this.price = Number(this.price);
    if (this.stock !== undefined && this.stock !== '') this.stock = Number(this.stock);
    if (this.status !== undefined) this.status = toBoolean(this.status);
    if (!partial && this.status === undefined) this.status = true;
    if (this.thumbnails !== undefined) {
      this.thumbnails = Array.isArray(this.thumbnails) ? this.thumbnails : [this.thumbnails].filter(Boolean);
    }
    if (!partial && this.thumbnails === undefined) this.thumbnails = [];
  }
}
