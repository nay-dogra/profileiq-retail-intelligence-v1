import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DashboardAnalyticsBundle } from "../analytics/dashboardAggregator";
import { formatINR, formatNumber, formatPct } from "../analytics/formatters";
import { ProfileIQWorkbook } from "../types/profileiq";
import { BenchmarkComparisonSection } from "../components/BenchmarkComparisonSection";
import { KpiCard } from "../components/KpiCard";
import { ProvenanceText } from "../components/ProvenanceTag";

interface OverviewDashboardViewProps {
  workbook: ProfileIQWorkbook;
  bundle: DashboardAnalyticsBundle;
  onNavigate: (tab: string) => void;
}

const PLUM_GOLD_PALETTE = [
  "#5E3A52",
  "#B8985A",
  "#3E3940",
  "#8C6D7E",
  "#D0B888",
];

export function OverviewDashboardView({
  bundle,
  onNavigate,
}: OverviewDashboardViewProps) {
  const {
    overview,
    customerAnalytics,
    salesAndPreferences,
    campaigns,
    inventory,
    benchmarks,
  } = bundle;

  const purchaseVsNonPurchase = [
    { type: "Purchase Visits", count: overview.totalPurchaseVisits },
    { type: "Non-Purchase Visits", count: overview.nonPurchaseVisits },
  ];

  const activeRetentionCount =
    customerAnalytics.retentionDistribution.find((r) => r.status === "Active")
      ?.count ?? 0;
  const monitorRetentionCount =
    customerAnalytics.retentionDistribution.find((r) => r.status === "Monitor")
      ?.count ?? 0;
  const atRiskRetentionCount =
    customerAnalytics.retentionDistribution.find((r) => r.status === "At risk")
      ?.count ?? 0;
  const inactiveRetentionCount =
    customerAnalytics.retentionDistribution.find((r) => r.status === "Inactive")
      ?.count ?? 0;

  return (
    <div className="space-y-6">
      {/* Scope & Data Integrity Legend */}
      <div className="bg-white border border-[#E6DFD5] rounded-lg px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="text-[#5C555E]">
          <strong className="font-semibold text-[#1F1D20]">Data Lineage:</strong>{" "}
          Customer & Visit metrics reflect{" "}
          <span className="font-medium text-[#5E3A52]">Customer-Linked Records</span>;
          Sales totals reflect{" "}
          <span className="font-medium text-[#1F1D20]">Aggregate Retail Data</span>{" "}
          (no Customer_ID/Date in Sales_Lines); Inventory metrics reflect{" "}
          <span className="font-medium text-[#9A7A3E]">Illustrative Data</span>;
          Period comparison reflects{" "}
          <span className="font-medium text-[#8C6828]">Supplied Brief Benchmarks</span>.
        </div>
        <div className="text-[11px] font-mono text-[#6E6770]">
          Brief Benchmarks: {benchmarks.totalMetrics} metrics (filter-independent)
        </div>
      </div>

      {/* Primary KPI Grid — Customer-Linked + Aggregate Retail + Illustrative */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Registered Customer Profiles"
          value={formatNumber(overview.registeredCustomers)}
          subtext={`${customerAnalytics.repeatCustomerIndicators.customersWith2PlusVisits} with 2+ recorded visits · ${customerAnalytics.repeatCustomerIndicators.customersWith2PlusPurchaseVisits} with 2+ purchase visits`}
          provenance="customer-linked"
          provenanceDetail="Customer_Master"
        />
        <KpiCard
          label="Recorded Visits & Conversion"
          value={`${formatNumber(overview.totalRecordedVisits)} (${formatPct(overview.visitConversionRatePct)})`}
          subtext={`${formatNumber(overview.customerLinkedVisits)} customer-linked · ${formatNumber(overview.walkInVisits)} walk-in · ${formatNumber(overview.totalPurchaseVisits)} purchase visits`}
          provenance="customer-linked"
          provenanceDetail="Visit_Log"
        />
        <KpiCard
          label="Retention Health Mix"
          value={`${activeRetentionCount} Active · ${atRiskRetentionCount} At Risk`}
          subtext={`${monitorRetentionCount} Monitor · ${inactiveRetentionCount} Inactive (Churn_Analysis)`}
          provenance="customer-linked"
          provenanceDetail="Churn_Analysis"
        />
        <KpiCard
          label="Campaign Response Rate"
          value={formatPct(campaigns.responseRatePct)}
          subtext={`${formatNumber(campaigns.responsesReceived)} responses / ${formatNumber(campaigns.messagesSent)} sent · ${formatNumber(campaigns.purchasesAfterResponse)} post-response purchases`}
          provenance="customer-linked"
          provenanceDetail="Message_Sent = Yes"
        />
      </div>

      {/* Aggregate Retail Sales + Illustrative Inventory Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Aggregate Units Sold"
          value={formatNumber(salesAndPreferences.totalUnitsSold)}
          subtext="Sum of Units_Sold across Sales_Lines (unattributed to customers)"
          provenance="aggregate-retail"
          provenanceDetail="Sales_Lines"
        />
        <KpiCard
          label="Aggregate Net Sales"
          value={formatINR(salesAndPreferences.netSalesInr)}
          subtext={`ASP ${formatINR(salesAndPreferences.avgSellingPriceInr)} · Total discount ${formatINR(salesAndPreferences.totalDiscountInr)}`}
          provenance="aggregate-retail"
          provenanceDetail="Line_Net_Amount_INR"
        />
        <KpiCard
          label="Inventory Closing Stock"
          value={`${formatNumber(inventory.totalClosingUnits)} units`}
          subtext={`${formatNumber(inventory.totalOpeningUnits)} opening · ${formatPct(inventory.overallSellThroughPct)} sell-through`}
          provenance="illustrative"
          provenanceDetail="Inventory_Snapshot"
        />
        <KpiCard
          label="Slow-Movement Review Flags"
          value={formatNumber(inventory.flaggedForReviewCount)}
          subtext="Store-SKU rows exceeding stock/movement review threshold"
          provenance="illustrative"
          provenanceDetail="Configurable rules"
        />
      </div>

      {/* Supplied Benchmark Comparison (Independent of Date Filters) */}
      <BenchmarkComparisonSection summary={benchmarks} />

      {/* Row 1 Charts: Monthly Visit Trend & Purchase vs Non-Purchase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#1F1D20]">
                Monthly Visit Trend
              </h2>
              <p className="text-xs text-[#6E6770]">
                Recorded store visits split into purchase vs non-purchase outcomes
              </p>
            </div>
            <ProvenanceText kind="customer-linked" detail="Visit_Log" />
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={overview.monthlyVisitTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={false} tickLine={false} width={36} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} />
                <Bar dataKey="purchaseVisits" name="Purchase Visits" stackId="v" fill="#5E3A52" barSize={24} />
                <Bar dataKey="nonPurchaseVisits" name="Non-Purchase Visits" stackId="v" fill="#D0B888" radius={[4, 4, 0, 0]} barSize={24} />
                <Line type="monotone" dataKey="totalVisits" name="Total Visits" stroke="#1F1D20" strokeWidth={2} dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#1F1D20]">
                Purchase vs Non-Purchase
              </h2>
              <p className="text-xs text-[#6E6770]">
                Conversion across recorded visits
              </p>
            </div>
            <ProvenanceText kind="recorded" />
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={purchaseVsNonPurchase}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" vertical={false} />
                <XAxis dataKey="type" tick={{ fontSize: 11, fill: "#1F1D20" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={false} tickLine={false} width={36} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} />
                <Bar dataKey="count" name="Visits" radius={[4, 4, 0, 0]} barSize={44}>
                  <Cell fill="#5E3A52" />
                  <Cell fill="#B8985A" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2 Charts: Segment Distribution, Retention Status, City Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[#1F1D20]">
              Customer Segments
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("segmentation")}
              className="text-xs font-medium text-[#5E3A52] hover:underline cursor-pointer"
            >
              Methodology
            </button>
          </div>
          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={customerAnalytics.segmentDistribution}
                layout="vertical"
                margin={{ left: 8, right: 12 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis type="category" dataKey="segment" width={135} tick={{ fontSize: 10, fill: "#1F1D20" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} />
                <Bar dataKey="count" name="Customers" fill="#5E3A52" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[#1F1D20]">
              Retention Status Mix
            </h2>
            <ProvenanceText kind="customer-linked" detail="Churn_Analysis" />
          </div>
          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={customerAnalytics.retentionDistribution}
                layout="vertical"
                margin={{ left: 8, right: 12 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis type="category" dataKey="status" width={125} tick={{ fontSize: 10, fill: "#1F1D20" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} />
                <Bar dataKey="count" name="Customers" radius={[0, 4, 4, 0]} barSize={16}>
                  {customerAnalytics.retentionDistribution.map((r, idx) => (
                    <Cell key={r.status} fill={PLUM_GOLD_PALETTE[idx % PLUM_GOLD_PALETTE.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[#1F1D20]">
              City-Wise Customers
            </h2>
            <ProvenanceText kind="customer-linked" detail="Customer_Master" />
          </div>
          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={customerAnalytics.cityDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" vertical={false} />
                <XAxis dataKey="city" tick={{ fontSize: 11, fill: "#1F1D20" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={false} tickLine={false} width={34} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} />
                <Bar dataKey="customers" name="Customers" fill="#B8985A" radius={[4, 4, 0, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3 Charts: Preferred Category, Preferred Price Band, Campaign Response */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[#1F1D20]">
              Preferred Categories
            </h2>
            <ProvenanceText kind="customer-linked" />
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={salesAndPreferences.preferredCategories}
                layout="vertical"
                margin={{ left: 4, right: 12 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis type="category" dataKey="category" width={125} tick={{ fontSize: 10, fill: "#1F1D20" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} />
                <Bar dataKey="customers" name="Customers" fill="#5E3A52" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[#1F1D20]">
              Preferred Price Bands
            </h2>
            <ProvenanceText kind="customer-linked" />
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesAndPreferences.preferredPriceBands}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" vertical={false} />
                <XAxis dataKey="priceBand" tick={{ fontSize: 10, fill: "#1F1D20" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={false} tickLine={false} width={34} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} />
                <Bar dataKey="customers" name="Customers" fill="#B8985A" radius={[4, 4, 0, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[#1F1D20]">
              Campaign Response Rate (%)
            </h2>
            <ProvenanceText kind="calculated" detail="Sent = Yes" />
          </div>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={campaigns.byCampaign}
                layout="vertical"
                margin={{ left: 4, right: 12 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis type="category" dataKey="campaignName" width={125} tick={{ fontSize: 10, fill: "#1F1D20" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} formatter={(v: unknown) => [formatPct(Number(v)), "Response Rate"]} />
                <Bar dataKey="responseRatePct" name="Response Rate %" fill="#5E3A52" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Store Performance Table */}
      <div className="bg-white border border-[#E6DFD5] rounded-lg p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#1F1D20]">
              Store Performance (Visit_Log × Store_Master)
            </h2>
            <p className="text-xs text-[#6E6770]">
              Footfall conversion across stores using recorded visits
            </p>
          </div>
          <ProvenanceText kind="customer-linked" detail="Includes walk-ins where unfiltered" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E6DFD5] text-[11px] font-medium text-[#5C555E]">
                <th className="py-2.5 pr-3">Store Name</th>
                <th className="py-2.5 px-3">City</th>
                <th className="py-2.5 px-3 text-right">Total Visits</th>
                <th className="py-2.5 px-3 text-right">Customer-Linked</th>
                <th className="py-2.5 px-3 text-right">Purchase Visits</th>
                <th className="py-2.5 pl-3 text-right">Visit Conversion %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EEE6] text-xs">
              {overview.storePerformance.map((st) => (
                <tr key={st.storeId} className="hover:bg-[#FAF7F2]">
                  <td className="py-2.5 pr-3 font-medium text-[#1F1D20]">
                    {st.storeName}
                    <span className="ml-2 font-mono text-[11px] text-[#857D87]">
                      {st.storeId}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-[#5C555E]">{st.city}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#1F1D20]">
                    {formatNumber(st.totalVisits)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#5C555E]">
                    {formatNumber(st.customerLinkedVisits)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#1F1D20]">
                    {formatNumber(st.purchaseVisits)}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono tabular-nums font-semibold text-[#5E3A52]">
                    {formatPct(st.conversionPct)}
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
