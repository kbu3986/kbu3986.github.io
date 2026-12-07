"use client";

import { useState } from "react";
import {
  formatCurrency,
  KR_STATUTORY_RATES_2026,
  type KoreanTaxBreakdown,
} from "@/lib/calculator";

export interface KoreanTaxTableProps {
  currentBreakdown: KoreanTaxBreakdown;
  offerBreakdown: KoreanTaxBreakdown;
}

export default function KoreanTaxTable({
  currentBreakdown,
  offerBreakdown,
}: KoreanTaxTableProps) {
  const [showDetail, setShowDetail] = useState(false);

  const deductionRows = [
    {
      label: `국민연금 (${KR_STATUTORY_RATES_2026.nationalPensionEmployeePct}%, 상한 반영)`,
      current: currentBreakdown.nationalPensionMonthly,
      offer: offerBreakdown.nationalPensionMonthly,
    },
    {
      label: `건강보험 (${KR_STATUTORY_RATES_2026.healthInsuranceEmployeePct}%)`,
      current: currentBreakdown.healthInsuranceMonthly,
      offer: offerBreakdown.healthInsuranceMonthly,
    },
    {
      label: `장기요양보험 (건보료의 ${KR_STATUTORY_RATES_2026.longTermCareOfHealthPct}%)`,
      current: currentBreakdown.longTermCareMonthly,
      offer: offerBreakdown.longTermCareMonthly,
    },
    {
      label: `고용보험 (${KR_STATUTORY_RATES_2026.employmentInsuranceEmployeePct}%)`,
      current: currentBreakdown.employmentInsuranceMonthly,
      offer: offerBreakdown.employmentInsuranceMonthly,
    },
    {
      label: "근로소득세 + 지방소득세(10%)",
      current:
        currentBreakdown.incomeTaxMonthly +
        currentBreakdown.localIncomeTaxMonthly,
      offer:
        offerBreakdown.incomeTaxMonthly + offerBreakdown.localIncomeTaxMonthly,
    },
  ];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
      <button
        type="button"
        onClick={() => setShowDetail((v) => !v)}
        className="flex w-full items-center justify-between text-left"
      >
        <div>
          <span className="text-xs font-extrabold text-emerald-700">
            {KR_STATUTORY_RATES_2026.year} 개정 요율 반영 (국민연금{" "}
            {KR_STATUTORY_RATES_2026.nationalPensionEmployeePct}% · 건보{" "}
            {KR_STATUTORY_RATES_2026.healthInsuranceEmployeePct}%)
          </span>
          <h3 className="text-sm font-bold text-slate-900">
            현 직장 vs 이직 오퍼 4대보험·근로소득세 월 공제 상세 비교
          </h3>
        </div>
        <span className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
          {showDetail ? "접기" : "상세 열기"}
        </span>
      </button>

      {showDetail && (
        <div className="mt-4 overflow-x-auto border-t border-slate-100 pt-3">
          <table className="w-full text-xs tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 text-left font-bold">공제 항목 (월 기준)</th>
                <th className="py-2 text-right font-bold">현 직장</th>
                <th className="py-2 text-right font-bold">이직 오퍼</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr>
                <td className="py-2">세전 월급여 (비과세 포함)</td>
                <td className="py-2 text-right font-semibold">
                  {formatCurrency(currentBreakdown.monthlyGrossKRW, "ko")}
                </td>
                <td className="py-2 text-right font-semibold">
                  {formatCurrency(offerBreakdown.monthlyGrossKRW, "ko")}
                </td>
              </tr>
              {deductionRows.map((row) => (
                <tr key={row.label}>
                  <td className="py-2">{row.label}</td>
                  <td className="py-2 text-right">
                    -{formatCurrency(row.current, "ko")}
                  </td>
                  <td className="py-2 text-right">
                    -{formatCurrency(row.offer, "ko")}
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-extrabold text-slate-900">
                <td className="py-2.5 pl-2">최종 월 실수령액</td>
                <td className="py-2.5 text-right">
                  {formatCurrency(currentBreakdown.monthlyNetKRW, "ko")}
                </td>
                <td className="py-2.5 pr-2 text-right text-emerald-700">
                  {formatCurrency(offerBreakdown.monthlyNetKRW, "ko")}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
