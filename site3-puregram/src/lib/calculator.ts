import { CATEGORY_MAP } from "@/data/categories";
import {
  CalculatedMetrics,
  CalculatorInput,
  CategoryId,
  Currency,
  EnrichedProduct,
  MassUnit,
  ProductSpec,
  VsComparisonResult,
} from "./types";

/**
 * Converts a mass value ('g' or 'mg') into pure grams ('g') for unit-safe ratios.
 */
export function toGrams(value: number, unit: MassUnit): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return unit === "mg" ? value / 1000 : value;
}

/**
 * Assigns an intuitive Purity Grade based on active-to-serving mass concentration.
 */
export function computePurityGrade(
  purityPercent: number,
  category?: CategoryId
): "A+" | "A" | "B" | "C" | "D" {
  // RTD shakes & chicken breasts naturally contain water/moisture (70-92% H2O),
  // so grade thresholds adjust when evaluating hydrated foods/drinks vs dry powders/oils.
  if (category === "rtd-protein") {
    if (purityPercent >= 22) return "A+";
    if (purityPercent >= 10) return "A";
    if (purityPercent >= 8) return "B";
    if (purityPercent >= 6) return "C";
    return "D";
  }
  if (category === "electrolytes") {
    if (purityPercent >= 25) return "A+";
    if (purityPercent >= 18) return "A";
    if (purityPercent >= 10) return "B";
    if (purityPercent >= 6) return "C";
    return "D";
  }
  if (purityPercent >= 85) return "A+";
  if (purityPercent >= 75) return "A";
  if (purityPercent >= 60) return "B";
  if (purityPercent >= 40) return "C";
  return "D";
}

/**
 * Core PureGram Active-Ingredient & Filler Tax Calculation Engine.
 *
 * Formulas:
 * - servingGrams = servingWeight converted to grams (1g = 1000mg)
 * - activeGrams  = activePerServing converted to grams
 * - purityPercent = (activeGrams / servingGrams) * 100  (clamped 0..100)
 * - fillerPercent = 100 - purityPercent
 * - totalPureActiveGrams = totalServings * activeGrams
 * - costPerPureGram = price / totalPureActiveGrams
 * - costPerBenchmarkUnit = costPerPureGram * benchmarkGrams
 *     * Protein: benchmark = 10g  -> cost per 10g Pure Protein
 *     * Creatine: benchmark = 5g  -> cost per 5g Pure Creatine
 *     * Omega-3: benchmark = 1000mg (1g) -> cost per 1000mg Pure EPA+DHA
 *     * Electrolytes: benchmark = 1000mg (1g) -> cost per 1000mg Pure Electrolytes
 * - monthlyHabitCost = (price / totalServings) * dailyServings * 30
 */
export function calculatePureGramMetrics(
  input: CalculatorInput,
  category?: CategoryId
): CalculatedMetrics {
  const safePrice = Math.max(0, Number(input.price) || 0);
  const safeServings = Math.max(0.0001, Number(input.totalServings) || 1);
  const servingGrams = Math.max(
    0.0001,
    toGrams(Number(input.servingWeight) || 0, input.servingUnit)
  );
  const rawActiveGrams = Math.max(
    0,
    toGrams(Number(input.activePerServing) || 0, input.activeUnit)
  );
  const activeGrams = Math.min(servingGrams, rawActiveGrams);
  const benchmarkGrams = Math.max(
    0.0001,
    toGrams(Number(input.benchmarkAmount) || 1, input.benchmarkUnit)
  );
  const caloriesPerServing = Math.max(0, Number(input.caloriesPerServing) || 0);
  const dailyServings = Math.max(0.1, Number(input.dailyServings) || 1);

  const purityPercent = Math.min(
    100,
    Math.max(0, (activeGrams / servingGrams) * 100)
  );
  const fillerPercent = Math.max(0, 100 - purityPercent);

  const fillerGramsPerServing = Math.max(0, servingGrams - activeGrams);
  const totalContainerGrams = safeServings * servingGrams;
  const totalPureActiveGrams = safeServings * activeGrams;
  const totalFillerGrams = safeServings * fillerGramsPerServing;

  const costPerServing = safePrice / safeServings;
  const costPerPureGram =
    totalPureActiveGrams > 0 ? safePrice / totalPureActiveGrams : 0;
  const costPerBenchmarkUnit = costPerPureGram * benchmarkGrams;
  const fillerTaxCost = safePrice * (fillerPercent / 100);
  const monthlyHabitCost = costPerServing * dailyServings * 30;

  const caloriesPerActiveGram =
    activeGrams > 0 ? caloriesPerServing / activeGrams : 0;
  const caloriesPerBenchmarkUnit = caloriesPerActiveGram * benchmarkGrams;

  return {
    purityPercent,
    fillerPercent,
    servingGrams,
    activeGrams,
    fillerGramsPerServing,
    totalContainerGrams,
    totalPureActiveGrams,
    totalFillerGrams,
    costPerServing,
    costPerPureGram,
    costPerBenchmarkUnit,
    fillerTaxCost,
    monthlyHabitCost,
    caloriesPerServing,
    caloriesPerActiveGram,
    caloriesPerBenchmarkUnit,
    purityGrade: computePurityGrade(purityPercent, category),
  };
}

