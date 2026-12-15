import {
  ArrowDownRight,
  ArrowUpRight,
  Download,
  Info,
  Minus,
} from "lucide-react";
import {
  BenchmarkComparisonCard,
  BenchmarkComparisonSummary,
} from "../analytics/benchmarkMetrics";
import { exportRowsToCsv } from "../analytics/workbookEngine";
import { ProvenanceText } from "./ProvenanceTag";

interface BenchmarkComparisonSectionProps {
  summary: BenchmarkComparisonSummary;
}

function StatusIndicator({ card }: { card: BenchmarkComparisonCard }) {
  if (card.status === "unavailable") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#857D87] whitespace-nowrap">
        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
        <span>No prior data</span>
      </span>
    );
  }

  if (card.status === "unchanged") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5C555E] whitespace-nowrap">
        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Unchanged</span>
      </span>
    );
  }

  const improved = card.status === "improved";
  const toneClass = improved ? "text-[#2E6F40]" : "text-[#A63A3A]";
  const DirectionIcon = card.wentUp ? ArrowUpRight : ArrowDownRight;

  return (
    <span
      className={`inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap ${toneClass}`}
    >
      <DirectionIcon className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{improved ? "Improved" : "Declined"}</span>
    </span>
  );
}

export function BenchmarkComparisonSection({
  summary,
}: BenchmarkComparisonSectionProps) {
  const handleExportCsv = () => {
    exportRowsToCsv(
      summary.cards.map((c) => ({
        Metric: c.metric,
        Previous_Month: c.previousFormatted,
        Current_Month: c.currentFormatted,
        Unit: c.unit,
        Percentage_Change: c.pctChangeFormatted,
        Assessment: c.status,
        Polarity: c.higherIsBetter ? "Higher is better" : "Lower is better",
        Source_Note: "Supplied Benchmark_From_Brief (not calculated from customer transactions)",
      })),
      "ProfileIQ_Brief_Benchmarks.csv"
    );
  };

  return (
    <section
      aria-labelledby="brief-benchmark-heading"
      className="space-y-4"
    >
      {/* Header & Explicit Supplied-Data Disclosure */}
      <div className="bg-white border border-[#E6DFD5] rounded-lg p-5 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <ProvenanceText
              kind="supplied-benchmark"
              detail="Benchmark_From_Brief · Independent of date & customer filters"
            />
            <h2
              id="brief-benchmark-heading"
              className="text-base font-semibold text-[#1F1D20]"
            >
              Supplied Brief Benchmarks: Previous Month vs Current Month
            </h2>
            <p className="text-xs text-[#5C555E] max-w-3xl leading-relaxed">
              Exact period-over-period retail figures supplied in the{" "}
              <span className="font-mono text-[#1F1D20]">
                Benchmark_From_Brief
              </span>{" "}
              sheet. These are supplied benchmark figures — not metrics
              calculated from individual customer, visit, or sales-line
              records — and remain visible independently of active date filters.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="text-xs text-[#5C555E] font-mono tabular-nums">
              <span className="font-semibold text-[#1F1D20]">
                {summary.totalMetrics}
              </span>{" "}
              metrics ·{" "}
              <span className="font-semibold text-[#2E6F40]">
                {summary.improvedCount} improved
              </span>{" "}
              ·{" "}
              <span className="font-semibold text-[#A63A3A]">
                {summary.declinedCount} declined
              </span>
            </div>
            {summary.cards.length > 0 ? (
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#E6DFD5] bg-[#FAF7F2] text-[#1F1D20] hover:bg-[#F3EEE6] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#5E3A52]" />
                <span>Export Benchmarks CSV</span>
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex items-start gap-2 pt-2 border-t border-[#F3EEE6] text-[11px] text-[#6E6770]">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#8C6828]" />
          <span>
            Direction note: Higher values indicate improvement for footfall,
            transactions, conversion, ATV, monthly sales, garments per bill, and
            repeat rate; a{" "}
            <strong className="font-medium text-[#1F1D20]">decrease</strong>{" "}
            in Return and exchange rate indicates improvement.
          </span>
        </div>
      </div>

      {/* 8 Comparison Cards */}
      {summary.cards.length === 0 ? (
        <div className="bg-white border border-[#E6DFD5] rounded-lg p-6 text-xs text-[#6E6770]">
          No rows found in <span className="font-mono">Benchmark_From_Brief</span>{" "}
          in the active workbook. Upload a workbook containing the{" "}
          <span className="font-mono">Benchmark_From_Brief</span> sheet via the
          Data Import Hub to inspect previous-month vs current-month comparisons.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {summary.cards.map((card) => {
            const pctTone =
              card.status === "improved"
                ? "text-[#2E6F40]"
                : card.status === "declined"
                ? "text-[#A63A3A]"
                : "text-[#5C555E]";

            const showUnitInline =
              card.unit &&
              !["inr", "₹", "rs", "%", "percent", "percentage"].includes(
                card.unit.trim().toLowerCase()
              );

            return (
              <div
                key={card.metric}
                className="bg-white border border-[#E6DFD5] rounded-lg p-5 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium tracking-wide text-[#8C6828]">
                      Supplied Benchmark
                    </div>
                    <h3 className="text-sm font-semibold text-[#1F1D20] leading-snug mt-0.5">
                      {card.metric}
                    </h3>
                  </div>
                  <StatusIndicator card={card} />
                </div>

                <div>
                  <div className="text-[11px] text-[#6E6770]">Current Month</div>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className="text-xl font-semibold tracking-tight text-[#1F1D20] font-mono tabular-nums">
                      {card.currentFormatted}
                    </span>
                    {showUnitInline ? (
                      <span className="text-xs text-[#6E6770] font-normal">
                        {card.unit}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="pt-2.5 border-t border-[#F3EEE6] flex items-center justify-between gap-2 text-xs">
                  <div className="text-[#5C555E] truncate">
                    Prev:{" "}
                    <span className="font-mono tabular-nums font-medium text-[#1F1D20]">
                      {card.previousFormatted}
                    </span>
                  </div>
                  <div
                    className={`font-mono tabular-nums font-semibold shrink-0 ${pctTone}`}
                  >
                    {card.pctChangeFormatted}
                  </div>
                </div>

                {!card.higherIsBetter || card.notes ? (
                  <div className="text-[11px] text-[#857D87] leading-snug">
                    {!card.higherIsBetter ? "Lower is better · " : ""}
                    {card.notes || "Supplied brief figure"}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
