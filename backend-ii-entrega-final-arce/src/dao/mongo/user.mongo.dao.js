import mongoose from 'mongoose';
import { UserModel } from '../models/user.model.js';

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

export default class UserMongoDAO {
  async getById(id) {
    if (!isValidId(id)) return null;
    return await UserModel.findById(id).lean();
  }

  async getByEmail(email) {
    return await UserModel.findOne({ email: String(email).toLowerCase().trim() }).lean();
  }

  async getByResetToken(tokenHash) {
    return await UserModel.findOne({ resetPasswordToken: tokenHash }).lean();
  }

  async getAll() {
    return await UserModel.find().lean();
  }

  async create(data) {
    const user = await UserModel.create(data);
    return user.toObject();
  }

  async update(id, data) {
    if (!isValidId(id)) return null;
    return await UserModel.findByIdAndUpdate(id, data, { new: true, runValidators: true }).lean();
  }
}
