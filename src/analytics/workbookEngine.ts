import * as XLSX from "xlsx";
import {
  ALL_PROFILEIQ_SHEETS,
  BenchmarkRow,
  CampaignMasterRow,
  CampaignTargetRow,
  ChurnAnalysisRow,
  CityRow,
  CustomerFeedbackRow,
  CustomerMasterRow,
  InactiveSurveyRow,
  InventorySnapshotRow,
  LocalityRow,
  NonPurchaseReasonRow,
  ProductRow,
  ProfileIQWorkbook,
  RetentionStatus,
  SalesLineRow,
  SheetName,
  SheetValidationReport,
  ShoppingBehaviour,
  StoreRow,
  VisitLogRow,
  WorkbookValidationSummary,
} from "../types/profileiq";
import { inferHigherIsBetter } from "./benchmarkMetrics";

function norm(s: string): string {
  return s.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}

function normRow(raw: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    out[norm(k)] = v;
  }
  return out;
}

function strVal(row: Record<string, unknown>, keys: string[]): string | null {
  for (const k of keys) {
    const v = row[k];
    if (v !== undefined && v !== null) {
      const s = String(v).trim();
      if (s && !["null", "na", "n/a", "none", "-"].includes(s.toLowerCase())) {
        return s;
      }
    }
  }
  return null;
}

function numVal(row: Record<string, unknown>, keys: string[], fallback: number | null = null): number | null {
  for (const k of keys) {
    const v = row[k];
    if (v !== undefined && v !== null && v !== "") {
      if (typeof v === "number" && Number.isFinite(v)) return v;
      const cleaned = String(v).replace(/[₹,\s]/g, "");
      const n = Number(cleaned);
      if (Number.isFinite(n)) return n;
    }
  }
  return fallback;
}

function boolYesNo(row: Record<string, unknown>, keys: string[]): boolean {
  for (const k of keys) {
    const v = row[k];
    if (v === undefined || v === null || v === "") continue;
    if (typeof v === "boolean") return v;
    const s = String(v).trim().toLowerCase();
    if (["yes", "y", "true", "1", "purchased"].includes(s)) return true;
    if (["no", "n", "false", "0"].includes(s)) return false;
  }
  return false;
}

function dateIso(raw: unknown): string | null {
  if (raw === undefined || raw === null || raw === "") return null;
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const y = raw.getFullYear();
    const m = String(raw.getMonth() + 1).padStart(2, "0");
    const d = String(raw.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  if (typeof raw === "number" && Number.isFinite(raw)) {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return `${parsed.y}-${String(parsed.m).padStart(2, "0")}-${String(parsed.d).padStart(2, "0")}`;
    }
  }
  const s = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  }
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  return null;
}

export function matchSheetName(rawSheetName: string): SheetName | null {
  const n = norm(rawSheetName);
  for (const sheet of ALL_PROFILEIQ_SHEETS) {
    if (norm(sheet) === n) return sheet;
  }
  if (n.includes("benchmark")) return "Benchmark_From_Brief";
  if (n.includes("city")) return "City_Master";
  if (n.includes("locality")) return "Locality_Master";
  if (n.includes("store")) return "Store_Master";
  if (n.includes("product")) return "Product_Master";
  if (n.includes("customer_master") || n === "customers") return "Customer_Master";
  if (n.includes("sales_line")) return "Sales_Lines";
  if (n.includes("visit")) return "Visit_Log";
  if (n.includes("nonpurchase") || n.includes("non_purchase")) return "NonPurchase_Reasons";
  if (n.includes("feedback")) return "Customer_Feedback";
  if (n.includes("inactive")) return "Inactive_Customer_Survey";
  if (n.includes("inventory")) return "Inventory_Snapshot";
  if (n.includes("campaign_master")) return "Campaign_Master";
  if (n.includes("campaign_target")) return "Campaign_Targets";
  if (n.includes("churn")) return "Churn_Analysis";
  return null;
}

const REQUIRED_COLUMNS: Record<SheetName, string[][]> = {
  Benchmark_From_Brief: [
    ["metric", "kpi", "indicator", "parameter", "benchmark_metric", "metric_name"],
    [
      "current_month",
      "curr_month",
      "current_value",
      "curr_value",
      "current",
      "this_month",
      "benchmark_value",
      "value",
      "target",
      "benchmark",
    ],
  ],
  City_Master: [["city_id", "id"], ["city_name", "city"]],
  Locality_Master: [["locality_id", "id"], ["locality_name", "locality"]],
  Store_Master: [["store_id", "id"], ["store_name", "store"]],
  Product_Master: [["product_id", "id"], ["product_name", "name"], ["category"]],
  Customer_Master: [
    ["customer_id"],
    ["shopping_behaviour", "shopping_behavior", "segment"],
    ["preferred_category"],
  ],
  Sales_Lines: [
    ["product_id"],
    ["line_net_amount_inr", "net_amount_inr", "net_sales_inr", "net_sales", "line_total_inr"],
  ],
  Visit_Log: [["visit_id"], ["store_id"], ["visit_date", "date"]],
  NonPurchase_Reasons: [
    ["visit_id"],
    ["reason", "reason_category", "non_purchase_reason", "primary_reason"],
  ],
  Customer_Feedback: [["feedback_id", "id"], ["store_id"]],
  Inactive_Customer_Survey: [
    ["survey_id", "id"],
    ["customer_id"],
    ["reason_not_returning", "inactive_reason", "reason"],
  ],
  Inventory_Snapshot: [
    ["store_id"],
    ["product_id"],
    ["opening_units", "opening_stock"],
    ["closing_units", "closing_stock"],
  ],
  Campaign_Master: [["campaign_id"], ["campaign_name", "name"], ["channel"]],
  Campaign_Targets: [
    ["target_id", "id"],
    ["campaign_id"],
    ["customer_id"],
    ["message_sent", "sent"],
  ],
  Churn_Analysis: [["customer_id"], ["retention_status", "status"]],
};

