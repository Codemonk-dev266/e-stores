import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    business: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    brand: { type: String, trim: true, index: true },
    compatibility: [{ type: String, trim: true }], // e.g. "Bajaj Boxer 150", "TVS Apache"
    price: { type: Number, required: true, min: 0, index: true },
    stock: { type: Number, required: true, min: 0 },
    images: [{ url: String, publicId: String }],
    isActive: { type: Boolean, default: true },
    isHidden: { type: Boolean, default: false }, // admin moderation
  },
  { timestamps: true },
);

productSchema.index({ name: "text", brand: "text", compatibility: "text" });
export default mongoose.model("Product", productSchema);
