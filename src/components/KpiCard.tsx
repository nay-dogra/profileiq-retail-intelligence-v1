import { ProvenanceType } from "../types/profileiq";
import { ProvenanceText } from "./ProvenanceTag";

interface KpiCardProps {
  label: string;
  value: string;
  subtext: string;
  provenance: ProvenanceType;
  provenanceDetail?: string;
}

export function KpiCard({
  label,
  value,
  subtext,
  provenance,
  provenanceDetail,
}: KpiCardProps) {
  return (
    <div className="bg-white border border-[#E6DFD5] rounded-lg p-5 flex flex-col justify-between gap-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-[#5C555E]">{label}</span>
        <ProvenanceText kind={provenance} detail={provenanceDetail} />
      </div>
      <div className="text-2xl font-semibold tracking-tight text-[#1F1D20] font-mono tabular-nums">
        {value}
      </div>
      <div className="text-xs text-[#6E6770] leading-relaxed">{subtext}</div>
    </div>
  );
}
