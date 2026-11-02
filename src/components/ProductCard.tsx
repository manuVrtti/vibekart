import Link from "next/link";
import { formatRupees } from "@/lib/money";

type Props = { product: { id: number; name: string; price: number; mrp: number; imageUrl: string } };

export default function ProductCard({ product }: Props) {
  return (
    <Link href={`/products/${product.id}`} className="card block hover:shadow">
      <img src={product.imageUrl} className="mb-2 aspect-square w-full rounded object-cover" />
      <div className="font-medium">{product.name}</div>
      <div>
        <span className="font-bold">{formatRupees(product.price)}</span>{" "}
        {product.mrp > product.price && <span className="text-sm text-gray-400 line-through">{formatRupees(product.mrp)}</span>}
      </div>
    </Link>
  );
}
