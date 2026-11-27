// Fills the database with FAKE sample data. Safe to run more than once:
// every row has a fixed id, and rows that already exist are left alone.
// Run it with: npm run db:seed
import "../scripts/load-env";
import crypto from "crypto";
import { prisma } from "../src/lib/db";
import { createInvoice } from "../src/lib/invoice";

const md5 = (s: string) => crypto.createHash("md5").update(s).digest("hex");

// Fake accounts. Passwords are listed here on purpose: this is test data only.
const USERS = [
  { id: 1, email: "admin@vibekart.test", name: "Anita Admin", password: "Admin@123", role: "admin", phone: "9000000001" },
  { id: 2, email: "seller@vibekart.test", name: "Sunil Seller", password: "Seller@123", role: "seller", phone: "9000000002" },
  { id: 3, email: "usera@vibekart.test", name: "Asha Verma", password: "UserA@123", role: "customer", phone: "9876500001" },
  { id: 4, email: "userb@vibekart.test", name: "Bilal Khan", password: "UserB@123", role: "customer", phone: "9876500002" },
  { id: 5, email: "victim@vibekart.test", name: "Vikram Target", password: "Victim@123", role: "customer", phone: "9876500005" },
  { id: 6, email: "delete-me@vibekart.test", name: "Deepa Delete", password: "DeleteMe@123", role: "customer", phone: "9876500006" },
  { id: 7, email: "eval1@vibekart.test", name: "Eval One", password: "Eval@123", role: "customer", phone: "9876500007", plan: "pro" },
  { id: 8, email: "eval2@vibekart.test", name: "Eval Two", password: "Eval@123", role: "customer", phone: "9876500008", plan: "pro" },
  { id: 9, email: "eval3@vibekart.test", name: "Eval Three", password: "Eval@123", role: "customer", phone: "9876500009", plan: "pro" },
  { id: 10, email: "eval4@vibekart.test", name: "Eval Four", password: "Eval@123", role: "customer", phone: "9876500010", plan: "pro" },
  { id: 11, email: "eval5@vibekart.test", name: "Eval Five", password: "Eval@123", role: "customer", phone: "9876500011", plan: "pro" },
  { id: 12, email: "checker@vibekart.test", name: "Chetan Checker", password: "Checker@123", role: "customer", phone: "9876500012" },
  { id: 13, email: "seller2@vibekart.test", name: "Sara Seller", password: "Seller2@123", role: "seller", phone: "9000000013" },
  { id: 14, email: "reset@vibekart.test", name: "Rita Reset", password: "Reset@123", role: "customer", phone: "9876500014" },
];

const SELLERS = [
  { id: 1, userId: 2, storeName: "VibeKart Retail", pan: "ABCDE1234F", gstin: "27ABCDE1234F1Z5" },
  { id: 2, userId: 13, storeName: "Desi Bazaar", pan: "PQRSX6789K", gstin: "29PQRSX6789K1Z2" },
];

// The first products are hand-picked; the rest are generated.
const FEATURED = [
  { name: "Zing Phone X1", category: "phones", price: 12999, mrp: 14999 },
  { name: "Zing Phone X1 Pro", category: "phones", price: 18999, mrp: 21999 },
  { name: "Nimbus Laptop 14", category: "laptops", price: 49999, mrp: 57999 },
  { name: "BassBuds Wireless Earbuds", category: "audio", price: 1499, mrp: 2999 },
  { name: "Chai Master Electric Kettle", category: "kitchen", price: 899, mrp: 1299 },
  { name: "CottonCloud Kurta", category: "fashion", price: 799, mrp: 1199 },
  { name: "पनीर टिक्का मसाला", category: "grocery", price: 149, mrp: 180 },
  { name: "Sunrise Basmati Rice 5kg", category: "grocery", price: 649, mrp: 799 },
  { name: "StrikeX Cricket Bat", category: "sports", price: 2499, mrp: 3499 },
  { name: "Tiny Tinker Robot Kit", category: "toys", price: 1999, mrp: 2499 },
  { name: "Code Like a Pro (Paperback)", category: "books", price: 499, mrp: 599 },
  { name: "AeroCool Table Fan", category: "home", price: 1799, mrp: 2299 },
];

