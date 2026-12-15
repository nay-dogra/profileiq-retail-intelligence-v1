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
import { formatDisplayDate, formatNumber, formatPct } from "../analytics/formatters";
import { exportRowsToCsv } from "../analytics/workbookEngine";
import { EmptyState } from "../components/EmptyState";
import { ProvenanceText } from "../components/ProvenanceTag";

interface CustomerIntelligenceViewProps {
  bundle: DashboardAnalyticsBundle;
  onSelectCustomer: (customerId: string) => void;
  onNavigate: (tab: string) => void;
}

export function CustomerIntelligenceView({
  bundle,
  onSelectCustomer,
  onNavigate,
}: CustomerIntelligenceViewProps) {
  const { customerAnalytics, salesAndPreferences, slice } = bundle;
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<
    "id" | "age" | "city" | "behaviour" | "reg"
  >("id");

  const visibleCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return slice.customers
      .filter((c) => {
        if (!q) return true;
        return (
          c.customerId.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q) ||
          c.locality.toLowerCase().includes(q) ||
          c.shoppingBehaviour.toLowerCase().includes(q) ||
          c.preferredCategory.toLowerCase().includes(q)
        );
      })
      .slice()
      .sort((a, b) => {
        if (sortBy === "age") return (b.age ?? 0) - (a.age ?? 0);
        if (sortBy === "city") return a.city.localeCompare(b.city);
        if (sortBy === "behaviour") {
          return a.shoppingBehaviour.localeCompare(b.shoppingBehaviour);
        }
        if (sortBy === "reg") {
          return b.registrationDate.localeCompare(a.registrationDate);
        }
        return a.customerId.localeCompare(b.customerId);
      });
  }, [slice.customers, search, sortBy]);

  if (slice.customers.length === 0) {
    return (
      <EmptyState
        title="No matching customer profiles"
        description="Adjust global filters or upload a Customer_Master sheet."
        actionLabel="Go to Data Import"
        onAction={() => onNavigate("import")}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Row 1: Demographic + Shopping Behaviour + Preference Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[#1F1D20]">
              Shopping Behaviour Analysis
            </h2>
            <ProvenanceText kind="customer-linked" detail="Customer_Master" />
          </div>
          <div className="h-[230px] w-full">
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
            <h2 className="text-base font-semibold text-[#1F1D20]">
              City-Wise Customer Distribution
            </h2>
            <ProvenanceText kind="recorded" />
          </div>
          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={customerAnalytics.cityDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" vertical={false} />
                <XAxis dataKey="city" tick={{ fontSize: 11, fill: "#1F1D20" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={false} tickLine={false} width={34} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} />
                <Bar dataKey="customers" name="Customers" fill="#B8985A" radius={[4, 4, 0, 0]} barSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[#1F1D20]">
              Demographic & Age-Wise Patterns
            </h2>
            <ProvenanceText kind="calculated" />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs pb-2 border-b border-[#E6DFD5]">
              {customerAnalytics.genderDistribution.map((g) => (
                <div key={g.gender}>
                  <span className="text-[#5C555E]">{g.gender}: </span>
                  <span className="font-mono font-semibold text-[#1F1D20]">
                    {g.customers} ({formatPct(g.sharePct, 0)})
                  </span>
                </div>
              ))}
            </div>

            <div className="divide-y divide-[#F3EEE6] text-xs">
              {customerAnalytics.ageGroupPatterns.map((ag) => (
                <div key={ag.ageGroup} className="py-2 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-medium text-[#1F1D20]">
                      Age {ag.ageGroup}
                    </span>
                    <span className="text-[#6E6770] ml-2">
                      ({ag.customers})
                    </span>
                  </div>
                  <div className="text-right text-[11px] text-[#5C555E]">
                    {ag.topBehaviour} · {ag.topCategory}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Preference Distribution Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <h2 className="text-base font-semibold text-[#1F1D20]">
              Customer Preferred Category Distribution
            </h2>
            <ProvenanceText kind="recorded" detail="Preferred_Category" />
          </div>
          <div className="divide-y divide-[#F3EEE6] text-xs">
            {salesAndPreferences.preferredCategories.map((c) => (
              <div key={c.category} className="py-2.5 flex items-center justify-between">
                <span className="font-medium text-[#1F1D20]">{c.category}</span>
                <span className="font-mono tabular-nums text-[#5C555E]">
                  {formatNumber(c.customers)} ({formatPct(c.sharePct)})
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <h2 className="text-base font-semibold text-[#1F1D20]">
              Customer Preferred Price-Band Distribution
            </h2>
            <ProvenanceText kind="recorded" detail="Preferred_Price_Band" />
          </div>
          <div className="divide-y divide-[#F3EEE6] text-xs">
            {salesAndPreferences.preferredPriceBands.map((b) => (
              <div key={b.priceBand} className="py-2.5 flex items-center justify-between">
                <span className="font-medium text-[#1F1D20]">{b.priceBand}</span>
                <span className="font-mono tabular-nums text-[#5C555E]">
                  {formatNumber(b.customers)} ({formatPct(b.sharePct)})
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Searchable Customer_Master Table */}
      <div className="bg-white border border-[#E6DFD5] rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#1F1D20]">
              Customer_Master Directory
            </h2>
            <p className="text-xs text-[#6E6770] mt-0.5">
              Click any customer row to inspect their full Customer 360 profile ({visibleCustomers.length} shown)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#857D87] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, city, locality, behaviour..."
                className="h-9 pl-8 pr-3 text-xs bg-[#FAF7F2] border border-[#E6DFD5] rounded-md text-[#1F1D20] focus:outline-none focus:border-[#5E3A52]"
              />
            </div>

            <select
              aria-label="Sort customer table"
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as "id" | "age" | "city" | "behaviour" | "reg"
                )
              }
              className="h-9 px-2.5 text-xs bg-[#FAF7F2] border border-[#E6DFD5] rounded-md text-[#1F1D20]"
            >
              <option value="id">Sort: Customer ID</option>
              <option value="city">Sort: City</option>
              <option value="behaviour">Sort: Shopping Behaviour</option>
              <option value="age">Sort: Age (High–Low)</option>
              <option value="reg">Sort: Registration Date</option>
            </select>

            <button
              type="button"
              onClick={() =>
                exportRowsToCsv(
                  visibleCustomers.map((c) => ({
                    Customer_ID: c.customerId,
                    Age: c.age ?? "",
                    Age_Group: c.ageGroup,
                    Gender: c.gender,
                    City: c.city,
                    Locality: c.locality,
                    Shopping_Behaviour: c.shoppingBehaviour,
                    Preferred_Category: c.preferredCategory,
                    Preferred_Price_Band: c.preferredPriceBand,
                    Registration_Date: c.registrationDate,
                  })),
                  "ProfileIQ_Customer_Master.csv"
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
                <th className="py-2.5 px-2.5">Age / Group</th>
                <th className="py-2.5 px-2.5">Gender</th>
                <th className="py-2.5 px-2.5">City · Locality</th>
                <th className="py-2.5 px-2.5">Shopping Behaviour</th>
                <th className="py-2.5 px-2.5">Preferred Category</th>
                <th className="py-2.5 px-2.5">Preferred Price Band</th>
                <th className="py-2.5 pl-2.5 text-right">Registered</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EEE6] text-xs">
              {visibleCustomers.map((c) => (
                <tr
                  key={c.customerId}
                  onClick={() => onSelectCustomer(c.customerId)}
                  className="hover:bg-[#F3ECF0] cursor-pointer transition-colors"
                >
                  <td className="py-2.5 pr-3 font-mono font-medium text-[#5E3A52] whitespace-nowrap">
                    {c.customerId}
                  </td>
                  <td className="py-2.5 px-2.5 font-mono tabular-nums text-[#1F1D20] whitespace-nowrap">
                    {c.age ?? "—"} ({c.ageGroup})
                  </td>
                  <td className="py-2.5 px-2.5 text-[#5C555E]">{c.gender}</td>
                  <td className="py-2.5 px-2.5 text-[#1F1D20]">
                    {c.city} · <span className="text-[#6E6770]">{c.locality}</span>
                  </td>
                  <td className="py-2.5 px-2.5 font-medium text-[#1F1D20]">
                    {c.shoppingBehaviour}
                  </td>
                  <td className="py-2.5 px-2.5 text-[#5C555E]">
                    {c.preferredCategory}
                  </td>
                  <td className="py-2.5 px-2.5 font-mono text-[#5C555E] whitespace-nowrap">
                    {c.preferredPriceBand}
                  </td>
                  <td className="py-2.5 pl-2.5 text-right font-mono tabular-nums text-[#6E6770] whitespace-nowrap">
                    {formatDisplayDate(c.registrationDate)}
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
