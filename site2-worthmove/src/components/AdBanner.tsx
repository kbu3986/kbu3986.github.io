"use client";

import { useEffect } from "react";
import type { Locale } from "@/lib/site-config";
import {
  normalizeAdsenseClientId,
  normalizeAdsenseSlotId,
} from "@/lib/monetization-env";

interface AdBannerProps {
  locale: Locale;
  position?: "above-fold" | "below-receipt";
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export default function AdBanner({
  locale,
  position = "above-fold",
}: AdBannerProps) {
  const adsenseClientId = normalizeAdsenseClientId(
    process.env.NEXT_PUBLIC_ADSENSE_ID
  );
  const rawSlot =
    position === "below-receipt"
      ? (process.env.NEXT_PUBLIC_ADSENSE_SLOT_BOTTOM ??
        process.env.NEXT_PUBLIC_ADSENSE_SLOT_DEFAULT)
      : (process.env.NEXT_PUBLIC_ADSENSE_SLOT_TOP ??
        process.env.NEXT_PUBLIC_ADSENSE_SLOT_DEFAULT);
  const slotId = normalizeAdsenseSlotId(rawSlot);

  useEffect(() => {
    if (!adsenseClientId || !slotId) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ignore duplicate push on hot reload or blocked script
    }
  }, [adsenseClientId, slotId]);

  if (!adsenseClientId || !slotId) {
    return null;
  }

  return (
    <aside
      aria-label={
        locale === "ko" ? "스폰서 광고 영역" : "Sponsored Advertisement"
      }
      className="my-6 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs"
    >
      <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-widest text-slate-400">
        <span>
          {locale === "ko" ? "AD · 금융/커리어 스폰서" : "ADVERTISEMENT · FINANCE"}
        </span>
      </div>
      <div className="min-h-[90px] w-full overflow-hidden">
        <ins
          className="adsbygoogle block"
          style={{ display: "block", minHeight: "90px" }}
          data-ad-client={adsenseClientId}
          data-ad-slot={slotId}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
}
