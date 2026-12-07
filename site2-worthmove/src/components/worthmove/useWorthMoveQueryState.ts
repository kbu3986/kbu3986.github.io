"use client";

import { useMemo, useState } from "react";
import {
  compareJobs,
  getCurrencySymbolForPreset,
  isGlobalTaxPresetId,
  type GlobalTaxPresetId,
  type JobInput,
} from "@/lib/calculator";
import { KOREAN_COMMUTE_ROUTES } from "@/lib/pseo-data";
import type { Locale } from "@/lib/site-config";

export type KoTransitMode = "transit" | "driving";
export type GlobalScenarioId = "rto-trap" | "big-jump" | "ca-to-tx";

export interface GlobalScenarioPreset {
  id: GlobalScenarioId;
  label: string;
  taxPreset: GlobalTaxPresetId;
  offerTaxPreset: GlobalTaxPresetId;
  current: JobInput;
  offer: JobInput;
}

export const DEFAULT_CURRENT_EN: JobInput = {
  annualGross: 110000,
  oneWayCommuteMinutes: 0,
  wfhDaysPerWeek: 5,
  monthlyCommuteCost: 0,
  weeklyOvertimeHours: 2,
  annualPerks: 4500,
};

export const DEFAULT_OFFER_EN: JobInput = {
  annualGross: 130000,
  oneWayCommuteMinutes: 55,
  wfhDaysPerWeek: 0,
  monthlyCommuteCost: 360,
  weeklyOvertimeHours: 5,
  annualPerks: 4500,
};

export const DEFAULT_CURRENT_KO: JobInput = {
  annualGross: 5200,
  oneWayCommuteMinutes: 25,
  wfhDaysPerWeek: 2,
  monthlyCommuteCost: 65000,
  weeklyOvertimeHours: 2,
  annualPerks: 100,
  monthlyNonTaxableManwon: 20,
};

export const DEFAULT_OFFER_KO: JobInput = {
  annualGross: 6200,
  oneWayCommuteMinutes: 68,
  wfhDaysPerWeek: 0,
  monthlyCommuteCost: 118000,
  weeklyOvertimeHours: 6,
  annualPerks: 100,
  monthlyNonTaxableManwon: 20,
};

export const GLOBAL_SCENARIO_PRESETS: readonly GlobalScenarioPreset[] = [
  {
    id: "rto-trap",
    label: "$110k Remote → $130k 5-Day RTO",
    taxPreset: "US-AVG",
    offerTaxPreset: "US-AVG",
    current: {
      annualGross: 110000,
      oneWayCommuteMinutes: 0,
      wfhDaysPerWeek: 5,
      monthlyCommuteCost: 0,
      weeklyOvertimeHours: 2,
      annualPerks: 4500,
    },
    offer: {
      annualGross: 130000,
      oneWayCommuteMinutes: 55,
      wfhDaysPerWeek: 0,
      monthlyCommuteCost: 360,
      weeklyOvertimeHours: 5,
      annualPerks: 4500,
    },
  },
  {
    id: "big-jump",
    label: "$95k → $140k NYC Hybrid",
    taxPreset: "US-NY",
    offerTaxPreset: "US-NY",
    current: {
      annualGross: 95000,
      oneWayCommuteMinutes: 30,
      wfhDaysPerWeek: 2,
      monthlyCommuteCost: 132,
      weeklyOvertimeHours: 3,
      annualPerks: 3000,
    },
    offer: {
      annualGross: 140000,
      oneWayCommuteMinutes: 45,
      wfhDaysPerWeek: 2,
      monthlyCommuteCost: 132,
      weeklyOvertimeHours: 4,
      annualPerks: 7000,
    },
  },
  {
    id: "ca-to-tx",
    label: "$145k CA Commuter → TX 0% Tax Hybrid",
    taxPreset: "US-CA",
    offerTaxPreset: "US-TX",
    current: {
      annualGross: 145000,
      oneWayCommuteMinutes: 45,
      wfhDaysPerWeek: 2,
      monthlyCommuteCost: 280,
      weeklyOvertimeHours: 5,
      annualPerks: 6000,
    },
    offer: {
      annualGross: 145000,
      oneWayCommuteMinutes: 20,
      wfhDaysPerWeek: 3,
      monthlyCommuteCost: 140,
      weeklyOvertimeHours: 2,
      annualPerks: 6000,
    },
  },
];

export interface ParsedWorthMoveState {
  current: JobInput;
  offer: JobInput;
  taxPreset: GlobalTaxPresetId;
  offerTaxPreset: GlobalTaxPresetId;
  customTaxPct: number;
}

