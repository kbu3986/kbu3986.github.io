"use client";

import { useEffect } from "react";
import {
  ADSENSE_CLIENT_ID,
  normalizeAdsenseSlotId,
} from "@/lib/i18n";
import { Locale } from "@/lib/types";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

interface AdBannerProps {
  locale: Locale;
  format?: "horizontal" | "rectangle";
  className?: string;
}

export function AdBanner({
  locale,
  format = "horizontal",
  className = "",
}: AdBannerProps) {
  const rawSlot =
    format === "rectangle"
      ? (process.env.NEXT_PUBLIC_ADSENSE_SLOT_RECTANGLE ??
        process.env.NEXT_PUBLIC_ADSENSE_SLOT_DEFAULT)
      : process.env.NEXT_PUBLIC_ADSENSE_SLOT_DEFAULT;
  const slotId = normalizeAdsenseSlotId(rawSlot);

  useEffect(() => {
    if (!ADSENSE_CLIENT_ID || !slotId) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // AdSense script not loaded or blocked by client browser
    }
  }, [slotId]);

  if (!ADSENSE_CLIENT_ID || !slotId) {
    return null;
  }

  return (
    <div
      className={`my-6 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2 text-center ${className}`}
      aria-label="Advertisement"
    >
      <div className="mb-1 text-[10px] font-medium uppercase tracking-widest text-slate-400">
        {locale === "ko" ? "광고 · 스폰서" : "Advertisement"}
      </div>
      <ins
        className="adsbygoogle block"
        style={{ display: "block" }}
        data-ad-client={ADSENSE_CLIENT_ID}
        data-ad-slot={slotId}
        data-ad-format={format === "rectangle" ? "rectangle" : "auto"}
        data-full-width-responsive="true"
      />
    </div>
  );
}
