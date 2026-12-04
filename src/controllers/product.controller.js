import Product from "../models/Product.js";
import Business from "../models/Business.js";
import Category from "../models/Category.js";
import asyncHandler from "../utils/asyncHandler.js";
import { uploadBuffer, deleteImage } from "../utils/cloudinaryUpload.js";
import { escapeRegex, paginate, SHOP_NO } from "../utils/helpers.js";

const populateCard = [
  {
    path: "business",
    select:
      "name shopNumber location.marketArea location.town phone whatsapp status",
  },
  { path: "category", select: "name slug" },
];

// PUBLIC marketplace search / filter / sort
export const listProducts = asyncHandler(async (req, res) => {
  const {
    q,
    brand,
    model,
    shop,
    category,
    minPrice,
    maxPrice,
    location,
    availability,
    sort,
  } = req.query;
  const { page, limit, skip } = paginate(req);

  // only products from verified shops are visible
  const bizFilter = { status: "verified" };
  if (location)
    bizFilter["location.marketArea"] = new RegExp(escapeRegex(location), "i");
  if (shop) bizFilter.shopNumber = shop.toUpperCase();
  const bizIds = await Business.find(bizFilter).distinct("_id");

  const filter = { business: { $in: bizIds }, isActive: true, isHidden: false };
  if (category) filter.category = category;
  if (brand) filter.brand = new RegExp(escapeRegex(brand), "i");
  if (model) filter.compatibility = new RegExp(escapeRegex(model), "i");
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }
  if (availability === "in_stock") filter.stock = { $gt: 0 };
  if (availability === "out_of_stock") filter.stock = 0;

  if (q) {
    // typing a shop number into the main search bar jumps to that shop's products
    if (SHOP_NO.test(q.trim())) {
      const biz = await Business.findOne({
        shopNumber: q.trim().toUpperCase(),
        status: "verified",
      });
      filter.business = biz ? biz._id : null;
    } else {
      const rx = new RegExp(escapeRegex(q), "i");
      filter.$or = [
        { name: rx },
        { brand: rx },
        { compatibility: rx },
        { description: rx },
      ];
    }
  }

  const sortMap = {
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    newest: { createdAt: -1 },
  };
  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate(populateCard)
      .sort(sortMap[sort] || sortMap.newest)
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

// PUBLIC product details + related products from OTHER sellers (price comparison)
export const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({
    _id: req.params.id,
    isActive: true,
    isHidden: false,
  }).populate([
    {
      path: "business",
      select: "name shopNumber description phone whatsapp logo location status",
    },
    { path: "category", select: "name slug" },
  ]);
  if (!product || product.business.status !== "verified")
    return res.status(404).json({ message: "Product not found" });

  const verifiedIds = await Business.find({
    status: "verified",
    _id: { $ne: product.business._id },
  }).distinct("_id");
  const firstWords = product.name.split(" ").slice(0, 2).join(" ");
  const related = await Product.find({
    business: { $in: verifiedIds },
    isActive: true,
    isHidden: false,
    $or: [
      { name: new RegExp(escapeRegex(firstWords), "i") },
      { category: product.category._id, brand: product.brand },
    ],
  })
    .populate(populateCard)
    .sort("price")
    .limit(8);

  const c = product.business.location?.coordinates;
  const mapUrl =
    c?.lat && c?.lng
      ? `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`
      : null;
  res.json({ product, related, mapUrl });
});

/* ---------------- SELLER (req.business set by requireVerifiedBusiness) ---------------- */

export const myProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate(req, 100);
  const filter = { business: req.business._id };
  if (req.query.q) filter.name = new RegExp(escapeRegex(req.query.q), "i");
  const [items, total] = await Promise.all([
    Product.find(filter)
      .populate("category", "name")
      .sort("-createdAt")
      .skip(skip)
      .limit(limit),
    Product.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

export const inventorySummary = asyncHandler(async (req, res) => {
  const b = req.business._id;
  const [total, active, outOfStock, lowStock] = await Promise.all([
    Product.countDocuments({ business: b }),
    Product.countDocuments({ business: b, isActive: true }),
    Product.countDocuments({ business: b, stock: 0 }),
    Product.find({ business: b, stock: { $gt: 0, $lte: 5 } })
      .select("name stock")
      .limit(20),
  ]);
  res.json({ total, active, outOfStock, lowStock });
});

export const createProduct = asyncHandler(async (req, res) => {
  console.log("BODY:", req.body);
  console.log("FILES:", req.files?.length);
  console.log("BUSINESS:", req.business);

  const { name, description, category, brand, price, stock, compatibility } =
    req.body;

  if (!req.business) {
    return res.status(400).json({
      message: "Seller business not found",
    });
  }

  if (!stock) {
    return res.status(400).json({
      message: "Stock quantity is required",
    });
  }

  if (!(await Category.exists({ _id: category, isActive: true }))) {
    return res.status(400).json({
      message: "Invalid category",
    });
  }

  console.log("STEP 1: Controller reached");
  console.log("STEP 2: Business:", req.business?._id);
  console.log("STEP 3: Files:", req.files?.length);

  const images = await Promise.all(
    (req.files || []).map((f) => uploadBuffer(f.buffer, "products")),
  );

  console.log("STEP 4: Image upload completed");

  const compat = Array.isArray(compatibility)
    ? compatibility
    : (compatibility || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  const product = await Product.create({
    business: req.business._id,
    name,
    description,
    category,
    brand,
    price: Number(price),
    stock: Number(stock),
    compatibility: compat,
    images,
  });

  res.status(201).json(product);
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({
    _id: req.params.id,
    business: req.business._id,
  }); // own only
  if (!product) return res.status(404).json({ message: "Product not found" });

  const fields = ["name", "description", "category", "brand", "isActive"];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) product[f] = req.body[f];
  });
  if (req.body.price !== undefined) product.price = Number(req.body.price);
  if (req.body.stock !== undefined) product.stock = Number(req.body.stock);
  if (req.body.compatibility !== undefined)
    product.compatibility = Array.isArray(req.body.compatibility)
      ? req.body.compatibility
      : req.body.compatibility
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

  // remove selected images, add new ones (max 5 total)
  const remove = [].concat(req.body.removeImages || []);
  for (const id of remove) await deleteImage(id);
  product.images = product.images.filter((i) => !remove.includes(i.publicId));
  const added = await Promise.all(
    (req.files || []).map((f) => uploadBuffer(f.buffer, "products")),
  );
  product.images = [...product.images, ...added].slice(0, 5);

  await product.save();
  res.json(product);
});

export const updateStockPrice = asyncHandler(async (req, res) => {
  const update = {};
  if (req.body.stock !== undefined) update.stock = Number(req.body.stock);
  if (req.body.price !== undefined) update.price = Number(req.body.price);
  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, business: req.business._id },
    update,
    { new: true, runValidators: true },
  );
  if (!product) return res.status(404).json({ message: "Product not found" });
  res.json(product);
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOneAndDelete({
    _id: req.params.id,
    business: req.business._id,
  });
  if (!product) return res.status(404).json({ message: "Product not found" });
  await Promise.all(product.images.map((i) => deleteImage(i.publicId)));
  res.json({ message: "Deleted" }); // existing orders keep their own price/name snapshot
});

export const getMyProduct = asyncHandler(async (req, res) => {
  const p = await Product.findOne({
    _id: req.params.id,
    business: req.business._id,
  }).populate("category", "name");
  if (!p) return res.status(404).json({ message: "Product not found" });
  res.json(p);
});
