import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";
import Category from "../models/Category.js";

const cats = [
  "Engine Parts",
  "Brake System",
  "Electrical Components",
  "Clutch and Transmission",
  "Suspension",
  "Wheels and Tyres",
  "Body Parts",
  "Fuel System",
  "Chains and Sprockets",
  "Accessories",
  "Other Parts",
];

await mongoose.connect(process.env.MONGO_URI);
for (const name of cats)
  await Category.updateOne(
    { name },
    { name, slug: name.toLowerCase().replace(/\s+/g, "-") },
    { upsert: true },
  );
if (!(await User.findOne({ role: "admin" })))
  await User.create({
    name: "Platform Admin",
    email: process.env.ADMIN_EMAIL,
    phone: "0000000000",
    password: process.env.ADMIN_PASSWORD,
    role: "admin",
  });
console.log("Seeded");
process.exit(0);
