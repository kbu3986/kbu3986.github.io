"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  RotateCcw,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  formatCurrency,
  formatHourly,
  type ComparisonResult,
  type GlobalTaxPresetId,
} from "@/lib/calculator";
import type { Locale } from "@/lib/site-config";

export interface VerdictKpiGridProps {
  locale: Locale;
  result: ComparisonResult;
  taxPreset: GlobalTaxPresetId;
  offerTaxPreset: GlobalTaxPresetId;
  offerCurrencySymbol: string;
  isPositive: boolean;
  onReset: () => void;
}

export default function VerdictKpiGrid({
  locale,
  result,
  taxPreset,
  offerTaxPreset,
  offerCurrencySymbol,
  isPositive,
  onReset,
}: VerdictKpiGridProps) {
  const isLossTier =
    result.verdictTier === "brutal-loss" || result.verdictTier === "trap";

  return (
    <>
      {/* Brutal Verdict Card */}
      <div
        className={`rounded-3xl border-2 p-6 shadow-sm ${
          isLossTier
            ? "border-rose-300 bg-gradient-to-br from-rose-50 via-white to-rose-50/40"
            : result.verdictTier === "barely-even"
              ? "border-amber-300 bg-gradient-to-br from-amber-50 via-white to-amber-50/40"
              : "border-emerald-400 bg-gradient-to-br from-emerald-50 via-white to-emerald-50/40"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold tracking-wide ${
              isLossTier
                ? "bg-rose-600 text-white"
                : result.verdictTier === "barely-even"
                  ? "bg-amber-500 text-slate-950"
                  : "bg-emerald-600 text-white"
            }`}
          >
            {isPositive ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5" />
            )}
            {result.verdictBadge}
          </span>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {locale === "ko" ? "초기화" : "Reset"}
          </button>
        </div>

        <h2 className="mt-3 text-xl font-black leading-snug text-slate-900 sm:text-2xl">
          {result.verdictHeadline}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          {result.verdictDetail}
        </p>

        {/* Break-Even Salary Highlight Box */}
        <div className="mt-5 rounded-2xl border border-slate-900/10 bg-slate-900 p-4 text-white">
          <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
            {locale === "ko"
              ? "손익분기점 (최소 본전 연봉)"
              : "Break-Even Gross Salary Needed"}
          </p>
          <p className="mt-1 text-base font-bold leading-relaxed sm:text-lg">
            {locale === "ko" ? (
              <>
                이 통근 거리·야근을 감수하려면 최소 연봉{" "}
                <span className="text-xl font-black text-amber-300 underline decoration-amber-400/60 underline-offset-4">
                  {result.breakEvenGrossInputUnit.toLocaleString("ko-KR")}만원
                </span>{" "}
                이상 받아야 현 직장 시급과 본전입니다.
              </>
            ) : (
              <>
                To break even on this commute &amp; overtime, your new offer
                must pay at least{" "}
                <span className="text-xl font-black text-amber-300 underline decoration-amber-400/60 underline-offset-4">
                  {offerCurrencySymbol}
                  {result.breakEvenGrossInputUnit.toLocaleString("en-US")}
                </span>{" "}
                /yr gross.
              </>
            )}
          </p>
        </div>
      </div>

      {/* 4 KPI Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        {/* True Hourly Comparison */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>
              {locale === "ko" ? "내 진짜 시급 변화" : "TRUE HOURLY WAGE"}
            </span>
            {isPositive ? (
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            ) : (
              <TrendingDown className="h-4 w-4 text-rose-600" />
            )}
          </div>
          <div className="mt-2 flex items-baseline gap-2 tabular-nums">
            <span className="text-sm font-bold text-slate-400 line-through">
              {formatHourly(
                result.current.trueHourlyBase,
                locale,
                false,
                taxPreset
              )}
            </span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
            <span className="text-2xl font-black text-slate-900">
              {formatHourly(
                result.offer.trueHourlyBase,
                locale,
                false,
                offerTaxPreset
              )}
            </span>
          </div>
          <p
            className={`mt-1 text-xs font-extrabold tabular-nums ${
              isPositive ? "text-emerald-700" : "text-rose-700"
            }`}
          >
            {formatHourly(
              result.trueHourlyDeltaBase,
              locale,
              true,
              offerTaxPreset
            )}
            /{locale === "ko" ? "시간" : "hr"} (
            {result.trueHourlyDeltaPct >= 0 ? "+" : ""}
            {result.trueHourlyDeltaPct.toFixed(1)}%)
          </p>
        </div>

        {/* Net Monthly Take-home */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>
              {locale === "ko"
                ? "월 실수령액 (세후 통장 입금액)"
                : "MONTHLY NET TAKE-HOME"}
            </span>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
              {locale === "ko" ? "2026 4대보험" : "AFTER TAX"}
            </span>
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900 tabular-nums">
            {formatCurrency(result.offer.monthlyNetTakeHomeBase, locale, {
              taxPreset: offerTaxPreset,
            })}
          </p>
          <p
            className={`mt-1 text-xs font-bold tabular-nums ${
              result.monthlyTakeHomeDeltaBase >= 0
                ? "text-emerald-700"
                : "text-rose-700"
            }`}
          >
            {locale === "ko" ? "현 직장 대비 월 " : "vs Current: "}
            {formatCurrency(result.monthlyTakeHomeDeltaBase, locale, {
              showSign: true,
              taxPreset: offerTaxPreset,
            })}
          </p>
        </div>

        {/* Annual Hours Lost */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>
              {locale === "ko"
                ? "연간 길바닥+야근 헌납 시간"
                : "ANNUAL COMMUTE + OT LOST"}
            </span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900 tabular-nums">
            {Math.round(result.offer.annualLostHours).toLocaleString()}{" "}
            <span className="text-base font-bold text-slate-500">
              {locale === "ko" ? "시간/년" : "hrs/yr"}
            </span>
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-600 tabular-nums">
            {locale === "ko"
              ? `24시간 기준 연 ${(
                  result.offer.annualLostHours / 24
                ).toFixed(1)}일 증발 (현 직장 대비 ${
                  result.lostHoursDelta >= 0 ? "+" : ""
                }${Math.round(result.lostHoursDelta)}시간)`
              : `Equals ${(result.offer.annualLostHours / 24).toFixed(
                  1
                )} full 24h days/yr (${
                  result.lostHoursDelta >= 0 ? "+" : ""
                }${Math.round(result.lostHoursDelta)} hrs vs current)`}
          </p>
        </div>

        {/* Real Annual Disposable Cash Delta */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500">
            <span>
              {locale === "ko"
                ? "교통비·복지 반영 순수 연소득 증감"
                : "REAL ANNUAL CASH GAIN"}
            </span>
            <Flame className="h-4 w-4 text-orange-500" />
          </div>
          <p
            className={`mt-2 text-2xl font-black tabular-nums ${
              result.realAnnualNetDeltaBase >= 0
                ? "text-emerald-700"
                : "text-rose-700"
            }`}
          >
            {formatCurrency(result.realAnnualNetDeltaBase, locale, {
              showSign: true,
              compact: locale === "ko",
              taxPreset: offerTaxPreset,
            })}
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-600 tabular-nums">
            {locale === "ko"
              ? `연간 교통비 지출: ${formatCurrency(
                  result.offer.annualCommuteCostBase,
                  "ko",
                  { compact: true }
                )}`
              : `Annual commute spend: ${formatCurrency(
                  result.offer.annualCommuteCostBase,
                  "en",
                  { taxPreset: offerTaxPreset }
                )}/yr`}
          </p>
        </div>
      </div>
    </>
  );
}
