import { newId, clone, now } from './memory.utils.js';
import { ROLES } from '../../constants/roles.js';

export default class UserMemoryDAO {
  constructor() {
    this.users = [];
  }

  async getById(id) {
    return clone(this.users.find((u) => u._id === String(id)) ?? null);
  }

  async getByEmail(email) {
    const normalized = String(email).toLowerCase().trim();
    return clone(this.users.find((u) => u.email === normalized) ?? null);
  }

  async getByResetToken(tokenHash) {
    return clone(this.users.find((u) => u.resetPasswordToken === tokenHash) ?? null);
  }

  async getAll() {
    return clone(this.users);
  }

  async create(data) {
    const email = String(data.email).toLowerCase().trim();
    if (this.users.some((u) => u.email === email)) {
      const error = new Error('E11000 duplicate key error: email');
      error.code = 11000;
      throw error;
    }
    const user = {
      role: ROLES.USER,
      cart: null,
      resetPasswordToken: null,
      resetPasswordExpires: null,
      ...clone(data),
      email,
      _id: newId(),
      createdAt: now(),
      updatedAt: now(),
    };
    this.users.push(user);
    return clone(user);
  }

  async update(id, data) {
    const user = this.users.find((u) => u._id === String(id));
    if (!user) return null;
    Object.assign(user, clone(data), { updatedAt: now() });
    return clone(user);
  }
}
