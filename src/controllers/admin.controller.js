import User from "../models/User.js";
import Business from "../models/Business.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import asyncHandler from "../utils/asyncHandler.js";
import { escapeRegex, paginate } from "../utils/helpers.js";

export const stats = asyncHandler(async (req, res) => {
  const [
    users,
    businesses,
    verified,
    pending,
    products,
    orders,
    recentBusinesses,
    recentOrders,
  ] = await Promise.all([
    User.countDocuments(),
    Business.countDocuments(),
    Business.countDocuments({ status: "verified" }),
    Business.countDocuments({ status: "pending" }),
    Product.countDocuments(),
    Order.countDocuments(),
    Business.find()
      .sort("-createdAt")
      .limit(5)
      .select("name shopNumber status createdAt"),
    Order.find()
      .sort("-createdAt")
      .limit(5)
      .populate("business", "name shopNumber")
      .populate("buyer", "name"),
  ]);
  const ordersByStatus = await Order.aggregate([
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);
  res.json({
    users,
    businesses,
    verified,
    pending,
    products,
    orders,
    ordersByStatus,
    recentBusinesses,
    recentOrders,
  });
});

export const listBusinesses = asyncHandler(async (req, res) => {
  const { status, q } = req.query;
  const { page, limit, skip } = paginate(req, 100);
  const filter = {};
  if (status) filter.status = status;
  if (q)
    filter.$or = [
      { name: new RegExp(escapeRegex(q), "i") },
      { shopNumber: new RegExp(escapeRegex(q), "i") },
    ];
  const [items, total] = await Promise.all([
    Business.find(filter)
      .populate("owner", "name email phone isSuspended")
      .sort("-createdAt")
      .skip(skip)
      .limit(limit),
    Business.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

const setStatus = (status) =>
  asyncHandler(async (req, res) => {
    const update = {
      status,
      rejectionReason:
        status === "rejected" ? req.body.reason || "Not specified" : undefined,
    };
    const biz = await Business.findByIdAndUpdate(req.params.id, update, {
      new: true,
    });
    if (!biz) return res.status(404).json({ message: "Business not found" });
    res.json(biz);
  });
export const verifyBusiness = setStatus("verified"); // Approve (also used to reinstate)
export const rejectBusiness = setStatus("rejected"); // Reject
export const suspendBusiness = setStatus("suspended");

export const listUsers = asyncHandler(async (req, res) => {
  const { role, q } = req.query;
  const { page, limit, skip } = paginate(req, 100);
  const filter = {};
  if (role) filter.role = role;
  if (q)
    filter.$or = [
      { name: new RegExp(escapeRegex(q), "i") },
      { email: new RegExp(escapeRegex(q), "i") },
    ];
  const [items, total] = await Promise.all([
    User.find(filter)
      .select("-savedProducts -savedShops")
      .sort("-createdAt")
      .skip(skip)
      .limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

export const setUserSuspension = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  if (user.role === "admin")
    return res.status(400).json({ message: "Admins cannot be suspended here" });
  user.isSuspended = Boolean(req.body.suspend);
  await user.save();
  res.json({ id: user._id, isSuspended: user.isSuspended });
});

export const listProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate(req, 100);
  const filter = req.query.q
    ? { name: new RegExp(escapeRegex(req.query.q), "i") }
    : {};
  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate("business", "name shopNumber")
      .populate("category", "name")
      .sort("-createdAt")
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

export const moderateProduct = asyncHandler(async (req, res) => {
  const p = await Product.findByIdAndUpdate(
    req.params.id,
    { isHidden: Boolean(req.body.hide) },
    { new: true },
  );
  if (!p) return res.status(404).json({ message: "Product not found" });
  res.json(p);
});

export const listOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate(req, 100);
  const filter = req.query.status ? { status: req.query.status } : {};
  const [items, total] = await Promise.all([
    Order.find(filter)
      .populate("business", "name shopNumber")
      .populate("buyer", "name phone")
      .sort("-createdAt")
      .skip(skip)
      .limit(limit),
    Order.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});
