import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    business: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Business",
      required: true,
      index: true,
    }, // one seller per order
    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        name: String,
        unitPrice: { type: Number, required: true }, // price snapshot, never changes
        quantity: { type: Number, required: true, min: 1 },
      },
    ],
    total: { type: Number, required: true },
    status: {
      type: String,
      enum: [
        "pending",
        "accepted",
        "rejected",
        "ready",
        "completed",
        "cancelled",
      ],
      default: "pending",
      index: true,
    },
    note: String,
    stockDeducted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export default mongoose.model("Order", orderSchema);
