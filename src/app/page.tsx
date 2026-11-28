import { prisma } from "@/lib/db";
import ProductCard from "@/components/ProductCard";
import SearchBox from "@/components/SearchBox";
import SaleBanner from "@/components/SaleBanner";
import HeroBanner from "@/components/HeroBanner";

export const dynamic = "force-dynamic";

export default async function Home() {
  const products = await prisma.product.findMany({ orderBy: { id: "asc" }, take: 24 });
  return (
    <div>
      <SaleBanner />
      <HeroBanner />
      <h1 className="mb-4 text-3xl font-bold">Everything you need, delivered fast</h1>
      <div className="mb-6"><SearchBox /></div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {products.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
    </div>
  );
}
