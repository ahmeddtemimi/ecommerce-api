import type { Metadata } from "next";
import type { ReactNode } from "react";
import DemoBanner from "@/components/DemoBanner";
import Header from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: "TechStore — portfolio e-commerce",
  description: "Next.js storefront backed by an ASP.NET Core Web API.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <DemoBanner />
        <Header />
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="border-t py-6 text-center text-xs text-zinc-500">
          Portfolio project by Ahmed Temimi — ASP.NET Core + Next.js + PostgreSQL.
        </footer>
      </body>
    </html>
  );
}
