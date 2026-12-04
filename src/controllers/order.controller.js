import Order from "../models/Order.js";
import Product from "../models/Product.js";
import asyncHandler from "../utils/asyncHandler.js";

const TRANSITIONS = {
  pending: ["accepted", "rejected"],
  accepted: ["ready"],
  ready: ["completed"],
};

// Buyer places an order (one seller per order)
export const createOrder = asyncHandler(async (req, res) => {
  const { items, note } = req.body; // [{ productId, quantity }]
  if (!items?.length) return res.status(400).json({ message: "No items" });

  const products = await Product.find({
    _id: { $in: items.map((i) => i.productId) },
    isActive: true,
    isHidden: false,
  }).populate("business", "status");
  if (products.length !== items.length)
    return res.status(400).json({ message: "Some products are unavailable" });

  const businessIds = new Set(products.map((p) => String(p.business._id)));
  if (businessIds.size > 1)
    return res
      .status(400)
      .json({ message: "An order can contain products from one shop only" });
  if (products[0].business.status !== "verified")
    return res.status(400).json({ message: "Shop is not active" });

  const lines = items.map((i) => {
    const p = products.find((x) => String(x._id) === i.productId);
    const quantity = Number(i.quantity);
    if (!Number.isInteger(quantity) || quantity < 1)
      throw new Error("Invalid quantity");
    if (quantity > p.stock)
      throw new Error(`Only ${p.stock} of "${p.name}" in stock`);
    return { product: p._id, name: p.name, unitPrice: p.price, quantity }; // price snapshot
  });

  const order = await Order.create({
    buyer: req.user._id,
    business: products[0].business._id,
    items: lines,
    total: lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0),
    note,
  });
  res.status(201).json(order);
});

export const myOrders = asyncHandler(async (req, res) =>
  res.json(
    await Order.find({ buyer: req.user._id })
      .populate("business", "name shopNumber phone whatsapp")
      .sort("-createdAt"),
  ),
);

export const receivedOrders = asyncHandler(async (req, res) =>
  res.json(
    await Order.find({ business: req.business._id })
      .populate("buyer", "name phone")
      .sort("-createdAt"),
  ),
);

// Seller updates status; stock is checked and deducted atomically on accept
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const order = await Order.findOne({
    _id: req.params.id,
    business: req.business._id,
  }); // own orders only
  if (!order) return res.status(404).json({ message: "Order not found" });
  if (!TRANSITIONS[order.status]?.includes(status))
    return res
      .status(400)
      .json({ message: `Cannot move from ${order.status} to ${status}` });

  if (status === "accepted") {
    const done = [];
    for (const it of order.items) {
      const ok = await Product.findOneAndUpdate(
        { _id: it.product, stock: { $gte: it.quantity } },
        { $inc: { stock: -it.quantity } },
      );
      if (!ok) {
        for (const d of done)
          await Product.updateOne(
            { _id: d.product },
            { $inc: { stock: d.quantity } },
          ); // rollback
        return res
          .status(409)
          .json({ message: `Insufficient stock for "${it.name}"` });
      }
      done.push(it);
    }
    order.stockDeducted = true;
  }
  order.status = status;
  await order.save();
  res.json(order);
});

// Buyer cancels while still pending
export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({
    _id: req.params.id,
    buyer: req.user._id,
  });
  if (!order) return res.status(404).json({ message: "Order not found" });
  if (order.status !== "pending")
    return res
      .status(400)
      .json({ message: "Only pending orders can be cancelled" });
  order.status = "cancelled";
  await order.save();
  res.json(order);
});



export const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate("business", "name shopNumber phone whatsapp location owner")
    .populate("buyer", "name phone");
  if (!order) return res.status(404).json({ message: "Order not found" });
  const isBuyer = String(order.buyer._id) === String(req.user._id);
  const isSeller = req.user.role === "seller" && String(order.business.owner) === String(req.user._id);
  if (!isBuyer && !isSeller && req.user.role !== "admin") return res.status(403).json({ message: "Forbidden" });
  res.json(order);
});