export function getBenchmarkForCategory(category: CategoryId): {
  amount: number;
  unit: MassUnit;
} {
  const meta = CATEGORY_MAP[category];
  return { amount: meta.benchmarkAmount, unit: meta.unit };
}

export function getUnitForCategory(category: CategoryId): MassUnit {
  return CATEGORY_MAP[category].unit;
}

export interface CalculatorPresetConfig {
  id: CategoryId;
  category: CategoryId;
  labelEn: string;
  labelKo: string;
  benchmarkAmount: number;
  unit: MassUnit;
  benchmarkLabelEn: string;
  benchmarkLabelKo: string;
  activeLabelEn: string;
  activeLabelKo: string;
  servingLabelEn: string;
  servingLabelKo: string;
  sampleUsd: number;
  sampleKrw: number;
  servings: number;
  servingWeight: number;
  activeWeight: number;
  calories: number;
}

const CALCULATOR_PRESET_MAP: Record<CategoryId, CalculatorPresetConfig> = {
  "whey-protein": {
    id: "whey-protein",
    category: "whey-protein",
    labelEn: "Whey Protein (10g)",
    labelKo: "유청 프로틴 (10g 기준)",
    benchmarkAmount: CATEGORY_MAP["whey-protein"].benchmarkAmount,
    unit: CATEGORY_MAP["whey-protein"].unit,
    benchmarkLabelEn: `per ${CATEGORY_MAP["whey-protein"].benchmarkLabel.en}`,
    benchmarkLabelKo: `${CATEGORY_MAP["whey-protein"].benchmarkLabel.ko}당`,
    activeLabelEn: "Pure Protein / Serving (g)",
    activeLabelKo: "1회 순수 단백질 함량 (g)",
    servingLabelEn: "Scoop / Serving Weight (g)",
    servingLabelKo: "1회 스쿱 총중량 (g)",
    sampleUsd: 84.99,
    sampleKrw: 98900,
    servings: 74,
    servingWeight: 30.4,
    activeWeight: 24,
    calories: 120,
  },
  "plant-protein": {
    id: "plant-protein",
    category: "plant-protein",
    labelEn: "Plant / Vegan (10g)",
    labelKo: "식물성 프로틴 (10g 기준)",
    benchmarkAmount: CATEGORY_MAP["plant-protein"].benchmarkAmount,
    unit: CATEGORY_MAP["plant-protein"].unit,
    benchmarkLabelEn: `per ${CATEGORY_MAP["plant-protein"].benchmarkLabel.en}`,
    benchmarkLabelKo: `${CATEGORY_MAP["plant-protein"].benchmarkLabel.ko}당`,
    activeLabelEn: "Pure Plant Protein / Serving (g)",
    activeLabelKo: "1회 순수 식물성 단백질 (g)",
    servingLabelEn: "Scoop / Serving Weight (g)",
    servingLabelKo: "1회 스쿱 총중량 (g)",
    sampleUsd: 33.99,
    sampleKrw: 42900,
    servings: 27,
    servingWeight: 46,
    activeWeight: 21,
    calories: 150,
  },
  creatine: {
    id: "creatine",
    category: "creatine",
    labelEn: "Creatine (5g)",
    labelKo: "크레아틴 (5g 기준)",
    benchmarkAmount: CATEGORY_MAP["creatine"].benchmarkAmount,
    unit: CATEGORY_MAP["creatine"].unit,
    benchmarkLabelEn: `per ${CATEGORY_MAP["creatine"].benchmarkLabel.en}`,
    benchmarkLabelKo: `${CATEGORY_MAP["creatine"].benchmarkLabel.ko}당`,
    activeLabelEn: "Pure Creatine / Serving (g)",
    activeLabelKo: "1회 순수 크레아틴 (g)",
    servingLabelEn: "Scoop Weight (g)",
    servingLabelKo: "1회 스쿱 총중량 (g)",
    sampleUsd: 24.99,
    sampleKrw: 31900,
    servings: 120,
    servingWeight: 5,
    activeWeight: 5,
    calories: 0,
  },
  "omega-3": {
    id: "omega-3",
    category: "omega-3",
    labelEn: "Omega-3 EPA+DHA (1000mg)",
    labelKo: "오메가3 (1000mg 기준)",
    benchmarkAmount: CATEGORY_MAP["omega-3"].benchmarkAmount,
    unit: CATEGORY_MAP["omega-3"].unit,
    benchmarkLabelEn: `per ${CATEGORY_MAP["omega-3"].benchmarkLabel.en}`,
    benchmarkLabelKo: `${CATEGORY_MAP["omega-3"].benchmarkLabel.ko}당`,
    activeLabelEn: "Combined Pure EPA+DHA (mg)",
    activeLabelKo: "1회 순수 EPA+DHA 합산 (mg)",
    servingLabelEn: "Total Fish Oil Weight (mg)",
    servingLabelKo: "1회 총 어유 캡슐중량 (mg)",
    sampleUsd: 36.95,
    sampleKrw: 46900,
    servings: 150,
    servingWeight: 1250,
    activeWeight: 950,
    calories: 15,
  },
  electrolytes: {
    id: "electrolytes",
    category: "electrolytes",
    labelEn: "Electrolytes (1000mg)",
    labelKo: "전해질 (1000mg 기준)",
    benchmarkAmount: CATEGORY_MAP["electrolytes"].benchmarkAmount,
    unit: CATEGORY_MAP["electrolytes"].unit,
    benchmarkLabelEn: `per ${CATEGORY_MAP["electrolytes"].benchmarkLabel.en}`,
    benchmarkLabelKo: `${CATEGORY_MAP["electrolytes"].benchmarkLabel.ko}당`,
    activeLabelEn: "Pure Na+K+Mg Ions (mg)",
    activeLabelKo: "1회 나트륨+칼륨+마그네슘 합산 (mg)",
    servingLabelEn: "Stick / Scoop Weight (mg)",
    servingLabelKo: "1포·1스쿱 총중량 (mg)",
    sampleUsd: 45.0,
    sampleKrw: 62000,
    servings: 30,
    servingWeight: 6000,
    activeWeight: 1260,
    calories: 5,
  },
  "rtd-protein": {
    id: "rtd-protein",
    category: "rtd-protein",
    labelEn: "RTD & Chicken (10g)",
    labelKo: "단백질음료·닭가슴살 (10g)",
    benchmarkAmount: CATEGORY_MAP["rtd-protein"].benchmarkAmount,
    unit: CATEGORY_MAP["rtd-protein"].unit,
    benchmarkLabelEn: `per ${CATEGORY_MAP["rtd-protein"].benchmarkLabel.en}`,
    benchmarkLabelKo: `${CATEGORY_MAP["rtd-protein"].benchmarkLabel.ko}당`,
    activeLabelEn: "Pure Protein / Bottle or Pack (g)",
    activeLabelKo: "1병·1팩 순수 단백질 (g)",
    servingLabelEn: "Bottle / Pack Weight (g)",
    servingLabelKo: "1병·1팩 총중량 (g)",
    sampleUsd: 29.99,
    sampleKrw: 32900,
    servings: 20,
    servingWeight: 100,
    activeWeight: 23,
    calories: 110,
  },
};

