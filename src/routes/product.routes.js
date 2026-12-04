import { Router } from "express";
import {
  protect,
  authorize,
  requireVerifiedBusiness,
} from "../middleware/auth.js";
import upload from "../middleware/upload.js";
import {
  listProducts,
  getProduct,
  myProducts,
  inventorySummary,
  createProduct,
  updateProduct,
  updateStockPrice,
  deleteProduct,
  getMyProduct,
} from "../controllers/product.controller.js";

const r = Router();
const seller = [protect, authorize("seller"), requireVerifiedBusiness]; // only verified sellers publish

r.get("/", listProducts);
r.get("/mine/list", ...seller, myProducts); // keep /mine/* above /:id
r.get("/mine/inventory", ...seller, inventorySummary);
r.post("/", ...seller, upload.array("images", 5), createProduct);
r.get("/mine/:id", ...seller, getMyProduct);
r.put("/:id", ...seller, upload.array("images", 5), updateProduct);
r.patch("/:id/inventory", ...seller, updateStockPrice);
r.delete("/:id", ...seller, deleteProduct);
r.get("/:id", getProduct);
export default r;
