export const escapeRegex = (s = "") => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const paginate = (req, max = 50) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit) || 12, max);
  return { page, limit, skip: (page - 1) * limit };
};
export const SHOP_NO = /^NW-MC-\d{5}$/i;