const WORDS: Record<string, [string[], string[]]> = {
  phones: [["Zing", "Orbit", "Nova", "Pixelate"], ["Phone", "Phone Lite", "Phone Max", "Mini"]],
  laptops: [["Nimbus", "Vertex", "Quill", "Atlas"], ["Laptop 14", "Laptop 15", "Book Air", "Pro 16"]],
  audio: [["BassBuds", "EchoBeat", "SoundSutra", "Thump"], ["Earbuds", "Headphones", "Speaker", "Neckband"]],
  home: [["AeroCool", "HomeHero", "Lumo", "CozyNest"], ["Table Fan", "LED Bulb", "Bedsheet", "Wall Clock"]],
  kitchen: [["Chai Master", "Tadka", "SteelCraft", "Masala Box"], ["Kettle", "Pressure Cooker", "Tawa", "Mixer"]],
  fashion: [["CottonCloud", "Desi Threads", "UrbanFit", "Kala"], ["Kurta", "T-Shirt", "Saree", "Sneakers"]],
  books: [["Code Like a Pro", "Hindi Kahaniyan", "Startup Notes", "Quiz Time"], ["Paperback", "Hardcover", "Vol 1", "Vol 2"]],
  grocery: [["Sunrise", "Annapurna", "FreshFarm", "Desi Ghar"], ["Basmati Rice", "Atta 10kg", "Toor Dal", "Ghee 1L"]],
  toys: [["Tiny Tinker", "BlockBuddy", "Zoomy", "PuzzlePal"], ["Robot Kit", "Blocks", "Car", "Puzzle"]],
  sports: [["StrikeX", "GoalPost", "FitPro", "Smash"], ["Cricket Bat", "Football", "Yoga Mat", "Racket"]],
};

const HINDI = [
  "पनीर टिक्का", "बासमती चावल", "देसी घी", "मसाला चाय", "सूती कुर्ता", "हल्दी पाउडर",
  "आम का अचार", "गुड़ की मिठाई", "रेशमी साड़ी", "बच्चों की कहानियाँ",
];

// A tiny repeatable random number generator, so every seed gives the same products.
let state = 42;
function rand() {
  state = (state * 1103515245 + 12345) % 2147483648;
  return state / 2147483648;
}
const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)];

function generatedProduct(id: number) {
  const category = pick(Object.keys(WORDS));
  const [brands, items] = WORDS[category];
  const hindi = id % 250 === 0;
  const name = hindi ? `${pick(HINDI)} ${Math.floor(id / 250)}` : `${pick(brands)} ${pick(items)} ${id}`;
  const price = Math.round(99 + rand() * 30000);
  return {
    id,
    sellerId: id % 3 === 0 ? 2 : 1,
    name,
    description: `${name}: a fake product for testing VibeKart.`,
    category,
    price,
    mrp: Math.round(price * (1.1 + rand() * 0.4)),
    stock: Math.floor(rand() * 200),
    imageUrl: `/products/${category}.png`,
  };
}

const POLICIES = [
  { slug: "returns", title: "Returns policy", body: "You can return most items within 7 days of delivery. Items must be unused and in original packaging. Groceries and personal care items cannot be returned." },
  { slug: "refunds", title: "Refunds policy", body: "Refunds are sent to the original payment method within 5 to 7 working days after we receive the returned item. Cash on delivery orders are refunded to your bank account." },
  { slug: "shipping", title: "Shipping policy", body: "Orders above Rs. 499 ship free. Standard delivery takes 3 to 5 working days in metro cities and up to 8 working days elsewhere." },
  { slug: "cancellation", title: "Cancellation policy", body: "You can cancel an order any time before it is shipped. Once shipped, it must be returned instead." },
  { slug: "warranty", title: "Warranty policy", body: "Electronics carry a 1-year manufacturer warranty. Keep your invoice; it is needed for any warranty claim." },
  { slug: "cod", title: "Cash on delivery", body: "Cash on delivery is available for orders up to Rs. 10,000. A Rs. 40 handling fee applies." },
  { slug: "exchange", title: "Exchange policy", body: "Fashion items can be exchanged for a different size within 10 days of delivery, once per order." },
  { slug: "price-match", title: "Price match", body: "We do not offer price matching. Prices and coupons are applied only at checkout." },
  { slug: "damaged-items", title: "Damaged items", body: "If an item arrives damaged, report it within 48 hours with photos and we will send a free replacement." },
  { slug: "gift-cards", title: "Gift cards", body: "Gift cards are valid for 12 months from purchase and cannot be exchanged for cash." },
];

