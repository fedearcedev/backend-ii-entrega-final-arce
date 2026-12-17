import config from '../config/config.js';

import ProductMongoDAO from './mongo/product.mongo.dao.js';
import CartMongoDAO from './mongo/cart.mongo.dao.js';
import UserMongoDAO from './mongo/user.mongo.dao.js';
import TicketMongoDAO from './mongo/ticket.mongo.dao.js';

import ProductMemoryDAO from './memory/product.memory.dao.js';
import CartMemoryDAO from './memory/cart.memory.dao.js';
import UserMemoryDAO from './memory/user.memory.dao.js';
import TicketMemoryDAO from './memory/ticket.memory.dao.js';

/**
 * Patron Factory: segun la variable PERSISTENCE se instancian los DAOs de
 * Mongo o los de memoria. Las capas superiores (repositories y services)
 * no saben ni les importa cual se esta usando.
 */
const createDAOs = (persistence) => {
  switch (persistence) {
    case 'memory': {
      const productDAO = new ProductMemoryDAO();
      return {
        productDAO,
        cartDAO: new CartMemoryDAO(productDAO),
        userDAO: new UserMemoryDAO(),
        ticketDAO: new TicketMemoryDAO(),
      };
    }
    case 'mongo':
      return {
        productDAO: new ProductMongoDAO(),
        cartDAO: new CartMongoDAO(),
        userDAO: new UserMongoDAO(),
        ticketDAO: new TicketMongoDAO(),
      };
    default:
      throw new Error(`Persistencia "${persistence}" no soportada (usar mongo o memory)`);
  }
};

export const { productDAO, cartDAO, userDAO, ticketDAO } = createDAOs(config.persistence);