function normalizeBehaviour(raw: string | null): ShoppingBehaviour {
  const s = (raw ?? "").toLowerCase();
  if (s.includes("regular") || s.includes("loyal")) return "Regular and loyal";
  if (s.includes("discount") || s.includes("promo") || s.includes("deal")) return "Discount-oriented";
  if (s.includes("new")) return "New customers";
  if (s.includes("festival") || s.includes("occasion")) return "Festival and occasion-based";
  return "Infrequent shoppers";
}

function normalizeRetention(raw: string | null): RetentionStatus {
  const s = (raw ?? "").toLowerCase();
  if (s === "active") return "Active";
  if (s === "monitor") return "Monitor";
  if (s.includes("risk")) return "At risk";
  if (s === "inactive") return "Inactive";
  return "New / no linked purchase";
}

function countMissingInRows(rows: Record<string, unknown>[]): number {
  let missing = 0;
  for (const r of rows) {
    for (const v of Object.values(r)) {
      if (v === undefined || v === null || String(v).trim() === "") {
        missing += 1;
      }
    }
  }
  return missing;
}

function countDuplicates(ids: (string | null)[]): number {
  const seen = new Set<string>();
  let dup = 0;
  for (const id of ids) {
    if (!id) continue;
    if (seen.has(id)) dup += 1;
    else seen.add(id);
  }
  return dup;
}

function checkForeignIds(
  values: (string | null)[],
  validSet: Set<string>,
  relationship: string
): { relationship: string; invalidCount: number; sampleIds: string[] } | null {
  if (validSet.size === 0) return null;
  const invalid: string[] = [];
  for (const v of values) {
    if (!v) continue;
    if (!validSet.has(v)) invalid.push(v);
  }
  if (invalid.length === 0) return null;
  return {
    relationship,
    invalidCount: invalid.length,
    sampleIds: Array.from(new Set(invalid)).slice(0, 5),
  };
}

