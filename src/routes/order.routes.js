import { Router } from "express";
import {
  protect,
  authorize,
  requireVerifiedBusiness,
} from "../middleware/auth.js";
import {
  createOrder,
  myOrders,
  receivedOrders,
  updateOrderStatus,
  cancelOrder,
  getOrder,
} from "../controllers/order.controller.js";

const r = Router();
r.use(protect);
r.post("/", authorize("buyer"), createOrder);
r.get("/mine", authorize("buyer"), myOrders);
r.get(
  "/received",
  authorize("seller"),
  requireVerifiedBusiness,
  receivedOrders,
);
r.get("/:id", getOrder);
r.patch("/:id/cancel", authorize("buyer"), cancelOrder);
r.patch(
  "/:id/status",
  authorize("seller"),
  requireVerifiedBusiness,
  updateOrderStatus,
);
export default r;
