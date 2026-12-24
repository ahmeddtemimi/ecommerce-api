import type { AuthResponse, Cart, Order, Product } from "./types";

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
    request<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  register: (name: string, email: string, password: string) =>
    request<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    }),

  products: (search?: string, category?: string) => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (category) params.set("category", category);
    const query = params.toString();
    return request<Product[]>(`/api/products${query ? `?${query}` : ""}`);
  },

  product: (id: number) => request<Product>(`/api/products/${id}`),

  categories: () => request<string[]>("/api/products/categories"),

  cart: (promoCode?: string) =>
    request<Cart>(
      `/api/cart${promoCode ? `?promoCode=${encodeURIComponent(promoCode)}` : ""}`,
    ),

  addToCart: (productId: number, quantity = 1) =>
    request<Cart>("/api/cart/items", {
      method: "POST",
      body: JSON.stringify({ productId, quantity }),
    }),

  updateCartItem: (itemId: number, quantity: number) =>
    request<Cart>(`/api/cart/items/${itemId}`, {
      method: "PUT",
      body: JSON.stringify({ quantity }),
    }),

  removeCartItem: (itemId: number) =>
    request<Cart>(`/api/cart/items/${itemId}`, { method: "DELETE" }),

  checkout: (promoCode?: string) =>
    request<Order>("/api/orders", {
      method: "POST",
      body: JSON.stringify({ promoCode: promoCode ?? null }),
    }),

  orders: () => request<Order[]>("/api/orders"),
};

export function formatPrice(value: number): string {
  return value.toLocaleString("en-CA", {
    style: "currency",
    currency: "CAD",
  });
}
