import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, Info } from "lucide-react";
import { DashboardAnalyticsBundle } from "../analytics/dashboardAggregator";
import { formatINR, formatNumber, formatPct } from "../analytics/formatters";
import { exportRowsToCsv } from "../analytics/workbookEngine";
import { KpiCard } from "../components/KpiCard";
import { ProvenanceText } from "../components/ProvenanceTag";

interface PreferencesSalesViewProps {
  bundle: DashboardAnalyticsBundle;
}

export function PreferencesSalesView({ bundle }: PreferencesSalesViewProps) {
  const { salesAndPreferences: sp } = bundle;

  return (
    <div className="space-y-6">
      {/* Critical Data Boundary Notice */}
      <div className="bg-[#F6F0E4] border border-[#E6D9BE] rounded-lg p-4 flex items-start gap-3 text-xs text-[#5C4924]">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#9A7A3E]" />
        <div>
          <strong className="font-semibold">Aggregate Sales Boundary:</strong>{" "}
          <span className="font-mono">Sales_Lines</span> contains no{" "}
          <span className="font-mono">Customer_ID</span> and no transaction date.
          Aggregate product sales below are joined strictly via{" "}
          <span className="font-mono">Product_ID</span> to{" "}
          <span className="font-mono">Product_Master</span> using{" "}
          <span className="font-mono">Line_Net_Amount_INR</span> and are never
          attributed to individual customers.
        </div>
      </div>

      {/* Aggregate Sales KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Aggregate Units Sold"
          value={formatNumber(sp.totalUnitsSold)}
          subtext="Total Units_Sold across Sales_Lines"
          provenance="aggregate-retail"
          provenanceDetail="Sales_Lines"
        />
        <KpiCard
          label="Aggregate Net Sales"
          value={formatINR(sp.netSalesInr)}
          subtext="Sum of Line_Net_Amount_INR"
          provenance="aggregate-retail"
          provenanceDetail="Sales_Lines"
        />
        <KpiCard
          label="Total Discount Amount"
          value={formatINR(sp.totalDiscountInr)}
          subtext="Sum of Discount_Amount_INR across aggregate lines"
          provenance="aggregate-retail"
        />
        <KpiCard
          label="Average Selling Price"
          value={formatINR(sp.avgSellingPriceInr)}
          subtext="Aggregate Net Sales ÷ Aggregate Units Sold"
          provenance="calculated"
        />
      </div>

      {/* Comparison: Customer Stated Preferences vs Aggregate Product Sales */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#1F1D20]">
                Stated Preferences vs Aggregate Sales Share (%)
              </h2>
              <p className="text-xs text-[#6E6770]">
                Customer_Master.Preferred_Category share compared against Sales_Lines net sales share
              </p>
            </div>
            <ProvenanceText kind="calculated" detail="Parallel comparison" />
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sp.preferenceVsSalesComparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" vertical={false} />
                <XAxis dataKey="category" tick={{ fontSize: 10, fill: "#1F1D20" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={false} tickLine={false} width={40} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} formatter={(v: unknown) => [formatPct(Number(v)), "Share"]} />
                <Bar dataKey="statedPreferenceSharePct" name="Stated Customer Pref %" fill="#B8985A" radius={[4, 4, 0, 0]} barSize={20} />
                <Bar dataKey="aggregateSalesSharePct" name="Aggregate Net Sales %" fill="#5E3A52" radius={[4, 4, 0, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#1F1D20]">
                Category-Wise Aggregate Sales (INR)
              </h2>
              <p className="text-xs text-[#6E6770]">
                Sales_Lines.Product_ID → Product_Master.Product_ID
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                exportRowsToCsv(
                  sp.categorySales.map((c) => ({
                    Category: c.category,
                    Units_Sold: c.unitsSold,
                    Net_Sales_INR: c.netSalesInr,
                    Discount_INR: c.discountInr,
                    Avg_Selling_Price_INR: Math.round(c.avgSellingPriceInr),
                    Sales_Share_Pct: c.salesSharePct.toFixed(1),
                  })),
                  "ProfileIQ_Aggregate_Category_Sales.csv"
                )
              }
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E3A52] hover:underline cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6DFD5] text-[11px] text-[#5C555E]">
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 px-2.5 text-right">Units</th>
                  <th className="py-2 px-2.5 text-right">ASP</th>
                  <th className="py-2 px-2.5 text-right">Discount</th>
                  <th className="py-2 pl-2.5 text-right">Net Sales</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EEE6]">
                {sp.categorySales.map((c) => (
                  <tr key={c.category} className="hover:bg-[#FAF7F2]">
                    <td className="py-2.5 pr-3 font-medium text-[#1F1D20]">
                      {c.category}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#5C555E]">
                      {formatNumber(c.unitsSold)}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#5C555E]">
                      {formatINR(c.avgSellingPriceInr)}
                    </td>
                    <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-[#5C555E]">
                      {formatINR(c.discountInr)}
                    </td>
                    <td className="py-2.5 pl-2.5 text-right font-mono tabular-nums font-semibold text-[#1F1D20]">
                      {formatINR(c.netSalesInr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Customer Preference Breakdowns (Age, Gender, Behaviour, City) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E6DFD5] rounded-lg p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-base font-semibold text-[#1F1D20]">
              Customer Preference Breakdowns
            </h3>
            <ProvenanceText kind="customer-linked" detail="Customer_Master" />
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="font-medium text-[#5C555E] mb-1.5">
                Category Preference by Age Group
              </div>
              <div className="divide-y divide-[#F3EEE6]">
                {sp.categoryByAge.map((a) => (
                  <div key={a.ageGroup} className="py-2 flex justify-between">
                    <span className="font-mono text-[#1F1D20]">Age {a.ageGroup}</span>
                    <span className="font-medium text-[#5E3A52]">
                      Top: {a.topCategory}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-[#E6DFD5]">
              <div className="font-medium text-[#5C555E] mb-1.5">
                Category Preference by Gender
              </div>
              <div className="divide-y divide-[#F3EEE6]">
                {sp.categoryByGender.map((g) => (
                  <div key={g.gender} className="py-2 flex justify-between">
                    <span className="text-[#1F1D20]">{g.gender}</span>
                    <span className="font-medium text-[#5E3A52]">
                      Top: {g.topCategory}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-[#E6DFD5]">
              <div className="font-medium text-[#5C555E] mb-1.5">
                Price Band Preference by Shopping Behaviour
              </div>
              <div className="divide-y divide-[#F3EEE6]">
                {sp.priceByBehaviour.map((b) => (
                  <div key={b.behaviour} className="py-2 flex justify-between">
                    <span className="text-[#1F1D20]">{b.behaviour}</span>
                    <span className="font-mono text-[#5E3A52]">
                      {b.topPriceBand}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white border border-[#E6DFD5] rounded-lg p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-base font-semibold text-[#1F1D20]">
              City-Wise Customer Preferences
            </h3>
            <ProvenanceText kind="customer-linked" />
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E6DFD5] text-[11px] text-[#5C555E]">
                <th className="py-2 pr-3">City</th>
                <th className="py-2 px-3 text-right">Customers</th>
                <th className="py-2 px-3">Top Category</th>
                <th className="py-2 pl-3">Top Price Band</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EEE6]">
              {sp.cityPreferences.map((cp) => (
                <tr key={cp.city}>
                  <td className="py-2.5 pr-3 font-medium text-[#1F1D20]">
                    {cp.city}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#5C555E]">
                    {cp.customers}
                  </td>
                  <td className="py-2.5 px-3 text-[#1F1D20]">
                    {cp.topCategory}
                  </td>
                  <td className="py-2.5 pl-3 font-mono text-[#5E3A52]">
                    {cp.topPriceBand}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Subcategory, Brand, Occasion, Size Aggregate Sales Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-[#1F1D20]">
              Brand-Wise Aggregate Sales
            </h3>
            <ProvenanceText kind="aggregate-retail" />
          </div>
          <div className="divide-y divide-[#F3EEE6] text-xs">
            {sp.brandSales.map((b) => (
              <div key={b.brand} className="py-2.5 flex justify-between">
                <div>
                  <div className="font-medium text-[#1F1D20]">{b.brand}</div>
                  <div className="text-[11px] text-[#6E6770]">
                    {formatNumber(b.unitsSold)} units · ASP {formatINR(b.avgSellingPriceInr)}
                  </div>
                </div>
                <span className="font-mono font-semibold text-[#1F1D20]">
                  {formatINR(b.netSalesInr)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-[#1F1D20]">
              Occasion-Wise Aggregate Sales
            </h3>
            <ProvenanceText kind="aggregate-retail" />
          </div>
          <div className="divide-y divide-[#F3EEE6] text-xs">
            {sp.occasionSales.map((o) => (
              <div key={o.occasion} className="py-2.5 flex justify-between">
                <div>
                  <div className="font-medium text-[#1F1D20]">{o.occasion}</div>
                  <div className="text-[11px] text-[#6E6770]">
                    {formatNumber(o.unitsSold)} units
                  </div>
                </div>
                <span className="font-mono font-semibold text-[#1F1D20]">
                  {formatINR(o.netSalesInr)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-[#1F1D20]">
              Size-Wise & Subcategory Top Movers
            </h3>
            <ProvenanceText kind="aggregate-retail" />
          </div>
          <div className="divide-y divide-[#F3EEE6] text-xs">
            {sp.sizeSales.slice(0, 6).map((sz) => (
              <div key={sz.size} className="py-2 flex justify-between">
                <span className="font-mono font-medium text-[#1F1D20]">
                  Size {sz.size}
                </span>
                <span className="font-mono text-[#5C555E]">
                  {formatNumber(sz.unitsSold)} units · {formatINR(sz.netSalesInr)}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-[#E6DFD5]">
            <div className="text-[11px] font-medium text-[#5C555E] mb-1.5">
              Top Subcategories
            </div>
            {sp.subcategorySales.slice(0, 4).map((sc) => (
              <div key={`${sc.category}-${sc.subcategory}`} className="py-1 flex justify-between text-xs">
                <span className="text-[#1F1D20]">{sc.subcategory}</span>
                <span className="font-mono text-[#5C555E]">{formatINR(sc.netSalesInr)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