export function parseInitialFromSearch(
  searchString: string,
  baseCurrent: JobInput,
  baseOffer: JobInput,
  initialTaxPreset: GlobalTaxPresetId
): ParsedWorthMoveState {
  if (!searchString) {
    return {
      current: baseCurrent,
      offer: baseOffer,
      taxPreset: initialTaxPreset,
      offerTaxPreset: initialTaxPreset,
      customTaxPct: 27,
    };
  }
  const sp = new URLSearchParams(searchString);
  if (!sp.has("cs") && !sp.has("ns")) {
    return {
      current: baseCurrent,
      offer: baseOffer,
      taxPreset: initialTaxPreset,
      offerTaxPreset: initialTaxPreset,
      customTaxPct: 27,
    };
  }

  const num = (key: string, fallback: number) => {
    const raw = sp.get(key);
    if (raw === null || raw === "") return fallback;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : fallback;
  };

  const txRaw = sp.get("tx");
  const validTx: GlobalTaxPresetId = isGlobalTaxPresetId(txRaw)
    ? txRaw
    : initialTaxPreset;
  const otxRaw = sp.get("otx");
  const validOtx: GlobalTaxPresetId = isGlobalTaxPresetId(otxRaw)
    ? otxRaw
    : validTx;

  return {
    current: {
      ...baseCurrent,
      annualGross: num("cs", baseCurrent.annualGross),
      oneWayCommuteMinutes: num("cc", baseCurrent.oneWayCommuteMinutes),
      wfhDaysPerWeek: num("cw", baseCurrent.wfhDaysPerWeek),
      monthlyCommuteCost: num("cm", baseCurrent.monthlyCommuteCost),
      weeklyOvertimeHours: num("co", baseCurrent.weeklyOvertimeHours),
      annualPerks: num("cp", baseCurrent.annualPerks),
      monthlyNonTaxableManwon: num(
        "cnt",
        baseCurrent.monthlyNonTaxableManwon ?? 20
      ),
    },
    offer: {
      ...baseOffer,
      annualGross: num("ns", baseOffer.annualGross),
      oneWayCommuteMinutes: num("nc", baseOffer.oneWayCommuteMinutes),
      wfhDaysPerWeek: num("nw", baseOffer.wfhDaysPerWeek),
      monthlyCommuteCost: num("nm", baseOffer.monthlyCommuteCost),
      weeklyOvertimeHours: num("no", baseOffer.weeklyOvertimeHours),
      annualPerks: num("np", baseOffer.annualPerks),
      monthlyNonTaxableManwon: num(
        "nnt",
        baseOffer.monthlyNonTaxableManwon ?? 20
      ),
    },
    taxPreset: validTx,
    offerTaxPreset: validOtx,
    customTaxPct: sp.has("ct") ? num("ct", 27) : 27,
  };
}

export function buildWorthMoveShareUrl(
  origin: string,
  pathname: string,
  paramsInput: {
    locale: Locale;
    currentJob: JobInput;
    offerJob: JobInput;
    taxPreset: GlobalTaxPresetId;
    offerTaxPreset: GlobalTaxPresetId;
    customTaxPct: number;
  }
): string {
  const { locale, currentJob, offerJob, taxPreset, offerTaxPreset, customTaxPct } =
    paramsInput;
  const params = new URLSearchParams({
    cs: String(currentJob.annualGross),
    ns: String(offerJob.annualGross),
    cc: String(currentJob.oneWayCommuteMinutes),
    nc: String(offerJob.oneWayCommuteMinutes),
    cw: String(currentJob.wfhDaysPerWeek),
    nw: String(offerJob.wfhDaysPerWeek),
    cm: String(currentJob.monthlyCommuteCost),
    nm: String(offerJob.monthlyCommuteCost),
    co: String(currentJob.weeklyOvertimeHours),
    no: String(offerJob.weeklyOvertimeHours),
    cp: String(currentJob.annualPerks),
    np: String(offerJob.annualPerks),
  });
  if (locale === "ko") {
    params.set("cnt", String(currentJob.monthlyNonTaxableManwon ?? 20));
    params.set("nnt", String(offerJob.monthlyNonTaxableManwon ?? 20));
  } else {
    params.set("tx", taxPreset);
    if (offerTaxPreset !== taxPreset) {
      params.set("otx", offerTaxPreset);
    }
    if (taxPreset === "CUSTOM" || offerTaxPreset === "CUSTOM") {
      params.set("ct", String(customTaxPct));
    }
  }
  return `${origin}${pathname}?${params.toString()}`;
}

export interface UseWorthMoveQueryStateOptions {
  locale: Locale;
  initialCurrent?: Partial<JobInput>;
  initialOffer?: Partial<JobInput>;
  initialTaxPreset?: GlobalTaxPresetId;
  searchString: string;
}

