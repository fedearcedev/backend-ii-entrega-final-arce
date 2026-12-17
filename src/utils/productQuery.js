/**
 * Interpreta el query param "query" del listado de productos.
 * Formatos aceptados:
 *   ?query=Remeras                -> categoria "Remeras"
 *   ?query=category:Remeras       -> categoria "Remeras"
 *   ?query=available:true         -> productos disponibles (status true y stock > 0)
 *   ?query=available:false        -> productos no disponibles
 *   sin query                     -> sin filtro
 *
 * Devuelve un criterio neutral ({ type, value }) que despues cada DAO
 * traduce a su propia forma de filtrar (Mongo o memoria).
 */
export const parseProductQuery = (query) => {
  if (!query) return null;
  const raw = String(query).trim();
  if (!raw) return null;

  const availableKeys = ['available', 'disponible', 'status'];
  const categoryKeys = ['category', 'categoria'];
  const truthy = ['true', '1', 'si'];

  if (raw.includes(':')) {
    const [key, ...rest] = raw.split(':');
    const field = key.trim().toLowerCase();
    const value = rest.join(':').trim();

    if (categoryKeys.includes(field)) return { type: 'category', value };
    if (availableKeys.includes(field)) return { type: 'available', value: truthy.includes(value.toLowerCase()) };
    return null;
  }

  const lower = raw.toLowerCase();
  if (['disponible', 'disponibles', 'available', 'true'].includes(lower)) return { type: 'available', value: true };
  if (['no disponible', 'unavailable', 'false'].includes(lower)) return { type: 'available', value: false };

  return { type: 'category', value: raw };
};

/** asc / desc -> ordenamiento por precio. Cualquier otro valor: sin ordenamiento. */
export const parseSort = (sort) => (sort === 'asc' ? 1 : sort === 'desc' ? -1 : 0);

export const parsePagination = ({ limit, page } = {}) => {
  const parsedLimit = Number.parseInt(limit, 10);
  const parsedPage = Number.parseInt(page, 10);
  return {
    limit: Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 100) : 10,
    page: Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1,
  };
};
