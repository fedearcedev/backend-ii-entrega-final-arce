import config from '../config/config.js';
import { productRepository, userRepository } from '../repositories/index.js';
import { createHash } from './hash.js';
import { ROLES } from '../constants/roles.js';

/**
 * Con PERSISTENCE=memory no hay base de datos: se cargan el admin y algunos
 * productos de ejemplo para poder probar la app sin instalar MongoDB.
 */
export const bootstrapMemory = async () => {
  if (config.persistence !== 'memory') return;

  if (!(await userRepository.getByEmail(config.admin.email))) {
    await userRepository.create({
      first_name: 'Admin',
      last_name: 'Coder',
      email: config.admin.email,
      age: 30,
      password: createHash(config.admin.password),
      role: ROLES.ADMIN,
      cart: null,
    });
  }

  const categories = ['Teclados', 'Monitores', 'Mouses'];
  for (let i = 1; i <= 9; i += 1) {
    const category = categories[i % categories.length];
    await productRepository.create({
      title: `${category.slice(0, -1)} modelo ${i}`,
      description: `Producto de ejemplo de la categoria ${category}.`,
      code: `MEM-${String(i).padStart(3, '0')}`,
      price: 10000 + i * 1500,
      stock: i % 4 === 0 ? 1 : 10,
      category,
      status: true,
      thumbnails: [],
    });
  }
  console.log(`Persistencia en memoria: admin ${config.admin.email} y 9 productos de ejemplo cargados`);
};
