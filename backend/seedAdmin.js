// Seeds the admin modules with starter data: categories that match your products,
// and a welcome coupon. Safe to run many times (it upserts).
//   npm run seed:admin
import prisma from "./prismaClient.js";

const categories = [
  { name: "Habesha Wear", slug: "habesha", description: "Traditional and modern Habesha fashion.", order: 1 },
  { name: "Coffee & Ceremony", slug: "coffee", description: "Jebena sets, cups and everything for the ceremony.", order: 2 },
  { name: "Jewelry", slug: "jewelry", description: "Handmade crosses, necklaces and rings.", order: 3 },
  { name: "Home & Decor", slug: "home", description: "Baskets, textiles and warm home pieces.", order: 4 },
  { name: "Leather Goods", slug: "leather", description: "Bags, belts and boots in full-grain leather.", order: 5 },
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