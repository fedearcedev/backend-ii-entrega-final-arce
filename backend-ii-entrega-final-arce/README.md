# Entrega Final — Backend II (Coderhouse)

Ecommerce con **Node.js, Express y MongoDB**: es una evolución del servidor de Backend I (productos con paginación, carritos y vistas Handlebars) llevado a una **arquitectura profesional en capas**, con **autenticación JWT**, **roles y autorización**, **recuperación de contraseña por mail** y **lógica de compra con tickets**.

**Autor:** Federico Arce

---

## Índice

- [Qué incluye](#qué-incluye)
- [Arquitectura](#arquitectura)
- [Instalación y ejecución](#instalación-y-ejecución)
- [Variables de entorno](#variables-de-entorno)
- [Roles y permisos](#roles-y-permisos)
- [Endpoints](#endpoints)
- [Lógica de compra y Ticket](#lógica-de-compra-y-ticket)
- [Recuperación de contraseña](#recuperación-de-contraseña)
- [Tests](#tests)
- [Vistas](#vistas)

---

## Qué incluye

| Requisito de la consigna | Dónde está |
|---|---|
| Patrón **Repository** trabajando con los **DAO** | `src/repositories/*` reciben el DAO por inyección; los services nunca tocan el DAO |
| **DAO** separados por persistencia + **Factory** | `src/dao/mongo/*`, `src/dao/memory/*`, `src/dao/factory.js` (variable `PERSISTENCE`) |
| **DTO** en `/current` (sin datos sensibles) | `src/dto/user.dto.js` → `CurrentUserDTO` (sin password, tokens ni metadatos) |
| DTO de entrada (registro y productos) | `RegisterUserDTO` (el rol no se acepta del cliente), `ProductInputDTO` |
| **Recuperación de contraseña** por mail con botón | `src/services/user.service.js` + `src/services/mail.service.js` (nodemailer) |
| Link que **expira en 1 hora** | `RESET_TOKEN_EXPIRES_MINUTES=60`; el token es de un solo uso |
| **No repetir** la contraseña anterior | `UserService.resetPassword` compara con bcrypt antes de guardar |
| **Middleware de autorización** junto a la estrategia `current` | `src/middlewares/auth.middleware.js` → `passportCall('current')` + `authorization(...roles)` |
| Solo **admin** crea / actualiza / elimina productos | `src/routes/products.router.js` (también en websockets) |
| Solo el **usuario** agrega productos a **su** carrito | `src/routes/carts.router.js` → `authorization('user')` + `cartOwnership()` |
| Modelo **Ticket** y **lógica de compra** | `src/dao/models/ticket.model.js`, `CartService.purchase` (`POST /api/carts/:cid/purchase`) |
| Variables de entorno y mailing | `src/config/config.js`, `.env` |

## Arquitectura

```
Request
  └─ Router            (rutas + middlewares de autenticacion/autorizacion)
      └─ Controller    (lee req, arma la respuesta HTTP)
          └─ Service   (logica de negocio: validaciones, compra, recuperacion de clave)
              └─ Repository  (abstraccion de datos, aplica DTOs de salida)
                  └─ DAO     (acceso a la base: Mongo o memoria)
```

```
src/
├── app.js                    → arma la app de Express (exportada para los tests)
├── server.js                 → conecta la base, levanta HTTP + websockets
├── config/
│   ├── config.js             → unica lectura de variables de entorno
│   ├── db.js
│   └── passport.config.js    → estrategias register, login y current (JWT)
├── constants/roles.js
├── controllers/              → products, carts, sessions, tickets, users
├── dao/
│   ├── factory.js            → elige DAOs segun PERSISTENCE (mongo | memory)
│   ├── models/               → product, cart, user, ticket (Mongoose)
│   ├── mongo/                → DAOs de MongoDB
│   └── memory/               → DAOs en memoria (misma interfaz)
├── dto/                      → user.dto, product.dto, ticket.dto
├── middlewares/              → auth (passportCall, authorization, cartOwnership), errores, vistas
├── repositories/             → product, cart, user, ticket + index (inyeccion de DAOs)
├── routes/                   → API + vistas
├── services/                 → product, cart (compra), user (auth y recuperacion), ticket, mail
├── sockets/realtime.socket.js
├── utils/                    → jwt, hash (bcrypt), CustomError, plantillas de mail, query de productos
├── views/                    → Handlebars (catalogo, carrito, tickets, login, registro, recuperacion)
└── public/                   → CSS y JS del navegador
```

**Decisiones de diseño**

- Los errores de negocio se lanzan como `CustomError` (con código HTTP) y un único `errorHandler` arma la respuesta.
- El JWT viaja en una cookie **httpOnly** (`coderCookie`). Para Postman también se acepta `Authorization: Bearer <token>` (el login devuelve el token).
- El stock se descuenta de forma **atómica** (`findOneAndUpdate` con `stock >= cantidad`), así dos compras simultáneas no pueden dejar stock negativo.
- El token de recuperación se guarda **hasheado** (SHA-256): si alguien lee la base, no puede usar los links.

## Instalación y ejecución

Requisitos: Node.js 20 o superior y una base MongoDB (local o Atlas).

```bash
npm install
npm run seed      # carga 30 productos de prueba y el usuario administrador
npm run dev       # o npm start
```

Abrir `http://localhost:8080`.

**Sin MongoDB:** con `PERSISTENCE=memory` en el `.env` la app arranca sin base de datos, con el admin y productos de ejemplo cargados (los datos se pierden al reiniciar).

**Usuario administrador** (lo crea `npm run seed`, se configura en el `.env`):

- Email: `adminCoder@coder.com`
- Contraseña: `adminCod3r123`

## Variables de entorno

El archivo `.env` está incluido, como pide la consigna. `.env.example` tiene la misma estructura.

| Variable | Descripción |
|---|---|
| `PORT`, `BASE_URL` | Puerto y URL pública (se usa para armar el link del mail) |
| `PERSISTENCE` | `mongo` o `memory` |
| `MONGO_URL` | Cadena de conexión a MongoDB / Atlas |
| `JWT_SECRET`, `JWT_EXPIRES_IN`, `COOKIE_NAME` | Configuración del JWT |
| `RESET_TOKEN_EXPIRES_MINUTES` | Vencimiento del link de recuperación (60) |
| `MAIL_SERVICE`, `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM` | SMTP para el mailing (Gmail con [contraseña de aplicación](https://myaccount.google.com/apppasswords)) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin que crea el seed |

> Si `MAIL_USER` / `MAIL_PASS` quedan vacíos, el mail no se envía y el link de recuperación se imprime en la consola del servidor, así se puede probar el flujo sin configurar SMTP.

## Roles y permisos

| Acción | Visitante | `user` | `admin` |
|---|:-:|:-:|:-:|
| Ver productos | ✅ | ✅ | ✅ |
| Crear / editar / eliminar productos | ❌ | ❌ | ✅ |
| Agregar productos al carrito | ❌ | ✅ (solo el propio) | ❌ |
| Modificar / vaciar carrito | ❌ | ✅ (solo el propio) | ❌ |
| Ver un carrito | ❌ | ✅ (solo el propio) | ✅ (consulta) |
| Comprar (`/purchase`) | ❌ | ✅ (solo el propio) | ❌ |
| Ver tickets | ❌ | ✅ (los suyos) | ✅ (todos) |
| Listar usuarios | ❌ | ❌ | ✅ |

- Al registrarse, el usuario recibe **siempre** el rol `user` (aunque mande `role` en el body) y **un carrito propio**.
- `authorization(...roles)` responde **401** sin sesión y **403** con un rol no permitido.

## Endpoints

### Sesiones — `/api/sessions`

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/register` | Registro (`first_name`, `last_name`, `email`, `age`, `password`) |
| POST | `/login` | Login: setea la cookie `coderCookie` y devuelve el token |
| GET | `/current` | Usuario actual como **DTO** (estrategia `current`) |
| POST | `/logout` | Borra la cookie |
| POST | `/forgot-password` | Envía el mail de recuperación (`{ email }`) |
| POST | `/reset-password` | Cambia la contraseña (`{ token, password }`) |

Ejemplo de respuesta de `/current`:

```json
{
  "status": "success",
  "payload": {
    "id": "6762f0...",
    "first_name": "Federico",
    "last_name": "Arce",
    "full_name": "Federico Arce",
    "email": "fede@mail.com",
    "age": 30,
    "role": "user",
    "cart": "6762f0..."
  }
}
```

### Productos — `/api/products`

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/?limit=10&page=1&sort=asc\|desc&query=category:Teclados` | Público |
| GET | `/:pid` | Público |
| POST | `/` | admin |
| PUT | `/:pid` | admin |
| DELETE | `/:pid` | admin |

### Carritos — `/api/carts`

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/:cid` | dueño o admin |
| POST | `/:cid/product/:pid` | user dueño (`{ quantity }`) |
| PUT | `/:cid` | user dueño (arreglo `[{ product, quantity }]`) |
| PUT | `/:cid/products/:pid` | user dueño (`{ quantity }`) |
| DELETE | `/:cid/products/:pid` | user dueño |
| DELETE | `/:cid` | user dueño (vacía el carrito) |
| POST | `/:cid/purchase` | user dueño — **finaliza la compra** |
| POST | `/` | admin (los usuarios ya tienen carrito) |

### Tickets — `/api/tickets`

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/` | user (sus tickets) / admin (todos) |
| GET | `/:tid` | dueño o admin |

### Usuarios — `/api/users`

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/` | admin (devuelve DTOs) |

## Lógica de compra y Ticket

`POST /api/carts/:cid/purchase`

1. Recorre los productos del carrito.
2. Por cada uno intenta **descontar el stock** solo si alcanza (operación atómica).
3. Los que tienen stock se agregan al ticket con el **precio del momento** de la compra.
4. Los que **no** tienen stock suficiente no se compran y **quedan en el carrito**.
5. Se crea el **Ticket** y el carrito queda solo con los productos no procesados.
6. Se envía un mail con el detalle de la compra (no bloquea la respuesta).

**Modelo Ticket**

| Campo | Tipo | Detalle |
|---|---|---|
| `code` | String | Único y autogenerado (`TCK-AAAAMMDD-XXXXXXXX`) |
| `purchase_datetime` | Date | Fecha y hora exacta de la compra |
| `amount` | Number | Total de la compra |
| `purchaser` | String | Email del usuario |
| `products` | Array | `{ product, title, price, quantity, subtotal }` |

**Respuestas**

- Compra completa → `201`, `"purchase": "complete"`, `"notProcessed": []`.
- Compra incompleta → `201`, `"purchase": "incomplete"`, `"notProcessed": [ids...]` (esos productos siguen en el carrito).
- Ningún producto con stock → `409`, sin ticket, con `"notProcessed"`.
- Carrito vacío → `400`.

## Recuperación de contraseña

1. `POST /api/sessions/forgot-password` con `{ email }` (o desde `/forgot-password`).
2. Se genera un token aleatorio, se guarda su **hash** con vencimiento de **1 hora** y se envía un mail con el botón **"Restablecer contraseña"** que apunta a `/reset-password?token=...`.
3. Si el link **expiró**, la vista ofrece generar uno nuevo.
4. `POST /api/sessions/reset-password` con `{ token, password }`:
   - rechaza la contraseña si es **igual a la anterior**,
   - guarda la nueva con bcrypt e **invalida el token** (no se puede reutilizar).

La respuesta de `forgot-password` es la misma exista o no el email, para no revelar qué cuentas están registradas.

## Tests

```bash
npm test
```

27 tests de punta a punta con `node:test` + `supertest`, usando la persistencia en memoria (no necesitan MongoDB). Cubren registro, login, DTO de `/current`, permisos por rol, propiedad del carrito, compra completa / incompleta / sin stock, tickets, recuperación de contraseña (mail, contraseña repetida, token de un solo uso y vencimiento de 1 hora) y vistas protegidas.

## Vistas

| Ruta | Acceso |
|---|---|
| `/products`, `/products/:pid` | Público |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Público |
| `/profile` | Con sesión |
| `/carts/:cid` | user dueño (incluye "Finalizar compra") |
| `/tickets`, `/tickets/:tid` | user (sus compras) / admin (ventas) |
| `/realtimeproducts` | admin (alta y baja de productos por websockets) |
