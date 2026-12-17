import { TicketDTO } from '../dto/ticket.dto.js';

export default class TicketRepository {
  constructor(dao) {
    this.dao = dao;
  }

  async create(data) {
    const ticket = await this.dao.create(data);
    return new TicketDTO(ticket);
  }

  async getById(id) {
    const ticket = await this.dao.getById(id);
    return ticket ? new TicketDTO(ticket) : null;
  }

  async getByPurchaser(email) {
    const tickets = await this.dao.getByPurchaser(email);
    return tickets.map((t) => new TicketDTO(t));
  }

  async getAll() {
    const tickets = await this.dao.getAll();
    return tickets.map((t) => new TicketDTO(t));
  }
}
