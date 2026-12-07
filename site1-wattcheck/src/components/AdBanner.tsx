"use client";

import { useEffect } from "react";
import type { Locale } from "@/lib/i18n";
import { normalizeAdsenseClientId, normalizeAdsenseSlotId } from "@/lib/env";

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

export default function AdBanner({
  locale,
  format = "horizontal",
  className = "",
}: AdBannerProps) {
  const adsenseId = normalizeAdsenseClientId(process.env.NEXT_PUBLIC_ADSENSE_ID);
  const rawSlot =
    format === "rectangle"
      ? (process.env.NEXT_PUBLIC_ADSENSE_SLOT_RECTANGLE ??
        process.env.NEXT_PUBLIC_ADSENSE_SLOT_DEFAULT)
      : process.env.NEXT_PUBLIC_ADSENSE_SLOT_DEFAULT;
  const slotId = normalizeAdsenseSlotId(rawSlot);

  useEffect(() => {
    if (!adsenseId || !slotId) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // AdSense script not loaded or blocked by client browser
    }
  }, [adsenseId, slotId]);

  if (!adsenseId || !slotId) {
    return null;
  }

  return (
    <div
      className={`my-6 overflow-hidden rounded-xl border border-slate-200/80 bg-white p-2 text-center ${className}`}
      aria-label="Advertisement"
    >
      <div className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
        {locale === "ko" ? "광고 · SPONSORED" : "ADVERTISEMENT"}
      </div>
      <ins
        className="adsbygoogle block"
        style={{ display: "block" }}
        data-ad-client={adsenseId}
        data-ad-slot={slotId}
        data-ad-format={format === "rectangle" ? "rectangle" : "auto"}
        data-full-width-responsive="true"
      />
    </div>
  );
}
