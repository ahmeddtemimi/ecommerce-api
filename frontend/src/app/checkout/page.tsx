"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api, formatPrice, getToken } from "@/lib/api";
import type { Cart, Order } from "@/lib/types";

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const promo = searchParams.get("promo") ?? undefined;
  const [cart, setCart] = useState<Cart | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const [history, setHistory] = useState<Order[]>([]);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!getToken()) {
      router.push("/login");
      return;
    }
    api.cart(promo).then(setCart).catch(() => setError("Could not load your cart."));
    api.orders().then(setHistory).catch(() => setHistory([]));
  }, [promo, router]);

  async function placeOrder() {
    setPlacing(true);
    setError(null);
    try {
      const placed = await api.checkout(promo);
      setOrder(placed);
      setHistory((prev) => [placed, ...prev]);
      setCart(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed.");
    } finally {
      setPlacing(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight">Checkout</h1>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      {order ? (
        <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-5">
          <h2 className="font-semibold text-green-900">Order #{order.id} confirmed ✓</h2>
          <ul className="mt-3 space-y-1 text-sm text-green-900">
            {order.items.map((item) => (
              <li key={item.productId} className="flex justify-between">
                <span>{item.productName} × {item.quantity}</span>
                <span>{formatPrice(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t border-green-200 pt-3 text-sm text-green-900">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
            {order.discount > 0 && (
              <div className="flex justify-between"><dt>Discount ({order.promoCode})</dt><dd>−{formatPrice(order.discount)}</dd></div>
            )}
            <div className="flex justify-between"><dt>Shipping</dt><dd>{order.shipping === 0 ? "Free" : formatPrice(order.shipping)}</dd></div>
            <div className="flex justify-between font-bold"><dt>Total charged</dt><dd>{formatPrice(order.total)}</dd></div>
          </dl>
          <Link href="/" className="mt-4 inline-block text-sm font-medium underline">Continue shopping</Link>
        </div>
      ) : cart && cart.items.length > 0 ? (
        <div className="mt-6 rounded-xl border bg-white p-5">
          <ul className="space-y-2 text-sm">
            {cart.items.map((item) => (
              <li key={item.id} className="flex justify-between">
                <span>{item.productName} × {item.quantity}</span>
                <span>{formatPrice(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1 border-t pt-3 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(cart.subtotal)}</dd></div>
            {cart.discount > 0 && (
              <div className="flex justify-between text-green-700"><dt>Discount ({cart.promoCode})</dt><dd>−{formatPrice(cart.discount)}</dd></div>
            )}
            <div className="flex justify-between"><dt>Shipping</dt><dd>{cart.shipping === 0 ? "Free" : formatPrice(cart.shipping)}</dd></div>
            <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{formatPrice(cart.total)}</dd></div>
          </dl>
          <button
            onClick={placeOrder}
            disabled={placing}
            className="mt-5 w-full rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-40"
          >
            {placing ? "Placing order…" : "Place order (demo — no payment)"}
          </button>
        </div>
      ) : (
        <p className="mt-6 text-sm text-zinc-600">
          Your cart is empty. <Link href="/" className="font-medium underline">Browse products</Link>
        </p>
      )}

      {history.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-semibold">Order history</h2>
          <ul className="mt-3 divide-y rounded-xl border bg-white text-sm">
            {history.map((o) => (
              <li key={o.id} className="flex justify-between px-4 py-3">
                <span>Order #{o.id} · {new Date(o.createdAt).toLocaleDateString("en-CA")} · {o.status}</span>
                <span className="font-semibold">{formatPrice(o.total)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">Loading checkout…</p>}>
      <CheckoutContent />
    </Suspense>
  );
}
