const formatter = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', minimumFractionDigits: 2 });
const money = (value) => formatter.format(Number(value) || 0);

const escape = (text = '') =>
  String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const layout = (title, content) => `
<!DOCTYPE html>
<html lang="es">
<body style="margin:0;padding:24px;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b">
  <table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden">
    <tr><td style="background:#18181b;color:#ffffff;padding:18px 24px;font-size:18px;font-weight:bold">Almacen /node</td></tr>
    <tr><td style="padding:28px 24px">
      <h1 style="font-size:20px;margin:0 0 16px">${escape(title)}</h1>
      ${content}
    </td></tr>
    <tr><td style="padding:16px 24px;font-size:12px;color:#71717a;border-top:1px solid #e4e4e7">
      Este es un mensaje automatico, por favor no lo respondas.
    </td></tr>
  </table>
</body>
</html>`;

export const resetPasswordTemplate = ({ name, link, minutes }) =>
  layout(
    'Restablecer tu contrasena',
    `
    <p>Hola ${escape(name)},</p>
    <p>Recibimos un pedido para restablecer la contrasena de tu cuenta. Hace click en el boton para elegir una nueva:</p>
    <p style="text-align:center;margin:28px 0">
      <a href="${link}" style="background:#f97316;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:bold;display:inline-block">
        Restablecer contrasena
      </a>
    </p>
    <p style="font-size:14px;color:#52525b">El enlace vence en <strong>${minutes} minutos</strong>. Si no pediste el cambio, ignora este correo: tu contrasena actual sigue siendo valida.</p>
  `
  );

export const purchaseTemplate = ({ name, ticket, notProcessed }) =>
  layout(
    'Gracias por tu compra',
    `
    <p>Hola ${escape(name)}, tu compra se registro correctamente.</p>
    <p><strong>Ticket:</strong> ${escape(ticket.code)}<br>
       <strong>Fecha:</strong> ${new Date(ticket.purchase_datetime).toLocaleString('es-AR')}</p>
    <table width="100%" style="border-collapse:collapse;font-size:14px">
      <tr style="background:#f4f4f5"><th align="left" style="padding:8px">Producto</th><th style="padding:8px">Cant.</th><th align="right" style="padding:8px">Subtotal</th></tr>
      ${ticket.products
        .map(
          (p) =>
            `<tr><td style="padding:8px;border-bottom:1px solid #e4e4e7">${escape(p.title)}</td><td align="center" style="padding:8px;border-bottom:1px solid #e4e4e7">${p.quantity}</td><td align="right" style="padding:8px;border-bottom:1px solid #e4e4e7">${money(p.subtotal)}</td></tr>`
        )
        .join('')}
    </table>
    <p style="text-align:right;font-size:18px"><strong>Total: ${money(ticket.amount)}</strong></p>
    ${
      notProcessed.length
        ? `<p style="font-size:14px;color:#b45309">Algunos productos no tenian stock suficiente y quedaron en tu carrito (${notProcessed.length}).</p>`
        : ''
    }
  `
  );
