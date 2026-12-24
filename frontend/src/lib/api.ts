import { demoApi } from "./demo";
import type { AuthResponse, Cart, Order, Product } from "./types";

/**
 * Demo mode: NEXT_PUBLIC_DEMO_MODE=true forces the in-browser mock API
 * (used by the Vercel deployment, which has no backend). Otherwise the real
 * ASP.NET Core API is used, with an automatic fallback to demo mode if it is
 * unreachable (network error). HTTP error responses are NOT masked.
 */
const DEMO_FORCED = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
let demoFallback = false;

export function isDemoMode(): boolean {
  return DEMO_FORCED || demoFallback;
}

export const DEMO_MODE_EVENT = "ecommerce-demo-mode";

function activateDemoFallback(): void {
  if (!demoFallback) {
    demoFallback = true;
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(DEMO_MODE_EVENT));
    }
  }
}

async function withFallback<T>(real: () => Promise<T>, demo: () => Promise<T>): Promise<T> {
  if (isDemoMode()) return demo();
  try {
    return await real();
  } catch (error) {
    if (error instanceof ApiError) throw error; // server answered: real error
    activateDemoFallback(); // network failure: backend unreachable
    return demo();
  }
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const TOKEN_KEY = "ecommerce-token";
const USER_KEY = "ecommerce-user";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getUser(): { name: string; email: string } | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(USER_KEY);
  return raw ? (JSON.parse(raw) as { name: string; email: string }) : null;
}

export function saveSession(auth: AuthResponse): void {
  window.localStorage.setItem(TOKEN_KEY, auth.token);
  window.localStorage.setItem(
    USER_KEY,
    JSON.stringify({ name: auth.name, email: auth.email }),
  );
}

export function clearSession(): void {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as { message?: string };
      if (body.message) message = body.message;
    } catch {
      // Non-JSON error body: keep the generic message.
    }
    throw new ApiError(response.status, message);
  }

  return (await response.json()) as T;
}

export const api = {
  login: (email: string, password: string) =>
    withFallback(
      () => request<AuthResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }),
      () => demoApi.login(email, password),
    ),

  register: (name: string, email: string, password: string) =>
    withFallback(
      () => request<AuthResponse>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, password }),
      }),
      () => demoApi.register(name, email, password),
    ),

  products: (search?: string, category?: string) => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (category) params.set("category", category);
    const query = params.toString();
    return withFallback(
      () => request<Product[]>(`/api/products${query ? `?${query}` : ""}`),
      () => demoApi.products(search, category),
    );
  },

  product: (id: number) =>
    withFallback(
      () => request<Product>(`/api/products/${id}`),
      () => demoApi.product(id),
    ),

  categories: () =>
    withFallback(
      () => request<string[]>("/api/products/categories"),
      () => demoApi.categories(),
    ),

  cart: (promoCode?: string) =>
    withFallback(
      () => request<Cart>(
        `/api/cart${promoCode ? `?promoCode=${encodeURIComponent(promoCode)}` : ""}`,
      ),
      () => demoApi.cart(promoCode),
    ),

  addToCart: (productId: number, quantity = 1) =>
    withFallback(
      () => request<Cart>("/api/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId, quantity }),
      }),
      () => demoApi.addToCart(productId, quantity),
    ),

  updateCartItem: (itemId: number, quantity: number) =>
    withFallback(
      () => request<Cart>(`/api/cart/items/${itemId}`, {
        method: "PUT",
        body: JSON.stringify({ quantity }),
      }),
      () => demoApi.updateCartItem(itemId, quantity),
    ),

  removeCartItem: (itemId: number) =>
    withFallback(
      () => request<Cart>(`/api/cart/items/${itemId}`, { method: "DELETE" }),
      () => demoApi.removeCartItem(itemId),
    ),

  checkout: (promoCode?: string) =>
    withFallback(
      () => request<Order>("/api/orders", {
        method: "POST",
        body: JSON.stringify({ promoCode: promoCode ?? null }),
      }),
      () => demoApi.checkout(promoCode),
    ),

  orders: () =>
    withFallback(
      () => request<Order[]>("/api/orders"),
      () => demoApi.orders(),
    ),
};

export function formatPrice(value: number): string {
  return value.toLocaleString("en-CA", {
    style: "currency",
    currency: "CAD",
  });
}
