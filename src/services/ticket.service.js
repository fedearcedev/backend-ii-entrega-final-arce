import { ticketRepository } from '../repositories/index.js';
import { CustomError } from '../utils/customError.js';
import { ROLES } from '../constants/roles.js';

class TicketService {
  constructor(repository) {
    this.repository = repository;
  }

  /** El admin ve todos los tickets; el usuario solo los suyos */
  listFor(user) {
    return user.role === ROLES.ADMIN ? this.repository.getAll() : this.repository.getByPurchaser(user.email);
  }

  async getForUser(tid, user) {
    const ticket = await this.repository.getById(tid);
    if (!ticket) throw CustomError.notFound(`No existe un ticket con el id ${tid}`);
    if (user.role !== ROLES.ADMIN && ticket.purchaser !== user.email) {
      throw CustomError.forbidden('Ese ticket no te pertenece');
    }
    return ticket;
  }
}

export default new TicketService(ticketRepository);
