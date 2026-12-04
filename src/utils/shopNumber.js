import Counter from "../models/Counter.js";

export async function generateShopNumber() {
  const c = await Counter.findOneAndUpdate(
    { _id: "shopNumber" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true },
  );
  return `NW-MC-${String(c.seq).padStart(5, "0")}`;
}
