import { useMemo, useState } from "react";
import { AlertCircle, Info, Search, Sparkles } from "lucide-react";
import { buildCustomer360 } from "../analytics/customerMetrics";
import { formatDisplayDate, formatPct } from "../analytics/formatters";
import {
  AICustomerBriefResponse,
  ProfileIQWorkbook,
} from "../types/profileiq";
import { EmptyState } from "../components/EmptyState";
import { ProvenanceText } from "../components/ProvenanceTag";

interface Customer360ViewProps {
  workbook: ProfileIQWorkbook;
  selectedCustomerId: string | null;
  onSelectCustomer: (id: string) => void;
  onNavigate: (tab: string) => void;
}

export function Customer360View({
  workbook,
  selectedCustomerId,
  onSelectCustomer,
  onNavigate,
}: Customer360ViewProps) {
  const effectiveId =
    selectedCustomerId &&
    workbook.customers.some((c) => c.customerId === selectedCustomerId)
      ? selectedCustomerId
      : workbook.customers[0]?.customerId ?? null;

  const profile = useMemo(() => {
    if (!effectiveId) return null;
    return buildCustomer360(workbook, effectiveId);
  }, [workbook, effectiveId]);

  const [customerSearch, setCustomerSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [briefs, setBriefs] = useState<Record<string, AICustomerBriefResponse>>(
    {}
  );

  const matchingCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return workbook.customers;
    return workbook.customers.filter(
      (c) =>
        c.customerId.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.locality.toLowerCase().includes(q) ||
        c.shoppingBehaviour.toLowerCase().includes(q) ||
        c.preferredCategory.toLowerCase().includes(q)
    );
  }, [workbook.customers, customerSearch]);

  if (!profile) {
    return (
      <EmptyState
        title="No Customer Profiles Available"
        description="Upload a Customer_Master sheet to inspect individual Customer 360 profiles."
        actionLabel="Go to Data Import"
        onAction={() => onNavigate("import")}
      />
    );
  }

  const activeBrief = briefs[profile.customer.customerId] ?? null;

  const handleGenerateSummary = async () => {
    setLoading(true);
    setError(null);
    try {
      // Strictly non-PII behavioural & preference payload
      const payload = {
        customerReference: profile.customer.customerId,
        ageGroup: profile.customer.ageGroup,
        gender: profile.customer.gender,
        city: profile.customer.city,
        shoppingBehaviour: profile.customer.shoppingBehaviour,
        preferredCategory: profile.customer.preferredCategory,
        preferredPriceBand: profile.customer.preferredPriceBand,
        totalRecordedVisits: profile.totalRecordedVisits,
        purchaseVisits: profile.purchaseVisits,
        nonPurchaseVisits: profile.nonPurchaseVisits,
        visitConversionRatePct: Number(profile.visitConversionRatePct.toFixed(1)),
        retentionStatus: profile.retentionStatus,
        daysSinceLastPurchase: profile.daysSinceLastPurchase,
        estimatedNormalIntervalDays: profile.estimatedNormalIntervalDays,
        campaignAssignments: profile.campaignAssignments,
        messagesSent: profile.messagesSent,
        responsesReceived: profile.responsesReceived,
        purchasesAfterResponse: profile.purchasesAfterResponse,
        nonPurchaseReasonsRecorded: profile.linkedVisitsDetail
          .map((v) => v.nonPurchaseReason)
          .filter(Boolean),
        inactiveSurveyReasons: profile.linkedInactiveSurveys.map(
          (s) => s.reasonNotReturning
        ),
      };

      const res = await fetch("/api/ai/customer-brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ anonymisedProfile: payload }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate AI customer summary.");
      }
      setBriefs((prev) => ({ ...prev, [profile.customer.customerId]: data }));
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to generate summary."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Selector Bar */}
      <div className="bg-white border border-[#E6DFD5] rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#857D87] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              aria-label="Search customer profile"
              value={customerSearch}
              onChange={(e) => setCustomerSearch(e.target.value)}
              placeholder="Search ID, city, segment..."
              className="h-9 pl-8 pr-3 text-xs bg-[#FAF7F2] border border-[#E6DFD5] rounded-md text-[#1F1D20] focus:outline-none focus:border-[#5E3A52]"
            />
          </div>
          <div className="flex items-center gap-2">
            <label
              htmlFor="c360-select"
              className="text-xs font-medium text-[#5C555E] whitespace-nowrap"
            >
              Profile ({matchingCustomers.length}):
            </label>
            <select
              id="c360-select"
              value={profile.customer.customerId}
              onChange={(e) => {
                onSelectCustomer(e.target.value);
                setError(null);
              }}
              className="h-9 px-3 text-xs font-mono bg-[#FAF7F2] border border-[#E6DFD5] rounded-md text-[#1F1D20] focus:outline-none focus:border-[#5E3A52] max-w-[300px]"
            >
              {matchingCustomers.length === 0 ? (
                <option value={profile.customer.customerId}>
                  No match — keeping {profile.customer.customerId}
                </option>
              ) : (
                matchingCustomers.map((c) => (
                  <option key={c.customerId} value={c.customerId}>
                    {c.customerId} — {c.city} ({c.shoppingBehaviour})
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        <ProvenanceText
          kind="customer-linked"
          detail="Joined across Visit_Log, Churn_Analysis, Campaign_Targets, Feedback"
        />
      </div>

      {/* Explicit Unavailable Transaction Data Disclosure */}
      <div className="bg-[#F6F0E4] border border-[#E6D9BE] rounded-lg p-4 flex items-start gap-3 text-xs text-[#5C4924]">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#9A7A3E]" />
        <div>
          <strong className="font-semibold">
            Customer-Level Product & Transaction History Unavailable:
          </strong>{" "}
          The <span className="font-mono">Sales_Lines</span> table does not
          contain <span className="font-mono">Customer_ID</span> or a transaction
          date. Therefore, individual SKU purchases, rupee spend totals, and
          itemized receipts are never fabricated or displayed on Customer 360.
        </div>
      </div>

      {/* Profile Header + Core Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-[#E6DFD5] rounded-lg p-6 space-y-4">
          <div className="pb-3 border-b border-[#E6DFD5]">
            <ProvenanceText kind="recorded" detail="Customer_Master" />
            <h2 className="text-xl font-bold font-mono text-[#5E3A52] mt-1">
              {profile.customer.customerId}
            </h2>
            <p className="text-xs text-[#5C555E] mt-0.5">
              {profile.customer.city} · {profile.customer.locality}
            </p>
          </div>

          <div className="divide-y divide-[#F3EEE6] text-xs">
            <div className="py-2 flex justify-between">
              <span className="text-[#6E6770]">Demographics</span>
              <span className="font-medium text-[#1F1D20]">
                {profile.customer.gender} · Age {profile.customer.age ?? "—"} (
                {profile.customer.ageGroup})
              </span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-[#6E6770]">Shopping Behaviour</span>
              <span className="font-medium text-[#1F1D20]">
                {profile.customer.shoppingBehaviour}
              </span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-[#6E6770]">Preferred Category</span>
              <span className="font-medium text-[#1F1D20]">
                {profile.customer.preferredCategory}
              </span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-[#6E6770]">Preferred Price Band</span>
              <span className="font-mono text-[#1F1D20]">
                {profile.customer.preferredPriceBand}
              </span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-[#6E6770]">Registered On</span>
              <span className="font-mono text-[#5C555E]">
                {formatDisplayDate(profile.customer.registrationDate)}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white border border-[#E6DFD5] rounded-lg p-5 space-y-2">
            <ProvenanceText kind="customer-linked" detail="Visit_Log" />
            <div className="text-xs text-[#5C555E]">Recorded Visits & Conversion</div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-[#1F1D20]">
              {profile.totalRecordedVisits} visits ·{" "}
              {formatPct(profile.visitConversionRatePct, 0)} conv
            </div>
            <div className="text-xs text-[#6E6770]">
              {profile.purchaseVisits} purchase · {profile.nonPurchaseVisits}{" "}
              non-purchase · Avg interval:{" "}
              {profile.avgIntervalBetweenVisitsDays !== null
                ? `${profile.avgIntervalBetweenVisitsDays}d`
                : "Insufficient history"}
            </div>
          </div>

          <div className="bg-white border border-[#E6DFD5] rounded-lg p-5 space-y-2">
            <ProvenanceText kind="customer-linked" detail="Churn_Analysis" />
            <div className="text-xs text-[#5C555E]">Retention Status & Recency</div>
            <div className="text-2xl font-semibold text-[#5E3A52]">
              {profile.retentionStatus}
            </div>
            <div className="text-xs text-[#6E6770]">
              Last purchase:{" "}
              {profile.lastPurchaseDate
                ? formatDisplayDate(profile.lastPurchaseDate)
                : "None linked"}{" "}
              · Days since:{" "}
              {profile.daysSinceLastPurchase !== null
                ? `${profile.daysSinceLastPurchase}d`
                : "—"}
            </div>
          </div>

          <div className="bg-white border border-[#E6DFD5] rounded-lg p-5 space-y-2 sm:col-span-2">
            <ProvenanceText kind="customer-linked" detail="Campaign_Targets" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1">
              <div>
                <div className="text-[11px] text-[#6E6770]">Assigned</div>
                <div className="text-lg font-mono font-semibold text-[#1F1D20]">
                  {profile.campaignAssignments}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#6E6770]">Messages Sent</div>
                <div className="text-lg font-mono font-semibold text-[#1F1D20]">
                  {profile.messagesSent}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#6E6770]">Responses Received</div>
                <div className="text-lg font-mono font-semibold text-[#5E3A52]">
                  {profile.responsesReceived}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#6E6770]">
                  Purchase After Response
                </div>
                <div className="text-lg font-mono font-semibold text-[#1F1D20]">
                  {profile.purchasesAfterResponse}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* AI-Generated Customer Summary & Store Action */}
      <div className="bg-white border border-[#E6DFD5] rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <ProvenanceText
              kind="ai"
              detail="Non-PII behavioural & visit attributes only"
            />
            <h3 className="text-base font-semibold text-[#1F1D20] mt-0.5">
              AI Customer Summary & Suggested Store Action
            </h3>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={handleGenerateSummary}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-[#5E3A52] text-white hover:bg-[#4B2D41] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#E8D5AE]" />
            <span>
              {loading
                ? "Generating..."
                : activeBrief
                ? "Regenerate Summary"
                : "Generate Customer Summary"}
            </span>
          </button>
        </div>

        {error ? (
          <div className="p-3 rounded-md bg-[#FDF2F2] border border-[#EBCACA] text-xs text-[#A63A3A] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {activeBrief ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 text-xs">
            <div className="p-4 rounded-md bg-[#FAF7F2] border border-[#E6DFD5] space-y-1.5">
              <div className="font-semibold text-[#1F1D20]">Customer Summary</div>
              <p className="text-[#5C555E] leading-relaxed">
                {activeBrief.customerSummary}
              </p>
            </div>
            <div className="p-4 rounded-md bg-[#FAF7F2] border border-[#E6DFD5] space-y-1.5">
              <div className="font-semibold text-[#1F1D20]">
                Retention & Outreach Assessment
              </div>
              <p className="text-[#5C555E] leading-relaxed">
                {activeBrief.retentionAssessment} {activeBrief.promotionalGuidance}
              </p>
            </div>
            <div className="p-4 rounded-md bg-[#F3ECF0] border border-[#E2D3DC] space-y-1.5 md:col-span-2">
              <div className="font-semibold text-[#5E3A52]">
                Suggested Store Action
              </div>
              <p className="text-[#1F1D20] leading-relaxed">
                {activeBrief.suggestedStoreAction}
              </p>
              <div className="text-[11px] text-[#6E6770] pt-1">
                Scope: {activeBrief.dataScopeNote}
              </div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#6E6770]">
            Click Generate Customer Summary to request a grounded store-associate
            brief from Gemini using this customer&apos;s recorded visits, retention
            status, preferences, and campaign history.
          </p>
        )}
      </div>

      {/* Linked Visits, Campaigns, and Feedback Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <h3 className="text-base font-semibold text-[#1F1D20]">
              Recorded Store Visits ({profile.linkedVisitsDetail.length})
            </h3>
            <ProvenanceText kind="recorded" detail="Visit_Log" />
          </div>
          {profile.linkedVisitsDetail.length === 0 ? (
            <p className="text-xs text-[#6E6770]">
              No linked visits recorded in Visit_Log.
            </p>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6DFD5] text-[11px] text-[#5C555E]">
                  <th className="py-2 pr-2">Date</th>
                  <th className="py-2 px-2">Store</th>
                  <th className="py-2 pl-2">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EEE6]">
                {profile.linkedVisitsDetail.map((v) => (
                  <tr key={v.visitId}>
                    <td className="py-2 pr-2 font-mono text-[#1F1D20]">
                      {formatDisplayDate(v.visitDate)}
                    </td>
                    <td className="py-2 px-2 text-[#5C555E]">
                      {v.storeName} ({v.city})
                    </td>
                    <td className="py-2 pl-2">
                      {v.purchaseMade ? (
                        <span className="font-medium text-[#2E6F40]">
                          Purchase Visit
                        </span>
                      ) : (
                        <span className="text-[#A63A3A]">
                          Non-Purchase ({v.nonPurchaseReason})
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="bg-white border border-[#E6DFD5] rounded-lg p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-base font-semibold text-[#1F1D20]">
              Linked Feedback & Inactive Survey
            </h3>
            <ProvenanceText kind="customer-linked" />
          </div>

          {profile.linkedFeedback.length === 0 &&
          profile.linkedInactiveSurveys.length === 0 ? (
            <p className="text-xs text-[#6E6770]">
              No Customer_Feedback or Inactive_Customer_Survey entries linked to{" "}
              {profile.customer.customerId}.
            </p>
          ) : (
            <div className="space-y-3 text-xs">
              {profile.linkedFeedback.map((fb) => (
                <div
                  key={fb.feedbackId}
                  className="p-3 rounded-md bg-[#FAF7F2] border border-[#E6DFD5] space-y-1"
                >
                  <div className="font-medium text-[#1F1D20]">
                    Feedback {fb.feedbackId} · Improvement:{" "}
                    {fb.improvementArea}
                  </div>
                  <div className="font-mono text-[11px] text-[#5C555E]">
                    Quality {fb.productQualityRating ?? "—"} · Staff{" "}
                    {fb.staffBehaviourRating ?? "—"} · Billing{" "}
                    {fb.billingExperienceRating ?? "—"} · Value{" "}
                    {fb.valueForMoneyRating ?? "—"}
                  </div>
                  {fb.comments ? (
                    <div className="text-[#5C555E]">{fb.comments}</div>
                  ) : null}
                </div>
              ))}

              {profile.linkedInactiveSurveys.map((s) => (
                <div
                  key={s.surveyId}
                  className="p-3 rounded-md bg-[#FDF2F2] border border-[#EBCACA] space-y-1"
                >
                  <div className="font-medium text-[#A63A3A]">
                    Inactive Survey ({formatDisplayDate(s.surveyDate)}):{" "}
                    {s.reasonNotReturning}
                  </div>
                  <div className="text-[#5C555E]">{s.comments}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Campaign History Table */}
      <div className="bg-white border border-[#E6DFD5] rounded-lg p-6">
        <div className="flex items-baseline justify-between gap-2 mb-3">
          <h3 className="text-base font-semibold text-[#1F1D20]">
            Campaign Targeting & Response History ({profile.campaignsDetail.length})
          </h3>
          <ProvenanceText kind="customer-linked" detail="Campaign_Targets × Campaign_Master" />
        </div>
        {profile.campaignsDetail.length === 0 ? (
          <p className="text-xs text-[#6E6770]">
            No campaigns targeted to {profile.customer.customerId} in Campaign_Targets.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6DFD5] text-[11px] text-[#5C555E]">
                  <th className="py-2 pr-3">Campaign</th>
                  <th className="py-2 px-3">Type · Channel</th>
                  <th className="py-2 px-3">Assigned</th>
                  <th className="py-2 px-3">Message Sent</th>
                  <th className="py-2 px-3">Response Received</th>
                  <th className="py-2 pl-3">Purchase After Response</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EEE6]">
                {profile.campaignsDetail.map((cmp, idx) => (
                  <tr key={`${cmp.campaignId}-${idx}`}>
                    <td className="py-2 pr-3 font-medium text-[#1F1D20]">
                      {cmp.campaignName}
                    </td>
                    <td className="py-2 px-3 text-[#5C555E]">
                      {cmp.campaignType} · {cmp.channel}
                    </td>
                    <td className="py-2 px-3 font-mono text-[#5C555E]">
                      {formatDisplayDate(cmp.assignedDate)}
                    </td>
                    <td className="py-2 px-3 font-mono">
                      {cmp.messageSent ? "Yes" : "No"}
                    </td>
                    <td className="py-2 px-3 font-mono text-[#5E3A52]">
                      {cmp.responseReceived ? "Yes" : "No"}
                    </td>
                    <td className="py-2 pl-3 font-mono">
                      {cmp.purchaseAfterResponse ? "Yes" : "No"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
