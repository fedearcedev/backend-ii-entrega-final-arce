/**
 * Tests de punta a punta de la consigna, con persistencia en memoria
 * (no necesitan MongoDB). Ejecutar con: npm test
 */
import { test, before, describe } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.PERSISTENCE = 'memory';
process.env.JWT_SECRET = 'secreto-de-test';
process.env.BASE_URL = 'http://localhost:8080';
process.env.MAIL_USER = '';
process.env.MAIL_PASS = '';

const { default: request } = await import('supertest');
const { createApp } = await import('../src/app.js');
const { userRepository, productRepository } = await import('../src/repositories/index.js');
const { createHash } = await import('../src/utils/hash.js');
const { default: mailService } = await import('../src/services/mail.service.js');

const app = createApp();

const ADMIN = { email: 'admin@test.com', password: 'admin123' };
const USER = { first_name: 'Fede', last_name: 'Arce', email: 'fede@test.com', age: 30, password: 'clave123' };
const OTHER = { first_name: 'Otra', last_name: 'Persona', email: 'otra@test.com', age: 25, password: 'clave456' };

const login = async ({ email, password }) => {
  const res = await request(app).post('/api/sessions/login').send({ email, password });
  assert.equal(res.status, 200, res.body.error);
  return res.headers['set-cookie'];
};

const createProduct = (cookie, data) =>
  request(app)
    .post('/api/products')
    .set('Cookie', cookie)
    .send({ description: 'desc', category: 'Test', status: true, ...data });

let adminCookie;
let userCookie;
let otherCookie;
let userCart;
let otherCart;

before(async () => {
  await userRepository.create({
    first_name: 'Admin',
    last_name: 'Coder',
    email: ADMIN.email,
    password: createHash(ADMIN.password),
    role: 'admin',
  });
});

