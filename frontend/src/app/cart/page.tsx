"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api, formatPrice, getToken } from "@/lib/api";
import type { Cart } from "@/lib/types";

export default function CartPage() {
  const router = useRouter();
  const [cart, setCart] = useState<Cart | null>(null);
  const [promo, setPromo] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (promoCode?: string) => {
    try {
      setCart(await api.cart(promoCode));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your cart.");
    }
  }, []);

  useEffect(() => {
    if (!getToken()) {
      router.push("/login");
      return;
    }
    void load();
  }, [load, router]);

  async function changeQuantity(itemId: number, quantity: number) {
    if (quantity < 1) return;
    try {
      await api.updateCartItem(itemId, quantity);
      await load(appliedPromo);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update quantity.");
    }
  }

  async function remove(itemId: number) {
    await api.removeCartItem(itemId);
    await load(appliedPromo);
  }

  async function applyPromo() {
    const code = promo.trim() || undefined;
    setAppliedPromo(code);
    await load(code);
  }

  if (!cart) {
    return <p className="text-sm text-zinc-500">{error ?? "Loading cart…"}</p>;
  }

  return (
    <div>
      <h1 className="text-3xl font-bold tracking-tight">Your cart</h1>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      {cart.items.length === 0 ? (
        <p className="mt-6 text-sm text-zinc-600">
          Your cart is empty. <Link href="/" className="font-medium underline">Browse products</Link>
        </p>
      ) : (
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_320px]">
          <ul className="divide-y rounded-xl border bg-white">
            {cart.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <div>
                  <p className="font-medium">{item.productName}</p>
                  <p className="text-sm text-zinc-500">{formatPrice(item.unitPrice)} each</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => changeQuantity(item.id, item.quantity - 1)} className="h-8 w-8 rounded-lg border">−</button>
                  <span className="w-8 text-center text-sm">{item.quantity}</span>
                  <button onClick={() => changeQuantity(item.id, item.quantity + 1)} className="h-8 w-8 rounded-lg border">+</button>
                </div>
                <span className="w-24 text-right font-semibold">{formatPrice(item.lineTotal)}</span>
                <button onClick={() => remove(item.id)} className="text-sm text-red-600 hover:underline">
                  Remove
                </button>
              </li>
            ))}
          </ul>

          <aside className="h-fit rounded-xl border bg-white p-5">
            <h2 className="font-semibold">Summary</h2>
            <div className="mt-3 flex gap-2">
              <input
                value={promo}
                onChange={(e) => setPromo(e.target.value)}
                placeholder="Promo code (try SAVE10)"
                className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-900"
              />
              <button onClick={applyPromo} className="rounded-lg border px-3 py-2 text-sm font-medium hover:bg-zinc-100">
                Apply
              </button>
            </div>
            {appliedPromo && !cart.promoCode && (
              <p className="mt-2 text-xs text-red-600">Promo code not recognized.</p>
            )}
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(cart.subtotal)}</dd></div>
              {cart.discount > 0 && (
                <div className="flex justify-between text-green-700">
                  <dt>Discount ({cart.promoCode})</dt><dd>−{formatPrice(cart.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt>Shipping</dt>
                <dd>{cart.shipping === 0 ? "Free" : formatPrice(cart.shipping)}</dd>
              </div>
              <div className="flex justify-between border-t pt-2 text-base font-bold">
                <dt>Total</dt><dd>{formatPrice(cart.total)}</dd>
              </div>
            </dl>
            <p className="mt-2 text-xs text-zinc-500">
              Totals are calculated by the server — the checkout total will match this one.
            </p>
            <Link
              href={`/checkout${cart.promoCode ? `?promo=${cart.promoCode}` : ""}`}
              className="mt-4 block rounded-lg bg-zinc-900 px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-zinc-700"
            >
              Go to checkout
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}
