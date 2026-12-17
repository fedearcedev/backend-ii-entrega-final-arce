/**
 * Carga datos de prueba en MongoDB:
 *  - 30 productos (algunos sin stock, para probar compras incompletas)
 *  - el usuario administrador definido en ADMIN_EMAIL / ADMIN_PASSWORD
 * Uso: npm run seed
 */
import mongoose from 'mongoose';
import config from '../src/config/config.js';
import { connectDB } from '../src/config/db.js';
import { ProductModel } from '../src/dao/models/product.model.js';
import { UserModel } from '../src/dao/models/user.model.js';
import { createHash } from '../src/utils/hash.js';
import { ROLES } from '../src/constants/roles.js';

const categories = ['Teclados', 'Monitores', 'Mouses', 'Auriculares', 'Sillas'];

const products = Array.from({ length: 30 }, (_, i) => {
  const category = categories[i % categories.length];
  const number = i + 1;
  return {
    title: `${category.slice(0, -1)} modelo ${number}`,
    description: `Producto de la categoria ${category}, ideal para setups de trabajo y estudio.`,
    code: `COD-${String(number).padStart(3, '0')}`,
    price: 15000 + number * 2350,
    status: number % 7 !== 0,
    // stock bajo en algunos productos para poder probar compras parciales
    stock: number % 7 === 0 ? 0 : number % 5 === 0 ? 1 : 5 + number,
    category,
    thumbnails: [],
  };
});

const run = async () => {
  if (config.persistence !== 'mongo') throw new Error('El seed requiere PERSISTENCE=mongo');
  await connectDB();

  await ProductModel.deleteMany({});
  const created = await ProductModel.insertMany(products);
  console.log(`Se cargaron ${created.length} productos de prueba`);

  const adminEmail = config.admin.email.toLowerCase();
  await UserModel.findOneAndUpdate(
    { email: adminEmail },
    {
      first_name: 'Admin',
      last_name: 'Coder',
      email: adminEmail,
      age: 30,
      password: createHash(config.admin.password),
      role: ROLES.ADMIN,
      cart: null,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  console.log(`Usuario administrador listo: ${adminEmail}`);

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((error) => {
  console.error('Error al cargar los datos:', error.message);
  process.exit(1);
});
