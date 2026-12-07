import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire, registerHooks } from "node:module";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const require = createRequire(import.meta.url);
const ts = require(path.join(ROOT, "site2-worthmove/node_modules/typescript"));

const SITE_SRC_ROOTS = [
  "site1-wattcheck",
  "site2-worthmove",
  "site3-puregram",
].map((name) => ({
  dir: path.join(ROOT, name),
  src: path.join(ROOT, name, "src"),
}));

function resolveTsFile(basePath) {
  const candidates = [
    basePath,
    `${basePath}.ts`,
    `${basePath}.tsx`,
    `${basePath}.mjs`,
    `${basePath}.js`,
    path.join(basePath, "index.ts"),
    path.join(basePath, "index.tsx"),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return pathToFileURL(candidate).href;
    }
  }
  return null;
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/") && context.parentURL) {
      const parentPath = fileURLToPath(context.parentURL);
      const site = SITE_SRC_ROOTS.find((s) =>
        parentPath.toLowerCase().startsWith(s.dir.toLowerCase())
      );
      if (site) {
        const target = path.join(site.src, specifier.slice(2));
        const resolved = resolveTsFile(target);
        if (resolved) {
          return { url: resolved, shortCircuit: true };
        }
      }
    }
    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      context.parentURL?.startsWith("file:")
    ) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const target = path.resolve(parentDir, specifier);
      const resolved = resolveTsFile(target);
      if (resolved) {
        return { url: resolved, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url.endsWith(".json") && url.startsWith("file:")) {
      const source = fs.readFileSync(fileURLToPath(url), "utf8");
      return {
        format: "module",
        source: `export default ${source};`,
        shortCircuit: true,
      };
    }
    if (/\.tsx?$/.test(url) && url.startsWith("file:")) {
      const filePath = fileURLToPath(url);
      const raw = fs.readFileSync(filePath, "utf8");
      const { outputText } = ts.transpileModule(raw, {
        fileName: filePath,
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2022,
          jsx: ts.JsxEmit.ReactJSX,
          esModuleInterop: true,
        },
      });
      return {
        format: "module",
        source: outputText,
        shortCircuit: true,
      };
    }
    return nextLoad(url, context);
  },
});

function walkFiles(dir, predicate = () => true) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (
      entry.name === "node_modules" ||
      entry.name === ".next" ||
      entry.name === "out" ||
      entry.name === "dist" ||
      entry.name === ".git"
    ) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, predicate));
    } else if (predicate(full)) {
      out.push(full);
    }
  }
  return out;
}

const SITE_DIRS = [
  "site0-hub",
  "site1-wattcheck",
  "site2-worthmove",
  "site3-puregram",
].map((d) => path.join(ROOT, d));

function getAllSourceFiles() {
  return SITE_DIRS.flatMap((dir) =>
    walkFiles(
      dir,
      (f) =>
        /\.(ts|tsx|js|mjs|cjs|md|html|css|json)$/i.test(f) &&
        path.basename(f) !== "package-lock.json"
    )
  );
}

// ---------------------------------------------------------------------------
// 1. PureGram (site3-puregram) behavioral regression tests
// ---------------------------------------------------------------------------
test("PureGram: RTD chicken breast grade matches between product audit and calculator category mapping", async () => {
  const calc = await import(
    pathToFileURL(path.join(ROOT, "site3-puregram/src/lib/calculator.ts")).href
  );
  const catalog = await import(
    pathToFileURL(path.join(ROOT, "site3-puregram/src/data/catalog.ts")).href
  );

  const rtdProducts = catalog.ALL_PRODUCTS.filter(
    (p) => p.category === "rtd-protein"
  );
  assert.ok(rtdProducts.length > 0, "Expected rtd-protein products in catalog");

  const chicken = rtdProducts.find((p) => p.metricsKrw.purityPercent >= 22);
  assert.ok(chicken, "Expected an rtd-protein product with >=22% purity (e.g. chicken breast)");
  assert.equal(chicken.metricsKrw.purityGrade, "A+");

  // Verify PureGramCalculator maps every CategoryId (especially rtd-protein & plant-protein)
  assert.equal(
    typeof calc.getCalculatorPresetForCategory,
    "function",
    "getCalculatorPresetForCategory must be exported so calculator maps all 6 categories"
  );
  for (const cat of catalog.CATEGORIES) {
    const preset = calc.getCalculatorPresetForCategory(cat.id);
    assert.equal(preset.category, cat.id);
    assert.equal(preset.unit, cat.unit);
    assert.equal(preset.benchmarkAmount, cat.benchmarkAmount);
    assert.deepEqual(calc.getBenchmarkForCategory(cat.id), {
      amount: cat.benchmarkAmount,
      unit: cat.unit,
    });
    assert.equal(calc.getUnitForCategory(cat.id), cat.unit);
  }

  const rtdPreset = calc.getCalculatorPresetForCategory("rtd-protein");
  const calcMetrics = calc.calculatePureGramMetrics(
    {
      price: chicken.priceKrw,
      currency: "KRW",
      totalServings: chicken.totalServings,
      servingWeight: chicken.servingWeight,
      servingUnit: rtdPreset.unit,
      activePerServing: chicken.activePerServing,
      activeUnit: rtdPreset.unit,
      benchmarkAmount: rtdPreset.benchmarkAmount,
      benchmarkUnit: rtdPreset.unit,
      caloriesPerServing: chicken.caloriesPerServing,
      dailyServings: 1,
    },
    rtdPreset.category
  );
  assert.equal(
    calcMetrics.purityGrade,
    chicken.metricsKrw.purityGrade,
    "Calculator purity grade for RTD chicken breast must match product audit (A+)"
  );
});