export const CALCULATOR_PRESETS: CalculatorPresetConfig[] = Object.values(
  CALCULATOR_PRESET_MAP
);

export function getCalculatorPresetForCategory(
  category: CategoryId
): CalculatorPresetConfig {
  return CALCULATOR_PRESET_MAP[category];
}

export function enrichProduct(spec: ProductSpec): EnrichedProduct {
  const unit = getUnitForCategory(spec.category);
  const benchmark = getBenchmarkForCategory(spec.category);

  const metricsUsd = calculatePureGramMetrics(
    {
      price: spec.priceUsd,
      currency: "USD",
      totalServings: spec.totalServings,
      servingWeight: spec.servingWeight,
      servingUnit: unit,
      activePerServing: spec.activePerServing,
      activeUnit: unit,
      benchmarkAmount: benchmark.amount,
      benchmarkUnit: benchmark.unit,
      caloriesPerServing: spec.caloriesPerServing,
      dailyServings: 1,
    },
    spec.category
  );

  const metricsKrw = calculatePureGramMetrics(
    {
      price: spec.priceKrw,
      currency: "KRW",
      totalServings: spec.totalServings,
      servingWeight: spec.servingWeight,
      servingUnit: unit,
      activePerServing: spec.activePerServing,
      activeUnit: unit,
      benchmarkAmount: benchmark.amount,
      benchmarkUnit: benchmark.unit,
      caloriesPerServing: spec.caloriesPerServing,
      dailyServings: 1,
    },
    spec.category
  );

  return {
    ...spec,
    metricsUsd,
    metricsKrw,
  };
}

