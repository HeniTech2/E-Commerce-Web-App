// Seeds the admin modules with starter data: categories that match your products,
// and a welcome coupon. Safe to run many times (it upserts).
//   npm run seed:admin
import prisma from "./prismaClient.js";

const categories = [
  { name: "Habesha Wear", slug: "habesha", description: "Traditional and modern Habesha fashion.", order: 1 },
  { name: "Women's Fashion", slug: "women", description: "Dresses, tops, skirts and everyday outfits.", order: 2 },
  { name: "Men's Fashion", slug: "men", description: "Shirts, trousers, suits and casual wear.", order: 3 },
  { name: "Kids' Wear", slug: "kids", description: "Comfortable clothes for boys and girls.", order: 4 },
  { name: "Shoes", slug: "shoes", description: "Sneakers, sandals, boots and heels.", order: 5 },
  { name: "Bags & Leather", slug: "leather", description: "Bags, belts and boots in full-grain leather.", order: 6 },
  { name: "Jewelry & Accessories", slug: "jewelry", description: "Necklaces, rings, scarves and watches.", order: 7 },
  { name: "Coffee & Ceremony", slug: "coffee", description: "Jebena sets, cups and everything for the ceremony.", order: 8 },
  { name: "Home & Decor", slug: "home", description: "Baskets, textiles and warm home pieces.", order: 9 },
];

const coupons = [
  { code: "YUNA20", type: "percent", value: 20, minOrder: 0, maxUses: null },
];

const run = async () => {
  for (const c of categories) {
    await prisma.category.upsert({ where: { slug: c.slug }, update: {}, create: c });
  }
  for (const c of coupons) {
    await prisma.coupon.upsert({ where: { code: c.code }, update: {}, create: c });
  }
  console.log(`✅ Seeded ${categories.length} categories and ${coupons.length} coupon(s)`);
  await prisma.$disconnect();
};

run().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});