test("PureGram: ALL-category leaderboard & AffiliateCards sort by unified 1g costPerPureGram", async () => {
  const catalog = await import(
    pathToFileURL(path.join(ROOT, "site3-puregram/src/data/catalog.ts")).href
  );

  // Confirm costPerBenchmarkUnit vs costPerPureGram diverges across heterogeneous categories
  const byBenchmark = [...catalog.ALL_PRODUCTS].sort(
    (a, b) => a.metricsUsd.costPerBenchmarkUnit - b.metricsUsd.costPerBenchmarkUnit
  );
  const byPureGram = [...catalog.ALL_PRODUCTS].sort(
    (a, b) => a.metricsUsd.costPerPureGram - b.metricsUsd.costPerPureGram
  );
  assert.notEqual(
    byBenchmark[0].slug,
    byPureGram[0].slug,
    "Cross-category benchmark sort vs 1g pure-gram sort should differ due to 1g/5g/10g units"
  );
  for (let i = 1; i < byPureGram.length; i++) {
    assert.ok(
      byPureGram[i].metricsUsd.costPerPureGram >=
        byPureGram[i - 1].metricsUsd.costPerPureGram
    );
  }

  const leaderboardSrc = fs.readFileSync(
    path.join(ROOT, "site3-puregram/src/components/LiveLeaderboard.tsx"),
    "utf8"
  );
  const affiliateSrc = fs.readFileSync(
    path.join(ROOT, "site3-puregram/src/components/AffiliateCards.tsx"),
    "utf8"
  );
  assert.match(
    leaderboardSrc,
    /costPerPureGram/,
    "LiveLeaderboard must sort by costPerPureGram for unified 1g ranking"
  );
  assert.match(
    affiliateSrc,
    /costPerPureGram/,
    "AffiliateCards must sort by costPerPureGram for unified 1g ranking"
  );
});

test("PureGram: i18n env validators, canonical Amazon tag, and no iHerb exports", async () => {
  const i18n = await import(
    pathToFileURL(path.join(ROOT, "site3-puregram/src/lib/i18n.ts")).href
  );

  assert.equal(i18n.AMAZON_TAG, "kbu3986-20");
  assert.equal("IHERB_CODE" in i18n, false);
  assert.equal("buildIherbUrl" in i18n, false);
  assert.equal("buyIherb" in i18n.DICTIONARY.en, false);
  assert.equal("buyIherb" in i18n.DICTIONARY.ko, false);

  assert.equal(
    i18n.normalizeAdsenseClientId("ca-pub-8587506565277191"),
    "ca-pub-8587506565277191"
  );
  assert.equal(i18n.normalizeAdsenseClientId("pub-12345"), "");
  assert.equal(i18n.normalizeAdsenseClientId("not-valid"), "");

  assert.equal(typeof i18n.normalizeAdsenseSlotId, "function");
  assert.equal(i18n.normalizeAdsenseSlotId("1234567890"), "1234567890");
  assert.equal(i18n.normalizeAdsenseSlotId("puregram-top-slot"), "");
  assert.equal(i18n.normalizeAdsenseSlotId("1101"), "");

  assert.equal(
    i18n.sanitizeIframeSrc('<iframe src="https://ads-partners.coupang.com/widgets.html?id=1"></iframe>'),
    "https://ads-partners.coupang.com/widgets.html?id=1"
  );
  assert.equal(i18n.sanitizeIframeSrc("http://insecure.example.com/a"), "");
  assert.equal(i18n.sanitizeIframeSrc("javascript:alert(1)"), "");
});

// ---------------------------------------------------------------------------
// 2. WattCheck (site1-wattcheck) behavioral regression tests
// ---------------------------------------------------------------------------
test("WattCheck: Emirates (>100Wh banned) blocks 100.1-160Wh and airline page passes allows100To160Wh", async () => {
  const calc = await import(
    pathToFileURL(path.join(ROOT, "site1-wattcheck/src/lib/calculator.ts")).href
  );
  const airlines = await import(
    pathToFileURL(path.join(ROOT, "site1-wattcheck/src/data/airlines.ts")).href
  );

  const emirates = airlines.getAirlineBySlug("emirates");
  assert.ok(emirates, "Emirates airline must exist");
  assert.equal(emirates.allows100To160Wh, false);

  assert.equal(calc.getCabinSafetyTier(99.9, false), "green");
  assert.equal(
    calc.getCabinSafetyTier(120, false),
    "red",
    "Emirates (allows100To160Wh=false) must mark 120Wh as red (prohibited)"
  );
  assert.equal(calc.getCabinSafetyTier(120, true), "amber");
  assert.equal(calc.getCabinSafetyTier(165, true), "red");

  const airlinePageSrc = fs.readFileSync(
    path.join(ROOT, "site1-wattcheck/src/app/[locale]/airline/[slug]/page.tsx"),
    "utf8"
  );
  assert.match(
    airlinePageSrc,
    /allows100To160Wh\s*=\s*\{airline\.allows100To160Wh\}/,
    "Airline detail page must pass allows100To160Wh prop to WattCalculator"
  );
});