export function compareProducts(
  productA: EnrichedProduct,
  productB: EnrichedProduct,
  currency: Currency
): VsComparisonResult {
  const metricsA = currency === "USD" ? productA.metricsUsd : productA.metricsKrw;
  const metricsB = currency === "USD" ? productB.metricsUsd : productB.metricsKrw;

  const eps = 0.0001;

  // Lower cost per pure benchmark unit wins
  let costWinner: "A" | "B" | "tie" = "tie";
  let costSavingsPercent = 0;
  if (Math.abs(metricsA.costPerBenchmarkUnit - metricsB.costPerBenchmarkUnit) > eps) {
    if (metricsA.costPerBenchmarkUnit < metricsB.costPerBenchmarkUnit) {
      costWinner = "A";
      costSavingsPercent =
        ((metricsB.costPerBenchmarkUnit - metricsA.costPerBenchmarkUnit) /
          metricsB.costPerBenchmarkUnit) *
        100;
    } else {
      costWinner = "B";
      costSavingsPercent =
        ((metricsA.costPerBenchmarkUnit - metricsB.costPerBenchmarkUnit) /
          metricsA.costPerBenchmarkUnit) *
        100;
    }
  }

  // Higher purity % wins
  let purityWinner: "A" | "B" | "tie" = "tie";
  const purityDiffPoints = Math.abs(metricsA.purityPercent - metricsB.purityPercent);
  if (purityDiffPoints > 0.05) {
    purityWinner = metricsA.purityPercent > metricsB.purityPercent ? "A" : "B";
  }

  // Lower calories per active gram wins (leaner active delivery)
  let calorieWinner: "A" | "B" | "tie" = "tie";
  if (Math.abs(metricsA.caloriesPerActiveGram - metricsB.caloriesPerActiveGram) > 0.05) {
    calorieWinner =
      metricsA.caloriesPerActiveGram < metricsB.caloriesPerActiveGram ? "A" : "B";
  }

  // Lower 30-day habit cost wins
  let monthlyWinner: "A" | "B" | "tie" = "tie";
  if (Math.abs(metricsA.monthlyHabitCost - metricsB.monthlyHabitCost) > eps) {
    monthlyWinner =
      metricsA.monthlyHabitCost < metricsB.monthlyHabitCost ? "A" : "B";
  }

  // Composite PureGram Index Winner: 60% weight on True Cost per Pure Gram, 40% weight on Purity %
  let pointsA = 0;
  let pointsB = 0;
  if (costWinner === "A") pointsA += 2;
  else if (costWinner === "B") pointsB += 2;

  if (purityWinner === "A") pointsA += 1.5;
  else if (purityWinner === "B") pointsB += 1.5;

  if (calorieWinner === "A") pointsA += 0.5;
  else if (calorieWinner === "B") pointsB += 0.5;

  const overallWinner: "A" | "B" | "tie" =
    pointsA > pointsB ? "A" : pointsB > pointsA ? "B" : "tie";

  return {
    productA,
    productB,
    metricsA,
    metricsB,
    costWinner,
    costSavingsPercent,
    purityWinner,
    purityDiffPoints,
    calorieWinner,
    monthlyWinner,
    overallWinner,
  };
}
