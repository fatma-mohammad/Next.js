import path from "path";
import dotenv from "dotenv";
dotenv.config({ path: path.resolve(__dirname, "../.env") });

import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const MONGO_URI =
  process.env.MONGO_URI || "mongodb://localhost:27017/ecommerce";

const userSchema = new mongoose.Schema(
  {
    name: String,
    email: { type: String, unique: true },
    password: String,
    role: { type: String, default: "customer" },
    isActive: { type: Boolean, default: true },
    isEmailVerified: { type: Boolean, default: true },
    walletBalance: { type: Number, default: 0 },
    wishlist: [],
    addresses: [],
    savedCards: [],
    refreshTokens: [],
    sellerProfile: {
      storeName: String,
      isApproved: Boolean,
      totalEarnings: Number,
      pendingPayout: Number,
    },
  },
  { timestamps: true },
);

const categorySchema = new mongoose.Schema(
  {
    name: String,
    slug: String,
    description: String,
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

const productSchema = new mongoose.Schema(
  {
    name: String,
    slug: String,
    description: String,
    price: Number,
    comparePrice: Number,
    images: [String],
    category: mongoose.Schema.Types.ObjectId,
    seller: mongoose.Schema.Types.ObjectId,
    stock: Number,
    sku: String,
    tags: [String],
    ratings: { average: Number, count: Number },
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const User = mongoose.model("User", userSchema);
const Category = mongoose.model("Category", categorySchema);
const Product = mongoose.model("Product", productSchema);

function makeSlug(name: string) {
  return name
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\w-]/g, "");
}


const IMG = (id: number) => `https://picsum.photos/id/${id}/600/600`;

async function seed() {
  console.log("Connecting...");
  await mongoose.connect(MONGO_URI);
  console.log("Connected");

  await User.deleteMany({});
  await Category.deleteMany({});
  await Product.deleteMany({});

  const hashedPass = await bcrypt.hash("password123", 12);

  const [, seller] = await User.insertMany([
    {
      name: "Admin User",
      email: "admin@shophub.com",
      password: hashedPass,
      role: "admin",
      isEmailVerified: true,
    },
    {
      name: "Test Seller",
      email: "seller@shophub.com",
      password: hashedPass,
      role: "seller",
      isEmailVerified: true,
      sellerProfile: {
        storeName: "Best Store",
        isApproved: true,
        totalEarnings: 0,
        pendingPayout: 0,
      },
    },
    {
      name: "Test Customer",
      email: "customer@shophub.com",
      password: hashedPass,
      role: "customer",
      isEmailVerified: true,
      walletBalance: 50,
    },
  ]);

  const catDocs = await Category.insertMany([
    {
      name: "Electronics",
      slug: "electronics",
      description: "Phones, laptops & gadgets",
    },
    { name: "Fashion", slug: "fashion", description: "Clothes & shoes" },
    {
      name: "Home & Living",
      slug: "home-living",
      description: "Furniture & kitchen",
    },
    { name: "Sports", slug: "sports", description: "Fitness & outdoor" },
    { name: "Beauty", slug: "beauty", description: "Skincare & makeup" },
    { name: "Books", slug: "books", description: "Fiction & education" },
  ]);

  const cats: Record<string, mongoose.Types.ObjectId> = {};
  catDocs.forEach((c: any) => {
    cats[c.slug] = c._id;
  });


aawait Product.insertMany([
  {
    name: "Apple iPhone 15 Pro",
    slug: makeSlug("apple-iphone-15-pro"),
    description:
      "A17 Pro chip, titanium design, 48MP main camera, USB-C, Action Button.",
    price: 999,
    comparePrice: 1099,
    images: [
      "https://images.unsplash.com/photo-1695048133142-1a20484d2569?q=80&w=1200&auto=format&fit=crop",
    ],
    category: cats["electronics"],
    seller: seller._id,
    stock: 30,
    sku: "APPL-IP15P",
    tags: ["iphone", "apple", "smartphone"],
    ratings: { average: 4.8, count: 245 },
    isFeatured: true,
  },

  {
    name: "Samsung Galaxy S24 Ultra",
    slug: makeSlug("samsung-galaxy-s24-ultra"),
    description:
      "200MP camera with AI photo editing, built-in S Pen, Snapdragon 8 Gen 3.",
    price: 1299,
    comparePrice: 1399,
    images: [
      "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?q=80&w=1200&auto=format&fit=crop",
    ],
    category: cats["electronics"],
    seller: seller._id,
    stock: 20,
    sku: "SMSNG-S24U",
    tags: ["samsung", "android", "smartphone"],
    ratings: { average: 4.7, count: 189 },
    isFeatured: true,
  },

  {
    name: 'Apple MacBook Pro 14"',
    slug: makeSlug("apple-macbook-pro-14"),
    description:
      "M3 Pro chip, 18GB RAM, 512GB SSD, Liquid Retina XDR display, 18h battery.",
    price: 1999,
    comparePrice: 2199,
    images: [
      "https://images.unsplash.com/photo-1517336714739-489689fd1ca8?q=80&w=1200&auto=format&fit=crop",
    ],
    category: cats["electronics"],
    seller: seller._id,
    stock: 15,
    sku: "APPL-MBP14",
    tags: ["macbook", "apple", "laptop"],
    ratings: { average: 4.9, count: 132 },
    isFeatured: true,
  },

  {
    name: "Sony WH-1000XM5 Headphones",
    slug: makeSlug("sony-wh-1000xm5"),
    description:
      "Industry-leading noise cancellation, 30-hour battery, multipoint connection.",
    price: 279,
    comparePrice: 349,
    images: [
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=1200&auto=format&fit=crop",
    ],
    category: cats["electronics"],
    seller: seller._id,
    stock: 45,
    sku: "SONY-WH5",
    tags: ["sony", "headphones", "audio"],
    ratings: { average: 4.7, count: 421 },
    isFeatured: false,
  },

  {
    name: "Apple Watch Series 9",
    slug: makeSlug("apple-watch-series-9"),
    description:
      "S9 chip, double tap gesture, Always-On Retina display, ECG, blood oxygen.",
    price: 399,
    comparePrice: 429,
    images: [
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=1200&auto=format&fit=crop",
    ],
    category: cats["electronics"],
    seller: seller._id,
    stock: 35,
    sku: "APPL-WS9",
    tags: ["apple", "watch", "smartwatch"],
    ratings: { average: 4.8, count: 312 },
    isFeatured: true,
  },
]);

  console.log("\n✅ Database seeded!\n");
  console.log("admin@shophub.com    / password123  (Admin)");
  console.log("seller@shophub.com   / password123  (Seller)");
  console.log("customer@shophub.com / password123  (Customer)\n");

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
