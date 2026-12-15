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
import { Download, Info } from "lucide-react";
import { computeCampaignMetrics } from "../analytics/campaignMetrics";
import { DashboardAnalyticsBundle } from "../analytics/dashboardAggregator";
import { formatDisplayDate, formatNumber, formatPct } from "../analytics/formatters";
import { exportRowsToCsv } from "../analytics/workbookEngine";
import { ProfileIQWorkbook } from "../types/profileiq";
import { EmptyState } from "../components/EmptyState";
import { KpiCard } from "../components/KpiCard";
import { ProvenanceText } from "../components/ProvenanceTag";

interface CampaignsViewProps {
  workbook: ProfileIQWorkbook;
  bundle: DashboardAnalyticsBundle;
  onSelectCustomer: (id: string) => void;
  onNavigate: (tab: string) => void;
}

export function CampaignsView({
  workbook,
  bundle,
  onSelectCustomer,
  onNavigate,
}: CampaignsViewProps) {
  const [selectedCampaignId, setSelectedCampaignId] = useState("ALL");
  const [selectedChannel, setSelectedChannel] = useState("ALL");
  const [selectedBehaviour, setSelectedBehaviour] = useState("ALL");

  const channels = useMemo(
    () => Array.from(new Set(workbook.campaigns.map((c) => c.channel))).sort(),
    [workbook.campaigns]
  );

  const localCampaigns = useMemo(() => {
    const cmpMap = new Map(workbook.campaigns.map((c) => [c.campaignId, c]));
    const custMap = new Map(workbook.customers.map((c) => [c.customerId, c]));

    const filteredTargets = bundle.slice.campaignTargets.filter((t) => {
      if (selectedCampaignId !== "ALL" && t.campaignId !== selectedCampaignId) {
        return false;
      }
      if (selectedChannel !== "ALL") {
        const cmp = cmpMap.get(t.campaignId);
        if (cmp?.channel !== selectedChannel) return false;
      }
      if (selectedBehaviour !== "ALL") {
        const cust = custMap.get(t.customerId);
        if (cust?.shoppingBehaviour !== selectedBehaviour) return false;
      }
      return true;
    });

    return computeCampaignMetrics({
      targets: filteredTargets,
      campaigns: workbook.campaigns,
      customers: workbook.customers,
      churnAnalysis: workbook.churnAnalysis,
    });
  }, [
    bundle.slice.campaignTargets,
    workbook.campaigns,
    workbook.customers,
    workbook.churnAnalysis,
    selectedCampaignId,
    selectedChannel,
    selectedBehaviour,
  ]);

  if (workbook.campaignTargets.length === 0) {
    return (
      <EmptyState
        title="No campaign target records loaded"
        description="Upload Campaign_Master and Campaign_Targets sheets to analyse promotional responsiveness."
        actionLabel="Go to Data Import"
        onAction={() => onNavigate("import")}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Attribution & Denominator Rule Notice */}
      <div className="bg-[#F6F0E4] border border-[#E6D9BE] rounded-lg p-4 flex items-start gap-3 text-xs text-[#5C4924]">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#9A7A3E]" />
        <div>
          <strong className="font-semibold">
            Strict Campaign Denominator & Attribution Rule:
          </strong>{" "}
          Response rate and purchase-after-response rate use ONLY{" "}
          <span className="font-mono">Message_Sent = Yes</span> as the
          denominator. Recording{" "}
          <span className="font-mono">Purchase_After_Response = Yes</span>{" "}
          indicates temporal sequence after a response and does not prove causal
          attribution.
        </div>
      </div>

      {/* Module-specific Campaign / Channel / Segment Filters */}
      <div className="bg-white border border-[#E6DFD5] rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <select
            aria-label="Filter by Campaign"
            value={selectedCampaignId}
            onChange={(e) => setSelectedCampaignId(e.target.value)}
            className="h-8 px-2.5 bg-[#FAF7F2] border border-[#E6DFD5] rounded-md text-[#1F1D20]"
          >
            <option value="ALL">All Campaigns ({workbook.campaigns.length})</option>
            {workbook.campaigns.map((c) => (
              <option key={c.campaignId} value={c.campaignId}>
                {c.campaignName}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Channel"
            value={selectedChannel}
            onChange={(e) => setSelectedChannel(e.target.value)}
            className="h-8 px-2.5 bg-[#FAF7F2] border border-[#E6DFD5] rounded-md text-[#1F1D20]"
          >
            <option value="ALL">All Channels</option>
            {channels.map((ch) => (
              <option key={ch} value={ch}>
                {ch}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Shopping Behaviour Segment"
            value={selectedBehaviour}
            onChange={(e) => setSelectedBehaviour(e.target.value)}
            className="h-8 px-2.5 bg-[#FAF7F2] border border-[#E6DFD5] rounded-md text-[#1F1D20]"
          >
            <option value="ALL">All Customer Segments</option>
            {bundle.slice.bounds.shoppingBehaviours.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() =>
            exportRowsToCsv(
              localCampaigns.byCampaign.map((c) => ({
                Campaign_ID: c.campaignId,
                Campaign_Name: c.campaignName,
                Campaign_Type: c.campaignType,
                Channel: c.channel,
                Assigned: c.assigned,
                Messages_Sent: c.messagesSent,
                Responses_Received: c.responses,
                Purchases_After_Response: c.purchasesAfterResponse,
                Response_Rate_Pct: c.responseRatePct.toFixed(1),
                Purchase_Rate_Among_Responders_Pct:
                  c.purchaseRateAmongRespondersPct.toFixed(1),
              })),
              "ProfileIQ_Campaign_Performance.csv"
            )
          }
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#E6DFD5] bg-[#FAF7F2] text-[#1F1D20] hover:bg-[#F3EEE6] cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 text-[#5E3A52]" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          label="Assigned vs Messages Sent"
          value={`${formatNumber(localCampaigns.messagesSent)} / ${formatNumber(localCampaigns.totalAssigned)}`}
          subtext="Denominator for response metrics is strictly Messages Sent"
          provenance="customer-linked"
          provenanceDetail="Campaign_Targets"
        />
        <KpiCard
          label="Campaign Response Rate"
          value={formatPct(localCampaigns.responseRatePct)}
          subtext={`${formatNumber(localCampaigns.responsesReceived)} responses ÷ ${formatNumber(localCampaigns.messagesSent)} messages sent`}
          provenance="calculated"
        />
        <KpiCard
          label="Purchase-After-Response Rate"
          value={formatPct(localCampaigns.purchaseAfterResponseRatePct)}
          subtext={`${formatNumber(localCampaigns.purchasesAfterResponse)} post-response purchases ÷ ${formatNumber(localCampaigns.messagesSent)} sent`}
          provenance="calculated"
        />
        <KpiCard
          label="Purchase Rate Among Responders"
          value={formatPct(localCampaigns.purchaseRateAmongRespondersPct)}
          subtext={`${formatNumber(localCampaigns.purchasesAfterResponse)} purchases ÷ ${formatNumber(localCampaigns.responsesReceived)} responders`}
          provenance="calculated"
        />
      </div>

      {/* Charts: Channel Performance & Response by Shopping Behaviour */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[#1F1D20]">
              Channel Performance (Response vs Responder Conversion %)
            </h2>
            <ProvenanceText kind="calculated" detail="Message_Sent = Yes" />
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={localCampaigns.byChannel}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" vertical={false} />
                <XAxis dataKey="channel" tick={{ fontSize: 11, fill: "#1F1D20" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={false} tickLine={false} width={40} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} formatter={(v: unknown) => [formatPct(Number(v)), "Rate"]} />
                <Bar dataKey="responseRatePct" name="Response Rate %" fill="#5E3A52" radius={[4, 4, 0, 0]} barSize={24} />
                <Bar dataKey="purchaseRateAmongRespondersPct" name="Responder Purchase %" fill="#B8985A" radius={[4, 4, 0, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[#1F1D20]">
              Response Rate by Shopping Behaviour
            </h2>
            <ProvenanceText kind="customer-linked" />
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={localCampaigns.byBehaviour}
                layout="vertical"
                margin={{ left: 6, right: 12 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: "#5C555E" }} axisLine={{ stroke: "#E6DFD5" }} tickLine={false} />
                <YAxis type="category" dataKey="behaviour" width={140} tick={{ fontSize: 10, fill: "#1F1D20" }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: "#FFFFFF", borderColor: "#E6DFD5", borderRadius: "6px", fontSize: "12px" }} formatter={(v: unknown) => [formatPct(Number(v)), "Response Rate"]} />
                <Bar dataKey="responseRatePct" name="Response Rate %" fill="#5E3A52" radius={[0, 4, 4, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Campaign-Wise Table & Responded-Without-Purchase Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h3 className="text-base font-semibold text-[#1F1D20]">
              Campaign-Wise Breakdown
            </h3>
            <ProvenanceText kind="calculated" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6DFD5] text-[11px] text-[#5C555E]">
                  <th className="py-2 pr-2">Campaign</th>
                  <th className="py-2 px-2">Type · Channel</th>
                  <th className="py-2 px-2 text-right">Sent</th>
                  <th className="py-2 px-2 text-right">Resp</th>
                  <th className="py-2 px-2 text-right">Resp %</th>
                  <th className="py-2 pl-2 text-right">Purch % (Resp)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EEE6]">
                {localCampaigns.byCampaign.map((c) => (
                  <tr key={c.campaignId} className="hover:bg-[#FAF7F2]">
                    <td className="py-2.5 pr-2 font-medium text-[#1F1D20]">
                      {c.campaignName}
                    </td>
                    <td className="py-2.5 px-2 text-[#5C555E]">
                      {c.campaignType} · {c.channel}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#5C555E]">
                      {c.messagesSent}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#1F1D20]">
                      {c.responses}
                    </td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums font-medium text-[#5E3A52]">
                      {formatPct(c.responseRatePct)}
                    </td>
                    <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-[#1F1D20]">
                      {formatPct(c.purchaseRateAmongRespondersPct)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h3 className="text-base font-semibold text-[#1F1D20]">
              Response by Retention Segment
            </h3>
            <ProvenanceText kind="customer-linked" />
          </div>
          <div className="divide-y divide-[#F3EEE6] text-xs">
            {localCampaigns.byRetentionSegment.map((rs) => (
              <div
                key={rs.retentionStatus}
                className="py-2.5 flex items-center justify-between"
              >
                <div>
                  <div className="font-medium text-[#1F1D20]">
                    {rs.retentionStatus}
                  </div>
                  <div className="text-[11px] text-[#6E6770]">
                    {rs.responses} / {rs.messagesSent} sent ·{" "}
                    {rs.purchasesAfterResponse} purchases
                  </div>
                </div>
                <span className="font-mono font-semibold text-[#5E3A52]">
                  {formatPct(rs.responseRatePct)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Customers Who Responded But Did Not Purchase */}
      <div className="bg-white border border-[#E6DFD5] rounded-lg p-6">
        <div className="flex items-baseline justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-semibold text-[#1F1D20]">
              Customers Who Responded But Did Not Purchase (
              {localCampaigns.respondedNoPurchaseRows.length})
            </h3>
            <p className="text-xs text-[#6E6770] mt-0.5">
              High-intent follow-up targets; click a row to open Customer 360
            </p>
          </div>
          <ProvenanceText kind="customer-linked" />
        </div>

        {localCampaigns.respondedNoPurchaseRows.length === 0 ? (
          <p className="text-xs text-[#6E6770]">
            All responders in the active filter had a recorded post-response purchase.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6DFD5] text-[11px] text-[#5C555E]">
                  <th className="py-2 pr-3">Customer ID</th>
                  <th className="py-2 px-3">Campaign · Channel</th>
                  <th className="py-2 px-3">Segment · Category</th>
                  <th className="py-2 px-3">City</th>
                  <th className="py-2 pl-3 text-right">Response Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EEE6]">
                {localCampaigns.respondedNoPurchaseRows.slice(0, 25).map((r) => (
                  <tr
                    key={r.targetId}
                    onClick={() => onSelectCustomer(r.customerId)}
                    className="hover:bg-[#F3ECF0] cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 pr-3 font-mono font-medium text-[#5E3A52]">
                      {r.customerId}
                    </td>
                    <td className="py-2.5 px-3 text-[#1F1D20]">
                      {r.campaignName} · {r.channel}
                    </td>
                    <td className="py-2.5 px-3 text-[#5C555E]">
                      {r.shoppingBehaviour} · {r.preferredCategory}
                    </td>
                    <td className="py-2.5 px-3 text-[#5C555E]">{r.city}</td>
                    <td className="py-2.5 pl-3 text-right font-mono text-[#6E6770]">
                      {r.responseDate ? formatDisplayDate(r.responseDate) : "—"}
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