export function useWorthMoveQueryState({
  locale,
  initialCurrent,
  initialOffer,
  initialTaxPreset = "US-AVG",
  searchString,
}: UseWorthMoveQueryStateOptions) {
  const baseCurrent = useMemo<JobInput>(
    () => ({
      ...(locale === "ko" ? DEFAULT_CURRENT_KO : DEFAULT_CURRENT_EN),
      ...initialCurrent,
    }),
    [locale, initialCurrent]
  );

  const baseOffer = useMemo<JobInput>(
    () => ({
      ...(locale === "ko" ? DEFAULT_OFFER_KO : DEFAULT_OFFER_EN),
      ...initialOffer,
    }),
    [locale, initialOffer]
  );

  const hydrated = useMemo(
    () =>
      parseInitialFromSearch(
        searchString,
        baseCurrent,
        baseOffer,
        initialTaxPreset
      ),
    [searchString, baseCurrent, baseOffer, initialTaxPreset]
  );

  const [currentJob, setCurrentJob] = useState<JobInput>(hydrated.current);
  const [offerJob, setOfferJob] = useState<JobInput>(hydrated.offer);
  const [taxPreset, setTaxPreset] = useState<GlobalTaxPresetId>(
    hydrated.taxPreset
  );
  const [offerTaxPreset, setOfferTaxPreset] = useState<GlobalTaxPresetId>(
    hydrated.offerTaxPreset
  );
  const [customTaxPct, setCustomTaxPct] = useState<number>(
    hydrated.customTaxPct
  );
  const [koTransitMode, setKoTransitMode] = useState<KoTransitMode>("transit");
  const [selectedRouteSlug, setSelectedRouteSlug] = useState<string>("");
  const [copiedLink, setCopiedLink] = useState(false);

  const result = useMemo(
    () =>
      compareJobs(
        currentJob,
        offerJob,
        locale,
        taxPreset,
        customTaxPct,
        offerTaxPreset
      ),
    [currentJob, offerJob, locale, taxPreset, customTaxPct, offerTaxPreset]
  );

  const currentCurrencySymbol = getCurrencySymbolForPreset(taxPreset);
  const offerCurrencySymbol = getCurrencySymbolForPreset(offerTaxPreset);

  const applyKoreanRoutePreset = (
    slug: string,
    mode: KoTransitMode = koTransitMode
  ) => {
    const found = KOREAN_COMMUTE_ROUTES.find((r) => r.slug === slug);
    if (!found) return;
    setSelectedRouteSlug(slug);
    setOfferJob((prev) => ({
      ...prev,
      oneWayCommuteMinutes:
        mode === "driving" ? found.drivingOneWayMin : found.transitOneWayMin,
      monthlyCommuteCost:
        mode === "driving" ? found.monthlyDrivingKRW : found.monthlyTransitKRW,
      wfhDaysPerWeek: 0,
    }));
  };

  const handleSelectKoTransitMode = (mode: KoTransitMode) => {
    setKoTransitMode(mode);
    if (selectedRouteSlug) {
      applyKoreanRoutePreset(selectedRouteSlug, mode);
    }
  };

  const applyGlobalScenario = (id: GlobalScenarioId) => {
    const preset = GLOBAL_SCENARIO_PRESETS.find((s) => s.id === id);
    if (!preset) return;
    setTaxPreset(preset.taxPreset);
    setOfferTaxPreset(preset.offerTaxPreset);
    setCurrentJob(preset.current);
    setOfferJob(preset.offer);
  };

  const handleSelectCurrentTaxPreset = (next: GlobalTaxPresetId) => {
    const wasSame = offerTaxPreset === taxPreset;
    setTaxPreset(next);
    if (wasSame) {
      setOfferTaxPreset(next);
    }
  };

  const handleCopyShareLink = async () => {
    if (typeof window === "undefined") return;
    const shareUrl = buildWorthMoveShareUrl(
      window.location.origin,
      window.location.pathname,
      {
        locale,
        currentJob,
        offerJob,
        taxPreset,
        offerTaxPreset,
        customTaxPct,
      }
    );
    window.history.replaceState(null, "", shareUrl);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      const el = document.createElement("textarea");
      el.value = shareUrl;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleReset = () => {
    setCurrentJob(baseCurrent);
    setOfferJob(baseOffer);
    setTaxPreset(initialTaxPreset);
    setOfferTaxPreset(initialTaxPreset);
    setSelectedRouteSlug("");
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", window.location.pathname);
    }
  };

  return {
    currentJob,
    setCurrentJob,
    offerJob,
    setOfferJob,
    taxPreset,
    offerTaxPreset,
    setOfferTaxPreset,
    customTaxPct,
    setCustomTaxPct,
    koTransitMode,
    selectedRouteSlug,
    copiedLink,
    result,
    currentCurrencySymbol,
    offerCurrencySymbol,
    applyKoreanRoutePreset,
    handleSelectKoTransitMode,
    applyGlobalScenario,
    handleSelectCurrentTaxPreset,
    handleCopyShareLink,
    handleReset,
  };
}
