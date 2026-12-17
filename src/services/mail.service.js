import nodemailer from 'nodemailer';
import config from '../config/config.js';
import { resetPasswordTemplate, purchaseTemplate } from '../utils/mailTemplates.js';

/**
 * Servicio de mailing con nodemailer.
 * - Con MAIL_USER y MAIL_PASS configurados envia por SMTP (Gmail con contrasena de aplicacion).
 * - Sin credenciales (desarrollo / tests) no envia nada: arma el mail y lo
 *   muestra por consola, asi el flujo se puede probar igual.
 */
class MailService {
  constructor() {
    this.enabled = Boolean(config.mail.user && config.mail.pass);
    this.transport = this.enabled
      ? nodemailer.createTransport({ service: config.mail.service, auth: { user: config.mail.user, pass: config.mail.pass } })
      : nodemailer.createTransport({ jsonTransport: true });
    this.outbox = []; // ultimos mails generados (util para tests y debugging)
  }

  async send({ to, subject, html, debugInfo }) {
    const info = await this.transport.sendMail({ from: config.mail.from, to, subject, html });

    this.outbox.push({ to, subject, html, date: new Date() });
    if (this.outbox.length > 20) this.outbox.shift();

    if (!this.enabled && config.env !== 'test') {
      console.log(`[mail] (sin SMTP configurado) Para: ${to} | Asunto: ${subject}${debugInfo ? ` | ${debugInfo}` : ''}`);
    }
    return info;
  }

  sendResetPassword({ to, name, link }) {
    const minutes = config.resetPassword.expiresMinutes;
    return this.send({
      to,
      subject: 'Restablece tu contrasena',
      html: resetPasswordTemplate({ name, link, minutes }),
      debugInfo: `Link: ${link}`,
    });
  }

  sendPurchaseConfirmation({ to, name, ticket, notProcessed = [] }) {
    return this.send({
      to,
      subject: `Compra confirmada - Ticket ${ticket.code}`,
      html: purchaseTemplate({ name, ticket, notProcessed }),
    });
  }
}

export default new MailService();
