// Keeps products in memory so busy product pages don't hit the database every time.
import { prisma } from "./db";

function loadProduct(id: number) {
  return prisma.product.findUnique({
    where: { id },
    include: { seller: { select: { storeName: true } } },
  });
}

const cache = new Map<number, Awaited<ReturnType<typeof loadProduct>>>();

export async function getProduct(id: number) {
  if (cache.has(id)) return cache.get(id)!;
  const product = await loadProduct(id);
  cache.set(id, product);
  return product;
}
