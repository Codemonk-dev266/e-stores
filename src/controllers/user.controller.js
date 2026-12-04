import User from "../models/User.js";
import Order from "../models/Order.js";
import asyncHandler from "../utils/asyncHandler.js";

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("+password");
  if (req.body.name) user.name = req.body.name;
  if (req.body.phone) user.phone = req.body.phone;
  if (req.body.newPassword) {
    if (!(await user.matchPassword(req.body.currentPassword || "")))
      return res.status(400).json({ message: "Current password is incorrect" });
    user.password = req.body.newPassword;
  }
  await user.save();
  res.json({ id: user._id, name: user.name, email: user.email, phone: user.phone, role: user.role });
});

const toggle = (field) => asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const id = req.params.id;
  const has = user[field].some((x) => String(x) === id);
  user[field] = has ? user[field].filter((x) => String(x) !== id) : [...user[field], id];
  await user.save();
  res.json({ saved: !has });
});
export const toggleSavedProduct = toggle("savedProducts");
export const toggleSavedShop = toggle("savedShops");

export const getSaved = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate({ path: "savedProducts", populate: { path: "business", select: "name shopNumber location.marketArea" } })
    .populate("savedShops", "name shopNumber location logo status");
  res.json({ products: user.savedProducts, shops: user.savedShops });
});

export const buyerDashboard = asyncHandler(async (req, res) => {
  const id = req.user._id;
  const [total, pending, completed, recent] = await Promise.all([
    Order.countDocuments({ buyer: id }),
    Order.countDocuments({ buyer: id, status: { $in: ["pending", "accepted", "ready"] } }),
    Order.countDocuments({ buyer: id, status: "completed" }),
    Order.find({ buyer: id }).populate("business", "name shopNumber").sort("-createdAt").limit(5),
  ]);
  res.json({
    totalOrders: total, pendingOrders: pending, completedOrders: completed,
    savedProducts: req.user.savedProducts.length, savedShops: req.user.savedShops.length,
    recentOrders: recent, // "recently viewed" is kept in the browser (localStorage) on the frontend
  });
});