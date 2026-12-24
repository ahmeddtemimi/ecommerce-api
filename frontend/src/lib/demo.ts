import type { AuthResponse, Cart, Order, Product } from "./types";

/**
 * In-browser demo implementation of the storefront API.
 *
 * Used when NEXT_PUBLIC_DEMO_MODE=true (e.g. the Vercel deployment, which has
 * no ASP.NET Core backend) or automatically when the real API is unreachable.
 * Products mirror backend/Data/SeedData.cs and the money math mirrors
 * backend/Services/PricingService.cs exactly:
 *   discount = 10% of subtotal with promo SAVE10, else 0
 *   shipping = $6.99, free when (subtotal - discount) >= $75, 0 if empty
 *   total    = subtotal - discount + shipping   (each part rounded to cents)
 * Cart, orders and the demo session live in localStorage only.
 */

export const DEMO_EMAIL = "demo@demo.local";
const DEMO_PASSWORD = "Demo123456!";

const CART_KEY = "ecommerce-demo-cart";
const ORDERS_KEY = "ecommerce-demo-orders";
const USERS_KEY = "ecommerce-demo-users";

export const demoProducts: Product[] = [
  { id: 1, name: "Wireless Noise-Cancelling Headphones", description: "Over-ear headphones with active noise cancellation, 40-hour battery life and Bluetooth 5.3.", price: 129.99, category: "Audio", stock: 42, imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800" },
  { id: 2, name: "Mechanical Keyboard 75%", description: "Hot-swappable mechanical keyboard with tactile switches and PBT keycaps.", price: 89.5, category: "Accessories", stock: 65, imageUrl: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800" },
  { id: 3, name: "USB-C Docking Station", description: "11-in-1 dock with dual 4K HDMI, ethernet, SD reader and 100W power delivery.", price: 149.0, category: "Accessories", stock: 30, imageUrl: "https://images.unsplash.com/photo-1625842268584-8f3296236761?w=800" },
  { id: 4, name: "27-inch 4K Monitor", description: "IPS panel, 99% sRGB, height-adjustable stand, USB-C with 65W charging.", price: 399.99, category: "Displays", stock: 18, imageUrl: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=800" },
  { id: 5, name: "Ergonomic Wireless Mouse", description: "Vertical ergonomic design, silent clicks, multi-device pairing.", price: 49.99, category: "Accessories", stock: 120, imageUrl: "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800" },
  { id: 6, name: "Portable SSD 1TB", description: "NVMe portable drive, up to 1050 MB/s read, USB-C, aluminium enclosure.", price: 109.99, category: "Storage", stock: 54, imageUrl: "https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?w=800" },
  { id: 7, name: "Smart Speaker Mini", description: "Compact smart speaker with voice assistant and multi-room audio.", price: 59.99, category: "Audio", stock: 80, imageUrl: "https://images.unsplash.com/photo-1589003077984-894e133dabab?w=800" },
  { id: 8, name: "Laptop Stand Aluminium", description: "Adjustable aluminium stand, folds flat, supports up to 17-inch laptops.", price: 39.95, category: "Accessories", stock: 95, imageUrl: "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800" },
  { id: 9, name: "Webcam 1080p with Ring Light", description: "Full HD webcam with autofocus, dual microphones and adjustable ring light.", price: 69.99, category: "Video", stock: 47, imageUrl: "https://images.unsplash.com/photo-1587825140708-dfaf72ae4b04?w=800" },
  { id: 10, name: "Bluetooth Earbuds Pro", description: "True-wireless earbuds with ANC, wireless charging and IPX5 rating.", price: 79.99, category: "Audio", stock: 110, imageUrl: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=800" },
  { id: 11, name: "USB Flash Drive 128GB", description: "USB 3.2 flash drive with metal casing and keyring loop.", price: 19.99, category: "Storage", stock: 200, imageUrl: "https://images.unsplash.com/photo-1618410320928-25228d811631?w=800" },
  { id: 12, name: "Desk Lamp with Wireless Charger", description: "LED desk lamp, 5 colour temperatures, built-in 10W wireless charging pad.", price: 54.5, category: "Home Office", stock: 38, imageUrl: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800" },
];

interface DemoCartLine {
  itemId: number;
  productId: number;
  quantity: number;
}

interface DemoUser {
  name: string;
  email: string;
  password: string;
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  window.localStorage.setItem(key, JSON.stringify(value));
}

const round2 = (value: number) => Math.round(value * 100) / 100;

function priceCart(lines: DemoCartLine[], promoCode?: string): Cart {
  const items = lines.flatMap((line) => {
    const product = demoProducts.find((p) => p.id === line.productId);
    if (!product) return [];
    return [{
      id: line.itemId,
      productId: product.id,
      productName: product.name,
      imageUrl: product.imageUrl,
      unitPrice: product.price,
      quantity: line.quantity,
      lineTotal: round2(product.price * line.quantity),
    }];
  });
  const subtotal = round2(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0));
  const validPromo = promoCode?.trim().toUpperCase() === "SAVE10";
  const discount = validPromo ? round2(subtotal * 0.1) : 0;
  const shipping = subtotal === 0 || subtotal - discount >= 75 ? 0 : 6.99;
  return {
    items,
    subtotal,
    discount,
    shipping,
    total: round2(subtotal - discount + shipping),
    promoCode: validPromo ? "SAVE10" : null,
  };
}

const loadCart = () => read<DemoCartLine[]>(CART_KEY, []);
const saveCart = (lines: DemoCartLine[]) => write(CART_KEY, lines);
const loadOrders = () => read<Order[]>(ORDERS_KEY, []);

export class DemoApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const demoApi = {
  async login(email: string, password: string): Promise<AuthResponse> {
    const users = read<DemoUser[]>(USERS_KEY, []);
    const registered = users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password,
    );
    if (email.trim().toLowerCase() === DEMO_EMAIL && password === DEMO_PASSWORD) {
      return { token: "demo-session", name: "Demo Customer", email: DEMO_EMAIL };
    }
    if (registered) {
      return { token: "demo-session", name: registered.name, email: registered.email };
    }
    throw new DemoApiError(401, "Invalid email or password.");
  },

  async register(name: string, email: string, password: string): Promise<AuthResponse> {
    const users = read<DemoUser[]>(USERS_KEY, []);
    if (users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
      throw new DemoApiError(409, "An account with this email already exists.");
    }
    users.push({ name, email: email.trim(), password });
    write(USERS_KEY, users);
    return { token: "demo-session", name, email: email.trim() };
  },

  async products(search?: string, category?: string): Promise<Product[]> {
    return demoProducts.filter((p) => {
      const matchesSearch = !search ||
        `${p.name} ${p.description}`.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = !category || p.category === category;
      return matchesSearch && matchesCategory;
    });
  },

  async product(id: number): Promise<Product> {
    const product = demoProducts.find((p) => p.id === id);
    if (!product) throw new DemoApiError(404, "Product not found.");
    return product;
  },

  async categories(): Promise<string[]> {
    return [...new Set(demoProducts.map((p) => p.category))].sort();
  },

  async cart(promoCode?: string): Promise<Cart> {
    return priceCart(loadCart(), promoCode);
  },

  async addToCart(productId: number, quantity = 1): Promise<Cart> {
    const product = demoProducts.find((p) => p.id === productId);
    if (!product) throw new DemoApiError(404, "Product not found.");
    const lines = loadCart();
    const existing = lines.find((l) => l.productId === productId);
    const nextQuantity = (existing?.quantity ?? 0) + quantity;
    if (nextQuantity > product.stock) {
      throw new DemoApiError(422, `Only ${product.stock} in stock.`);
    }
    if (existing) existing.quantity = nextQuantity;
    else lines.push({ itemId: Date.now(), productId, quantity });
    saveCart(lines);
    return priceCart(lines);
  },

  async updateCartItem(itemId: number, quantity: number): Promise<Cart> {
    const lines = loadCart();
    const line = lines.find((l) => l.itemId === itemId);
    if (!line) throw new DemoApiError(404, "Cart item not found.");
    if (quantity <= 0) {
      const next = lines.filter((l) => l.itemId !== itemId);
      saveCart(next);
      return priceCart(next);
    }
    const product = demoProducts.find((p) => p.id === line.productId);
    if (product && quantity > product.stock) {
      throw new DemoApiError(422, `Only ${product.stock} in stock.`);
    }
    line.quantity = quantity;
    saveCart(lines);
    return priceCart(lines);
  },

  async removeCartItem(itemId: number): Promise<Cart> {
    const next = loadCart().filter((l) => l.itemId !== itemId);
    saveCart(next);
    return priceCart(next);
  },

  async checkout(promoCode?: string): Promise<Order> {
    const lines = loadCart();
    if (lines.length === 0) throw new DemoApiError(422, "Your cart is empty.");
    const cart = priceCart(lines, promoCode);
    const orders = loadOrders();
    const order: Order = {
      id: orders.length > 0 ? Math.max(...orders.map((o) => o.id)) + 1 : 1,
      createdAt: new Date().toISOString(),
      status: "Confirmed",
      promoCode: cart.promoCode,
      subtotal: cart.subtotal,
      discount: cart.discount,
      shipping: cart.shipping,
      total: cart.total,
      items: cart.items.map((i) => ({
        productId: i.productId,
        productName: i.productName,
        unitPrice: i.unitPrice,
        quantity: i.quantity,
        lineTotal: i.lineTotal,
      })),
    };
    orders.unshift(order);
    write(ORDERS_KEY, orders);
    saveCart([]);
    return order;
  },

  async orders(): Promise<Order[]> {
    return loadOrders();
  },
};
