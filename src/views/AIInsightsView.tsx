import { useMemo, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import {
  buildAIMetricsDigest,
  DashboardAnalyticsBundle,
} from "../analytics/dashboardAggregator";
import { formatINR, formatNumber, formatPct } from "../analytics/formatters";
import {
  AIInsightsResponse,
  GlobalFilters,
  ProfileIQWorkbook,
} from "../types/profileiq";
import { ProvenanceText } from "../components/ProvenanceTag";

interface AIInsightsViewProps {
  workbook: ProfileIQWorkbook;
  bundle: DashboardAnalyticsBundle;
  filters: GlobalFilters;
}

export function AIInsightsView({
  workbook,
  bundle,
  filters,
}: AIInsightsViewProps) {
  const [focusTopic, setFocusTopic] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AIInsightsResponse | null>(null);
  const [showDigest, setShowDigest] = useState(false);

  const metricsDigest = useMemo(
    () => buildAIMetricsDigest(workbook, bundle, filters),
    [workbook, bundle, filters]
  );

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          metricsDigest,
          focusTopic: focusTopic.trim() || undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to generate AI insights.");
      }
      setResult(data);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to connect to AI endpoint."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Control Header */}
      <div className="bg-white border border-[#E6DFD5] rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <ProvenanceText
              kind="ai"
              detail="Server-side Gemini API · Zero PII transmitted · Grounded in live calculated metrics"
            />
            <h2 className="text-lg font-semibold text-[#1F1D20] mt-1">
              AI Insights & Store Manager Recommendations
            </h2>
            <p className="text-xs text-[#5C555E] mt-1 max-w-2xl leading-relaxed">
              Generates customer segment explanations, retention & win-back actions,
              promotional targeting guidance, product preference insights, store manager
              summaries, and business recommendations strictly from calculated dashboard
              metrics.
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleGenerate}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-[#5E3A52] text-white hover:bg-[#4B2D41] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {result ? (
              <RefreshCw className="w-3.5 h-3.5" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[#E8D5AE]" />
            )}
            <span>
              {loading
                ? "Analysing Metrics..."
                : result
                ? "Regenerate Insights"
                : "Generate AI Insights"}
            </span>
          </button>
        </div>

        {/* Snapshot of Grounded Input Numbers */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#F3EEE6] text-xs">
          <div>
            <span className="text-[#6E6770]">Registered Customers: </span>
            <span className="font-mono font-semibold text-[#1F1D20]">
              {formatNumber(bundle.overview.registeredCustomers)}
            </span>
          </div>
          <div>
            <span className="text-[#6E6770]">Visit Conversion: </span>
            <span className="font-mono font-semibold text-[#1F1D20]">
              {formatPct(bundle.overview.visitConversionRatePct)}
            </span>
          </div>
          <div>
            <span className="text-[#6E6770]">Aggregate Net Sales: </span>
            <span className="font-mono font-semibold text-[#1F1D20]">
              {formatINR(bundle.salesAndPreferences.netSalesInr)}
            </span>
          </div>
          <div>
            <span className="text-[#6E6770]">Campaign Response: </span>
            <span className="font-mono font-semibold text-[#1F1D20]">
              {formatPct(bundle.campaigns.responseRatePct)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <input
            type="text"
            value={focusTopic}
            onChange={(e) => setFocusTopic(e.target.value)}
            placeholder="Optional focus (e.g., Reduce At-risk churn in Mumbai or improve SMS responder conversion)"
            className="flex-1 min-w-[260px] h-9 px-3 text-xs bg-[#FAF7F2] border border-[#E6DFD5] rounded-md text-[#1F1D20] focus:outline-none focus:border-[#5E3A52]"
          />

          <button
            type="button"
            onClick={() => setShowDigest((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#5C555E] hover:text-[#1F1D20] cursor-pointer whitespace-nowrap"
          >
            {showDigest ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
            <span>Inspect Grounded Metrics Payload (No PII)</span>
          </button>
        </div>

        {showDigest ? (
          <pre className="p-3 rounded-md bg-[#FAF7F2] border border-[#E6DFD5] text-[11px] font-mono text-[#5C555E] overflow-x-auto max-h-60">
            {JSON.stringify(metricsDigest, null, 2)}
          </pre>
        ) : null}
      </div>

      {error ? (
        <div className="p-4 rounded-lg bg-[#FDF2F2] border border-[#EBCACA] text-xs text-[#A63A3A] flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">AI Generation Error</div>
            <div className="mt-0.5">{error}</div>
          </div>
        </div>
      ) : null}

      {!result && !loading && !error ? (
        <div className="bg-white border border-[#E6DFD5] rounded-lg p-10 text-center space-y-2">
          <p className="text-sm font-medium text-[#1F1D20]">
            Ready to generate AI store & merchandising insights
          </p>
          <p className="text-xs text-[#6E6770] max-w-lg mx-auto leading-relaxed">
            Click Generate AI Insights above to synthesize all 15 sheets of validated
            metrics into structured Observation, Supporting Evidence, Interpretation,
            Suggested Action, and Confidence cards.
          </p>
        </div>
      ) : null}

      {result ? (
        <div className="space-y-6">
          <div className="bg-white border border-[#E6DFD5] rounded-lg p-6 space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-base font-semibold text-[#1F1D20]">
                Store Manager Executive Summary
              </h3>
              <ProvenanceText
                kind="ai"
                detail={`${result.model} · Generated from validated metrics`}
              />
            </div>
            <p className="text-xs text-[#1F1D20] leading-relaxed">
              {result.storeManagerSummary}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {result.insights.map((item, idx) => (
              <div
                key={idx}
                className="bg-white border border-[#E6DFD5] rounded-lg p-6 space-y-3"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-[#F3EEE6]">
                  <div>
                    <div className="text-[11px] font-medium text-[#5E3A52]">
                      {item.category}
                    </div>
                    <h4 className="text-sm font-semibold text-[#1F1D20] mt-0.5">
                      {item.title}
                    </h4>
                  </div>
                  <span className="text-[11px] font-mono text-[#9A7A3E]">
                    {item.confidenceIndicator}
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <span className="font-semibold text-[#1F1D20]">
                      Observation:{" "}
                    </span>
                    <span className="text-[#5C555E]">{item.observation}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-[#1F1D20]">
                      Supporting Evidence:{" "}
                    </span>
                    <span className="font-mono text-[11px] text-[#5E3A52]">
                      {item.supportingEvidence}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-[#1F1D20]">
                      Business Interpretation:{" "}
                    </span>
                    <span className="text-[#5C555E]">
                      {item.businessInterpretation}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-[#F3EEE6]">
                    <span className="font-semibold text-[#5E3A52]">
                      Suggested Action:{" "}
                    </span>
                    <span className="text-[#1F1D20]">{item.suggestedAction}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {result.dataCaveats.length > 0 ? (
            <div className="bg-white border border-[#E6DFD5] rounded-lg p-5 space-y-2">
              <h3 className="text-xs font-semibold text-[#1F1D20]">
                Model Data Availability & Boundary Caveats
              </h3>
              <ul className="list-disc pl-4 space-y-1 text-xs text-[#5C555E]">
                {result.dataCaveats.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