describe('Registro, login y /current (DTO)', () => {
  test('registra un usuario con rol user y carrito propio, sin exponer la contrasena', async () => {
    const res = await request(app).post('/api/sessions/register').send({ ...USER, role: 'admin' });
    assert.equal(res.status, 201);
    assert.equal(res.body.payload.role, 'user', 'el rol no se puede elegir desde el body');
    assert.ok(res.body.payload.cart);
    assert.equal(res.body.payload.password, undefined);
    userCart = res.body.payload.cart;

    const other = await request(app).post('/api/sessions/register').send(OTHER);
    otherCart = other.body.payload.cart;
  });

  test('no permite registrar dos veces el mismo email', async () => {
    const res = await request(app).post('/api/sessions/register').send(USER);
    assert.equal(res.status, 409);
  });

  test('rechaza un login con contrasena incorrecta', async () => {
    const res = await request(app).post('/api/sessions/login').send({ email: USER.email, password: 'mala' });
    assert.equal(res.status, 401);
  });

  test('login guarda el JWT en una cookie httpOnly', async () => {
    const res = await request(app).post('/api/sessions/login').send({ email: USER.email, password: USER.password });
    assert.equal(res.status, 200);
    assert.match(res.headers['set-cookie'][0], /coderCookie=.+HttpOnly/i);
    assert.ok(res.body.token);
    userCookie = res.headers['set-cookie'];
    adminCookie = await login(ADMIN);
    otherCookie = await login(OTHER);
  });

  test('/current sin sesion responde 401', async () => {
    const res = await request(app).get('/api/sessions/current');
    assert.equal(res.status, 401);
  });

  test('/current devuelve un DTO sin informacion sensible', async () => {
    const res = await request(app).get('/api/sessions/current').set('Cookie', userCookie);
    assert.equal(res.status, 200);
    const keys = Object.keys(res.body.payload).sort();
    assert.deepEqual(keys, ['age', 'cart', 'email', 'first_name', 'full_name', 'id', 'last_name', 'role']);
  });

  test('/current tambien acepta el token como Bearer', async () => {
    const { body } = await request(app).post('/api/sessions/login').send({ email: USER.email, password: USER.password });
    const res = await request(app).get('/api/sessions/current').set('Authorization', `Bearer ${body.token}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.payload.email, USER.email);
  });
});

describe('Middleware de autorizacion', () => {
  test('sin sesion no se pueden crear productos (401)', async () => {
    const res = await request(app).post('/api/products').send({ title: 'x' });
    assert.equal(res.status, 401);
  });

  test('un usuario comun no puede crear, editar ni borrar productos (403)', async () => {
    const created = await createProduct(adminCookie, { title: 'Base', code: 'BASE', price: 10, stock: 5 });
    const pid = created.body.payload._id;

    assert.equal((await createProduct(userCookie, { title: 'X', code: 'X1', price: 1, stock: 1 })).status, 403);
    assert.equal((await request(app).put(`/api/products/${pid}`).set('Cookie', userCookie).send({ price: 1 })).status, 403);
    assert.equal((await request(app).delete(`/api/products/${pid}`).set('Cookie', userCookie)).status, 403);
  });

  test('el admin puede crear, actualizar y eliminar productos', async () => {
    const created = await createProduct(adminCookie, { title: 'Temporal', code: 'TMP', price: 100, stock: 3 });
    assert.equal(created.status, 201);
    const pid = created.body.payload._id;

    const updated = await request(app).put(`/api/products/${pid}`).set('Cookie', adminCookie).send({ price: 150 });
    assert.equal(updated.body.payload.price, 150);

    const deleted = await request(app).delete(`/api/products/${pid}`).set('Cookie', adminCookie);
    assert.equal(deleted.status, 200);
  });

  test('el admin no puede agregar productos a un carrito (solo el usuario)', async () => {
    const p = await productRepository.getByCode('BASE');
    const res = await request(app).post(`/api/carts/${userCart}/product/${p._id}`).set('Cookie', adminCookie);
    assert.equal(res.status, 403);
  });

  test('un usuario no puede tocar el carrito de otro', async () => {
    const p = await productRepository.getByCode('BASE');
    const res = await request(app).post(`/api/carts/${otherCart}/product/${p._id}`).set('Cookie', userCookie);
    assert.equal(res.status, 403);
  });

  test('el usuario agrega productos a su propio carrito', async () => {
    const p = await productRepository.getByCode('BASE');
    const res = await request(app)
      .post(`/api/carts/${userCart}/product/${p._id}`)
      .set('Cookie', userCookie)
      .send({ quantity: 2 });
    assert.equal(res.status, 200);
    assert.equal(res.body.payload.products[0].quantity, 2);
    await request(app).delete(`/api/carts/${userCart}`).set('Cookie', userCookie);
  });
});

describe('Logica de compra y Ticket', () => {
  test('compra completa: descuenta stock, genera ticket y vacia el carrito', async () => {
    const a = (await createProduct(adminCookie, { title: 'Teclado', code: 'TEC', price: 1000, stock: 10 })).body.payload;
    const b = (await createProduct(adminCookie, { title: 'Mouse', code: 'MOU', price: 500.5, stock: 5 })).body.payload;

    await request(app).post(`/api/carts/${userCart}/product/${a._id}`).set('Cookie', userCookie).send({ quantity: 2 });
    await request(app).post(`/api/carts/${userCart}/product/${b._id}`).set('Cookie', userCookie).send({ quantity: 1 });

    const res = await request(app).post(`/api/carts/${userCart}/purchase`).set('Cookie', userCookie);
    assert.equal(res.status, 201);
    assert.equal(res.body.purchase, 'complete');
    assert.deepEqual(res.body.notProcessed, []);

    const ticket = res.body.payload;
    assert.match(ticket.code, /^TCK-\d{8}-[0-9A-F]{8}$/);
    assert.ok(ticket.purchase_datetime);
    assert.equal(ticket.amount, 2500.5);
    assert.equal(ticket.purchaser, USER.email);
    assert.equal(ticket.products.length, 2);

    assert.equal((await productRepository.getById(a._id)).stock, 8);
    assert.equal((await productRepository.getById(b._id)).stock, 4);

    const cart = await request(app).get(`/api/carts/${userCart}`).set('Cookie', userCookie);
    assert.equal(cart.body.payload.products.length, 0);

    const mail = mailService.outbox.at(-1);
    assert.equal(mail.to, USER.email);
    assert.match(mail.subject, /Ticket TCK-/);
  });

  test('compra incompleta: solo compra lo que tiene stock y deja el resto en el carrito', async () => {
    const poco = (await createProduct(adminCookie, { title: 'Monitor', code: 'MON', price: 2000, stock: 1 })).body.payload;
    const mucho = (await createProduct(adminCookie, { title: 'Pad', code: 'PAD', price: 300, stock: 10 })).body.payload;

    await request(app).post(`/api/carts/${userCart}/product/${poco._id}`).set('Cookie', userCookie).send({ quantity: 3 });
    await request(app).post(`/api/carts/${userCart}/product/${mucho._id}`).set('Cookie', userCookie).send({ quantity: 2 });

    const res = await request(app).post(`/api/carts/${userCart}/purchase`).set('Cookie', userCookie);
    assert.equal(res.status, 201);
    assert.equal(res.body.purchase, 'incomplete');
    assert.deepEqual(res.body.notProcessed, [String(poco._id)]);
    assert.equal(res.body.payload.amount, 600);

    assert.equal((await productRepository.getById(poco._id)).stock, 1, 'el stock del no procesado no se toca');
    assert.equal((await productRepository.getById(mucho._id)).stock, 8);

    const cart = await request(app).get(`/api/carts/${userCart}`).set('Cookie', userCookie);
    assert.equal(cart.body.payload.products.length, 1);
    assert.equal(String(cart.body.payload.products[0].product._id), String(poco._id));
  });

  test('si nada tiene stock no se genera ticket (409) y se informan los no procesados', async () => {
    const res = await request(app).post(`/api/carts/${userCart}/purchase`).set('Cookie', userCookie);
    assert.equal(res.status, 409);
    assert.equal(res.body.notProcessed.length, 1);
  });

  test('carrito vacio no se puede comprar', async () => {
    const res = await request(app).post(`/api/carts/${otherCart}/purchase`).set('Cookie', otherCookie);
    assert.equal(res.status, 400);
  });

  test('cada usuario ve solo sus tickets y el admin ve todos', async () => {
    const mine = await request(app).get('/api/tickets').set('Cookie', userCookie);
    assert.equal(mine.body.payload.length, 2);

    const others = await request(app).get('/api/tickets').set('Cookie', otherCookie);
    assert.equal(others.body.payload.length, 0);

    const forbidden = await request(app).get(`/api/tickets/${mine.body.payload[0].id}`).set('Cookie', otherCookie);
    assert.equal(forbidden.status, 403);

    const all = await request(app).get('/api/tickets').set('Cookie', adminCookie);
    assert.equal(all.body.payload.length, 2);
  });
});

describe('Recuperacion de contrasena', () => {
  const lastResetToken = () => {
    const mail = mailService.outbox.filter((m) => m.subject.includes('Restablece')).at(-1);
    const match = mail.html.match(/reset-password\?token=([a-f0-9]{64})/);
    return { mail, token: match?.[1] };
  };

  test('envia un mail con un boton y el link de recuperacion', async () => {
    const res = await request(app).post('/api/sessions/forgot-password').send({ email: USER.email });
    assert.equal(res.status, 200);
    const { mail, token } = lastResetToken();
    assert.equal(mail.to, USER.email);
    assert.match(mail.html, /Restablecer contrasena<\/a>|Restablecer contrasena\s*<\/a>/);
    assert.ok(token);
  });

  test('responde igual aunque el email no exista (no revela cuentas)', async () => {
    const before = mailService.outbox.length;
    const res = await request(app).post('/api/sessions/forgot-password').send({ email: 'nadie@test.com' });
    assert.equal(res.status, 200);
    assert.equal(mailService.outbox.length, before);
  });

  test('no permite usar la misma contrasena que la anterior', async () => {
    const { token } = lastResetToken();
    const res = await request(app).post('/api/sessions/reset-password').send({ token, password: USER.password });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /igual a la anterior/);
  });

  test('cambia la contrasena y el link queda inutilizable', async () => {
    const { token } = lastResetToken();
    const ok = await request(app).post('/api/sessions/reset-password').send({ token, password: 'nuevaClave1' });
    assert.equal(ok.status, 200);

    const reuse = await request(app).post('/api/sessions/reset-password').send({ token, password: 'otraClave2' });
    assert.equal(reuse.status, 400);

    await login({ email: USER.email, password: 'nuevaClave1' });
    const old = await request(app).post('/api/sessions/login').send({ email: USER.email, password: USER.password });
    assert.equal(old.status, 401);
  });

  test('el link expira despues de una hora', async () => {
    await request(app).post('/api/sessions/forgot-password').send({ email: OTHER.email });
    const { token } = lastResetToken();

    // Simula que paso mas de una hora
    const user = await userRepository.getByEmail(OTHER.email);
    await userRepository.update(user._id, { resetPasswordExpires: new Date(Date.now() - 61 * 60 * 1000) });

    const res = await request(app).post('/api/sessions/reset-password').send({ token, password: 'nuevaClave9' });
    assert.equal(res.status, 400);
    assert.match(res.body.error, /expiro/);

    const view = await request(app).get(`/reset-password?token=${token}`);
    assert.equal(view.status, 400);
    assert.match(view.text, /Enviar un nuevo enlace/);
  });

  test('el link vigente abre el formulario para la nueva contrasena', async () => {
    await request(app).post('/api/sessions/forgot-password').send({ email: OTHER.email });
    const { token } = lastResetToken();
    const view = await request(app).get(`/reset-password?token=${token}`);
    assert.equal(view.status, 200);
    assert.match(view.text, /resetForm/);
  });
});

describe('Vistas protegidas por rol', () => {
  test('/realtimeproducts redirige al login sin sesion', async () => {
    const res = await request(app).get('/realtimeproducts');
    assert.equal(res.status, 302);
    assert.match(res.headers.location, /^\/login/);
  });

  test('/realtimeproducts es solo para admin', async () => {
    assert.equal((await request(app).get('/realtimeproducts').set('Cookie', otherCookie)).status, 403);
    assert.equal((await request(app).get('/realtimeproducts').set('Cookie', adminCookie)).status, 200);
  });

  test('el catalogo es publico y el usuario ve su carrito', async () => {
    assert.equal((await request(app).get('/products')).status, 200);
    const cart = await request(app).get(`/carts/${otherCart}`).set('Cookie', otherCookie);
    assert.equal(cart.status, 200);
  });
});
