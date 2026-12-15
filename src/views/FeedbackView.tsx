import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download } from "lucide-react";
import { DashboardAnalyticsBundle } from "../analytics/dashboardAggregator";
import {
  formatDecimal,
  formatDisplayDate,
  formatNumber,
} from "../analytics/formatters";
import { exportRowsToCsv } from "../analytics/workbookEngine";
import { EmptyState } from "../components/EmptyState";
import { KpiCard } from "../components/KpiCard";
import { ProvenanceText } from "../components/ProvenanceTag";

interface FeedbackViewProps {
  bundle: DashboardAnalyticsBundle;
  onSelectCustomer: (customerId: string) => void;
  onNavigate: (tab: string) => void;
}

export function FeedbackView({
  bundle,
  onSelectCustomer,
  onNavigate,
}: FeedbackViewProps) {
  const { feedback } = bundle;

  if (
    feedback.totalFeedbackResponses === 0 &&
    feedback.nonPurchaseDetailRows.length === 0 &&
    feedback.inactiveDetailRows.length === 0
  ) {
    return (
      <EmptyState
        title="No feedback, non-purchase, or survey logs in active filter"
        description="Reset global filters or upload Customer_Feedback, NonPurchase_Reasons, and Inactive_Customer_Survey sheets."
        actionLabel="Go to Data Import"
        onAction={() => onNavigate("import")}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* 4 Rating KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Product Quality Rating"
          value={`${formatDecimal(feedback.avgRatings.productQuality, 2)} / 5`}
          subtext={`Across ${formatNumber(feedback.totalFeedbackResponses)} feedback logs`}
          provenance="recorded"
          provenanceDetail="Customer_Feedback"
        />
        <KpiCard
          label="Staff Behaviour Rating"
          value={`${formatDecimal(feedback.avgRatings.staffBehaviour, 2)} / 5`}
          subtext="In-store stylist & floor advisor rating"
          provenance="recorded"
        />
        <KpiCard
          label="Billing Experience Rating"
          value={`${formatDecimal(feedback.avgRatings.billingExperience, 2)} / 5`}
          subtext="Checkout speed & POS billing smoothness"
          provenance="recorded"
        />
        <KpiCard
          label="Value-for-Money Rating"
          value={`${formatDecimal(feedback.avgRatings.valueForMoney, 2)} / 5`}
          subtext="Price & perceived quality ratio"
          provenance="recorded"
        />
      </div>

      {/* Row 1 Charts: Average Feedback Ratings + Improvement Areas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[#1F1D20]">
              Average Feedback Ratings (Out of 5.0)
            </h2>
            <ProvenanceText kind="calculated" detail="Customer_Feedback" />
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={feedback.ratingsChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" vertical={false} />
                <XAxis dataKey="dimension" tick={{ fontSize: 11, fill: "#1F1D20" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis domain={[0, 5]} tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={false} tickLine={false} width={34} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} />
                <Bar dataKey="avgRating" name="Avg Rating" fill="#5E3A52" radius={[4, 4, 0, 0]} barSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[#1F1D20]">
              Most Frequently Reported Improvement Areas
            </h2>
            <ProvenanceText kind="recorded" detail="Improvement_Area" />
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={feedback.improvementAreas}
                layout="vertical"
                margin={{ left: 6, right: 12 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis type="category" dataKey="area" width={150} tick={{ fontSize: 10, fill: "#1F1D20" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} />
                <Bar dataKey="count" name="Mentions" fill="#B8985A" radius={[0, 4, 4, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 2 Charts: Non-Purchase Reasons + Inactive Customer Reasons */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#1F1D20]">
                Non-Purchase Visit Reasons
              </h2>
              <p className="text-xs text-[#6E6770]">
                NonPurchase_Reasons joined via Visit_ID to Visit_Log
              </p>
            </div>
            <ProvenanceText kind="recorded" />
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={feedback.nonPurchaseReasons}
                layout="vertical"
                margin={{ left: 6, right: 12 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis type="category" dataKey="reason" width={175} tick={{ fontSize: 10, fill: "#1F1D20" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} />
                <Bar dataKey="count" name="Walkouts" fill="#5E3A52" radius={[0, 4, 4, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#1F1D20]">
                Inactive Customer Survey Reasons
              </h2>
              <p className="text-xs text-[#6E6770]">
                Inactive_Customer_Survey.Reason_Not_Returning
              </p>
            </div>
            <ProvenanceText kind="customer-linked" />
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={feedback.inactiveReasons}
                layout="vertical"
                margin={{ left: 6, right: 12 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis type="category" dataKey="reason" width={185} tick={{ fontSize: 10, fill: "#1F1D20" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} />
                <Bar dataKey="count" name="Responses" fill="#3E3940" radius={[0, 4, 4, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* City-Wise Feedback Patterns */}
      <div className="bg-white border border-[#E6DFD5] rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#1F1D20]">
              City-Wise Feedback & Walkout Patterns
            </h2>
            <p className="text-xs text-[#6E6770]">
              Aggregated via Store_Master.City
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              exportRowsToCsv(
                feedback.feedbackRows.map((f) => ({
                  Feedback_ID: f.feedbackId,
                  Customer_ID: f.customerId ?? "",
                  Store: f.storeName,
                  City: f.city,
                  Product_Quality: f.productQualityRating ?? "",
                  Staff_Behaviour: f.staffBehaviourRating ?? "",
                  Billing_Experience: f.billingExperienceRating ?? "",
                  Value_For_Money: f.valueForMoneyRating ?? "",
                  Improvement_Area: f.improvementArea,
                  Comments: f.comments,
                })),
                "ProfileIQ_Customer_Feedback.csv"
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#E6DFD5] bg-[#FAF7F2] text-[#1F1D20] hover:bg-[#F3EEE6] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#5E3A52]" />
            <span>Export Feedback CSV</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E6DFD5] text-[11px] text-[#5C555E]">
                <th className="py-2 pr-3">City</th>
                <th className="py-2 px-3 text-right">Feedback Count</th>
                <th className="py-2 px-3 text-right">Avg Rating</th>
                <th className="py-2 px-3 text-right">Non-Purchase Logs</th>
                <th className="py-2 pl-3">Top Improvement Area</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EEE6]">
              {feedback.cityFeedbackPatterns.map((c) => (
                <tr key={c.city} className="hover:bg-[#FAF7F2]">
                  <td className="py-2.5 pr-3 font-medium text-[#1F1D20]">
                    {c.city}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#5C555E]">
                    {c.feedbackCount}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#1F1D20]">
                    {formatDecimal(c.avgOverallRating, 2)} / 5
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#A63A3A]">
                    {c.nonPurchaseCount}
                  </td>
                  <td className="py-2.5 pl-3 text-[#5C555E]">
                    {c.topImprovementArea}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer-Linked Feedback & Survey Ledger */}
      <div className="bg-white border border-[#E6DFD5] rounded-lg p-6">
        <div className="flex items-baseline justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#1F1D20]">
              Feedback & Non-Purchase Log (Click Customer ID for Customer 360)
            </h3>
          </div>
          <ProvenanceText kind="recorded" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E6DFD5] text-[11px] text-[#5C555E]">
                <th className="py-2 pr-3">ID</th>
                <th className="py-2 px-3">Customer Link</th>
                <th className="py-2 px-3">Store · City</th>
                <th className="py-2 px-3">Improvement / Reason</th>
                <th className="py-2 pl-3">Comments</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EEE6]">
              {feedback.feedbackRows.slice(0, 18).map((f) => (
                <tr key={f.feedbackId} className="hover:bg-[#FAF7F2]">
                  <td className="py-2.5 pr-3 font-mono text-[#5C555E]">
                    {f.feedbackId}
                  </td>
                  <td className="py-2.5 px-3">
                    {f.customerId ? (
                      <button
                        type="button"
                        onClick={() => onSelectCustomer(f.customerId as string)}
                        className="font-mono font-medium text-[#5E3A52] hover:underline cursor-pointer"
                      >
                        {f.customerId}
                      </button>
                    ) : (
                      <span className="text-[#857D87]">Anonymous Walk-In</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-[#5C555E]">
                    {f.storeName} · {f.city}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-[#1F1D20]">
                    {f.improvementArea}
                  </td>
                  <td className="py-2.5 pl-3 text-[#5C555E]">{f.comments}</td>
                </tr>
              ))}
              {feedback.nonPurchaseDetailRows.slice(0, 8).map((np) => (
                <tr key={np.reasonId} className="hover:bg-[#FAF7F2]">
                  <td className="py-2.5 pr-3 font-mono text-[#5C555E]">
                    {np.reasonId} ({formatDisplayDate(np.visitDate)})
                  </td>
                  <td className="py-2.5 px-3">
                    {np.customerId ? (
                      <button
                        type="button"
                        onClick={() => onSelectCustomer(np.customerId as string)}
                        className="font-mono font-medium text-[#5E3A52] hover:underline cursor-pointer"
                      >
                        {np.customerId}
                      </button>
                    ) : (
                      <span className="text-[#857D87]">Unlinked Walk-In</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-[#5C555E]">
                    {np.storeName} · {np.city}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-[#A63A3A]">
                    {np.reason}
                  </td>
                  <td className="py-2.5 pl-3 text-[#5C555E]">{np.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
