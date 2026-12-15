import { BenchmarkRow } from "../types/profileiq";

export type BenchmarkChangeStatus =
  | "improved"
  | "declined"
  | "unchanged"
  | "unavailable";

export interface BenchmarkComparisonCard {
  metric: string;
  previousFormatted: string;
  currentFormatted: string;
  unit: string;
  pctChange: number | null;
  pctChangeFormatted: string;
  /** Actual numeric direction (true = numeric value went up, false = went down, null = flat/unavailable) */
  wentUp: boolean | null;
  higherIsBetter: boolean;
  status: BenchmarkChangeStatus;
  notes: string;
}

export interface BenchmarkComparisonSummary {
  cards: BenchmarkComparisonCard[];
  totalMetrics: number;
  improvedCount: number;
  declinedCount: number;
  unchangedCount: number;
  unavailableCount: number;
}

const BRIEF_METRIC_ORDER: Array<{ canonical: string; aliases: string[] }> = [
  { canonical: "Store footfall", aliases: ["store footfall", "footfall", "store visits"] },
  { canonical: "Transactions", aliases: ["transactions", "bills", "orders"] },
  { canonical: "Conversion rate", aliases: ["conversion rate", "visit conversion", "conversion"] },
  {
    canonical: "Average transaction value",
    aliases: ["average transaction value", "avg transaction value", "atv", "average bill value"],
  },
  { canonical: "Monthly sales", aliases: ["monthly sales", "total sales", "net sales"] },
  {
    canonical: "Average garments per bill",
    aliases: ["average garments per bill", "avg garments per bill", "garments per bill", "upt", "units per transaction"],
  },
  { canonical: "Repeat customer rate", aliases: ["repeat customer rate", "repeat rate", "repeat shopper rate"] },
  {
    canonical: "Return and exchange rate",
    aliases: ["return and exchange rate", "return & exchange rate", "return rate", "exchange rate"],
  },
];

export function inferHigherIsBetter(
  metricName: string,
  explicitDirection?: string | boolean | null
): boolean {
  if (typeof explicitDirection === "boolean") return explicitDirection;
  if (typeof explicitDirection === "string" && explicitDirection.trim()) {
    const d = explicitDirection.trim().toLowerCase();
    if (["no", "false", "0", "lower", "down", "decrease", "lower is better"].includes(d)) {
      return false;
    }
    if (["yes", "true", "1", "higher", "up", "increase", "higher is better"].includes(d)) {
      return true;
    }
  }
  const m = metricName.toLowerCase();
  if (
    m.includes("return") ||
    m.includes("exchange") ||
    m.includes("churn") ||
    m.includes("attrition") ||
    m.includes("walkout") ||
    m.includes("defect") ||
    m.includes("complaint") ||
    m.includes("wait")
  ) {
    return false;
  }
  return true;
}

/**
 * Formats a value using exact workbook precision without rounding.
 * Preserves verbatim formatted strings (e.g. "₹4,260", "38.50%", "2.45")
 * while applying Indian comma grouping to plain numbers.
 */
export function formatExactWorkbookBenchmarkValue(
  raw: string,
  numeric: number | null,
  unit: string
): string {
  const trimmed = raw.trim();
  const unitTrim = unit.trim();
  const unitLower = unitTrim.toLowerCase();

  if (!trimmed && numeric === null) return "—";

  // If raw already carries currency/percent/text units, preserve verbatim
  if (trimmed && /[₹%a-zA-Z]/.test(trimmed)) {
    return trimmed;
  }

  // Extract sign, integer part, and exact decimal part from raw numeric string if available
  const sourceNumStr =
    trimmed && /^-?[\d,]+(\.\d+)?$/.test(trimmed)
      ? trimmed.replace(/,/g, "")
      : numeric !== null
      ? String(numeric)
      : trimmed;

  if (!sourceNumStr) return "—";

  const match = sourceNumStr.match(/^(-?)(\d+)(\.\d+)?$/);
  let formattedCore = sourceNumStr;
  if (match) {
    const [, sign, intStr, decPart = ""] = match;
    const groupedInt = Number(intStr).toLocaleString("en-IN");
    formattedCore = `${sign}${groupedInt}${decPart}`;
  }

  if (unitLower === "inr" || unitLower === "₹" || unitLower === "rs") {
    return `₹${formattedCore}`;
  }
  if (unitLower === "%" || unitLower === "percent" || unitLower === "percentage") {
    return `${formattedCore}%`;
  }
  return formattedCore;
}

function briefOrderRank(metricName: string): number {
  const lower = metricName.trim().toLowerCase();
  for (let i = 0; i < BRIEF_METRIC_ORDER.length; i += 1) {
    if (BRIEF_METRIC_ORDER[i].aliases.some((alias) => lower.includes(alias))) {
      return i;
    }
  }
  return BRIEF_METRIC_ORDER.length;
}

export function computeBenchmarkComparisons(
  rows: BenchmarkRow[]
): BenchmarkComparisonSummary {
  const indexed = rows.map((row, idx) => ({ row, idx, rank: briefOrderRank(row.metric) }));
  indexed.sort((a, b) => (a.rank !== b.rank ? a.rank - b.rank : a.idx - b.idx));

  let improvedCount = 0;
  let declinedCount = 0;
  let unchangedCount = 0;
  let unavailableCount = 0;

  const cards: BenchmarkComparisonCard[] = indexed.map(({ row }) => {
    const prevNum = row.previousMonthValue;
    const currNum = row.currentMonthValue;

    let pctChange: number | null = null;
    if (prevNum !== null && currNum !== null) {
      if (prevNum !== 0) {
        pctChange = ((currNum - prevNum) / Math.abs(prevNum)) * 100;
      } else if (currNum === 0) {
        pctChange = 0;
      }
    } else if (row.changePct !== null) {
      pctChange = row.changePct;
    }

    let wentUp: boolean | null = null;
    let status: BenchmarkChangeStatus = "unavailable";

    if (pctChange === null || !Number.isFinite(pctChange)) {
      status = "unavailable";
      unavailableCount += 1;
    } else if (Math.abs(pctChange) < 0.005) {
      status = "unchanged";
      unchangedCount += 1;
    } else {
      wentUp = pctChange > 0;
      const isImprovement = row.higherIsBetter ? wentUp : !wentUp;
      status = isImprovement ? "improved" : "declined";
      if (isImprovement) improvedCount += 1;
      else declinedCount += 1;
    }

    const pctChangeFormatted =
      pctChange === null || !Number.isFinite(pctChange)
        ? "—"
        : `${pctChange > 0 ? "+" : ""}${pctChange.toFixed(1)}%`;

    const currentSourceRaw = row.currentMonthRaw || row.benchmarkValue;

    return {
      metric: row.metric,
      previousFormatted: formatExactWorkbookBenchmarkValue(
        row.previousMonthRaw,
        prevNum,
        row.unit
      ),
      currentFormatted: formatExactWorkbookBenchmarkValue(
        currentSourceRaw,
        currNum,
        row.unit
      ),
      unit: row.unit,
      pctChange,
      pctChangeFormatted,
      wentUp,
      higherIsBetter: row.higherIsBetter,
      status,
      notes: row.notes,
    };
  });

  return {
    cards,
    totalMetrics: cards.length,
    improvedCount,
    declinedCount,
    unchangedCount,
    unavailableCount,
  };
}
