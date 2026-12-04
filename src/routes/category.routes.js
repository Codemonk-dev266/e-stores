import { Router } from "express";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { protect, authorize } from "../middleware/auth.js";
import {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/category.controller.js";

// optional auth so admins also see inactive categories
const optionalAuth = async (req, res, next) => {
  try {
    const t = req.headers.authorization?.split(" ")[1];
    if (t)
      req.user = await User.findById(jwt.verify(t, process.env.JWT_SECRET).id);
  } catch {
    /* ignore */
  }
  next();
};

const r = Router();
r.get("/", optionalAuth, listCategories);
r.post("/", protect, authorize("admin"), createCategory);
r.patch("/:id", protect, authorize("admin"), updateCategory);
r.delete("/:id", protect, authorize("admin"), deleteCategory);
export default r;
