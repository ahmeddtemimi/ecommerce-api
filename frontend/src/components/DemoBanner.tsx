"use client";

import { useEffect, useState } from "react";
import { DEMO_MODE_EVENT, isDemoMode } from "@/lib/api";

export default function DemoBanner() {
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    setDemo(isDemoMode());
    const onDemo = () => setDemo(true);
    window.addEventListener(DEMO_MODE_EVENT, onDemo);
    return () => window.removeEventListener(DEMO_MODE_EVENT, onDemo);
  }, []);

  if (!demo) return null;
  return (
    <div className="bg-amber-100 px-4 py-2 text-center text-xs font-medium text-amber-900">
      Demo mode — data stays in your browser. Log in with demo@demo.local /
      Demo123456! and try promo code SAVE10.
    </div>
  );
}
