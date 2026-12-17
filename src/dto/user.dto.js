/**
 * DTO de salida para /api/sessions/current y para cualquier respuesta que
 * incluya al usuario. Nunca expone password, tokens de recuperacion ni
 * metadatos internos de la base.
 */
export class CurrentUserDTO {
  constructor(user) {
    this.id = String(user._id);
    this.first_name = user.first_name;
    this.last_name = user.last_name;
    this.full_name = `${user.first_name} ${user.last_name}`.trim();
    this.email = user.email;
    this.age = user.age ?? null;
    this.role = user.role;
    this.cart = user.cart ? String(user.cart._id ?? user.cart) : null;
  }
}

/** DTO de entrada para el registro: solo toma los campos permitidos (el rol NO se acepta del cliente) */
export class RegisterUserDTO {
  constructor({ first_name, last_name, email, age, password } = {}) {
    this.first_name = typeof first_name === 'string' ? first_name.trim() : first_name;
    this.last_name = typeof last_name === 'string' ? last_name.trim() : last_name;
    this.email = typeof email === 'string' ? email.toLowerCase().trim() : email;
    this.age = age === undefined || age === '' || age === null ? undefined : Number(age);
    this.password = password;
  }
}
