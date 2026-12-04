import mongoose from "mongoose";

const businessSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    }, // one user = one business
    name: { type: String, required: true, trim: true },
    shopNumber: { type: String, required: true, unique: true, index: true }, // NW-MC-00001
    description: { type: String, default: "" },
    phone: { type: String, required: true },
    whatsapp: { type: String },
    logo: { url: String, publicId: String },
    location: {
      town: { type: String, default: "Nnewi" },
      marketArea: { type: String, required: true }, // e.g. Nkwo Nnewi, Nkwo Ukwu
      street: { type: String },
      shopNumber: { type: String }, // physical shop number
      coordinates: { lat: Number, lng: Number },
    },
    status: {
      type: String,
      enum: ["pending", "verified", "rejected", "suspended"],
      default: "pending",
      index: true,
    },
    rejectionReason: String,
  },
  { timestamps: true },
);

businessSchema.index({ name: "text", description: "text" });
export default mongoose.model("Business", businessSchema);
