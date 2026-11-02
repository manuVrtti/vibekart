import Link from "next/link";
import { prisma } from "@/lib/db";
import ProductCard from "@/components/ProductCard";

export const dynamic = "force-dynamic";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const products = await prisma.product.findMany({ orderBy: { id: "asc" }, skip: (page - 1) * 24, take: 24 });
  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">All products</h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {products.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
      <div className="mt-4 flex gap-4">
        {page > 1 && <Link href={`/products?page=${page - 1}`}>← Previous</Link>}
        <Link href={`/products?page=${page + 1}`}>Next →</Link>
      </div>
    </div>
  );
}