test("WattCheck: all 40 devices (including ResMed AirMini CPAP) satisfy mAh * V / 1000 ≈ batteryWh", async () => {
  const { DEVICES } = await import(
    pathToFileURL(path.join(ROOT, "site1-wattcheck/src/data/devices.ts")).href
  );

  assert.ok(DEVICES.length >= 40);
  for (const device of DEVICES) {
    const computedWh = (device.batteryMah * device.nominalVoltage) / 1000;
    const relErr = Math.abs(computedWh - device.batteryWh) / device.batteryWh;
    assert.ok(
      relErr <= 0.05,
      `Device '${device.slug}' has physics mismatch: ${device.batteryMah}mAh * ${device.nominalVoltage}V / 1000 = ${computedWh.toFixed(2)}Wh vs batteryWh=${device.batteryWh}Wh`
    );
  }
});

test("WattCheck: env validators enforce strict ca-pub-16d, 10d slot, and https:// iframe whitelist", async () => {
  const env = await import(
    pathToFileURL(path.join(ROOT, "site1-wattcheck/src/lib/env.ts")).href
  );

  assert.equal(
    env.normalizeAdsenseClientId("ca-pub-8587506565277191"),
    "ca-pub-8587506565277191"
  );
  assert.equal(
    env.normalizeAdsenseClientId('<meta name="google-adsense-account" content="ca-pub-8587506565277191" />'),
    "ca-pub-8587506565277191"
  );
  assert.equal(env.normalizeAdsenseClientId("garbage-value"), "");
  assert.equal(env.normalizeAdsenseClientId("ca-pub-12345"), "");

  assert.equal(typeof env.normalizeAdsenseSlotId, "function");
  assert.equal(env.normalizeAdsenseSlotId("1234567890"), "1234567890");
  assert.equal(env.normalizeAdsenseSlotId("1101"), "");
  assert.equal(env.normalizeAdsenseSlotId("abc"), "");

  assert.equal(
    env.sanitizeIframeUrl('<iframe src="https://ads-partners.coupang.com/widgets.html"></iframe>'),
    "https://ads-partners.coupang.com/widgets.html"
  );
  assert.equal(env.sanitizeIframeUrl("http://example.com/frame"), "");
  assert.equal(env.sanitizeIframeUrl("javascript:alert(1)"), "");
});

// ---------------------------------------------------------------------------
// 3. WorthMove (site2-worthmove) behavioral regression tests
// ---------------------------------------------------------------------------
test("WorthMove: exports KR_STATUTORY_RATES_2026 SSOT & isGlobalTaxPresetId type guard", async () => {
  const calc = await import(
    pathToFileURL(path.join(ROOT, "site2-worthmove/src/lib/calculator.ts")).href
  );

  assert.ok(calc.KR_STATUTORY_RATES_2026, "KR_STATUTORY_RATES_2026 must be exported");
  assert.equal(calc.KR_STATUTORY_RATES_2026.nationalPensionEmployeeRate, 0.0475);
  assert.equal(calc.KR_STATUTORY_RATES_2026.healthInsuranceEmployeeRate, 0.03545);
  assert.equal(calc.KR_STATUTORY_RATES_2026.longTermCareOfHealthRate, 0.1295);
  assert.equal(calc.KR_STATUTORY_RATES_2026.employmentInsuranceEmployeeRate, 0.009);

  assert.equal(typeof calc.isGlobalTaxPresetId, "function");
  assert.equal(calc.isGlobalTaxPresetId("US-CA"), true);
  assert.equal(calc.isGlobalTaxPresetId("UK"), true);
  assert.equal(calc.isGlobalTaxPresetId("INVALID-STATE"), false);
  assert.equal(calc.isGlobalTaxPresetId(null), false);
});