export function validateProfileIQWorkbook(
  partial: Omit<ProfileIQWorkbook, "validation">,
  rawSheetStats: Array<{
    sheetName: SheetName | string;
    recognized: boolean;
    columnsFound: string[];
    missingValuesCount: number;
    rowCount: number;
  }>,
  sourceName: string
): WorkbookValidationSummary {
  const custIds = new Set(partial.customers.map((c) => c.customerId));
  const storeIds = new Set(partial.stores.map((s) => s.storeId));
  const localityIds = new Set(partial.localities.map((l) => l.localityId));
  const productIds = new Set(partial.products.map((p) => p.productId));
  const visitIds = new Set(partial.visits.map((v) => v.visitId));
  const campaignIds = new Set(partial.campaigns.map((c) => c.campaignId));

  const sheetDataMap: Record<
    SheetName,
    {
      pks: (string | null)[];
      fks: Array<{ relationship: string; invalidCount: number; sampleIds: string[] } | null>;
    }
  > = {
    Benchmark_From_Brief: { pks: partial.benchmark.map((b) => b.metric), fks: [] },
    City_Master: { pks: partial.cities.map((c) => c.cityId), fks: [] },
    Locality_Master: {
      pks: partial.localities.map((l) => l.localityId),
      fks: [
        checkForeignIds(
          partial.localities.map((l) => l.cityId),
          new Set(partial.cities.map((c) => c.cityId)),
          "Locality_Master.City_ID -> City_Master.City_ID"
        ),
      ],
    },
    Store_Master: {
      pks: partial.stores.map((s) => s.storeId),
      fks: [
        checkForeignIds(
          partial.stores.map((s) => s.localityId),
          localityIds,
          "Store_Master.Locality_ID -> Locality_Master.Locality_ID"
        ),
      ],
    },
    Product_Master: { pks: partial.products.map((p) => p.productId), fks: [] },
    Customer_Master: { pks: partial.customers.map((c) => c.customerId), fks: [] },
    Sales_Lines: {
      pks: partial.salesLines.map((s) => s.salesLineId),
      fks: [
        checkForeignIds(
          partial.salesLines.map((s) => s.productId),
          productIds,
          "Sales_Lines.Product_ID -> Product_Master.Product_ID"
        ),
      ],
    },
    Visit_Log: {
      pks: partial.visits.map((v) => v.visitId),
      fks: [
        checkForeignIds(
          partial.visits.map((v) => v.customerId),
          custIds,
          "Visit_Log.Customer_ID -> Customer_Master.Customer_ID"
        ),
        checkForeignIds(
          partial.visits.map((v) => v.storeId),
          storeIds,
          "Visit_Log.Store_ID -> Store_Master.Store_ID"
        ),
      ],
    },
    NonPurchase_Reasons: {
      pks: partial.nonPurchaseReasons.map((r) => r.reasonId),
      fks: [
        checkForeignIds(
          partial.nonPurchaseReasons.map((r) => r.visitId),
          visitIds,
          "NonPurchase_Reasons.Visit_ID -> Visit_Log.Visit_ID"
        ),
      ],
    },
    Customer_Feedback: {
      pks: partial.feedback.map((f) => f.feedbackId),
      fks: [
        checkForeignIds(
          partial.feedback.map((f) => f.customerId),
          custIds,
          "Customer_Feedback.Customer_ID -> Customer_Master.Customer_ID"
        ),
        checkForeignIds(
          partial.feedback.map((f) => f.storeId),
          storeIds,
          "Customer_Feedback.Store_ID -> Store_Master.Store_ID"
        ),
        checkForeignIds(
          partial.feedback.map((f) => f.visitId),
          visitIds,
          "Customer_Feedback.Visit_ID -> Visit_Log.Visit_ID"
        ),
      ],
    },
    Inactive_Customer_Survey: {
      pks: partial.inactiveSurveys.map((i) => i.surveyId),
      fks: [
        checkForeignIds(
          partial.inactiveSurveys.map((i) => i.customerId),
          custIds,
          "Inactive_Customer_Survey.Customer_ID -> Customer_Master.Customer_ID"
        ),
      ],
    },
    Inventory_Snapshot: {
      pks: partial.inventory.map((i) => i.snapshotId),
      fks: [
        checkForeignIds(
          partial.inventory.map((i) => i.storeId),
          storeIds,
          "Inventory_Snapshot.Store_ID -> Store_Master.Store_ID"
        ),
        checkForeignIds(
          partial.inventory.map((i) => i.productId),
          productIds,
          "Inventory_Snapshot.Product_ID -> Product_Master.Product_ID"
        ),
      ],
    },
    Campaign_Master: { pks: partial.campaigns.map((c) => c.campaignId), fks: [] },
    Campaign_Targets: {
      pks: partial.campaignTargets.map((t) => t.targetId),
      fks: [
        checkForeignIds(
          partial.campaignTargets.map((t) => t.campaignId),
          campaignIds,
          "Campaign_Targets.Campaign_ID -> Campaign_Master.Campaign_ID"
        ),
        checkForeignIds(
          partial.campaignTargets.map((t) => t.customerId),
          custIds,
          "Campaign_Targets.Customer_ID -> Customer_Master.Customer_ID"
        ),
      ],
    },
    Churn_Analysis: {
      pks: partial.churnAnalysis.map((c) => c.customerId),
      fks: [
        checkForeignIds(
          partial.churnAnalysis.map((c) => c.customerId),
          custIds,
          "Churn_Analysis.Customer_ID -> Customer_Master.Customer_ID"
        ),
      ],
    },
  };

  const recognizedSheets: SheetName[] = [];
  const unrecognizedSheets: string[] = [];
  const sheetReports: SheetValidationReport[] = [];
  const errors: string[] = [];

  let totalRows = 0;
  let totalMissingValues = 0;
  let totalDuplicateKeys = 0;
  let totalInvalidForeignIds = 0;

  for (const stat of rawSheetStats) {
    totalRows += stat.rowCount;
    totalMissingValues += stat.missingValuesCount;

    if (!stat.recognized) {
      unrecognizedSheets.push(String(stat.sheetName));
      sheetReports.push({
        sheetName: stat.sheetName,
        recognized: false,
        rowCount: stat.rowCount,
        columnsFound: stat.columnsFound,
        missingRequiredColumns: [],
        missingValuesCount: stat.missingValuesCount,
        duplicatePrimaryKeys: 0,
        invalidForeignKeys: [],
        status: "warning",
      });
      continue;
    }

    const sName = stat.sheetName as SheetName;
    recognizedSheets.push(sName);
    const colsNorm = new Set(stat.columnsFound.map(norm));
    const colsNormArr = Array.from(colsNorm);
    const reqGroups = REQUIRED_COLUMNS[sName] ?? [];
    const missingRequiredColumns = reqGroups
      .filter(
        (aliases) =>
          !aliases.some(
            (alias) =>
              colsNorm.has(alias) ||
              (sName === "Benchmark_From_Brief" &&
                colsNormArr.some((col) => col.startsWith(`${alias}_`) || col.startsWith(alias)))
          )
      )
      .map((aliases) => aliases[0]);

    const meta = sheetDataMap[sName];
    const duplicatePrimaryKeys = countDuplicates(meta.pks);
    const invalidForeignKeys = meta.fks.filter(
      (x): x is NonNullable<typeof x> => x !== null
    );

    totalDuplicateKeys += duplicatePrimaryKeys;
    totalInvalidForeignIds += invalidForeignKeys.reduce(
      (sum, f) => sum + f.invalidCount,
      0
    );

    let status: SheetValidationReport["status"] = "valid";
    if (missingRequiredColumns.length > 0) {
      status = "error";
      errors.push(
        `${sName} is missing required column(s): ${missingRequiredColumns.join(", ")}`
      );
    } else if (
      duplicatePrimaryKeys > 0 ||
      invalidForeignKeys.length > 0 ||
      stat.missingValuesCount > 0
    ) {
      status = "warning";
    }

    sheetReports.push({
      sheetName: sName,
      recognized: true,
      rowCount: stat.rowCount,
      columnsFound: stat.columnsFound,
      missingRequiredColumns,
      missingValuesCount: stat.missingValuesCount,
      duplicatePrimaryKeys,
      invalidForeignKeys,
      status,
    });
  }

  if (recognizedSheets.length === 0) {
    errors.push(
      "No recognized ProfileIQ sheets were found. Use sheet names like Customer_Master, Visit_Log, Sales_Lines, or select a target sheet for CSV."
    );
  }

  return {
    passed: errors.length === 0 && recognizedSheets.length > 0,
    sourceName,
    importedAt: new Date().toISOString(),
    recognizedSheets,
    unrecognizedSheets,
    sheetReports,
    totalRows,
    totalMissingValues,
    totalDuplicateKeys,
    totalInvalidForeignIds,
    errors,
  };
}

