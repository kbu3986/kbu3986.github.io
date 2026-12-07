"use client";

import { Car, Sparkles, Train } from "lucide-react";
import {
  GLOBAL_TAX_PRESETS,
  isGlobalTaxPresetId,
  type GlobalTaxPresetId,
} from "@/lib/calculator";
import { KOREAN_COMMUTE_ROUTES } from "@/lib/pseo-data";
import type { Locale } from "@/lib/site-config";
import {
  GLOBAL_SCENARIO_PRESETS,
  type GlobalScenarioId,
  type KoTransitMode,
} from "./useWorthMoveQueryState";

export interface PresetToolbarProps {
  locale: Locale;
  koTransitMode: KoTransitMode;
  selectedRouteSlug: string;
  taxPreset: GlobalTaxPresetId;
  offerTaxPreset: GlobalTaxPresetId;
  customTaxPct: number;
  onSelectKoTransitMode: (mode: KoTransitMode) => void;
  onSelectKoreanRoute: (slug: string, mode: KoTransitMode) => void;
  onSelectGlobalScenario: (id: GlobalScenarioId) => void;
  onSelectCurrentTaxPreset: (preset: GlobalTaxPresetId) => void;
  onSelectOfferTaxPreset: (preset: GlobalTaxPresetId) => void;
  onChangeCustomTaxPct: (pct: number) => void;
}

const FEATURED_KOREAN_ROUTES = KOREAN_COMMUTE_ROUTES.slice(0, 8);

export default function PresetToolbar({
  locale,
  koTransitMode,
  selectedRouteSlug,
  taxPreset,
  offerTaxPreset,
  customTaxPct,
  onSelectKoTransitMode,
  onSelectKoreanRoute,
  onSelectGlobalScenario,
  onSelectCurrentTaxPreset,
  onSelectOfferTaxPreset,
  onChangeCustomTaxPct,
}: PresetToolbarProps) {
  return (
    <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
      {locale === "ko" ? (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
              <Sparkles className="h-4 w-4 text-emerald-600" />
              원클릭 수도권 지옥철·자차 통근 프리셋 (이직 오퍼에 즉시 반영)
            </span>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => onSelectKoTransitMode("transit")}
                className={`flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                  koTransitMode === "transit"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Train className="h-3.5 w-3.5" /> 대중교통(K-패스)
              </button>
              <button
                type="button"
                onClick={() => onSelectKoTransitMode("driving")}
                className={`flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                  koTransitMode === "driving"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Car className="h-3.5 w-3.5" /> 자차(유류+톨+주차)
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {FEATURED_KOREAN_ROUTES.map((route) => {
              const active = selectedRouteSlug === route.slug;
              const mins =
                koTransitMode === "driving"
                  ? route.drivingOneWayMin
                  : route.transitOneWayMin;
              return (
                <button
                  key={route.slug}
                  type="button"
                  onClick={() => onSelectKoreanRoute(route.slug, koTransitMode)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? "border-emerald-600 bg-emerald-600 text-white shadow-xs"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400 hover:bg-white"
                  }`}
                >
                  {route.originKo.split("(")[0]}↔{route.destKo.split("·")[0]}{" "}
                  <span className="opacity-80">({mins}분)</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 text-xs font-extrabold text-slate-800">
              <Sparkles className="h-4 w-4 text-emerald-600" />
              Quick Viral Presets:
            </span>
            {GLOBAL_SCENARIO_PRESETS.map((scenario) => (
              <button
                key={scenario.id}
                type="button"
                onClick={() => onSelectGlobalScenario(scenario.id)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-slate-400 hover:bg-white"
              >
                {scenario.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="tax-preset-select"
              className="whitespace-nowrap text-xs font-bold text-slate-600"
            >
              Current Tax:
            </label>
            <select
              id="tax-preset-select"
              value={taxPreset}
              onChange={(e) => {
                const next = e.target.value;
                if (isGlobalTaxPresetId(next)) {
                  onSelectCurrentTaxPreset(next);
                }
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-emerald-600 focus:outline-none"
            >
              {GLOBAL_TAX_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.shortLabel}
                </option>
              ))}
            </select>

            <label
              htmlFor="offer-tax-preset-select"
              className="whitespace-nowrap text-xs font-bold text-slate-600"
            >
              Offer Tax:
            </label>
            <select
              id="offer-tax-preset-select"
              value={offerTaxPreset}
              onChange={(e) => {
                const next = e.target.value;
                if (isGlobalTaxPresetId(next)) {
                  onSelectOfferTaxPreset(next);
                }
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-emerald-600 focus:outline-none"
            >
              {GLOBAL_TAX_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.shortLabel}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {locale === "en" &&
        (taxPreset === "CUSTOM" || offerTaxPreset === "CUSTOM") && (
          <div className="mt-3 flex items-center gap-3 border-t border-slate-100 pt-3">
            <label
              htmlFor="custom-tax-slider"
              className="text-xs font-bold text-slate-700"
            >
              Custom Effective Tax Rate: {customTaxPct}%
            </label>
            <input
              id="custom-tax-slider"
              type="range"
              min={0}
              max={55}
              step={0.5}
              value={customTaxPct}
              onChange={(e) => onChangeCustomTaxPct(Number(e.target.value))}
              className="h-2 w-48 accent-emerald-600"
            />
          </div>
        )}
    </div>
  );
}