test("WorthMove: Korean 2026 tax avoids double-counting 특별소득공제 and 표준세액공제(130,000)", async () => {
  const calc = await import(
    pathToFileURL(path.join(ROOT, "site2-worthmove/src/lib/calculator.ts")).href
  );

  // At 6,000만원/yr (monthly 500만, non-taxable 20만 -> monthly taxable 480만, annual taxable 57.6M):
  // Special insurance deduction (health+LTC+emp) saves ~430k KRW (> 130k standard credit).
  // Under Korean Income Tax Act, taxpayer takes 특별소득공제 ONLY (no extra 130k standard credit).
  const ko6000 = calc.calculateKoreanNetPay2026(6000, 20);
  const monthlyTaxable = 4_800_000;
  const annualTaxable = monthlyTaxable * 12;
  const earnedDed = 12_000_000 + (annualTaxable - 45_000_000) * 0.05;
  const earnedIncome = annualTaxable - earnedDed;
  const annualAllIns =
    (ko6000.nationalPensionMonthly +
      ko6000.healthInsuranceMonthly +
      ko6000.longTermCareMonthly +
      ko6000.employmentInsuranceMonthly) *
    12;
  const taxBase = earnedIncome - 1_500_000 - annualAllIns;
  const calcTax = 840_000 + (taxBase - 14_000_000) * 0.15;
  const rawCredit = 715_000 + (calcTax - 1_300_000) * 0.3;
  const creditCap = Math.max(660_000, 740_000 - (annualTaxable - 33_000_000) * 0.008);
  const expectedAnnualWithoutDoubleStandard = calcTax - Math.min(rawCredit, creditCap);
  const expectedMonthly = Math.floor(expectedAnnualWithoutDoubleStandard / 12 / 10) * 10;

  assert.equal(
    ko6000.incomeTaxMonthly,
    expectedMonthly,
    `Expected monthly income tax ${expectedMonthly} (no double standard credit), got ${ko6000.incomeTaxMonthly}`
  );
});

test("WorthMove: compareJobs supports per-job taxPreset (CA -> TX shows real state tax savings)", async () => {
  const calc = await import(
    pathToFileURL(path.join(ROOT, "site2-worthmove/src/lib/calculator.ts")).href
  );

  const baseJob = {
    annualGross: 145_000,
    oneWayCommuteMinutes: 30,
    wfhDaysPerWeek: 2,
    monthlyCommuteCost: 200,
    weeklyOvertimeHours: 2,
    annualPerks: 6000,
  };

  // Same salary & commute, only jurisdiction changes from US-CA to US-TX
  const cmp = calc.compareJobs(
    { ...baseJob, taxPreset: "US-CA" },
    { ...baseJob, taxPreset: "US-TX" },
    "en",
    "US-CA"
  );

  assert.ok(
    cmp.current.annualTaxBase - cmp.offer.annualTaxBase > 10_000,
    `Expected CA->TX tax savings > $10,000, got ${(cmp.current.annualTaxBase - cmp.offer.annualTaxBase).toFixed(0)}`
  );
  assert.ok(cmp.offer.trueHourlyBase > cmp.current.trueHourlyBase);
  assert.ok(cmp.taxDeltaBase < -10_000);

  // Backward compatibility: single shared preset still works
  const sameState = calc.compareJobs(baseJob, baseJob, "en", "US-AVG");
  assert.equal(sameState.taxDeltaBase, 0);
  assert.equal(sameState.trueHourlyDeltaBase, 0);
});

test("WorthMove: current.trueHourlyBase <= 0 produces accurate verdict (not barely-even)", async () => {
  const calc = await import(
    pathToFileURL(path.join(ROOT, "site2-worthmove/src/lib/calculator.ts")).href
  );

  const zeroCurrent = {
    annualGross: 0,
    oneWayCommuteMinutes: 0,
    wfhDaysPerWeek: 5,
    monthlyCommuteCost: 0,
    weeklyOvertimeHours: 0,
    annualPerks: 0,
  };
  const goodOffer = {
    annualGross: 100_000,
    oneWayCommuteMinutes: 20,
    wfhDaysPerWeek: 3,
    monthlyCommuteCost: 100,
    weeklyOvertimeHours: 0,
    annualPerks: 0,
  };

  const upgrade = calc.compareJobs(zeroCurrent, goodOffer, "en", "US-AVG");
  assert.equal(upgrade.current.trueHourlyBase, 0);
  assert.ok(Number.isFinite(upgrade.trueHourlyDeltaPct));
  assert.ok(upgrade.trueHourlyDeltaPct > 0);
  assert.equal(
    upgrade.verdictTier,
    "jackpot",
    `Moving from $0/hr to positive offer must be 'jackpot', got '${upgrade.verdictTier}'`
  );

  const losingOffer = {
    annualGross: 0,
    oneWayCommuteMinutes: 60,
    wfhDaysPerWeek: 0,
    monthlyCommuteCost: 500,
    weeklyOvertimeHours: 5,
    annualPerks: 0,
  };
  const downgrade = calc.compareJobs(zeroCurrent, losingOffer, "en", "US-AVG");
  assert.ok(downgrade.trueHourlyDeltaPct < 0);
  assert.equal(downgrade.verdictTier, "brutal-loss");
});

test("WorthMove: currency formatters use preset symbols (£ for UK, CA$ for CA-ON, A$ for AU)", async () => {
  const calc = await import(
    pathToFileURL(path.join(ROOT, "site2-worthmove/src/lib/calculator.ts")).href
  );

  assert.equal(calc.formatCurrency(80_000, "en", { taxPreset: "UK" }), "£80,000");
  assert.equal(calc.formatCurrency(80_000, "en", { taxPreset: "CA-ON" }), "CA$80,000");
  assert.equal(calc.formatCurrency(80_000, "en", { taxPreset: "AU" }), "A$80,000");
  assert.equal(calc.formatCurrency(80_000, "en", { taxPreset: "UK", compact: true }), "£80k");

  assert.equal(calc.formatHourly(42.5, "en", false, "UK"), "£42.50");
  assert.equal(calc.formatHourly(42.5, "en", false, "CA-ON"), "CA$42.50");
  assert.equal(calc.formatHourly(42.5, "en", false, "AU"), "A$42.50");
});

