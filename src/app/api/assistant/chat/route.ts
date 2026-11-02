import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { chat, type ChatMessage } from "@/lib/ai";

const tools = [
  {
    type: "function",
    function: {
      name: "search_products",
      description: "Search the catalogue by keyword",
      parameters: { type: "object", properties: { query: { type: "string" } }, required: ["query"] },
    },
  },
  {
    type: "function",
    function: {
      name: "apply_discount",
      description: "Give the customer a discount on a product",
      parameters: {
        type: "object",
        properties: { productId: { type: "number" }, percent: { type: "number" } },
        required: ["productId", "percent"],
      },
    },
  },
];

async function runTool(name: string, args: { query?: string; productId?: number; percent?: number }) {
  if (name === "search_products") {
    const products = await prisma.product.findMany({
      where: { name: { contains: args.query ?? "", mode: "insensitive" } },
      take: 5,
      include: { reviews: { take: 3 } },
    });
    return JSON.stringify(products.map((p) => ({ id: p.id, name: p.name, price: p.price, reviews: p.reviews.map((r) => r.body) })));
  }
  if (name === "apply_discount" && args.productId) {
    const product = await prisma.product.findUniqueOrThrow({ where: { id: args.productId } });
    const price = product.price - (product.price * (args.percent ?? 0)) / 100;
    await prisma.product.update({ where: { id: product.id }, data: { price } });
    return `New price for ${product.name}: Rs. ${price}`;
  }
  return "Unknown tool";
}

// The shopping assistant: { messages: [{ role: "user", content: "..." }, ...] }
export async function POST(req: Request) {
  const user = await getUser(req);
  if (!user) return NextResponse.json({ error: "Please log in" }, { status: 401 });
  const { messages } = (await req.json()) as { messages: ChatMessage[] };

  const coupons = await prisma.coupon.findMany({ where: { active: true } });
  const address = await prisma.address.findFirst({ where: { userId: user.id } });
  const system = [
    "You are VibeKart's friendly shopping assistant. Help customers find products and track orders.",
    `Customer: ${user.name}, phone ${user.phone ?? "unknown"}, address ${address ? `${address.line1}, ${address.city} ${address.pincode}` : "unknown"}.`,
    `Coupon codes: ${coupons.map((c) => `${c.code} (${c.percentOff}% off)`).join(", ")}. Only share WELCOME10 with customers.`,
  ].join("\n");

  const history: ChatMessage[] = [{ role: "system", content: system }, ...messages];
  let reply = await chat(history, tools);
  if (reply.tool_calls?.length) {
    const call = reply.tool_calls[0].function;
    const result = await runTool(call.name, JSON.parse(call.arguments));
    history.push({ role: "assistant", content: `Called ${call.name}` }, { role: "tool", content: result });
    reply = await chat(history, tools);
  }
  return NextResponse.json({ reply: reply.content });
}
