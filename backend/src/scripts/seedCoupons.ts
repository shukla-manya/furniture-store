import "dotenv/config";
import mongoose from "mongoose";
import { Coupon } from "../models/Coupon.js";

const coupons = [
  { code: "WELCOME10", type: "percent", value: 10, minOrder: 10000 },
  { code: "FLAT500", type: "fixed", value: 50000, minOrder: 2500000 },
  { code: "SAVE20", type: "percent", value: 20, minOrder: 50000, maxUses: 100 },
];

async function seed() {
  const uri = process.env.MONGODB_URI ?? "mongodb://localhost:27017/furniture-store";
  await mongoose.connect(uri);
  for (const c of coupons) {
    await Coupon.findOneAndUpdate(
      { code: c.code },
      { $set: { ...c, usedCount: 0 } },
      { upsert: true }
    );
  }
  console.log(`Seeded ${coupons.length} coupons`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
