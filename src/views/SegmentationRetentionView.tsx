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
import { Download, Search } from "lucide-react";
import { DashboardAnalyticsBundle } from "../analytics/dashboardAggregator";
import {
  formatDisplayDate,
  formatNumber,
  formatPct,
} from "../analytics/formatters";
import { exportRowsToCsv } from "../analytics/workbookEngine";
import { EmptyState } from "../components/EmptyState";
import { ProvenanceText } from "../components/ProvenanceTag";

interface SegmentationRetentionViewProps {
  bundle: DashboardAnalyticsBundle;
  onSelectCustomer: (customerId: string) => void;
  onNavigate: (tab: string) => void;
}

export function SegmentationRetentionView({
  bundle,
  onSelectCustomer,
  onNavigate,
}: SegmentationRetentionViewProps) {
  const { customerAnalytics } = bundle;
  const [search, setSearch] = useState("");
  const [retentionFilter, setRetentionFilter] = useState("ALL");

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customerAnalytics.customerRows.filter((row) => {
      if (
        retentionFilter !== "ALL" &&
        row.retentionStatus !== retentionFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        row.customer.customerId.toLowerCase().includes(q) ||
        row.customer.city.toLowerCase().includes(q) ||
        row.customer.shoppingBehaviour.toLowerCase().includes(q)
      );
    });
  }, [customerAnalytics.customerRows, search, retentionFilter]);

  if (customerAnalytics.totalCustomers === 0) {
    return (
      <EmptyState
        title="No customer records for segmentation & retention"
        description="Reset filters or upload Customer_Master, Visit_Log, and Churn_Analysis sheets."
        actionLabel="Go to Data Import"
        onAction={() => onNavigate("import")}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Methodology Disclosure */}
      <div className="bg-white border border-[#E6DFD5] rounded-lg p-5 space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#1F1D20]">
            Segmentation & Retention Methodology
          </h2>
          <ProvenanceText
            kind="customer-linked"
            detail="Visit_Log + Churn_Analysis"
          />
        </div>
        <p className="text-xs text-[#5C555E] leading-relaxed">
          <strong className="text-[#1F1D20]">1. Shopping Behaviour Segments</strong>{" "}
          (Regular and loyal, Discount-oriented, New customers, Festival and
          occasion-based, Infrequent shoppers) preserve the original{" "}
          <span className="font-mono">Customer_Master.Shopping_Behaviour</span>{" "}
          classification.{" "}
          <strong className="text-[#1F1D20]">2. Retention Classification</strong>{" "}
          (Active, Monitor, At risk, Inactive, New / no linked purchase) is tracked
          separately from{" "}
          <span className="font-mono">Churn_Analysis.Retention_Status</span>.{" "}
          <strong className="text-[#1F1D20]">3. Visit vs Purchase Integrity:</strong>{" "}
          Visit frequency counts recorded{" "}
          <span className="font-mono">Visit_Log</span> events; non-purchase visits
          are never counted as purchases.
        </p>
      </div>

      {/* Row 1 Charts: Segment Distribution, Retention Distribution, Visit Frequency */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h3 className="text-base font-semibold text-[#1F1D20]">
              Customers by Segment
            </h3>
            <ProvenanceText kind="recorded" detail="Shopping_Behaviour" />
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={customerAnalytics.segmentDistribution}
                layout="vertical"
                margin={{ left: 4, right: 12 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis type="category" dataKey="segment" width={140} tick={{ fontSize: 10, fill: "#1F1D20" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} />
                <Bar dataKey="count" name="Customers" fill="#5E3A52" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h3 className="text-base font-semibold text-[#1F1D20]">
              Retention Status Distribution
            </h3>
            <ProvenanceText kind="recorded" detail="Retention_Status" />
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={customerAnalytics.retentionDistribution}
                layout="vertical"
                margin={{ left: 4, right: 12 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis type="category" dataKey="status" width={125} tick={{ fontSize: 10, fill: "#1F1D20" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} />
                <Bar dataKey="count" name="Customers" fill="#B8985A" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h3 className="text-base font-semibold text-[#1F1D20]">
              Visit Frequency & Conversion
            </h3>
            <ProvenanceText kind="calculated" detail="Visit_Log" />
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={customerAnalytics.visitFrequencyBuckets}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" vertical={false} />
                <XAxis dataKey="bucket" tick={{ fontSize: 11, fill: "#1F1D20" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={false} tickLine={false} width={34} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} />
                <Bar dataKey="purchaseVisits" name="Purchase Visits" stackId="a" fill="#5E3A52" barSize={24} />
                <Bar dataKey="nonPurchaseVisits" name="Non-Purchase Visits" stackId="a" fill="#D0B888" radius={[4, 4, 0, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2: Days Since Last Purchase + City-Wise Segment Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h3 className="text-base font-semibold text-[#1F1D20]">
              Days Since Last Purchase
            </h3>
            <ProvenanceText kind="recorded" detail="Churn_Analysis" />
          </div>
          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={customerAnalytics.daysSinceLastPurchaseBuckets}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" vertical={false} />
                <XAxis dataKey="bucket" tick={{ fontSize: 10, fill: "#1F1D20" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={false} tickLine={false} width={34} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} />
                <Bar dataKey="customers" name="Customers" fill="#5E3A52" radius={[4, 4, 0, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h3 className="text-base font-semibold text-[#1F1D20]">
              City-Wise Segment Comparison
            </h3>
            <ProvenanceText kind="calculated" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6DFD5] text-[11px] font-medium text-[#5C555E]">
                  <th className="py-2 pr-3">City</th>
                  <th className="py-2 px-2 text-right">Regular</th>
                  <th className="py-2 px-2 text-right">Discount</th>
                  <th className="py-2 px-2 text-right">New</th>
                  <th className="py-2 px-2 text-right">Festival</th>
                  <th className="py-2 pl-2 text-right">Infrequent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EEE6] text-xs">
                {customerAnalytics.citySegmentComparison.map((row) => (
                  <tr key={row.city} className="hover:bg-[#FAF7F2]">
                    <td className="py-2.5 pr-3 font-medium text-[#1F1D20]">
                      {row.city}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#5C555E]">
                      {row.regular}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#5C555E]">
                      {row.discount}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#5C555E]">
                      {row.newCust}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#5C555E]">
                      {row.festival}
                    </td>
                    <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-[#5C555E]">
                      {row.infrequent}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Customer-Linked Visit & Churn Table */}
      <div className="bg-white border border-[#E6DFD5] rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#1F1D20]">
              Customer Visit History & Retention Ledger
            </h3>
            <p className="text-xs text-[#6E6770] mt-0.5">
              Visit conversion, inter-visit interval (when 2+ visits exist), and Churn_Analysis status
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#857D87] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer or city..."
                className="h-9 pl-8 pr-3 text-xs bg-[#FAF7F2] border border-[#E6DFD5] rounded-md text-[#1F1D20]"
              />
            </div>

            <select
              aria-label="Filter by retention status"
              value={retentionFilter}
              onChange={(e) => setRetentionFilter(e.target.value)}
              className="h-9 px-2.5 text-xs bg-[#FAF7F2] border border-[#E6DFD5] rounded-md text-[#1F1D20]"
            >
              <option value="ALL">All Retention Statuses</option>
              <option value="Active">Active</option>
              <option value="Monitor">Monitor</option>
              <option value="At risk">At risk</option>
              <option value="Inactive">Inactive</option>
              <option value="New / no linked purchase">New / no linked purchase</option>
            </select>

            <button
              type="button"
              onClick={() =>
                exportRowsToCsv(
                  visibleRows.map((r) => ({
                    Customer_ID: r.customer.customerId,
                    Shopping_Behaviour: r.customer.shoppingBehaviour,
                    Retention_Status: r.retentionStatus,
                    Total_Visits: r.totalVisits,
                    Purchase_Visits: r.purchaseVisits,
                    Non_Purchase_Visits: r.nonPurchaseVisits,
                    Visit_Conversion_Pct: r.visitConversionPct.toFixed(1),
                    First_Visit: r.firstVisit ?? "",
                    Most_Recent_Visit: r.mostRecentVisit ?? "",
                    Avg_Visit_Interval_Days: r.avgIntervalDays ?? "",
                    Last_Purchase_Date: r.lastPurchaseDate ?? "",
                    Days_Since_Last_Purchase: r.daysSinceLastPurchase ?? "",
                    Estimated_Normal_Interval_Days: r.estimatedNormalIntervalDays ?? "",
                  })),
                  "ProfileIQ_Retention_Ledger.csv"
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[#E6DFD5] bg-[#FAF7F2] text-[#1F1D20] hover:bg-[#F3EEE6] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#5E3A52]" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E6DFD5] text-[11px] font-medium text-[#5C555E]">
                <th className="py-2.5 pr-3">Customer ID</th>
                <th className="py-2.5 px-2.5">Shopping Behaviour</th>
                <th className="py-2.5 px-2.5">Retention Status</th>
                <th className="py-2.5 px-2.5 text-right">Visits (Purch / Non)</th>
                <th className="py-2.5 px-2.5 text-right">Conv %</th>
                <th className="py-2.5 px-2.5 text-right">Avg Interval</th>
                <th className="py-2.5 px-2.5 text-right">Last Purchase</th>
                <th className="py-2.5 pl-2.5 text-right">Days / Normal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EEE6] text-xs">
              {visibleRows.map((row) => (
                <tr
                  key={row.customer.customerId}
                  onClick={() => onSelectCustomer(row.customer.customerId)}
                  className="hover:bg-[#F3ECF0] cursor-pointer transition-colors"
                >
                  <td className="py-2.5 pr-3 font-mono font-medium text-[#5E3A52]">
                    {row.customer.customerId}
                  </td>
                  <td className="py-2.5 px-2.5 text-[#1F1D20]">
                    {row.customer.shoppingBehaviour}
                  </td>
                  <td className="py-2.5 px-2.5 font-medium text-[#1F1D20]">
                    {row.retentionStatus}
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#5C555E]">
                    {row.totalVisits} ({row.purchaseVisits} / {row.nonPurchaseVisits})
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#1F1D20]">
                    {formatPct(row.visitConversionPct, 0)}
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#5C555E]">
                    {row.avgIntervalDays !== null ? `${row.avgIntervalDays}d` : "—"}
                  </td>
                  <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#5C555E] whitespace-nowrap">
                    {row.lastPurchaseDate
                      ? formatDisplayDate(row.lastPurchaseDate)
                      : "—"}
                  </td>
                  <td className="py-2.5 pl-2.5 text-right font-mono tabular-nums text-[#1F1D20]">
                    {row.daysSinceLastPurchase !== null
                      ? `${row.daysSinceLastPurchase}d`
                      : "—"}
                    {" / "}
                    {row.estimatedNormalIntervalDays !== null
                      ? `${row.estimatedNormalIntervalDays}d`
                      : "—"}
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
