import { CurrentUserDTO } from '../dto/user.dto.js';

export default class UserRepository {
  constructor(dao) {
    this.dao = dao;
  }

  /** Entidad completa (con password): solo para uso interno de los services */
  getById(id) {
    return this.dao.getById(id);
  }

  getByEmail(email) {
    return this.dao.getByEmail(email);
  }

  getByResetToken(tokenHash) {
    return this.dao.getByResetToken(tokenHash);
  }

  /** Version segura para responder al cliente */
  async getCurrent(id) {
    const user = await this.dao.getById(id);
    return user ? new CurrentUserDTO(user) : null;
  }

  async getAllPublic() {
    const users = await this.dao.getAll();
    return users.map((user) => new CurrentUserDTO(user));
  }

  create(data) {
    return this.dao.create(data);
  }

  update(id, data) {
    return this.dao.update(id, data);
  }

  setResetToken(id, tokenHash, expiresAt) {
    return this.dao.update(id, { resetPasswordToken: tokenHash, resetPasswordExpires: expiresAt });
  }

  updatePassword(id, hashedPassword) {
    return this.dao.update(id, { password: hashedPassword, resetPasswordToken: null, resetPasswordExpires: null });
  }
}
