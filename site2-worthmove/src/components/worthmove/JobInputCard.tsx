"use client";

import type { JobInput } from "@/lib/calculator";
import type { Locale } from "@/lib/site-config";

export interface JobInputCardProps {
  locale: Locale;
  variant: "current" | "offer";
  title: string;
  subtitle: string;
  currencySymbol: string;
  job: JobInput;
  onChange: (next: JobInput) => void;
}

export default function JobInputCard({
  locale,
  variant,
  title,
  subtitle,
  currencySymbol,
  job,
  onChange,
}: JobInputCardProps) {
  const update = (patch: Partial<JobInput>) => onChange({ ...job, ...patch });

  return (
    <div
      className={`rounded-3xl border bg-white p-5 shadow-xs sm:p-6 ${
        variant === "offer"
          ? "border-emerald-500/60 ring-1 ring-emerald-500/20"
          : "border-slate-200"
      }`}
    >
      <div className="border-b border-slate-100 pb-3">
        <div className="flex items-center justify-between">
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
              variant === "offer"
                ? "bg-emerald-100 text-emerald-900"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            {variant === "offer"
              ? locale === "ko"
                ? "STEP 2 · 비교 오퍼"
                : "JOB B · NEW OFFER / RTO"
              : locale === "ko"
                ? "STEP 1 · 현재 기준"
                : "JOB A · CURRENT / REMOTE"}
          </span>
        </div>
        <h3 className="mt-2 text-lg font-extrabold text-slate-900">{title}</h3>
        <p className="mt-0.5 text-xs font-semibold text-emerald-700 tabular-nums">
          {subtitle}
        </p>
      </div>

      <div className="mt-4 space-y-4">
        {/* Annual Gross Salary */}
        <div>
          <div className="flex items-center justify-between text-xs font-bold text-slate-700">
            <label htmlFor={`${variant}-gross`}>
              {locale === "ko"
                ? "세전 계약 연봉 (만원)"
                : `Annual Gross Salary (${currencySymbol})`}
            </label>
            <span className="text-sm font-black text-slate-900 tabular-nums">
              {locale === "ko"
                ? `${job.annualGross.toLocaleString("ko-KR")}만원`
                : `${currencySymbol}${job.annualGross.toLocaleString("en-US")}`}
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-3">
            <input
              id={`${variant}-gross`}
              type="number"
              min={0}
              step={locale === "ko" ? 100 : 1000}
              value={job.annualGross}
              onChange={(e) =>
                update({ annualGross: Math.max(0, Number(e.target.value) || 0) })
              }
              className="w-36 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-extrabold text-slate-900 tabular-nums focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
            <input
              type="range"
              aria-label={`${title} salary slider`}
              min={locale === "ko" ? 2400 : 30000}
              max={locale === "ko" ? 20000 : 350000}
              step={locale === "ko" ? 100 : 2500}
              value={Math.min(
                locale === "ko" ? 20000 : 350000,
                job.annualGross
              )}
              onChange={(e) => update({ annualGross: Number(e.target.value) })}
              className="h-2 flex-1 accent-slate-900"
            />
          </div>
        </div>

        {/* One-way Commute Minutes + WFH Days */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor={`${variant}-commute`}
              className="block text-xs font-bold text-slate-700"
            >
              {locale === "ko"
                ? "편도 통근 시간 (분)"
                : "One-Way Commute (min)"}
            </label>
            <input
              id={`${variant}-commute`}
              type="number"
              min={0}
              max={240}
              step={5}
              value={job.oneWayCommuteMinutes}
              onChange={(e) =>
                update({
                  oneWayCommuteMinutes: Math.max(
                    0,
                    Number(e.target.value) || 0
                  ),
                })
              }
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 tabular-nums focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor={`${variant}-wfh`}
              className="block text-xs font-bold text-slate-700"
            >
              {locale === "ko"
                ? "주당 재택근무 (일/주)"
                : "WFH Days / Week (0–5)"}
            </label>
            <select
              id={`${variant}-wfh`}
              value={job.wfhDaysPerWeek}
              onChange={(e) =>
                update({ wfhDaysPerWeek: Number(e.target.value) })
              }
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
            >
              {[0, 1, 2, 3, 4, 5].map((d) => (
                <option key={d} value={d}>
                  {locale === "ko"
                    ? d === 5
                      ? "주 5일 풀재택"
                      : d === 0
                        ? "0일 (주 5일 전면출근)"
                        : `주 ${d}일 재택 (출근 ${5 - d}일)`
                    : d === 5
                      ? "5 days (100% Remote)"
                      : d === 0
                        ? "0 days (5-Day Office RTO)"
                        : `${d}d WFH (${5 - d}d Office)`}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Monthly Commute Cost + Weekly Unpaid Overtime */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor={`${variant}-cost`}
              className="block text-xs font-bold text-slate-700"
            >
              {locale === "ko"
                ? "월 교통·유류·주차비 (원)"
                : `Monthly Commute Cost (${currencySymbol})`}
            </label>
            <input
              id={`${variant}-cost`}
              type="number"
              min={0}
              step={locale === "ko" ? 10000 : 20}
              value={job.monthlyCommuteCost}
              onChange={(e) =>
                update({
                  monthlyCommuteCost: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 tabular-nums focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor={`${variant}-ot`}
              className="block text-xs font-bold text-slate-700"
            >
              {locale === "ko"
                ? "주당 무급 야근 (시간)"
                : "Weekly Unpaid OT (hrs)"}
            </label>
            <input
              id={`${variant}-ot`}
              type="number"
              min={0}
              max={60}
              step={1}
              value={job.weeklyOvertimeHours}
              onChange={(e) =>
                update({
                  weeklyOvertimeHours: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 tabular-nums focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {/* Annual Perks / Welfare + KO Non-taxable meal */}
        <div
          className={`grid gap-3 ${
            locale === "ko" ? "grid-cols-2" : "grid-cols-1"
          }`}
        >
          <div>
            <label
              htmlFor={`${variant}-perks`}
              className="block text-xs font-bold text-slate-700"
            >
              {locale === "ko"
                ? "연간 복지포인트·식권 (만원)"
                : `Annual Perks / 401(k) Match (${currencySymbol})`}
            </label>
            <input
              id={`${variant}-perks`}
              type="number"
              min={0}
              step={locale === "ko" ? 50 : 500}
              value={job.annualPerks}
              onChange={(e) =>
                update({
                  annualPerks: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 tabular-nums focus:border-emerald-600 focus:bg-white focus:outline-none"
            />
          </div>

          {locale === "ko" && (
            <div>
              <label
                htmlFor={`${variant}-nontax`}
                className="block text-xs font-bold text-slate-700"
              >
                월 비과세 식대 한도 (만원)
              </label>
              <input
                id={`${variant}-nontax`}
                type="number"
                min={0}
                max={100}
                step={5}
                value={job.monthlyNonTaxableManwon ?? 20}
                onChange={(e) =>
                  update({
                    monthlyNonTaxableManwon: Math.max(
                      0,
                      Number(e.target.value) || 0
                    ),
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-bold text-slate-900 tabular-nums focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
