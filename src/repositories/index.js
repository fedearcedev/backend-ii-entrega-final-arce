import { productDAO, cartDAO, userDAO, ticketDAO } from '../dao/factory.js';

import ProductRepository from './product.repository.js';
import CartRepository from './cart.repository.js';
import UserRepository from './user.repository.js';
import TicketRepository from './ticket.repository.js';

// Cada repository recibe su DAO por inyeccion de dependencias
export const productRepository = new ProductRepository(productDAO);
export const cartRepository = new CartRepository(cartDAO);
export const userRepository = new UserRepository(userDAO);
export const ticketRepository = new TicketRepository(ticketDAO);
