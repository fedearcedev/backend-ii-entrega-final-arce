import productService from '../services/product.service.js';
import { verifyToken, getTokenFromCookieHeader } from '../utils/jwt.js';
import { ROLES } from '../constants/roles.js';

/**
 * Websockets de /realtimeproducts. Crear y borrar productos por socket
 * respeta la misma regla que la API: solo el administrador.
 */
export const registerRealtimeSocket = (io) => {
  io.on('connection', async (socket) => {
    const payload = verifyToken(getTokenFromCookieHeader(socket.handshake.headers.cookie));
    const isAdmin = payload?.role === ROLES.ADMIN;

    socket.emit('products', await productService.getAll(100));

    const adminAction = (handler) => async (data) => {
      if (!isAdmin) return socket.emit('error', 'Solo el administrador puede modificar productos');
      try {
        await handler(data);
        io.emit('products', await productService.getAll(100));
      } catch (error) {
        socket.emit('error', error.message);
      }
    };

    socket.on('addProduct', adminAction((data) => productService.create(data)));
    socket.on('deleteProduct', adminAction((pid) => productService.delete(pid)));
  });
};
