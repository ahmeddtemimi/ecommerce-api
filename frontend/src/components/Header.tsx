"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clearSession, getUser } from "@/lib/api";

export default function Header() {
  const router = useRouter();
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);

  useEffect(() => {
    setUser(getUser());
  }, []);

  function logout() {
    clearSession();
    setUser(null);
    router.push("/");
    router.refresh();
  }

  return (
    <header className="border-b bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-lg font-bold tracking-tight">
          TechStore
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/" className="hover:underline">Products</Link>
          <Link href="/cart" className="hover:underline">Cart</Link>
          {user ? (
            <>
              <span className="text-zinc-500">{user.name}</span>
              <button onClick={logout} className="font-medium hover:underline">
                Log out
              </button>
            </>
          ) : (
            <Link href="/login" className="font-medium hover:underline">
              Log in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
