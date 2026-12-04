import Category from "../models/Category.js";
import Product from "../models/Product.js";
import asyncHandler from "../utils/asyncHandler.js";

const slugify = (s) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-");

export const listCategories = asyncHandler(async (req, res) => {
  const filter = req.user?.role === "admin" ? {} : { isActive: true };
  res.json(await Category.find(filter).sort("name"));
});

export const createCategory = asyncHandler(async (req, res) => {
  const { name } = req.body;
  res.status(201).json(await Category.create({ name, slug: slugify(name) }));
});

export const updateCategory = asyncHandler(async (req, res) => {
  const cat = await Category.findById(req.params.id);
  if (!cat) return res.status(404).json({ message: "Category not found" });
  if (req.body.name) {
    cat.name = req.body.name;
    cat.slug = slugify(req.body.name);
  }
  if (typeof req.body.isActive === "boolean") cat.isActive = req.body.isActive;
  await cat.save();
  res.json(cat);
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const inUse = await Product.exists({ category: req.params.id });
  if (inUse)
    return res
      .status(400)
      .json({ message: "Category has products. Deactivate it instead." });
  await Category.findByIdAndDelete(req.params.id);
  res.json({ message: "Deleted" });
});
