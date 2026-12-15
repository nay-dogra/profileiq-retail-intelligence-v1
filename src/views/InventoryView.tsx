import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, Info, Search } from "lucide-react";
import { DashboardAnalyticsBundle } from "../analytics/dashboardAggregator";
import { formatNumber, formatPct } from "../analytics/formatters";
import { InventoryThresholdConfig } from "../analytics/inventoryMetrics";
import { exportRowsToCsv } from "../analytics/workbookEngine";
import { EmptyState } from "../components/EmptyState";
import { KpiCard } from "../components/KpiCard";
import { ProvenanceText } from "../components/ProvenanceTag";

interface InventoryViewProps {
  bundle: DashboardAnalyticsBundle;
  thresholds: InventoryThresholdConfig;
  onChangeThresholds: (next: InventoryThresholdConfig) => void;
  onNavigate: (tab: string) => void;
}

export function InventoryView({
  bundle,
  thresholds,
  onChangeThresholds,
  onNavigate,
}: InventoryViewProps) {
  const { inventory } = bundle;
  const [search, setSearch] = useState("");
  const [onlyFlagged, setOnlyFlagged] = useState(false);

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventory.rows.filter((r) => {
      if (onlyFlagged && !r.flaggedForReview) return false;
      if (!q) return true;
      return (
        r.productId.toLowerCase().includes(q) ||
        r.productName.toLowerCase().includes(q) ||
        r.storeName.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
      );
    });
  }, [inventory.rows, search, onlyFlagged]);

  if (inventory.rows.length === 0) {
    return (
      <EmptyState
        title="No Inventory_Snapshot records in active filter"
        description="Reset global filters or upload an Inventory_Snapshot sheet."
        actionLabel="Go to Data Import"
        onAction={() => onNavigate("import")}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Explicit Illustrative Data Disclosure */}
      <div className="bg-[#F6F0E4] border border-[#E6D9BE] rounded-lg p-4 flex items-start gap-3 text-xs text-[#5C4924]">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#9A7A3E]" />
        <div>
          <strong className="font-semibold">
            Illustrative Inventory Data Notice:
          </strong>{" "}
          Figures in <span className="font-mono">Inventory_Snapshot</span> are
          illustrative snapshot benchmarks joined to{" "}
          <span className="font-mono">Product_Master</span> and{" "}
          <span className="font-mono">Store_Master</span>. Label all resulting
          stock movement flags as illustrative operational insights.
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Opening Units (Illustrative)"
          value={formatNumber(inventory.totalOpeningUnits)}
          subtext="Sum of Opening_Units across filtered store-SKUs"
          provenance="illustrative"
          provenanceDetail="Inventory_Snapshot"
        />
        <KpiCard
          label="Units Sold (Illustrative)"
          value={formatNumber(inventory.totalUnitsSold)}
          subtext="Snapshot period movement"
          provenance="illustrative"
        />
        <KpiCard
          label="Closing Units & Sell-Through"
          value={`${formatNumber(inventory.totalClosingUnits)} (${formatPct(inventory.overallSellThroughPct)})`}
          subtext="Sell-through = Units_Sold ÷ Opening_Units"
          provenance="illustrative"
        />
        <KpiCard
          label="Flagged Slow-Movement Rows"
          value={formatNumber(inventory.flaggedForReviewCount)}
          subtext={`Closing ≥ ${thresholds.minClosingUnitsReview}u & Sell-Through ≤ ${thresholds.maxSellThroughReviewPct}%`}
          provenance="illustrative"
        />
      </div>

      {/* Configurable Review Threshold Controls */}
      <div className="bg-white border border-[#E6DFD5] rounded-lg p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-semibold text-[#1F1D20]">
            Configurable Slow-Movement Thresholds:
          </span>
          <label className="flex items-center gap-2 text-[#5C555E]">
            <span>Max Sell-Through %:</span>
            <input
              type="number"
              min={5}
              max={95}
              value={thresholds.maxSellThroughReviewPct}
              onChange={(e) =>
                onChangeThresholds({
                  ...thresholds,
                  maxSellThroughReviewPct: Math.max(
                    1,
                    Math.min(100, Number(e.target.value) || 35)
                  ),
                })
              }
              className="w-16 h-8 px-2 font-mono bg-[#FAF7F2] border border-[#E6DFD5] rounded text-[#1F1D20]"
            />
          </label>
          <label className="flex items-center gap-2 text-[#5C555E]">
            <span>Min Closing Units:</span>
            <input
              type="number"
              min={1}
              max={500}
              value={thresholds.minClosingUnitsReview}
              onChange={(e) =>
                onChangeThresholds({
                  ...thresholds,
                  minClosingUnitsReview: Math.max(
                    1,
                    Number(e.target.value) || 20
                  ),
                })
              }
              className="w-16 h-8 px-2 font-mono bg-[#FAF7F2] border border-[#E6DFD5] rounded text-[#1F1D20]"
            />
          </label>
        </div>

        <button
          type="button"
          onClick={() =>
            exportRowsToCsv(
              visibleRows.map((r) => ({
                Snapshot_ID: r.snapshotId,
                Store: r.storeName,
                City: r.city,
                Product_ID: r.productId,
                Product_Name: r.productName,
                Category: r.category,
                Size: r.size,
                Opening_Units: r.openingUnits,
                Units_Sold: r.unitsSold,
                Closing_Units: r.closingUnits,
                Sell_Through_Pct: r.sellThroughPct.toFixed(1),
                Flagged_For_Review: r.flaggedForReview ? "Yes" : "No",
                Flag_Reason: r.flagReason,
              })),
              "ProfileIQ_Illustrative_Inventory.csv"
            )
          }
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#E6DFD5] bg-[#FAF7F2] text-[#1F1D20] hover:bg-[#F3EEE6] cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 text-[#5E3A52]" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Charts: Stock by Category, Stock by Store, Stock by Size */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-sm font-semibold text-[#1F1D20]">
              Closing Stock by Category
            </h2>
            <ProvenanceText kind="illustrative" />
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={inventory.byCategory}
                layout="vertical"
                margin={{ left: 4, right: 12 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis type="category" dataKey="category" width={120} tick={{ fontSize: 10, fill: "#1F1D20" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} />
                <Bar dataKey="closingUnits" name="Closing Units" fill="#5E3A52" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-sm font-semibold text-[#1F1D20]">
              Closing Stock by Store
            </h2>
            <ProvenanceText kind="illustrative" />
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={inventory.byStore}
                layout="vertical"
                margin={{ left: 4, right: 12 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis type="category" dataKey="storeName" width={125} tick={{ fontSize: 10, fill: "#1F1D20" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} />
                <Bar dataKey="closingUnits" name="Closing Units" fill="#B8985A" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-sm font-semibold text-[#1F1D20]">
              Closing Stock by Size
            </h2>
            <ProvenanceText kind="illustrative" />
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={inventory.bySize}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" vertical={false} />
                <XAxis dataKey="size" tick={{ fontSize: 10, fill: "#1F1D20" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={false} tickLine={false} width={34} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} />
                <Bar dataKey="closingUnits" name="Closing Units" fill="#5E3A52" radius={[4, 4, 0, 0]} barSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Product Movement & Review Ledger */}
      <div className="bg-white border border-[#E6DFD5] rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#1F1D20]">
              Inventory Movement & Slow-Moving Product Review (Illustrative)
            </h3>
            <p className="text-xs text-[#6E6770] mt-0.5">
              Sorted from lowest to highest sell-through rate ({visibleRows.length} rows)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#857D87] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search product, store, category..."
                className="h-9 pl-8 pr-3 text-xs bg-[#FAF7F2] border border-[#E6DFD5] rounded-md text-[#1F1D20]"
              />
            </div>

            <button
              type="button"
              onClick={() => setOnlyFlagged((v) => !v)}
              className={`px-3 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                onlyFlagged
                  ? "bg-[#5E3A52] text-white border-[#5E3A52]"
                  : "bg-[#FAF7F2] text-[#1F1D20] border-[#E6DFD5]"
              }`}
            >
              {onlyFlagged ? "Showing Flagged Only" : "Show Flagged Only"}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E6DFD5] text-[11px] text-[#5C555E]">
                <th className="py-2.5 pr-3">Product</th>
                <th className="py-2.5 px-2.5">Store · City</th>
                <th className="py-2.5 px-2.5">Category · Size</th>
                <th className="py-2.5 px-2.5 text-right">Opening</th>
                <th className="py-2.5 px-2.5 text-right">Sold</th>
                <th className="py-2.5 px-2.5 text-right">Closing</th>
                <th className="py-2.5 px-2.5 text-right">Sell-Through</th>
                <th className="py-2.5 pl-2.5">Review Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EEE6]">
              {visibleRows.map((r) => (
                <tr key={r.snapshotId} className="hover:bg-[#FAF7F2]">
                  <td className="py-2.5 pr-3">
                    <div className="font-medium text-[#1F1D20]">
                      {r.productName}
                    </div>
                    <div className="font-mono text-[11px] text-[#6E6770]">
                      {r.productId}
                    </div>
                  </td>
                  <td className="py-2.5 px-2.5 text-[#5C555E]">
                    {r.storeName} · {r.city}
                  </td>
                  <td className="py-2.5 px-2.5 text-[#5C555E]">
                    {r.category} · Size {r.size}
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#5C555E]">
                    {r.openingUnits}
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#5C555E]">
                    {r.unitsSold}
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-medium text-[#1F1D20]">
                    {r.closingUnits}
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#1F1D20]">
                    {formatPct(r.sellThroughPct)}
                  </td>
                  <td className="py-2.5 pl-2.5">
                    {r.flaggedForReview ? (
                      <span className="font-medium text-[#A63A3A]">
                        Flagged: {r.flagReason}
                      </span>
                    ) : (
                      <span className="text-[#2E6F40]">{r.flagReason}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
