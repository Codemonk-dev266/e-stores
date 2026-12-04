import { Router } from "express";
import { protect, authorize } from "../middleware/auth.js";
import * as a from "../controllers/admin.controller.js";

const r = Router();
r.use(protect, authorize("admin"));
r.get("/stats", a.stats);
r.get("/businesses", a.listBusinesses);               // ?status=pending for the verification queue
r.patch("/businesses/:id/verify", a.verifyBusiness);
r.patch("/businesses/:id/reject", a.rejectBusiness);  // body: { reason }
r.patch("/businesses/:id/suspend", a.suspendBusiness);
r.get("/users", a.listUsers);
r.patch("/users/:id/suspension", a.setUserSuspension); // body: { suspend: true|false }
r.get("/products", a.listProducts);
r.patch("/products/:id/moderate", a.moderateProduct);  // body: { hide: true|false }
r.get("/orders", a.listOrders);
export default r;