export interface StagedImportResult {
  candidateWorkbook: ProfileIQWorkbook;
  validation: WorkbookValidationSummary;
}

export async function parseAndValidateFiles(
  files: File[],
  existing: ProfileIQWorkbook,
  explicitSheetForCsv?: SheetName
): Promise<StagedImportResult> {
  const draft: Omit<ProfileIQWorkbook, "validation"> = {
    isReferenceSample: false,
    lastRefreshedAt: new Date().toISOString(),
    sourceLabel: files.map((f) => f.name).join(", "),
    benchmark: [...existing.benchmark],
    cities: [...existing.cities],
    localities: [...existing.localities],
    stores: [...existing.stores],
    products: [...existing.products],
    customers: [...existing.customers],
    salesLines: [...existing.salesLines],
    visits: [...existing.visits],
    nonPurchaseReasons: [...existing.nonPurchaseReasons],
    feedback: [...existing.feedback],
    inactiveSurveys: [...existing.inactiveSurveys],
    inventory: [...existing.inventory],
    campaigns: [...existing.campaigns],
    campaignTargets: [...existing.campaignTargets],
    churnAnalysis: [...existing.churnAnalysis],
  };

  const rawStats: Array<{
    sheetName: SheetName | string;
    recognized: boolean;
    columnsFound: string[];
    missingValuesCount: number;
    rowCount: number;
  }> = [];

  const parsedFiles = await Promise.all(
    files.map(async (file) => {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: "array", cellDates: true });
      return { file, wb };
    })
  );

  // If ANY uploaded workbook in the batch is a multi-sheet workbook (>1 sheet),
  // clear all sheet arrays cleanly so second/subsequent uploads completely refresh data
  // rather than retaining stale sheets from a previous upload.
  const batchContainsMultiSheet = parsedFiles.some(
    ({ wb }) => wb.SheetNames.length > 1
  );
  if (batchContainsMultiSheet) {
    draft.benchmark = [];
    draft.cities = [];
    draft.localities = [];
    draft.stores = [];
    draft.products = [];
    draft.customers = [];
    draft.salesLines = [];
    draft.visits = [];
    draft.nonPurchaseReasons = [];
    draft.feedback = [];
    draft.inactiveSurveys = [];
    draft.inventory = [];
    draft.campaigns = [];
    draft.campaignTargets = [];
    draft.churnAnalysis = [];
  }

  for (const { wb } of parsedFiles) {
    const isMultiSheetWorkbook = wb.SheetNames.length > 1;

    for (const rawName of wb.SheetNames) {
      const ws = wb.Sheets[rawName];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, {
        defval: "",
      });
      const columnsFound = rows.length > 0 ? Object.keys(rows[0]) : [];
      const missingValuesCount = countMissingInRows(rows);
      const matched: SheetName | null =
        !isMultiSheetWorkbook && explicitSheetForCsv
          ? explicitSheetForCsv
          : matchSheetName(rawName);

      if (!matched) {
        rawStats.push({
          sheetName: rawName,
          recognized: false,
          columnsFound,
          missingValuesCount,
          rowCount: rows.length,
        });
        continue;
      }

      rawStats.push({
        sheetName: matched,
        recognized: true,
        columnsFound,
        missingValuesCount,
        rowCount: rows.length,
      });

      const nRows = rows.map(normRow);

      switch (matched) {
        case "Benchmark_From_Brief": {
          const fmtRows = XLSX.utils
            .sheet_to_json<Record<string, unknown>>(ws, { defval: "", raw: false })
            .map(normRow);

          const findColKey = (
            row: Record<string, unknown>,
            exactKeys: string[],
            prefixFallbacks: string[] = []
          ): string | null => {
            for (const k of exactKeys) {
              if (k in row) return k;
            }
            const keys = Object.keys(row);
            for (const p of prefixFallbacks) {
              const found = keys.find((k) => k === p || k.startsWith(`${p}_`));
              if (found) return found;
            }
            return null;
          };

          const extractBenchCell = (
            rawRow: Record<string, unknown>,
            fmtRow: Record<string, unknown>,
            exactKeys: string[],
            prefixFallbacks: string[]
          ): { rawText: string; numeric: number | null } => {
            const key = findColKey(rawRow, exactKeys, prefixFallbacks);
            if (!key) return { rawText: "", numeric: null };

            const rawVal = rawRow[key];
            const fmtVal = fmtRow[key];
            const fmtStr =
              fmtVal !== undefined && fmtVal !== null ? String(fmtVal).trim() : "";
            const rawStr =
              rawVal !== undefined && rawVal !== null ? String(rawVal).trim() : "";

            // Handle Excel percentage-formatted floats (e.g., 0.385 displayed as "38.5%")
            if (
              typeof rawVal === "number" &&
              fmtStr.endsWith("%") &&
              Math.abs(rawVal) <= 1.5
            ) {
              const pctNum = Number(fmtStr.replace(/[%,\s]/g, ""));
              return {
                rawText: fmtStr,
                numeric: Number.isFinite(pctNum) ? pctNum : rawVal * 100,
              };
            }

            if (typeof rawVal === "number" && Number.isFinite(rawVal)) {
              const display =
                fmtStr && !/[eE]/.test(fmtStr) ? fmtStr : String(rawVal);
              return { rawText: display, numeric: rawVal };
            }

            const candidate = rawStr || fmtStr;
            if (
              !candidate ||
              ["null", "na", "n/a", "none", "-", "—"].includes(candidate.toLowerCase())
            ) {
              return { rawText: "", numeric: null };
            }

            const cleaned = candidate.replace(/[₹%,\s]/g, "").replace(/^rs\.?/i, "");
            const parsed = Number(cleaned);
            return {
              rawText: candidate,
              numeric: cleaned !== "" && Number.isFinite(parsed) ? parsed : null,
            };
          };

          draft.benchmark = nRows.map((r, i) => {
            const fmtR = fmtRows[i] ?? r;
            const metric =
              strVal(r, [
                "metric",
                "kpi",
                "indicator",
                "parameter",
                "benchmark_metric",
                "metric_name",
              ]) ?? `Metric-${i + 1}`;

            const unit = strVal(r, ["unit", "units"]) ?? "";
            const notes =
              strVal(r, ["notes", "context", "description", "source", "remarks"]) ?? "";

            const prevCell = extractBenchCell(
              r,
              fmtR,
              [
                "previous_month",
                "prev_month",
                "prior_month",
                "last_month",
                "previous_month_value",
                "previous_value",
                "prev_value",
                "prior_value",
                "previous",
                "prior",
                "m_1",
              ],
              ["previous_month", "prev_month", "prior_month", "last_month"]
            );

            const currCell = extractBenchCell(
              r,
              fmtR,
              [
                "current_month",
                "curr_month",
                "this_month",
                "current_month_value",
                "current_value",
                "curr_value",
                "current",
                "benchmark_value",
                "value",
                "target",
                "benchmark",
                "m0",
              ],
              ["current_month", "curr_month", "this_month"]
            );

            const changeCell = extractBenchCell(
              r,
              fmtR,
              [
                "change_pct",
                "pct_change",
                "percent_change",
                "percentage_change",
                "mom_change_pct",
                "mom_change",
                "change",
                "delta_pct",
              ],
              ["change_pct", "pct_change", "mom_change"]
            );

            const dirRaw = strVal(r, [
              "higher_is_better",
              "improvement_direction",
              "good_direction",
              "desired_direction",
              "polarity",
            ]);

            return {
              metric,
              previousMonthValue: prevCell.numeric,
              currentMonthValue: currCell.numeric,
              previousMonthRaw: prevCell.rawText,
              currentMonthRaw: currCell.rawText,
              unit,
              changePct: changeCell.numeric,
              higherIsBetter: inferHigherIsBetter(metric, dirRaw),
              notes,
              benchmarkValue: currCell.rawText || prevCell.rawText || "",
            };
          });
          break;
        }
        case "City_Master":
          draft.cities = nRows.map((r, i) => ({
            cityId: strVal(r, ["city_id", "id"]) ?? `CITY-${i + 1}`,
            cityName: strVal(r, ["city_name", "city"]) ?? "Unspecified",
            state: strVal(r, ["state"]) ?? "",
            tier: strVal(r, ["tier", "city_tier"]) ?? "Tier 1",
          }));
          break;
        case "Locality_Master":
          draft.localities = nRows.map((r, i) => ({
            localityId: strVal(r, ["locality_id", "id"]) ?? `LOC-${i + 1}`,
            localityName: strVal(r, ["locality_name", "locality"]) ?? "Unspecified",
            cityId: strVal(r, ["city_id"]) ?? "",
            cityName: strVal(r, ["city_name", "city"]) ?? "",
          }));
          break;
        case "Store_Master":
          draft.stores = nRows.map((r, i) => ({
            storeId: strVal(r, ["store_id", "id"]) ?? `STR-${i + 1}`,
            storeName: strVal(r, ["store_name", "store"]) ?? "Store",
            localityId: strVal(r, ["locality_id"]) ?? "",
            localityName: strVal(r, ["locality_name", "locality"]) ?? "",
            city: strVal(r, ["city", "city_name"]) ?? "Unspecified",
            storeFormat: strVal(r, ["store_format", "format"]) ?? "Flagship",
          }));
          break;
        case "Product_Master":
          draft.products = nRows.map((r, i) => ({
            productId: strVal(r, ["product_id", "id"]) ?? `PRD-${i + 1}`,
            sku: strVal(r, ["sku", "product_id"]) ?? `SKU-${i + 1}`,
            productName: strVal(r, ["product_name", "name"]) ?? "Product",
            category: strVal(r, ["category"]) ?? "Uncategorised",
            subcategory: strVal(r, ["subcategory", "sub_category"]) ?? "General",
            brand: strVal(r, ["brand"]) ?? "House Brand",
            occasion: strVal(r, ["occasion"]) ?? "All-Day",
            size: strVal(r, ["size"]) ?? "M",
            mrpInr: numVal(r, ["mrp_inr", "mrp"], 0) ?? 0,
          }));
          break;
        case "Customer_Master":
          draft.customers = nRows.map((r, i) => ({
            customerId: strVal(r, ["customer_id"]) ?? `CUST-MISSING-${i + 1}`,
            age: numVal(r, ["age"], null),
            ageGroup: strVal(r, ["age_group", "age_band"]) ?? "Unspecified",
            gender: strVal(r, ["gender"]) ?? "Unspecified",
            city: strVal(r, ["city", "city_name", "city_id"]) ?? "Unspecified",
            locality: strVal(r, ["locality", "locality_name", "locality_id"]) ?? "Unspecified",
            shoppingBehaviour: normalizeBehaviour(
              strVal(r, ["shopping_behaviour", "shopping_behavior", "segment"])
            ),
            preferredCategory: strVal(r, ["preferred_category"]) ?? "Unspecified",
            preferredPriceBand: strVal(r, ["preferred_price_band"]) ?? "Unspecified",
            registrationDate: dateIso(r.registration_date ?? r.join_date ?? r.joined_date) ?? "Unknown",
          }));
          break;
        case "Sales_Lines":
          draft.salesLines = nRows.map((r, i) => ({
            salesLineId: strVal(r, ["sales_line_id", "line_id"]) ?? `SL-${i + 1}`,
            productId: strVal(r, ["product_id"]) ?? "",
            unitsSold: numVal(r, ["units_sold", "qty", "quantity", "quantity_sold"], 1) ?? 1,
            mrpInr: numVal(r, ["mrp_inr", "gross_amount_inr", "unit_price_inr", "mrp"], 0) ?? 0,
            discountAmountInr: numVal(r, ["discount_amount_inr", "discount_inr", "discount"], 0) ?? 0,
            lineNetAmountInr: numVal(r, ["line_net_amount_inr", "net_amount_inr", "net_sales_inr", "net_sales", "line_total_inr"], 0) ?? 0,
            size: strVal(r, ["size"]) ?? "Unspecified",
          }));
          break;
        case "Visit_Log":
          draft.visits = nRows.map((r, i) => ({
            visitId: strVal(r, ["visit_id"]) ?? `VST-${i + 1}`,
            customerId: strVal(r, ["customer_id"]),
            storeId: strVal(r, ["store_id"]) ?? "",
            visitDate: dateIso(r.visit_date ?? r.date) ?? "Unknown",
            purchaseMade: boolYesNo(r, ["purchase_made", "is_purchase", "purchased"]),
          }));
          break;
        case "NonPurchase_Reasons":
          draft.nonPurchaseReasons = nRows.map((r, i) => ({
            reasonId: strVal(r, ["reason_id", "id"]) ?? `NPR-${i + 1}`,
            visitId: strVal(r, ["visit_id"]) ?? "",
            reason: strVal(r, ["reason", "reason_category", "non_purchase_reason", "primary_reason"]) ?? "Unspecified",
            notes: strVal(r, ["notes", "comments"]) ?? "",
          }));
          break;
        case "Customer_Feedback":
          draft.feedback = nRows.map((r, i) => ({
            feedbackId: strVal(r, ["feedback_id", "id"]) ?? `FB-${i + 1}`,
            customerId: strVal(r, ["customer_id"]),
            visitId: strVal(r, ["visit_id"]),
            storeId: strVal(r, ["store_id"]) ?? "",
            productQualityRating: numVal(r, ["product_quality_rating", "product_quality"], null),
            staffBehaviourRating: numVal(r, ["staff_behaviour_rating", "staff_behavior_rating", "staff_behaviour"], null),
            billingExperienceRating: numVal(r, ["billing_experience_rating", "billing_experience"], null),
            valueForMoneyRating: numVal(r, ["value_for_money_rating", "value_for_money"], null),
            improvementArea: strVal(r, ["improvement_area", "top_improvement"]) ?? "None",
            comments: strVal(r, ["comments", "comment"]) ?? "",
          }));
          break;
        case "Inactive_Customer_Survey":
          draft.inactiveSurveys = nRows.map((r, i) => ({
            surveyId: strVal(r, ["survey_id", "id"]) ?? `ICS-${i + 1}`,
            customerId: strVal(r, ["customer_id"]) ?? "",
            reasonNotReturning: strVal(r, ["reason_not_returning", "inactive_reason", "reason"]) ?? "Unspecified",
            surveyDate: dateIso(r.survey_date ?? r.feedback_date ?? r.date) ?? "Unknown",
            comments: strVal(r, ["comments", "notes"]) ?? "",
          }));
          break;
        case "Inventory_Snapshot":
          draft.inventory = nRows.map((r, i) => {
            const opening = numVal(r, ["opening_units", "opening_stock"], 0) ?? 0;
            const sold = numVal(r, ["units_sold", "sold_units"], 0) ?? 0;
            const closing = numVal(r, ["closing_units", "closing_stock"], Math.max(0, opening - sold)) ?? 0;
            return {
              snapshotId: strVal(r, ["snapshot_id", "id"]) ?? `INV-${i + 1}`,
              storeId: strVal(r, ["store_id"]) ?? "",
              productId: strVal(r, ["product_id"]) ?? "",
              size: strVal(r, ["size"]) ?? "M",
              openingUnits: opening,
              unitsSold: sold,
              closingUnits: closing,
              snapshotDate: dateIso(r.snapshot_date ?? r.date) ?? "2026-12-15",
            };
          });
          break;
        case "Campaign_Master":
          draft.campaigns = nRows.map((r, i) => ({
            campaignId: strVal(r, ["campaign_id"]) ?? `CMP-${i + 1}`,
            campaignName: strVal(r, ["campaign_name", "name"]) ?? "Campaign",
            campaignType: strVal(r, ["campaign_type", "type"]) ?? "Promotional",
            channel: strVal(r, ["channel"]) ?? "WhatsApp",
            startDate: dateIso(r.start_date) ?? "Unknown",
            endDate: dateIso(r.end_date) ?? "Unknown",
            offerSummary: strVal(r, ["offer_summary", "offer_description", "offer"]) ?? "",
          }));
          break;
        case "Campaign_Targets":
          draft.campaignTargets = nRows.map((r, i) => ({
            targetId: strVal(r, ["target_id", "id"]) ?? `TGT-${i + 1}`,
            campaignId: strVal(r, ["campaign_id"]) ?? "",
            customerId: strVal(r, ["customer_id"]) ?? "",
            assignedDate: dateIso(r.assigned_date ?? r.date) ?? "Unknown",
            messageSent: boolYesNo(r, ["message_sent", "sent"]),
            responseReceived: boolYesNo(r, ["response_received", "responded"]),
            responseDate: dateIso(r.response_date),
            purchaseAfterResponse: boolYesNo(r, ["purchase_after_response", "purchased_after_response"]),
          }));
          break;
        case "Churn_Analysis":
          draft.churnAnalysis = nRows.map((r) => ({
            customerId: strVal(r, ["customer_id"]) ?? "",
            lastPurchaseDate: dateIso(r.last_purchase_date),
            daysSinceLastPurchase: numVal(r, ["days_since_last_purchase"], null),
            estimatedNormalPurchaseIntervalDays: numVal(
              r,
              ["estimated_normal_purchase_interval_days", "normal_interval_days"],
              null
            ),
            retentionStatus: normalizeRetention(strVal(r, ["retention_status", "status"])),
          }));
          break;
      }
    }
  }

  // Relational enrichment: resolve City_Master -> Locality_Master -> Store_Master / Customer_Master
  const cityById = new Map(draft.cities.map((c) => [c.cityId, c.cityName]));
  draft.localities = draft.localities.map((loc) => ({
    ...loc,
    cityName: loc.cityName || cityById.get(loc.cityId) || "",
  }));
  const localityById = new Map(draft.localities.map((l) => [l.localityId, l]));

  draft.stores = draft.stores.map((st) => {
    const loc = st.localityId ? localityById.get(st.localityId) : undefined;
    const resolvedLocalityName = st.localityName || loc?.localityName || "";
    const resolvedCity =
      st.city && st.city !== "Unspecified"
        ? st.city
        : loc?.cityName || (loc?.cityId ? cityById.get(loc.cityId) : undefined) || "Unspecified";
    return {
      ...st,
      localityName: resolvedLocalityName,
      city: resolvedCity,
    };
  });

  draft.customers = draft.customers.map((c) => {
    const locMatch = localityById.get(c.locality);
    const cityMatch = cityById.get(c.city);
    return {
      ...c,
      locality: locMatch?.localityName ?? c.locality,
      city: cityMatch ?? locMatch?.cityName ?? c.city,
    };
  });

  const validation = validateProfileIQWorkbook(
    draft,
    rawStats,
    files.map((f) => f.name).join(", ")
  );

  return {
    candidateWorkbook: { ...draft, validation },
    validation,
  };
}

