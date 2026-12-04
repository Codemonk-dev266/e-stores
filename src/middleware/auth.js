import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Business from "../models/Business.js";
import asyncHandler from "../utils/asyncHandler.js";

export const protect = asyncHandler(async (req, res, next) => {
  const token =
    req.headers.authorization?.startsWith("Bearer ") &&
    req.headers.authorization.split(" ")[1];
  if (!token) return res.status(401).json({ message: "Not authenticated" });
  const { id } = jwt.verify(token, process.env.JWT_SECRET);
  const user = await User.findById(id);
  if (!user) return res.status(401).json({ message: "User no longer exists" });
  if (user.isSuspended)
    return res.status(403).json({ message: "Account suspended" });
  req.user = user;
  next();
});

export const authorize =
  (...roles) =>
  (req, res, next) =>
    roles.includes(req.user.role)
      ? next()
      : res.status(403).json({ message: "Forbidden" });

// attaches req.business; blocks sellers whose business isn't verified
export const requireVerifiedBusiness = asyncHandler(async (req, res, next) => {
  const business = await Business.findOne({ owner: req.user._id });
  if (!business) return res.status(404).json({ message: "No business found" });
  if (business.status !== "verified")
    return res.status(403).json({ message: "Business not verified yet" });
  req.business = business;
  next();
});