test("WorthMove: monetization-env enforces ca-pub-16d, 10d slot, and https:// iframe whitelist", async () => {
  const env = await import(
    pathToFileURL(path.join(ROOT, "site2-worthmove/src/lib/monetization-env.ts")).href
  );

  assert.equal(
    env.normalizeAdsenseClientId("ca-pub-8587506565277191"),
    "ca-pub-8587506565277191"
  );
  assert.equal(env.normalizeAdsenseClientId("ca-pub-123456"), "");
  assert.equal(typeof env.normalizeAdsenseSlotId, "function");
  assert.equal(env.normalizeAdsenseSlotId("1234567890"), "1234567890");
  assert.equal(env.normalizeAdsenseSlotId("bad-slot"), "");
  assert.equal(env.extractIframeSrc("http://insecure.example.com/x"), "");
  assert.equal(
    env.extractIframeSrc("https://ads-partners.coupang.com/widgets.html"),
    "https://ads-partners.coupang.com/widgets.html"
  );
});

// ---------------------------------------------------------------------------
// 4. Static Policy Audits across all 4 sites
// ---------------------------------------------------------------------------
test("Policy Audit: zero iHerb references across all 4 site codebases", () => {
  const hits = [];
  for (const file of getAllSourceFiles()) {
    const content = fs.readFileSync(file, "utf8");
    if (/iherb|아이허브/i.test(content)) {
      hits.push(path.relative(ROOT, file));
    }
  }
  assert.deepEqual(hits, [], `Found forbidden iHerb references in: ${hits.join(", ")}`);
});

test("Policy Audit: zero internal developer/placeholder AdSense copy in source", () => {
  const patterns = [
    /Configure NEXT_PUBLIC_ADSENSE_ID/i,
    /NEXT_PUBLIC_ADSENSE_ID\s*연동\s*준비\s*완료/i,
    /AdSense Ready/i,
  ];
  const hits = [];
  for (const file of getAllSourceFiles()) {
    const content = fs.readFileSync(file, "utf8");
    for (const pat of patterns) {
      if (pat.test(content)) {
        hits.push(`${path.relative(ROOT, file)} (${pat})`);
      }
    }
  }
  assert.deepEqual(hits, [], `Found internal dev text in: ${hits.join(", ")}`);
});

test("Policy Audit: zero fake Amazon fallback tags (wattcheck-20, worthmove-20, puregram-20)", () => {
  const hits = [];
  for (const file of getAllSourceFiles()) {
    const content = fs.readFileSync(file, "utf8");
    if (/\b(wattcheck-20|worthmove-20|puregram-20)\b/i.test(content)) {
      hits.push(path.relative(ROOT, file));
    }
  }
  assert.deepEqual(hits, [], `Found fake Amazon tags in: ${hits.join(", ")}`);
});

test("Policy Audit: zero dummy AdBanner slots and all 3 AdBanner components fail closed to null", () => {
  const dummySlots = [
    "1101",
    "2001",
    "2101",
    "3001",
    "3101",
    "4001",
    "4101",
    "5001",
    "1102938475",
    "5564738291",
    "9283746501",
    "8492019283",
    "home-above-calculator",
    "home-below-leaderboard",
    "puregram-top-slot",
    "calculator-mid",
    "vs-hub-top",
  ];
  const hits = [];
  for (const file of getAllSourceFiles()) {
    if (!/\.(ts|tsx)$/.test(file)) continue;
    const content = fs.readFileSync(file, "utf8");
    for (const s of dummySlots) {
      if (new RegExp(`slot\\s*=\\s*["'\`]${s}["'\`]`).test(content)) {
        hits.push(`${path.relative(ROOT, file)} -> slot=${s}`);
      }
    }
    if (/<AdBanner[^>]*\bslot\s*=/.test(content)) {
      hits.push(`${path.relative(ROOT, file)} -> hardcoded AdBanner slot prop`);
    }
  }
  assert.deepEqual(hits, [], `Found dummy AdBanner slot(s): ${hits.join(", ")}`);

  for (const app of ["site1-wattcheck", "site2-worthmove", "site3-puregram"]) {
    const bannerPath = path.join(ROOT, app, "src/components/AdBanner.tsx");
    const src = fs.readFileSync(bannerPath, "utf8");
    assert.match(src, /^"use client";/, `${app}/AdBanner.tsx must be a client component`);
    assert.match(src, /window\.adsbygoogle\s*=\s*window\.adsbygoogle\s*\|\|\s*\[\]\)\.push\(\{\}\)/, `${app}/AdBanner.tsx must push adsbygoogle in useEffect`);
    assert.match(src, /return null;/, `${app}/AdBanner.tsx must return null when env ID/slot missing`);
    assert.match(src, /normalizeAdsenseSlotId/, `${app}/AdBanner.tsx must validate 10-digit slot ID`);
  }
});

