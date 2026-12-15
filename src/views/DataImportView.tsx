import { useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  RefreshCw,
  RotateCcw,
  Upload,
} from "lucide-react";
import { formatNumber } from "../analytics/formatters";
import {
  exportProfileIQWorkbook,
  exportRowsToCsv,
  parseAndValidateFiles,
  StagedImportResult,
} from "../analytics/workbookEngine";
import {
  ALL_PROFILEIQ_SHEETS,
  ProfileIQWorkbook,
  SheetName,
} from "../types/profileiq";
import { ProvenanceText } from "../components/ProvenanceTag";

interface DataImportViewProps {
  workbook: ProfileIQWorkbook;
  onCommitWorkbook: (next: ProfileIQWorkbook) => void;
  onRestoreReference: () => void;
  onRefreshTimestamp: () => void;
}

export function DataImportView({
  workbook,
  onCommitWorkbook,
  onRestoreReference,
  onRefreshTimestamp,
}: DataImportViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [csvTargetSheet, setCsvTargetSheet] = useState<"auto" | SheetName>(
    "auto"
  );
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [staged, setStaged] = useState<StagedImportResult | null>(null);
  const [banner, setBanner] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setLoading(true);
    setBanner(null);

    try {
      const files = Array.from(fileList);
      const result = await parseAndValidateFiles(
        files,
        workbook,
        csvTargetSheet === "auto" ? undefined : csvTargetSheet
      );

      if (result.validation.passed) {
        onCommitWorkbook(result.candidateWorkbook);
        setStaged(null);
        setBanner({
          kind: "success",
          text: `Validated & loaded ${result.validation.recognizedSheets.length} sheet(s) (${formatNumber(result.validation.totalRows)} rows) from ${result.validation.sourceName}. Dashboard recalculated.`,
        });
      } else {
        // CRITICAL: Keep previously loaded data available when validation fails!
        setStaged(result);
        setBanner({
          kind: "error",
          text: `Import validation failed (${result.validation.errors.length} blocking error). Previously loaded dataset has been preserved.`,
        });
      }
    } catch (err: unknown) {
      setBanner({
        kind: "error",
        text:
          err instanceof Error
            ? `${err.message} Previously loaded dataset preserved.`
            : "Failed to read file. Previously loaded dataset preserved.",
      });
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const activeValidation = staged ? staged.validation : workbook.validation;

  return (
    <div className="space-y-6">
      {/* Import Header & Controls */}
      <div className="bg-white border border-[#E6DFD5] rounded-lg p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-[#1F1D20]">
                15-Sheet Excel & CSV Data Import Hub
              </h2>
              <ProvenanceText
                kind={workbook.isReferenceSample ? "illustrative" : "recorded"}
                detail={`Last refreshed: ${new Date(workbook.lastRefreshedAt).toLocaleString("en-IN")}`}
              />
            </div>
            <p className="text-xs text-[#5C555E] mt-1 max-w-2xl leading-relaxed">
              Upload the complete 15-sheet ProfileIQ Excel workbook or individual
              CSV tables. Every upload runs schema, missing-value, duplicate-key,
              and 12-relationship foreign-key validation. Existing data remains
              active until a new upload passes validation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRefreshTimestamp}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[#E6DFD5] bg-[#FAF7F2] text-[#1F1D20] hover:bg-[#F3EEE6] cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#5E3A52]" />
              <span>Refresh Data</span>
            </button>

            <button
              type="button"
              onClick={() => exportProfileIQWorkbook(workbook)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[#E6DFD5] bg-[#FAF7F2] text-[#1F1D20] hover:bg-[#F3EEE6] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#5E3A52]" />
              <span>Download 15-Sheet Workbook (.xlsx)</span>
            </button>

            {!workbook.isReferenceSample ? (
              <button
                type="button"
                onClick={() => {
                  onRestoreReference();
                  setStaged(null);
                  setBanner({
                    kind: "success",
                    text: "Restored Reference 15-Sheet ProfileIQ Workbook.",
                  });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[#E6DFD5] bg-white text-[#5E3A52] hover:bg-[#F3ECF0] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Reference Workbook</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Single-CSV Sheet Selector */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label
            htmlFor="csv-target-sheet"
            className="font-medium text-[#5C555E]"
          >
            Single CSV Target Sheet:
          </label>
          <select
            id="csv-target-sheet"
            value={csvTargetSheet}
            onChange={(e) =>
              setCsvTargetSheet(e.target.value as "auto" | SheetName)
            }
            className="h-9 px-3 bg-[#FAF7F2] border border-[#E6DFD5] rounded-md text-[#1F1D20]"
          >
            <option value="auto">Auto-detect by filename / sheet name</option>
            {ALL_PROFILEIQ_SHEETS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          className={`border border-dashed rounded-lg p-8 text-center transition-colors ${
            isDragging
              ? "border-[#5E3A52] bg-[#F3ECF0]"
              : "border-[#D6CCC0] bg-[#FAF7F2]"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            multiple
            onChange={(e) => handleFiles(e.target.files)}
            className="hidden"
          />
          <FileSpreadsheet className="w-8 h-8 text-[#5E3A52] mx-auto mb-3" />
          <div className="text-sm font-medium text-[#1F1D20]">
            {loading
              ? "Validating workbook & relationships..."
              : "Drop ProfileIQ .xlsx workbook or .csv files here"}
          </div>
          <p className="text-xs text-[#6E6770] mt-1 mb-4">
            Recognizes all 15 sheets and validates all 12 master/fact relationships
          </p>
          <button
            type="button"
            disabled={loading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-[#5E3A52] text-white hover:bg-[#4B2D41] disabled:opacity-60 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Select Excel / CSV Files</span>
          </button>
        </div>

        {banner ? (
          <div
            className={`p-3 rounded-md border text-xs flex items-center gap-2 ${
              banner.kind === "success"
                ? "bg-[#F2F8F3] border-[#C6DEC9] text-[#2E6F40]"
                : "bg-[#FDF2F2] border-[#EBCACA] text-[#A63A3A]"
            }`}
          >
            {banner.kind === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{banner.text}</span>
          </div>
        ) : null}
      </div>

      {/* Import Summary & Validation Diagnostics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white border border-[#E6DFD5] rounded-lg p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-base font-semibold text-[#1F1D20]">
              {staged ? "Staged Validation Failed" : "Active Import Summary"}
            </h3>
            <ProvenanceText kind="calculated" />
          </div>

          <div className="divide-y divide-[#F3EEE6] text-xs">
            <div className="py-2.5 flex justify-between">
              <span className="text-[#5C555E]">Source</span>
              <span className="font-medium text-[#1F1D20] text-right max-w-[230px] truncate">
                {activeValidation.sourceName}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-[#5C555E]">Recognized Sheets</span>
              <span className="font-mono font-semibold text-[#1F1D20]">
                {activeValidation.recognizedSheets.length} / 15
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-[#5C555E]">Total Rows Validated</span>
              <span className="font-mono text-[#1F1D20]">
                {formatNumber(activeValidation.totalRows)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-[#5C555E]">Missing Cell Values</span>
              <span className="font-mono text-[#1F1D20]">
                {formatNumber(activeValidation.totalMissingValues)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-[#5C555E]">Duplicate Primary Keys</span>
              <span className="font-mono text-[#1F1D20]">
                {formatNumber(activeValidation.totalDuplicateKeys)}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-[#5C555E]">Invalid Foreign IDs</span>
              <span className="font-mono text-[#1F1D20]">
                {formatNumber(activeValidation.totalInvalidForeignIds)}
              </span>
            </div>
          </div>

          {activeValidation.errors.length > 0 ? (
            <div className="p-3 rounded bg-[#FDF2F2] border border-[#EBCACA] text-xs text-[#A63A3A] space-y-1">
              {activeValidation.errors.map((err, i) => (
                <div key={i}>{err}</div>
              ))}
            </div>
          ) : null}

          <div className="pt-2 border-t border-[#E6DFD5] space-y-2">
            <div className="text-xs font-medium text-[#1F1D20]">
              Quick CSV Report Exports
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  exportRowsToCsv(
                    workbook.customers.map((c) => ({ ...c })),
                    "ProfileIQ_Customers.csv"
                  )
                }
                className="px-2.5 py-1.5 text-[11px] font-medium rounded border border-[#E6DFD5] bg-[#FAF7F2] hover:bg-[#F3EEE6] cursor-pointer"
              >
                Customers CSV
              </button>
              <button
                type="button"
                onClick={() =>
                  exportRowsToCsv(
                    workbook.salesLines.map((s) => ({ ...s })),
                    "ProfileIQ_Sales_Lines.csv"
                  )
                }
                className="px-2.5 py-1.5 text-[11px] font-medium rounded border border-[#E6DFD5] bg-[#FAF7F2] hover:bg-[#F3EEE6] cursor-pointer"
              >
                Aggregate Sales CSV
              </button>
              <button
                type="button"
                onClick={() =>
                  exportRowsToCsv(
                    workbook.visits.map((v) => ({ ...v })),
                    "ProfileIQ_Visit_Log.csv"
                  )
                }
                className="px-2.5 py-1.5 text-[11px] font-medium rounded border border-[#E6DFD5] bg-[#FAF7F2] hover:bg-[#F3EEE6] cursor-pointer"
              >
                Visit Log CSV
              </button>
            </div>
          </div>
        </div>

        {/* 15-Sheet Recognition & Foreign-Key Validation Table */}
        <div className="lg:col-span-7 bg-white border border-[#E6DFD5] rounded-lg p-6">
          <div className="flex items-baseline justify-between gap-2 mb-4">
            <h3 className="text-base font-semibold text-[#1F1D20]">
              Sheet Recognition & Relational Audit
            </h3>
            <ProvenanceText kind="calculated" detail="12 valid FK checks" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6DFD5] text-[11px] text-[#5C555E]">
                  <th className="py-2 pr-3">Sheet Name</th>
                  <th className="py-2 px-2.5 text-right">Rows</th>
                  <th className="py-2 px-2.5 text-right">Missing</th>
                  <th className="py-2 px-2.5 text-right">Duplicates</th>
                  <th className="py-2 pl-2.5">Status / Invalid IDs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EEE6]">
                {activeValidation.sheetReports.map((sr) => (
                  <tr key={String(sr.sheetName)} className="hover:bg-[#FAF7F2]">
                    <td className="py-2 pr-3 font-mono font-medium text-[#1F1D20]">
                      {sr.sheetName}
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums text-[#5C555E]">
                      {formatNumber(sr.rowCount)}
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums text-[#5C555E]">
                      {sr.missingValuesCount}
                    </td>
                    <td className="py-2 px-2.5 text-right font-mono tabular-nums text-[#5C555E]">
                      {sr.duplicatePrimaryKeys}
                    </td>
                    <td className="py-2 pl-2.5">
                      {sr.status === "valid" ? (
                        <span className="text-[#2E6F40] font-medium">Valid</span>
                      ) : sr.status === "error" ? (
                        <span className="text-[#A63A3A] font-medium">
                          Missing req: {sr.missingRequiredColumns.join(", ")}
                        </span>
                      ) : (
                        <span className="text-[#B47B2B]">
                          {!sr.recognized
                            ? "Unrecognized sheet"
                            : sr.invalidForeignKeys.length > 0
                            ? sr.invalidForeignKeys
                                .map(
                                  (f) =>
                                    `${f.relationship} (${f.invalidCount} invalid)`
                                )
                                .join("; ")
                            : "Missing cell values"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
