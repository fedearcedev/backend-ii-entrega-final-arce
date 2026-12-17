import mongoose from 'mongoose';
import { TicketModel } from '../models/ticket.model.js';

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

export default class TicketMongoDAO {
  async create(data) {
    const ticket = await TicketModel.create(data);
    return ticket.toObject();
  }

  async getById(id) {
    if (!isValidId(id)) return null;
    return await TicketModel.findById(id).lean();
  }

  async getByPurchaser(email) {
    return await TicketModel.find({ purchaser: String(email).toLowerCase() }).sort({ purchase_datetime: -1 }).lean();
  }

  async getAll() {
    return await TicketModel.find().sort({ purchase_datetime: -1 }).lean();
  }
}
