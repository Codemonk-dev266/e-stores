import { Router } from "express";
import {
  protect,
  authorize,
  requireVerifiedBusiness,
} from "../middleware/auth.js";
import upload from "../middleware/upload.js";
import {
  listBusinesses,
  getBusiness,
  getMyBusiness,
  updateMyBusiness,
  sellerDashboard,
} from "../controllers/business.controller.js";

const r = Router();
r.get("/", listBusinesses);
r.get("/me/profile", protect, authorize("seller"), getMyBusiness);
r.put(
  "/me/profile",
  protect,
  authorize("seller"),
  upload.single("logo"),
  updateMyBusiness,
);
r.get(
  "/me/dashboard",
  protect,
  authorize("seller"),
  requireVerifiedBusiness,
  sellerDashboard,
);
r.get("/:idOrShop", getBusiness);
export default r;
