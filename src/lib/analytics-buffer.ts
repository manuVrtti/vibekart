// Collects product views for the "trending now" report. Admins can read them at any time.
type View = { productId: number; at: string; path: string; headers: Record<string, string> };

const views: View[] = [];

export function recordView(productId: number, req: Request) {
  views.push({ productId, at: new Date().toISOString(), path: new URL(req.url).pathname, headers: Object.fromEntries(req.headers) });
}

export function trending(limit = 10) {
  const counts = new Map<number, number>();
  for (const v of views) counts.set(v.productId, (counts.get(v.productId) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([productId, count]) => ({ productId, count }));
}
