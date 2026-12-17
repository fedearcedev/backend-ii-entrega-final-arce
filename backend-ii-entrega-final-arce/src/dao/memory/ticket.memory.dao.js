import { newId, clone, now } from './memory.utils.js';
import { generateTicketCode } from '../models/ticket.model.js';

export default class TicketMemoryDAO {
  constructor() {
    this.tickets = [];
  }

  async create(data) {
    const ticket = {
      code: generateTicketCode(),
      purchase_datetime: now(),
      ...clone(data),
      _id: newId(),
      createdAt: now(),
      updatedAt: now(),
    };
    this.tickets.push(ticket);
    return clone(ticket);
  }

  async getById(id) {
    return clone(this.tickets.find((t) => t._id === String(id)) ?? null);
  }

  async getByPurchaser(email) {
    return clone(this.tickets.filter((t) => t.purchaser === String(email).toLowerCase()).reverse());
  }

  async getAll() {
    return clone([...this.tickets].reverse());
  }
}