export function exportProfileIQWorkbook(wbData: ProfileIQWorkbook, fileName = "ProfileIQ_15Sheet_Workbook.xlsx"): void {
  const wb = XLSX.utils.book_new();
  const add = (name: SheetName, rows: unknown[]) => {
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, name);
  };

  add("Benchmark_From_Brief", wbData.benchmark.map((r) => ({
    Metric: r.metric,
    Previous_Month: r.previousMonthValue ?? r.previousMonthRaw,
    Current_Month: r.currentMonthValue ?? (r.currentMonthRaw || r.benchmarkValue),
    Unit: r.unit,
    Change_Pct:
      r.previousMonthValue !== null &&
      r.currentMonthValue !== null &&
      r.previousMonthValue !== 0
        ? Number(
            (
              ((r.currentMonthValue - r.previousMonthValue) /
                Math.abs(r.previousMonthValue)) *
              100
            ).toFixed(2)
          )
        : r.changePct ?? "",
    Higher_Is_Better: r.higherIsBetter ? "Yes" : "No",
    Notes: r.notes,
  })));
  add("City_Master", wbData.cities.map((r) => ({
    City_ID: r.cityId,
    City_Name: r.cityName,
    State: r.state,
    Tier: r.tier,
  })));
  add("Locality_Master", wbData.localities.map((r) => ({
    Locality_ID: r.localityId,
    Locality_Name: r.localityName,
    City_ID: r.cityId,
    City_Name: r.cityName,
  })));
  add("Store_Master", wbData.stores.map((r) => ({
    Store_ID: r.storeId,
    Store_Name: r.storeName,
    Locality_ID: r.localityId,
    Locality_Name: r.localityName,
    City: r.city,
    Store_Format: r.storeFormat,
  })));
  add("Product_Master", wbData.products.map((r) => ({
    Product_ID: r.productId,
    SKU: r.sku,
    Product_Name: r.productName,
    Category: r.category,
    Subcategory: r.subcategory,
    Brand: r.brand,
    Occasion: r.occasion,
    Size: r.size,
    MRP_INR: r.mrpInr,
  })));
  add("Customer_Master", wbData.customers.map((r) => ({
    Customer_ID: r.customerId,
    Age: r.age ?? "",
    Age_Group: r.ageGroup,
    Gender: r.gender,
    City: r.city,
    Locality: r.locality,
    Shopping_Behaviour: r.shoppingBehaviour,
    Preferred_Category: r.preferredCategory,
    Preferred_Price_Band: r.preferredPriceBand,
    Registration_Date: r.registrationDate,
  })));
  add("Sales_Lines", wbData.salesLines.map((r) => ({
    Sales_Line_ID: r.salesLineId,
    Product_ID: r.productId,
    Units_Sold: r.unitsSold,
    MRP_INR: r.mrpInr,
    Discount_Amount_INR: r.discountAmountInr,
    Line_Net_Amount_INR: r.lineNetAmountInr,
    Size: r.size,
  })));
  add("Visit_Log", wbData.visits.map((r) => ({
    Visit_ID: r.visitId,
    Customer_ID: r.customerId ?? "",
    Store_ID: r.storeId,
    Visit_Date: r.visitDate,
    Purchase_Made: r.purchaseMade ? "Yes" : "No",
  })));
  add("NonPurchase_Reasons", wbData.nonPurchaseReasons.map((r) => ({
    Reason_ID: r.reasonId,
    Visit_ID: r.visitId,
    Reason: r.reason,
    Notes: r.notes,
  })));
  add("Customer_Feedback", wbData.feedback.map((r) => ({
    Feedback_ID: r.feedbackId,
    Customer_ID: r.customerId ?? "",
    Visit_ID: r.visitId ?? "",
    Store_ID: r.storeId,
    Product_Quality_Rating: r.productQualityRating ?? "",
    Staff_Behaviour_Rating: r.staffBehaviourRating ?? "",
    Billing_Experience_Rating: r.billingExperienceRating ?? "",
    Value_For_Money_Rating: r.valueForMoneyRating ?? "",
    Improvement_Area: r.improvementArea,
    Comments: r.comments,
  })));
  add("Inactive_Customer_Survey", wbData.inactiveSurveys.map((r) => ({
    Survey_ID: r.surveyId,
    Customer_ID: r.customerId,
    Reason_Not_Returning: r.reasonNotReturning,
    Survey_Date: r.surveyDate,
    Comments: r.comments,
  })));
  add("Inventory_Snapshot", wbData.inventory.map((r) => ({
    Snapshot_ID: r.snapshotId,
    Store_ID: r.storeId,
    Product_ID: r.productId,
    Size: r.size,
    Opening_Units: r.openingUnits,
    Units_Sold: r.unitsSold,
    Closing_Units: r.closingUnits,
    Snapshot_Date: r.snapshotDate,
  })));
  add("Campaign_Master", wbData.campaigns.map((r) => ({
    Campaign_ID: r.campaignId,
    Campaign_Name: r.campaignName,
    Campaign_Type: r.campaignType,
    Channel: r.channel,
    Start_Date: r.startDate,
    End_Date: r.endDate,
    Offer_Summary: r.offerSummary,
  })));
  add("Campaign_Targets", wbData.campaignTargets.map((r) => ({
    Target_ID: r.targetId,
    Campaign_ID: r.campaignId,
    Customer_ID: r.customerId,
    Assigned_Date: r.assignedDate,
    Message_Sent: r.messageSent ? "Yes" : "No",
    Response_Received: r.responseReceived ? "Yes" : "No",
    Response_Date: r.responseDate ?? "",
    Purchase_After_Response: r.purchaseAfterResponse ? "Yes" : "No",
  })));
  add("Churn_Analysis", wbData.churnAnalysis.map((r) => ({
    Customer_ID: r.customerId,
    Last_Purchase_Date: r.lastPurchaseDate ?? "",
    Days_Since_Last_Purchase: r.daysSinceLastPurchase ?? "",
    Estimated_Normal_Purchase_Interval_Days: r.estimatedNormalPurchaseIntervalDays ?? "",
    Retention_Status: r.retentionStatus,
  })));

  XLSX.writeFile(wb, fileName);
}

export function exportRowsToCsv(rows: Record<string, unknown>[], fileName: string): void {
  const ws = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
