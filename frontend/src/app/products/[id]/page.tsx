"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, formatPrice, getToken } from "@/lib/api";
import type { Product } from "@/lib/types";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .product(Number(params.id))
      .then(setProduct)
      .catch(() => setError("Product not found."));
  }, [params.id]);

  async function addToCart() {
    if (!product) return;
    if (!getToken()) {
      router.push("/login");
      return;
    }
    try {
      await api.addToCart(product.id, quantity);
      router.push("/cart");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add to cart.");
    }
  }

  if (error && !product) return <p className="text-sm text-red-600">{error}</p>;
  if (!product) return <p className="text-sm text-zinc-500">Loading…</p>;

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl border bg-zinc-100">
        {product.imageUrl && (
          <Image src={product.imageUrl} alt={product.name} fill className="object-cover" sizes="(max-width: 768px) 100vw, 50vw" />
        )}
      </div>
      <div>
        <Link href="/" className="text-sm text-zinc-500 hover:underline">← Back to products</Link>
        <p className="mt-4 text-xs font-medium uppercase tracking-wide text-zinc-500">{product.category}</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">{product.name}</h1>
        <p className="mt-3 text-zinc-600">{product.description}</p>
        <p className="mt-5 text-2xl font-bold">{formatPrice(product.price)}</p>
        <p className="mt-1 text-sm text-zinc-500">
          {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
        </p>

        <div className="mt-6 flex items-center gap-3">
          <label className="text-sm font-medium" htmlFor="quantity">Quantity</label>
          <input
            id="quantity"
            type="number"
            min={1}
            max={Math.max(product.stock, 1)}
            value={quantity}
            onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
            className="w-20 rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-900"
          />
          <button
            onClick={addToCart}
            disabled={product.stock === 0}
            className="rounded-lg bg-zinc-900 px-5 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-40"
          >
            Add to cart
          </button>
        </div>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
}
