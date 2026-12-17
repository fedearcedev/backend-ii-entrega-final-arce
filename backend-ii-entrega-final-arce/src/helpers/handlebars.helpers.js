const formatter = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
});

export default {
  eq: (a, b) => a === b,
  ne: (a, b) => a !== b,
  gt: (a, b) => Number(a) > Number(b),
  multiply: (a, b) => Number(a) * Number(b),
  formatPrice: (value) => formatter.format(Number(value) || 0),
  concat: (...args) => args.slice(0, -1).join(''),
  json: (context) => JSON.stringify(context),
  formatDate: (value) => (value ? new Date(value).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' }) : ''),
};