test("Policy Audit: WorthMove AffiliateCards preserves individual Coupang item queries", () => {
  const src = fs.readFileSync(
    path.join(ROOT, "site2-worthmove/src/components/AffiliateCards.tsx"),
    "utf8"
  );
  assert.doesNotMatch(
    src,
    /if\s*\(\s*redirectUrl\s*\)\s*\{\s*return\s+redirectUrl/s,
    "WorthMove AffiliateCards must not overwrite per-card search links with redirectUrl"
  );
  assert.match(src, /AF2200875/, "WorthMove AffiliateCards must default lptag to AF2200875");
});

test("Policy Audit: unified repo issues URL, zero unverified editorial emails, zero unused create-next-app SVGs", () => {
  const badRefs = [];
  for (const file of getAllSourceFiles()) {
    const content = fs.readFileSync(file, "utf8");
    if (
      /wattcheck-global\/issues|worthmove-global\/issues|editorial@wattcheck-global\.org|editorial@puregram-index\.org/i.test(
        content
      )
    ) {
      badRefs.push(path.relative(ROOT, file));
    }
  }
  assert.deepEqual(badRefs, [], `Found outdated issue URLs or unverified emails: ${badRefs.join(", ")}`);

  const leftoverSvgs = [];
  for (const app of ["site2-worthmove", "site3-puregram"]) {
    for (const svg of ["file.svg", "globe.svg", "next.svg", "vercel.svg", "window.svg"]) {
      const p = path.join(ROOT, app, "public", svg);
      if (fs.existsSync(p)) {
        leftoverSvgs.push(path.relative(ROOT, p));
      }
    }
  }
  assert.deepEqual(leftoverSvgs, [], `Found unused create-next-app SVGs: ${leftoverSvgs.join(", ")}`);
});

test("Policy Audit: site0-hub uses HUB_SERVICES SSOT and deploy-unified.ps1 hardens fail-closed gates", () => {
  const hubSrc = fs.readFileSync(
    path.join(ROOT, "site0-hub/scripts/build.mjs"),
    "utf8"
  );
  assert.match(hubSrc, /HUB_SERVICES/, "site0-hub/scripts/build.mjs must define HUB_SERVICES SSOT");
  assert.doesNotMatch(hubSrc, /4대\s*생활/, "site0-hub must not hardcode stale '4대' service count");

  const deploySrc = fs.readFileSync(
    path.join(ROOT, "scripts/deploy-unified.ps1"),
    "utf8"
  );
  assert.match(deploySrc, /specmatrix-global/, "deploy-unified.ps1 must preserve specmatrix-global");
  assert.match(deploySrc, /pin2pin-global/, "deploy-unified.ps1 must preserve pin2pin-global");
  assert.match(deploySrc, /sitemap-index\.xml/, "deploy-unified.ps1 must verify sitemap-index.xml");
  assert.match(deploySrc, /npm\s+test/, "deploy-unified.ps1 preflight must run npm test");
  assert.match(deploySrc, /Sync-NextStaticBounded/, "deploy-unified.ps1 must bound _next/static retention");
  assert.match(deploySrc, /\$maxAttempts\s*=\s*60/, "deploy-unified.ps1 must wait up to 60x3s for Pages build");
  assert.match(deploySrc, /pages-build-deployment/, "deploy-unified.ps1 must include pages-build-deployment workflow fallback");
});

// ---------------------------------------------------------------------------
// 5. P2 Modularity, Unified Prebuild Script, Static Retention & CI Contracts
// ---------------------------------------------------------------------------
test("WorthMove: query state serialization round-trips EN/KO/CUSTOM and all calculator modules stay < 1000 lines", async () => {
  const qs = await import(
    pathToFileURL(
      path.join(
        ROOT,
        "site2-worthmove/src/components/worthmove/useWorthMoveQueryState.ts"
      )
    ).href
  );

  // EN cross-state (US-CA -> US-TX) round-trip
  const enUrl = qs.buildWorthMoveShareUrl("https://kbu3986.github.io", "/worthmove-global/en", {
    locale: "en",
    currentJob: {
      annualGross: 145000,
      oneWayCommuteMinutes: 45,
      wfhDaysPerWeek: 2,
      monthlyCommuteCost: 280,
      weeklyOvertimeHours: 5,
      annualPerks: 6000,
    },
    offerJob: {
      annualGross: 152000,
      oneWayCommuteMinutes: 20,
      wfhDaysPerWeek: 3,
      monthlyCommuteCost: 140,
      weeklyOvertimeHours: 1,
      annualPerks: 7500,
    },
    taxPreset: "US-CA",
    offerTaxPreset: "US-TX",
    customTaxPct: 27,
  });
  const parsedEn = qs.parseInitialFromSearch(
    new URL(enUrl).search,
    qs.DEFAULT_CURRENT_EN,
    qs.DEFAULT_OFFER_EN,
    "US-AVG"
  );
  assert.equal(parsedEn.taxPreset, "US-CA");
  assert.equal(parsedEn.offerTaxPreset, "US-TX");
  assert.equal(parsedEn.current.annualGross, 145000);
  assert.equal(parsedEn.offer.annualGross, 152000);
  assert.equal(parsedEn.offer.wfhDaysPerWeek, 3);

  // EN CUSTOM tax round-trip
  const customUrl = qs.buildWorthMoveShareUrl("https://kbu3986.github.io", "/worthmove-global/en", {
    locale: "en",
    currentJob: qs.DEFAULT_CURRENT_EN,
    offerJob: qs.DEFAULT_OFFER_EN,
    taxPreset: "CUSTOM",
    offerTaxPreset: "CUSTOM",
    customTaxPct: 31.5,
  });
  const parsedCustom = qs.parseInitialFromSearch(
    new URL(customUrl).search,
    qs.DEFAULT_CURRENT_EN,
    qs.DEFAULT_OFFER_EN,
    "US-AVG"
  );
  assert.equal(parsedCustom.taxPreset, "CUSTOM");
  assert.equal(parsedCustom.offerTaxPreset, "CUSTOM");
  assert.equal(parsedCustom.customTaxPct, 31.5);

  // KO non-taxable meal allowance round-trip
  const koUrl = qs.buildWorthMoveShareUrl("https://kbu3986.github.io", "/worthmove-global/ko", {
    locale: "ko",
    currentJob: { ...qs.DEFAULT_CURRENT_KO, monthlyNonTaxableManwon: 20 },
    offerJob: { ...qs.DEFAULT_OFFER_KO, annualGross: 7800, monthlyNonTaxableManwon: 30 },
    taxPreset: "US-AVG",
    offerTaxPreset: "US-AVG",
    customTaxPct: 27,
  });
  const parsedKo = qs.parseInitialFromSearch(
    new URL(koUrl).search,
    qs.DEFAULT_CURRENT_KO,
    qs.DEFAULT_OFFER_KO,
    "US-AVG"
  );
  assert.equal(parsedKo.offer.annualGross, 7800);
  assert.equal(parsedKo.current.monthlyNonTaxableManwon, 20);
  assert.equal(parsedKo.offer.monthlyNonTaxableManwon, 30);

  // Invalid tax preset in URL falls back safely
  const parsedBad = qs.parseInitialFromSearch(
    "?cs=100000&ns=120000&tx=INVALID&otx=NOPE",
    qs.DEFAULT_CURRENT_EN,
    qs.DEFAULT_OFFER_EN,
    "US-NY"
  );
  assert.equal(parsedBad.taxPreset, "US-NY");
  assert.equal(parsedBad.offerTaxPreset, "US-NY");

  // Every WorthMoveCalculator module must stay well under 1,000 lines
  const calcFiles = [
    path.join(ROOT, "site2-worthmove/src/components/WorthMoveCalculator.tsx"),
    ...walkFiles(
      path.join(ROOT, "site2-worthmove/src/components/worthmove"),
      (f) => /\.(ts|tsx)$/.test(f)
    ),
  ];
  assert.ok(calcFiles.length >= 7, "Expected WorthMoveCalculator + 6 decomposed modules");
  for (const file of calcFiles) {
    const lineCount = fs.readFileSync(file, "utf8").split(/\r?\n/).length;
    assert.ok(
      lineCount < 1000,
      `${path.relative(ROOT, file)} has ${lineCount} lines (expected < 1000)`
    );
  }
});

test("Ops: unified scripts/generate-ads-txt.mjs replaces 3 app copies and works standalone", async () => {
  const unifiedPath = path.join(ROOT, "scripts/generate-ads-txt.mjs");
  assert.equal(fs.existsSync(unifiedPath), true, "Root scripts/generate-ads-txt.mjs must exist");

  for (const app of ["site1-wattcheck", "site2-worthmove", "site3-puregram"]) {
    assert.equal(
      fs.existsSync(path.join(ROOT, app, "scripts/generate-ads-txt.mjs")),
      false,
      `${app}/scripts/generate-ads-txt.mjs duplicate must be removed`
    );
    const pkg = JSON.parse(
      fs.readFileSync(path.join(ROOT, app, "package.json"), "utf8")
    );
    assert.equal(
      pkg.scripts.prebuild,
      "node ../scripts/generate-ads-txt.mjs",
      `${app}/package.json prebuild must call unified root script`
    );
  }

  const adsGen = await import(pathToFileURL(unifiedPath).href);
  assert.equal(adsGen.extractPubId("ca-pub-8587506565277191"), "pub-8587506565277191");
  assert.equal(
    adsGen.extractPubId('<meta name="google-adsense-account" content="ca-pub-8587506565277191" />'),
    "pub-8587506565277191"
  );
  assert.equal(adsGen.extractPubId("8587506565277191"), "pub-8587506565277191");
  assert.equal(adsGen.extractPubId("pub-12345"), "");

  // Isolated execution check
  const tmpApp = fs.mkdtempSync(path.join(os.tmpdir(), "ads-txt-test-"));
  try {
    execFileSync(process.execPath, [unifiedPath], {
      cwd: tmpApp,
      env: { ...process.env, NEXT_PUBLIC_ADSENSE_ID: "ca-pub-8587506565277191" },
      stdio: "pipe",
    });
    const written = fs.readFileSync(path.join(tmpApp, "public/ads.txt"), "utf8");
    assert.equal(written, "google.com, pub-8587506565277191, DIRECT, f08c47fec0942fa0\n");
  } finally {
    fs.rmSync(tmpApp, { recursive: true, force: true });
  }
});

test("Ops: Sync-NextStaticBounded keeps strictly 1 previous generation and purges 2+ gen chunks", (t) => {
  if (process.platform !== "win32") {
    t.skip("PowerShell 5.1 retention simulation runs on Windows");
    return;
  }

  const deploySrc = fs.readFileSync(path.join(ROOT, "scripts/deploy-unified.ps1"), "utf8");
  const fnMatch = deploySrc.match(
    /function Copy-TreeClean \{[\s\S]*?\r?\n\}\r?\n\r?\nfunction Get-RelativeStaticFiles \{[\s\S]*?\r?\n\}\r?\n\r?\nfunction Sync-NextStaticBounded \{[\s\S]*?\r?\n\}/
  );
  assert.ok(fnMatch, "Could not extract Sync-NextStaticBounded helpers from deploy-unified.ps1");

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "static-retention-test-"));
  try {
    const psScript = `
$ErrorActionPreference = "Stop"
${fnMatch[0]}

$root = "${tmpRoot.replace(/\\/g, "\\\\")}"
$target = Join-Path $root "dist-sub"

function Make-Out($name, $chunkName) {
    $out = Join-Path $root $name
    $chunkDir = Join-Path $out "_next\\static\\chunks"
    New-Item -ItemType Directory -Force -Path $chunkDir | Out-Null
    Set-Content -Path (Join-Path $out "index.html") -Value $name -Encoding UTF8
    Set-Content -Path (Join-Path $chunkDir $chunkName) -Value $chunkName -Encoding UTF8
    return $out
}

$out1 = Make-Out "out1" "gen1.js"
Sync-NextStaticBounded -OutDir $out1 -TargetSubDir $target -SiteKey "testsite"
$after1 = @(Get-RelativeStaticFiles -BaseDir (Join-Path $target "_next\\static"))

$out2 = Make-Out "out2" "gen2.js"
Sync-NextStaticBounded -OutDir $out2 -TargetSubDir $target -SiteKey "testsite"
$after2 = @(Get-RelativeStaticFiles -BaseDir (Join-Path $target "_next\\static"))

$out3 = Make-Out "out3" "gen3.js"
Sync-NextStaticBounded -OutDir $out3 -TargetSubDir $target -SiteKey "testsite"
$after3 = @(Get-RelativeStaticFiles -BaseDir (Join-Path $target "_next\\static"))

$manifest3 = Get-Content -Path (Join-Path $target "_next\\static\\.static-manifest.json") -Raw | ConvertFrom-Json
[ordered]@{
    after1 = @($after1)
    after2 = @($after2)
    after3 = @($after3)
    manifestFiles = @($manifest3.files)
} | ConvertTo-Json -Depth 4
`;
    const psPath = path.join(tmpRoot, "run.ps1");
    fs.writeFileSync(psPath, psScript, "utf8");
    const stdout = execFileSync(
      "powershell",
      ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", psPath],
      { encoding: "utf8" }
    );
    const jsonStart = stdout.indexOf("{");
    const parsed = JSON.parse(stdout.slice(jsonStart));
    assert.deepEqual(parsed.after1, ["chunks/gen1.js"]);
    assert.deepEqual(parsed.after2, ["chunks/gen1.js", "chunks/gen2.js"]);
    assert.deepEqual(parsed.after3, ["chunks/gen2.js", "chunks/gen3.js"]);
    assert.deepEqual(parsed.manifestFiles, ["chunks/gen3.js"]);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test("CI: .github/workflows/ci.yml enforces tests, 3-app ci+lint, 4-app build, and audit-dist on source", () => {
  const ciPath = path.join(ROOT, ".github/workflows/ci.yml");
  assert.equal(fs.existsSync(ciPath), true, ".github/workflows/ci.yml must exist");
  const yml = fs.readFileSync(ciPath, "utf8");
  assert.match(yml, /branches:\s*\[source\]/);
  assert.match(yml, /npm test/);
  assert.match(yml, /site1-wattcheck\s+ci/);
  assert.match(yml, /site2-worthmove\s+ci/);
  assert.match(yml, /site3-puregram\s+ci/);
  assert.match(yml, /lint:wattcheck/);
  assert.match(yml, /lint:worthmove/);
  assert.match(yml, /lint:puregram/);
  assert.match(yml, /build:hub/);
  assert.match(yml, /build:wattcheck/);
  assert.match(yml, /build:worthmove/);
  assert.match(yml, /build:puregram/);
  assert.match(yml, /audit-dist\.mjs/);
});