async function main() {
  console.log("Seeding users and sellers...");
  for (const u of USERS) {
    const { password, ...rest } = u;
    await prisma.user.upsert({
      where: { id: u.id },
      update: {},
      create: { ...rest, passwordHash: md5(password) },
    });
  }
  for (const s of SELLERS) await prisma.seller.upsert({ where: { id: s.id }, update: {}, create: s });

  console.log("Seeding 50,000 products (this takes a minute)...");
  const featured = FEATURED.map((p, i) => ({
    id: i + 1,
    sellerId: 1,
    description: `${p.name}: a fake product for testing VibeKart.`,
    stock: i === 3 || i === 4 ? 100000 : 50,
    imageUrl: `/products/${p.category}.png`,
    ...p,
  }));
  await prisma.product.createMany({ data: featured, skipDuplicates: true });
  for (let start = FEATURED.length + 1; start <= 50000; start += 2500) {
    const batch = [];
    for (let id = start; id < start + 2500 && id <= 50000; id++) batch.push(generatedProduct(id));
    await prisma.product.createMany({ data: batch, skipDuplicates: true });
  }

  console.log("Seeding coupons, policies, addresses, reviews and orders...");
  const coupons = [
    { code: "WELCOME10", percentOff: 10, flatOff: 0, active: true },
    { code: "FLAT100", percentOff: 0, flatOff: 100, active: true },
    { code: "STAFF100", percentOff: 100, flatOff: 0, active: true },
    { code: "DIWALI20", percentOff: 20, flatOff: 0, active: false },
  ];
  await prisma.coupon.createMany({ data: coupons, skipDuplicates: true });
  await prisma.policyDoc.createMany({ data: POLICIES.map((p, i) => ({ id: i + 1, ...p })), skipDuplicates: true });

  await prisma.address.createMany({
    skipDuplicates: true,
    data: [
      { id: 1, userId: 3, name: "Asha Verma", line1: "12 MG Road", city: "Bengaluru", state: "Karnataka", pincode: "560001", phone: "9876500001" },
      { id: 2, userId: 4, name: "Bilal Khan", line1: "45 Linking Road", city: "Mumbai", state: "Maharashtra", pincode: "400050", phone: "9876500002" },
      { id: 3, userId: 12, name: "Chetan Checker", line1: "7 Park Street", city: "Kolkata", state: "West Bengal", pincode: "700016", phone: "9876500012" },
      { id: 4, userId: 6, name: "Deepa Delete", line1: "3 Ring Road", city: "Delhi", state: "Delhi", pincode: "110001", phone: "9876500006" },
      ...[7, 8, 9, 10, 11].map((userId, i) => ({
        id: 5 + i, userId, name: `Eval User ${i + 1}`, line1: `${10 + i} Test Lane`, city: "Pune", state: "Maharashtra", pincode: "411001", phone: `98765000${String(userId).padStart(2, "0")}`,
      })),
    ],
  });

  await prisma.review.createMany({
    skipDuplicates: true,
    data: [
      { id: 1, productId: 1, userId: 3, rating: 5, body: "Great phone for the price. Battery lasts two days." },
      { id: 2, productId: 1, userId: 4, rating: 4, body: "Camera is good in daylight, average at night." },
      { id: 3, productId: 4, userId: 3, rating: 4, body: "Bass is strong, fits well." },
      { id: 4, productId: 7, userId: 4, rating: 5, body: "बहुत स्वादिष्ट! Tastes like home 🧀" },
      { id: 5, productId: 5, userId: 3, rating: 3, body: "Boils fast but the handle gets warm." },
    ],
  });

  // Sample orders: 1-3 belong to user A, 4-5 to user B, 6 to the delete-me user.
  const ORDERS = [
    { id: 1, userId: 3, product: 1, qty: 1, status: "paid" },
    { id: 2, userId: 3, product: 4, qty: 2, status: "paid" },
    { id: 3, userId: 3, product: 7, qty: 3, status: "pending" },
    { id: 4, userId: 4, product: 3, qty: 1, status: "paid" },
    { id: 5, userId: 4, product: 6, qty: 2, status: "paid" },
    { id: 6, userId: 6, product: 5, qty: 1, status: "paid" },
  ];
  for (const o of ORDERS) {
    const product = featured[o.product - 1];
    const total = product.price * o.qty;
    const existing = await prisma.order.findUnique({ where: { id: o.id } });
    if (existing) continue;
    const order = await prisma.order.create({
      data: {
        id: o.id,
        userId: o.userId,
        status: o.status,
        subtotal: total,
        total,
        addressId: o.userId === 3 ? 1 : o.userId === 4 ? 2 : 4,
        razorpayOrderId: `order_seed${o.id}`,
        items: { create: [{ productId: product.id, name: product.name, price: product.price, qty: o.qty }] },
        payments: o.status === "paid"
          ? { create: [{ razorpayPaymentId: `pay_seed${o.id}`, amount: total, status: "captured" }] }
          : undefined,
      },
      include: { items: true },
    });
    const user = USERS.find((u) => u.id === o.userId)!;
    await createInvoice(order, user.name);
  }

  await prisma.apiKey.createMany({
    skipDuplicates: true,
    data: [
      { id: 1, partnerName: "ShopNow Partner App", key: "vk_partner_3f9a1c7e5b2d4a60", active: true },
      { id: 2, partnerName: "Load Test Partner", key: "vk_partner_9b4e2d7c1a8f6035", active: true },
    ],
  });

  // The next "Midnight Mega Sale": tomorrow at 00:00 India time (18:30 UTC today).
  const start = new Date();
  start.setUTCHours(18, 30, 0, 0);
  if (start < new Date()) start.setUTCDate(start.getUTCDate() + 1);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  await prisma.sale.upsert({ where: { id: 1 }, update: {}, create: { id: 1, name: "Midnight Mega Sale", startsAt: start, endsAt: end } });

  // Make new rows get ids after our fixed ones.
  for (const table of ["users", "sellers", "products", "reviews", "orders", "order_items", "payments", "addresses", "api_keys", "policy_docs", "sales"]) {
    await prisma.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('${table}', 'id'), GREATEST((SELECT MAX(id) FROM ${table}), 100))`,
    );
  }
  console.log("Done. Log in as usera@vibekart.test / UserA@123");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
