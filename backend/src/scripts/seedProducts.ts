import "dotenv/config";
import mongoose from "mongoose";
import { Product } from "../models/Product.js";

// Use Picsum Photos for reliable placeholder images (Unsplash URLs often 404)
const img = (seed: string, w = 800, h = 600) =>
  `https://picsum.photos/seed/${seed}/${w}/${h}`;

const products = [
  { name: "Nordic Sofa", slug: "nordic-sofa", description: "Comfortable 3-seater", price: 44999, category: "Sofas", rating: 4.5, ratingCount: 120, stock: 15, images: [img("nordic-sofa-1"), img("nordic-sofa-2", 600, 400), img("nordic-sofa-3", 800, 600)] },
  { name: "Oak Dining Table", slug: "oak-dining-table", description: "Solid oak, 6-seater", price: 32999, category: "Tables", rating: 4.8, ratingCount: 85, stock: 8, images: [img("oak-table-1"), img("oak-table-2", 600, 400), img("oak-table-3", 800, 600)] },
  { name: "Minimal Bookshelf", slug: "minimal-bookshelf", description: "5-tier storage", price: 18999, category: "Storage", rating: 4.2, ratingCount: 200, stock: 25, images: [img("bookshelf-1"), img("bookshelf-2", 600, 400), img("bookshelf-3", 800, 600)] },
  { name: "Comfort Armchair", slug: "comfort-armchair", description: "Fabric armchair", price: 24999, category: "Chairs", rating: 4.6, ratingCount: 95, stock: 12, images: [img("armchair-1"), img("armchair-2", 600, 400), img("armchair-3", 800, 600)] },
  { name: "Platform Bed King", slug: "platform-bed-king", description: "King size platform", price: 54999, category: "Beds", rating: 4.7, ratingCount: 60, stock: 5, images: [img("bed-king-1"), img("bed-king-2", 600, 400), img("bed-king-3", 800, 600)] },
  { name: "L-Shape Sectional", slug: "l-shape-sectional", description: "Large L-shaped sofa", price: 79999, category: "Sofas", rating: 4.4, ratingCount: 45, stock: 3, images: [img("sectional-1"), img("sectional-2", 600, 400), img("sectional-3", 800, 600)] },
  { name: "Coffee Table Oak", slug: "coffee-table-oak", description: "Rectangular coffee table", price: 12999, category: "Tables", rating: 4.5, ratingCount: 110, stock: 20, images: [img("coffee-table-1"), img("coffee-table-2", 600, 400), img("coffee-table-3", 800, 600)] },
  { name: "Dining Chair Set", slug: "dining-chair-set", description: "Set of 4 chairs", price: 19999, category: "Chairs", rating: 4.3, ratingCount: 78, stock: 0, images: [img("dining-chair-1"), img("dining-chair-2", 600, 400), img("dining-chair-3", 800, 600)] },
  { name: "Wardrobe 2 Door", slug: "wardrobe-2-door", description: "Spacious 2-door", price: 39999, category: "Storage", rating: 4.6, ratingCount: 52, stock: 7, images: [img("wardrobe-1"), img("wardrobe-2", 600, 400), img("wardrobe-3", 800, 600)] },
  { name: "Single Bed", slug: "single-bed", description: "Single with headboard", price: 17999, category: "Beds", rating: 4.1, ratingCount: 90, stock: 10, images: [img("single-bed-1"), img("single-bed-2", 600, 400), img("single-bed-3", 800, 600)] },
  { name: "Slim Console", slug: "slim-console", description: "Entryway console", price: 8999, category: "Storage", rating: 4.4, ratingCount: 65, stock: 18, images: [img("console-1"), img("console-2", 600, 400), img("console-3", 800, 600)] },
  { name: "Bar Stool", slug: "bar-stool", description: "Adjustable bar stool", price: 6999, category: "Chairs", rating: 4.0, ratingCount: 140, stock: 30, images: [img("barstool-1"), img("barstool-2", 600, 400), img("barstool-3", 800, 600)] },
];

async function seed() {
  const uri = process.env.MONGODB_URI ?? "mongodb://localhost:27017/furniture-store";
  await mongoose.connect(uri);
  await Product.deleteMany({});
  await Product.insertMany(products);
  console.log(`Seeded ${products.length} products`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
