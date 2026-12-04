import Business from "../models/Business.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import asyncHandler from "../utils/asyncHandler.js";
import { uploadBuffer, deleteImage } from "../utils/cloudinaryUpload.js";
import { escapeRegex, paginate, SHOP_NO } from "../utils/helpers.js";

// PUBLIC directory
export const listBusinesses = asyncHandler(async (req, res) => {
  const { q, marketArea } = req.query;
  const { page, limit, skip } = paginate(req);
  const filter = { status: "verified" };
  if (marketArea) filter["location.marketArea"] = new RegExp(escapeRegex(marketArea), "i");
  if (q) {
    filter.$or = SHOP_NO.test(q.trim())
      ? [{ shopNumber: q.trim().toUpperCase() }]
      : [{ name: new RegExp(escapeRegex(q), "i") }, { shopNumber: new RegExp(escapeRegex(q), "i") }];
  }
  const [items, total] = await Promise.all([
    Business.find(filter).select("-owner").sort("name").skip(skip).limit(limit),
    Business.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

// PUBLIC virtual shop page: accepts a Mongo id OR a shop number like NW-MC-00001
export const getBusiness = asyncHandler(async (req, res) => {
  const key = req.params.idOrShop;
  const biz = await (SHOP_NO.test(key)
    ? Business.findOne({ shopNumber: key.toUpperCase() })
    : Business.findById(key)).select("-owner");
  if (!biz || biz.status !== "verified") return res.status(404).json({ message: "Shop not found" });

  const pf = { business: biz._id, isActive: true, isHidden: false };
  if (req.query.category) pf.category = req.query.category;
  const products = await Product.find(pf).populate("category", "name").sort("-createdAt").limit(60);
  const categories = await Product.find({ business: biz._id, isActive: true, isHidden: false }).distinct("category");

  const c = biz.location?.coordinates;
  const mapUrl = c?.lat && c?.lng ? `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}` : null;
  res.json({ business: biz, products, categoryIds: categories, mapUrl });
});

/* ---------------- SELLER ---------------- */

// works even while pending, so a seller can finish their profile
export const getMyBusiness = asyncHandler(async (req, res) => {
  const biz = await Business.findOne({ owner: req.user._id });
  if (!biz) return res.status(404).json({ message: "No business found" });
  res.json(biz);
});

export const updateMyBusiness = asyncHandler(async (req, res) => {
  const biz = await Business.findOne({ owner: req.user._id });
  if (!biz) return res.status(404).json({ message: "No business found" });
  if (biz.status === "suspended") return res.status(403).json({ message: "Business suspended" });

  ["name", "description", "phone", "whatsapp"].forEach((f) => { if (req.body[f] !== undefined) biz[f] = req.body[f]; });
  const l = req.body.location || {};
  if (l.marketArea !== undefined) biz.location.marketArea = l.marketArea;
  if (l.street !== undefined) biz.location.street = l.street;
  if (l.shopNumber !== undefined) biz.location.shopNumber = l.shopNumber;
  if (l.coordinates) biz.location.coordinates = { lat: Number(l.coordinates.lat), lng: Number(l.coordinates.lng) };
  // shopNumber, status and owner can never be changed from here

  if (req.file) {
    await deleteImage(biz.logo?.publicId);
    biz.logo = await uploadBuffer(req.file.buffer, "logos");
  }
  await biz.save();
  res.json(biz);
});

export const sellerDashboard = asyncHandler(async (req, res) => {
  const b = req.business._id;
  const [totalProducts, activeProducts, outOfStock, ordersReceived, pending, completed, recentOrders, activity] =
    await Promise.all([
      Product.countDocuments({ business: b }),
      Product.countDocuments({ business: b, isActive: true }),
      Product.countDocuments({ business: b, stock: 0 }),
      Order.countDocuments({ business: b }),
      Order.countDocuments({ business: b, status: "pending" }),
      Order.countDocuments({ business: b, status: "completed" }),
      Order.find({ business: b }).populate("buyer", "name").sort("-createdAt").limit(5),
      Order.aggregate([
        { $match: { business: b, createdAt: { $gte: new Date(Date.now() - 30 * 864e5) } } },
        { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, orders: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
    ]);
  res.json({
    shopNumber: req.business.shopNumber,
    totalProducts, activeProducts, outOfStock, ordersReceived, pending, completed, recentOrders, activity,
  });
});