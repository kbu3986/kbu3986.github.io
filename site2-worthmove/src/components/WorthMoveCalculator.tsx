"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  formatCurrency,
  type GlobalTaxPresetId,
  type JobInput,
} from "@/lib/calculator";
import type { Locale } from "@/lib/site-config";
import AdBanner from "./AdBanner";
import JobInputCard from "./worthmove/JobInputCard";
import KoreanTaxTable from "./worthmove/KoreanTaxTable";
import PresetToolbar from "./worthmove/PresetToolbar";
import ThermalReceiptCard from "./worthmove/ThermalReceiptCard";
import { useWorthMoveQueryState } from "./worthmove/useWorthMoveQueryState";
import VerdictKpiGrid from "./worthmove/VerdictKpiGrid";

export interface WorthMoveCalculatorProps {
  locale: Locale;
  initialCurrent?: Partial<JobInput>;
  initialOffer?: Partial<JobInput>;
  initialTaxPreset?: GlobalTaxPresetId;
  compactHeader?: boolean;
}

function WorthMoveSearchBoundary(props: WorthMoveCalculatorProps) {
  const searchParams = useSearchParams();
  const searchString = searchParams.toString();
  return (
    <WorthMoveCalculatorInner
      key={searchString || "default"}
      {...props}
      searchString={searchString}
    />
  );
}

export default function WorthMoveCalculator(props: WorthMoveCalculatorProps) {
  return (
    <Suspense
      fallback={<WorthMoveCalculatorInner {...props} searchString="" />}
    >
      <WorthMoveSearchBoundary {...props} />
    </Suspense>
  );
}

function WorthMoveCalculatorInner({
  locale,
  initialCurrent,
  initialOffer,
  initialTaxPreset = "US-AVG",
  searchString,
}: WorthMoveCalculatorProps & { searchString: string }) {
  const {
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
  } = useWorthMoveQueryState({
    locale,
    initialCurrent,
    initialOffer,
    initialTaxPreset,
    searchString,
  });

  const isPositive = result.trueHourlyDeltaBase >= 0;

  return (
    <div id="calculator" className="scroll-mt-20">
      <PresetToolbar
        locale={locale}
        koTransitMode={koTransitMode}
        selectedRouteSlug={selectedRouteSlug}
        taxPreset={taxPreset}
        offerTaxPreset={offerTaxPreset}
        customTaxPct={customTaxPct}
        onSelectKoTransitMode={handleSelectKoTransitMode}
        onSelectKoreanRoute={applyKoreanRoutePreset}
        onSelectGlobalScenario={applyGlobalScenario}
        onSelectCurrentTaxPreset={handleSelectCurrentTaxPreset}
        onSelectOfferTaxPreset={setOfferTaxPreset}
        onChangeCustomTaxPct={setCustomTaxPct}
      />

      {/* Side-by-Side Job Input Cards */}
      <div className="grid gap-5 lg:grid-cols-2">
        <JobInputCard
          locale={locale}
          variant="current"
          title={
            locale === "ko"
              ? "현재 직장 (또는 재택 기준)"
              : "Current Job (or Remote Baseline)"
          }
          subtitle={
            locale === "ko"
              ? `2026 월 실수령 ${formatCurrency(
                  result.current.monthlyNetTakeHomeBase,
                  "ko"
                )} (공제율 ${result.current.effectiveTaxRatePct.toFixed(1)}%)`
              : `Est. Net Monthly: ${formatCurrency(
                  result.current.monthlyNetTakeHomeBase,
                  "en",
                  { taxPreset }
                )} (${result.current.effectiveTaxRatePct.toFixed(1)}% eff. tax)`
          }
          currencySymbol={currentCurrencySymbol}
          job={currentJob}
          onChange={setCurrentJob}
        />

        <JobInputCard
          locale={locale}
          variant="offer"
          title={
            locale === "ko"
              ? "이직 오퍼 (또는 출근 전환 조건)"
              : "New Offer (or Return-to-Office)"
          }
          subtitle={
            locale === "ko"
              ? `2026 월 실수령 ${formatCurrency(
                  result.offer.monthlyNetTakeHomeBase,
                  "ko"
                )} (공제율 ${result.offer.effectiveTaxRatePct.toFixed(1)}%)`
              : `Est. Net Monthly: ${formatCurrency(
                  result.offer.monthlyNetTakeHomeBase,
                  "en",
                  { taxPreset: offerTaxPreset }
                )} (${result.offer.effectiveTaxRatePct.toFixed(1)}% eff. tax)`
          }
          currencySymbol={offerCurrencySymbol}
          job={offerJob}
          onChange={setOfferJob}
        />
      </div>

      {/* Above-Fold High-Visibility Finance Ad Slot */}
      <AdBanner locale={locale} position="above-fold" />

      {/* Brutal Verdict Banner + KPI Grid + Viral Receipt Card */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <VerdictKpiGrid
            locale={locale}
            result={result}
            taxPreset={taxPreset}
            offerTaxPreset={offerTaxPreset}
            offerCurrencySymbol={offerCurrencySymbol}
            isPositive={isPositive}
            onReset={handleReset}
          />

          {locale === "ko" &&
            result.current.koreanBreakdown &&
            result.offer.koreanBreakdown && (
              <KoreanTaxTable
                currentBreakdown={result.current.koreanBreakdown}
                offerBreakdown={result.offer.koreanBreakdown}
              />
            )}
        </div>

        <div className="lg:col-span-5">
          <ThermalReceiptCard
            locale={locale}
            result={result}
            currentJob={currentJob}
            offerJob={offerJob}
            taxPreset={taxPreset}
            offerTaxPreset={offerTaxPreset}
            isPositive={isPositive}
            copiedLink={copiedLink}
            onCopyShareLink={handleCopyShareLink}
          />
        </div>
      </div>

      {/* Below-Receipt AdSense Slot */}
      <AdBanner locale={locale} position="below-receipt" />
    </div>
  );
}
