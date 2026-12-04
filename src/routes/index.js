import { Router } from "express";
import auth from "./auth.routes.js";
import users from "./user.routes.js";
import businesses from "./business.routes.js";
import products from "./product.routes.js";
import categories from "./category.routes.js";
import orders from "./order.routes.js";
import admin from "./admin.routes.js";

const r = Router();
r.use("/auth", auth);
r.use("/users", users);
r.use("/businesses", businesses);
r.use("/products", products);
r.use("/categories", categories);
r.use("/orders", orders);
r.use("/admin", admin);
export default r;
