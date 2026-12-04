import User from "../models/User.js";
import Business from "../models/Business.js";
import asyncHandler from "../utils/asyncHandler.js";
import generateToken from "../utils/generateToken.js";
import { generateShopNumber } from "../utils/shopNumber.js";

// Public registration. Role is whitelisted: admin can NEVER be created here.
export const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role, business } = req.body;
  const safeRole = role === "seller" ? "seller" : "buyer";

  if (
    safeRole === "seller" &&
    !(business?.name && business?.phone && business?.marketArea)
  )
    return res
      .status(400)
      .json({ message: "Business name, phone and market area are required" });

  const user = await User.create({
    name,
    email,
    phone,
    password,
    role: safeRole,
  });
  let biz = null;
  if (safeRole === "seller") {
    try {
      biz = await Business.create({
        owner: user._id,
        name: business.name,
        phone: business.phone,
        whatsapp: business.whatsapp || business.phone,
        description: business.description,
        shopNumber: await generateShopNumber(),
        location: {
          marketArea: business.marketArea,
          street: business.street,
          shopNumber: business.physicalShopNumber,
        },
      });
    } catch (e) {
      await user.deleteOne();
      throw e;
    }
  }
  res.status(201).json({
    token: generateToken(user._id),
    user: { id: user._id, name, email, role: user.role },
    business: biz,
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.matchPassword(password)))
    return res.status(401).json({ message: "Invalid email or password" });
  if (user.isSuspended)
    return res.status(403).json({ message: "Account suspended" });
  res.json({
    token: generateToken(user._id),
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
  });
});

export const me = asyncHandler(async (req, res) => {
  const business =
    req.user.role === "seller"
      ? await Business.findOne({ owner: req.user._id })
      : null;
  res.json({ user: req.user, business });
});
