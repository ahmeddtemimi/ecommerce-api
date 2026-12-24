"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, formatPrice, getToken } from "@/lib/api";
import type { Product } from "@/lib/types";

export default function ProductCard({ product }: { product: Product }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  async function addToCart() {
    if (!getToken()) {
      router.push("/login");
      return;
    }
    setAdding(true);
    try {
      await api.addToCart(product.id);
      setAdded(true);
      setTimeout(() => setAdded(false), 1500);
    } catch {
      router.push("/cart");
    } finally {
      setAdding(false);
    }
  }

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border bg-white shadow-sm">
      <Link href={`/products/${product.id}`}>
        <div className="relative aspect-[4/3] bg-zinc-100">
          {product.imageUrl && (
            <Image
              src={product.imageUrl}
              alt={product.name}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 33vw"
            />
          )}
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
          {product.category}
        </span>
        <Link href={`/products/${product.id}`} className="font-semibold leading-snug hover:underline">
          {product.name}
        </Link>
        <p className="line-clamp-2 text-sm text-zinc-600">{product.description}</p>
        <div className="mt-auto flex items-center justify-between pt-2">
          <span className="text-lg font-bold">{formatPrice(product.price)}</span>
          <span className="text-xs text-zinc-500">
            {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
          </span>
        </div>
        <button
          onClick={addToCart}
          disabled={adding || product.stock === 0}
          className="mt-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {added ? "Added ✓" : adding ? "Adding…" : "Add to cart"}
        </button>
      </div>
    </article>
  );
}
