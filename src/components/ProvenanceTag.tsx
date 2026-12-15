import { ProvenanceType } from "../types/profileiq";

const LABELS: Record<ProvenanceType, string> = {
  "customer-linked": "Customer-Linked",
  "aggregate-retail": "Aggregate Retail",
  illustrative: "Illustrative Data",
  "supplied-benchmark": "Supplied Benchmark",
  calculated: "Calculated",
  recorded: "Recorded",
  ai: "AI Interpretation",
};

const TONES: Record<ProvenanceType, string> = {
  "customer-linked": "text-[#5E3A52]",
  "aggregate-retail": "text-[#3E3940]",
  illustrative: "text-[#9A7A3E]",
  "supplied-benchmark": "text-[#8C6828]",
  calculated: "text-[#5E3A52]",
  recorded: "text-[#5C555E]",
  ai: "text-[#5E3A52]",
};

interface ProvenanceTextProps {
  kind: ProvenanceType;
  detail?: string;
}

export function ProvenanceText({ kind, detail }: ProvenanceTextProps) {
  return (
    <span className={`text-[11px] font-medium tracking-wide ${TONES[kind]}`}>
      {LABELS[kind]}
      {detail ? (
        <span className="text-[#857D87] font-normal"> · {detail}</span>
      ) : null}
    </span>
  );
}
