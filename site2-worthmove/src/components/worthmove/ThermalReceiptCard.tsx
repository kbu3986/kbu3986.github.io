"use client";

import { useState } from "react";
import { Check, Copy, Download, Share2 } from "lucide-react";
import {
  formatCurrency,
  formatHourly,
  type ComparisonResult,
  type GlobalTaxPresetId,
  type JobInput,
} from "@/lib/calculator";
import { downloadReceiptPng } from "@/lib/receipt-canvas";
import type { Locale } from "@/lib/site-config";

export interface ThermalReceiptCardProps {
  locale: Locale;
  result: ComparisonResult;
  currentJob: JobInput;
  offerJob: JobInput;
  taxPreset: GlobalTaxPresetId;
  offerTaxPreset: GlobalTaxPresetId;
  isPositive: boolean;
  copiedLink: boolean;
  onCopyShareLink: () => void;
}

const BARCODE_WIDTHS = [
  3, 1, 4, 2, 1, 3, 2, 4, 1, 2, 3, 1, 4, 2, 2, 3, 1, 4, 1, 3, 2, 1, 3, 2,
] as const;

export default function ThermalReceiptCard({
  locale,
  result,
  currentJob,
  offerJob,
  taxPreset,
  offerTaxPreset,
  isPositive,
  copiedLink,
  onCopyShareLink,
}: ThermalReceiptCardProps) {
  const [downloading, setDownloading] = useState(false);

  const handleDownloadPng = () => {
    setDownloading(true);
    try {
      downloadReceiptPng(result, locale);
    } finally {
      setTimeout(() => setDownloading(false), 600);
    }
  };

  return (
    <div className="rounded-3xl bg-slate-900 p-4 shadow-xl sm:p-5">
      {/* Physical Thermal Paper Card */}
      <div className="relative overflow-hidden rounded-t-sm rounded-b-sm bg-[#faf8f3] px-5 py-6 text-slate-900 shadow-inner font-receipt">
        <div className="mb-4 flex justify-between border-b-2 border-dashed border-slate-300 pb-3 text-center">
          <div className="w-full">
            <p className="text-base font-black tracking-tight text-slate-950">
              {locale === "ko"
                ? "이직손익판독기 팩폭 영수증"
                : "WORTHMOVE AUDIT RECEIPT"}
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
              {locale === "ko"
                ? "2026 세후 실수령 · 통근시간 · 실질시급 명세"
                : "ITEMIZED RAISE vs. TAX & COMMUTE AUDIT"}
            </p>
          </div>
        </div>

        {/* Job A vs Job B Header */}
        <div className="mb-3 grid grid-cols-2 gap-2 border-b border-dashed border-slate-300 pb-3 text-xs">
          <div>
            <p className="text-[10px] font-bold text-slate-500">
              {locale === "ko" ? "[현 직장]" : "[CURRENT]"}
            </p>
            <p className="text-sm font-extrabold">
              {formatCurrency(result.current.annualGrossBase, locale, {
                compact: true,
                taxPreset,
              })}
            </p>
            <p className="text-[11px] text-slate-600">
              {locale === "ko"
                ? `편도 ${currentJob.oneWayCommuteMinutes}분 · 주${result.current.officeDaysPerWeek}일 출근`
                : `${currentJob.oneWayCommuteMinutes}m 1-way · ${result.current.officeDaysPerWeek}d office`}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold text-slate-500">
              {locale === "ko" ? "[이직 오퍼]" : "[NEW OFFER]"}
            </p>
            <p className="text-sm font-extrabold">
              {formatCurrency(result.offer.annualGrossBase, locale, {
                compact: true,
                taxPreset: offerTaxPreset,
              })}
            </p>
            <p className="text-[11px] text-slate-600">
              {locale === "ko"
                ? `편도 ${offerJob.oneWayCommuteMinutes}분 · 주${result.offer.officeDaysPerWeek}일 출근`
                : `${offerJob.oneWayCommuteMinutes}m 1-way · ${result.offer.officeDaysPerWeek}d office`}
            </p>
          </div>
        </div>

        {/* Itemized Receipt Lines */}
        <dl className="space-y-2 text-xs tabular-nums">
          <div className="flex justify-between">
            <dt className="text-slate-600">
              {locale === "ko" ? "명목 연봉 증감" : "Nominal Raise"}
            </dt>
            <dd className="font-bold text-slate-900">
              {formatCurrency(result.nominalGrossDeltaBase, locale, {
                showSign: true,
                compact: locale === "ko",
                taxPreset: offerTaxPreset,
              })}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-600">
              {locale === "ko" ? "세금·4대보험 증가분" : "Tax Bite"}
            </dt>
            <dd
              className={`font-bold ${
                result.taxDeltaBase > 0 ? "text-rose-700" : "text-emerald-700"
              }`}
            >
              {formatCurrency(-result.taxDeltaBase, locale, {
                showSign: true,
                compact: locale === "ko",
                taxPreset: offerTaxPreset,
              })}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-600">
              {locale === "ko" ? "교통·주유비 증감" : "Transit / Gas Drain"}
            </dt>
            <dd
              className={`font-bold ${
                result.commuteCostDeltaBase > 0
                  ? "text-rose-700"
                  : "text-emerald-700"
              }`}
            >
              {formatCurrency(-result.commuteCostDeltaBase, locale, {
                showSign: true,
                compact: locale === "ko",
                taxPreset: offerTaxPreset,
              })}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-600">
              {locale === "ko" ? "통근+야근 시간 세금" : "Commute Time Tax"}
            </dt>
            <dd
              className={`font-bold ${
                result.lostHoursDelta > 0 ? "text-rose-700" : "text-emerald-700"
              }`}
            >
              {result.lostHoursDelta > 0 ? "+" : ""}
              {Math.round(result.lostHoursDelta)}{" "}
              {locale === "ko" ? "시간/년" : "hrs/yr"}
            </dd>
          </div>
          <div className="flex justify-between border-t border-dashed border-slate-300 pt-2">
            <dt className="font-bold text-slate-700">
              {locale === "ko" ? "현 직장 진짜 시급" : "Current True Hourly"}
            </dt>
            <dd className="font-bold">
              {formatHourly(
                result.current.trueHourlyBase,
                locale,
                false,
                taxPreset
              )}
              /{locale === "ko" ? "시간" : "hr"}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="font-bold text-slate-700">
              {locale === "ko" ? "이직 후 진짜 시급" : "New Offer True Hourly"}
            </dt>
            <dd className="font-extrabold">
              {formatHourly(
                result.offer.trueHourlyBase,
                locale,
                false,
                offerTaxPreset
              )}
              /{locale === "ko" ? "시간" : "hr"}
            </dd>
          </div>
        </dl>

        {/* Grand Total Delta */}
        <div className="mt-3 border-y-2 border-dashed border-slate-800 py-3">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-black uppercase">
              {locale === "ko" ? "실질 시급 증감" : "REAL HOURLY DELTA"}
            </span>
            <span
              className={`text-lg font-black tabular-nums ${
                isPositive ? "text-emerald-700" : "text-rose-700"
              }`}
            >
              {formatHourly(
                result.trueHourlyDeltaBase,
                locale,
                true,
                offerTaxPreset
              )}{" "}
              ({result.trueHourlyDeltaPct >= 0 ? "+" : ""}
              {result.trueHourlyDeltaPct.toFixed(1)}%)
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-[11px] font-bold text-slate-600">
            <span>
              {locale === "ko" ? "최소 본전 연봉:" : "Min Break-Even Gross:"}
            </span>
            <span className="text-slate-950">
              {formatCurrency(result.breakEvenGrossBase, locale, {
                compact: locale === "ko",
                taxPreset: offerTaxPreset,
              })}
            </span>
          </div>
        </div>

        {/* Stamp Badge */}
        <div
          className={`mt-3 rounded-lg border-2 px-3 py-2 text-center text-xs font-black ${
            isPositive
              ? "border-emerald-600 bg-emerald-50 text-emerald-800"
              : "border-rose-600 bg-rose-50 text-rose-800"
          }`}
        >
          [{result.verdictBadge}]
        </div>

        {/* CSS Barcode */}
        <div
          aria-hidden="true"
          className="mt-4 flex h-8 items-stretch justify-center gap-[2px] opacity-80"
        >
          {BARCODE_WIDTHS.map((w, idx) => (
            <span
              key={idx}
              style={{ width: `${w * 2.5}px` }}
              className={idx % 2 === 0 ? "bg-slate-900" : "bg-transparent"}
            />
          ))}
        </div>
        <p className="mt-1.5 text-center text-[10px] font-semibold tracking-widest text-slate-400">
          WORTHMOVE · 2026 AUDIT
        </p>
      </div>

      {/* Viral Action Buttons: Download PNG + Copy Share Link */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={handleDownloadPng}
          disabled={downloading}
          className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-xs font-extrabold text-slate-950 shadow-sm transition hover:bg-emerald-400 active:scale-[0.99]"
        >
          <Download className="h-4 w-4" />
          {locale === "ko"
            ? downloading
              ? "영수증 생성 중..."
              : "영수증 이미지 저장 (PNG)"
            : downloading
              ? "Rendering PNG..."
              : "Download PNG Receipt"}
        </button>

        <button
          type="button"
          onClick={onCopyShareLink}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-xs font-extrabold text-white transition hover:bg-slate-700 active:scale-[0.99]"
        >
          {copiedLink ? (
            <>
              <Check className="h-4 w-4 text-emerald-400" />
              {locale === "ko" ? "결과 링크 복사됨!" : "Receipt Link Copied!"}
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 text-slate-300" />
              {locale === "ko" ? "결과 공유 링크 복사" : "Copy Share Link"}
            </>
          )}
        </button>
      </div>
      <p className="mt-2.5 flex items-center justify-center gap-1 text-center text-[11px] text-slate-400">
        <Share2 className="h-3 w-3" />
        {locale === "ko"
          ? "블라인드·단톡방·디시에 영수증 PNG나 링크를 바로 공유해 보세요"
          : "Share your receipt PNG or exact URL on Reddit, Blind, Discord, or X"}
      </p>
    </div>
  );
}
