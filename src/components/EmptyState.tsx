import { Upload } from "lucide-react";

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="bg-white border border-[#E6DFD5] rounded-lg p-10 text-center flex flex-col items-center justify-center gap-3">
      <h3 className="text-base font-semibold text-[#1F1D20]">{title}</h3>
      <p className="text-sm text-[#5C555E] max-w-md leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-2 inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-[#5E3A52] text-white hover:bg-[#4B2D41] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{actionLabel}</span>
        </button>
      ) : null}
    </div>
  );
}
