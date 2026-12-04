import { Router } from "express";
import { protect, authorize } from "../middleware/auth.js";
import {
  updateProfile,
  toggleSavedProduct,
  toggleSavedShop,
  getSaved,
  buyerDashboard,
} from "../controllers/user.controller.js";

const r = Router();
r.use(protect);
r.put("/profile", updateProfile);
r.get("/dashboard", authorize("buyer"), buyerDashboard);
r.get("/saved", authorize("buyer"), getSaved);
r.post("/saved/products/:id", authorize("buyer"), toggleSavedProduct);
r.post("/saved/shops/:id", authorize("buyer"), toggleSavedShop);
export default r;
