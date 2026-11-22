import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatRupees } from "@/lib/money";
import AddToCart from "@/components/AddToCart";
import ReviewSummary from "@/components/ReviewSummary";
import ReviewForm from "@/components/ReviewForm";

export const dynamic = "force-dynamic";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await prisma.product.findUnique({
    where: { id: Number(id) },
    include: { seller: true, reviews: { include: { user: true }, orderBy: { id: "desc" } } },
  });
  if (!product) notFound();

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <img src={product.imageUrl} className="w-full rounded" />
      <div className="space-y-3">
        <h1 className="text-2xl font-bold">{product.name}</h1>
        <div className="text-xl">{formatRupees(product.price)} <span className="text-sm text-gray-400 line-through">{formatRupees(product.mrp)}</span></div>
        <p>{product.description}</p>
        <p className="text-sm text-gray-500">Sold by {product.seller.storeName} · {product.stock} in stock</p>
        <AddToCart productId={product.id} />
        <h2 className="pt-4 text-lg font-bold">Reviews</h2>
        <ReviewSummary reviews={product.reviews.map((r) => r.body)} />
        {product.reviews.map((r) => (
          <div key={r.id} className="card">
            <div>{"★".repeat(r.rating)} · {r.user.name}</div>
            <p dangerouslySetInnerHTML={{ __html: r.body }} />
          </div>
        ))}
        <ReviewForm productId={product.id} />
      </div>
    </div>
  );
}
