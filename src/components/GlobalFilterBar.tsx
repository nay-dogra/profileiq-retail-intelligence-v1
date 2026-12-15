import { RotateCcw } from "lucide-react";
import { GlobalFilters } from "../types/profileiq";
import { FilterBounds } from "../analytics/filterEngine";

interface GlobalFilterBarProps {
  filters: GlobalFilters;
  bounds: FilterBounds;
  onChange: (next: GlobalFilters) => void;
  onReset: () => void;
}

export function GlobalFilterBar({
  filters,
  bounds,
  onChange,
  onReset,
}: GlobalFilterBarProps) {
  const isFiltered =
    filters.city !== "ALL" ||
    filters.storeId !== "ALL" ||
    filters.gender !== "ALL" ||
    filters.ageGroup !== "ALL" ||
    filters.shoppingBehaviour !== "ALL" ||
    filters.category !== "ALL" ||
    filters.retentionStatus !== "ALL" ||
    (bounds.minDate && filters.dateFrom !== bounds.minDate) ||
    (bounds.maxDate && filters.dateTo !== bounds.maxDate);

  const visibleStores =
    filters.city === "ALL"
      ? bounds.stores
      : bounds.stores.filter((s) => s.city === filters.city);

  return (
    <div className="bg-white border border-[#E6DFD5] rounded-lg p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <label
              htmlFor="gf-from"
              className="text-[11px] font-medium text-[#5C555E]"
            >
              From
            </label>
            <input
              id="gf-from"
              type="date"
              value={filters.dateFrom}
              min={bounds.minDate || undefined}
              max={filters.dateTo || bounds.maxDate || undefined}
              onChange={(e) => onChange({ ...filters, dateFrom: e.target.value })}
              className="h-8 px-2 text-xs font-mono tabular-nums bg-[#FAF7F2] border border-[#E6DFD5] rounded-md text-[#1F1D20] focus:outline-none focus:border-[#5E3A52]"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <label
              htmlFor="gf-to"
              className="text-[11px] font-medium text-[#5C555E]"
            >
              To
            </label>
            <input
              id="gf-to"
              type="date"
              value={filters.dateTo}
              min={filters.dateFrom || bounds.minDate || undefined}
              max={bounds.maxDate || undefined}
              onChange={(e) => onChange({ ...filters, dateTo: e.target.value })}
              className="h-8 px-2 text-xs font-mono tabular-nums bg-[#FAF7F2] border border-[#E6DFD5] rounded-md text-[#1F1D20] focus:outline-none focus:border-[#5E3A52]"
            />
          </div>

          <select
            aria-label="Filter by City"
            value={filters.city}
            onChange={(e) =>
              onChange({ ...filters, city: e.target.value, storeId: "ALL" })
            }
            className="h-8 px-2.5 text-xs bg-[#FAF7F2] border border-[#E6DFD5] rounded-md text-[#1F1D20] focus:outline-none focus:border-[#5E3A52]"
          >
            <option value="ALL">All Cities ({bounds.cities.length})</option>
            {bounds.cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Store"
            value={filters.storeId}
            onChange={(e) => onChange({ ...filters, storeId: e.target.value })}
            className="h-8 px-2.5 text-xs bg-[#FAF7F2] border border-[#E6DFD5] rounded-md text-[#1F1D20] focus:outline-none focus:border-[#5E3A52] max-w-[190px]"
          >
            <option value="ALL">All Stores ({visibleStores.length})</option>
            {visibleStores.map((s) => (
              <option key={s.storeId} value={s.storeId}>
                {s.storeName}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Gender"
            value={filters.gender}
            onChange={(e) => onChange({ ...filters, gender: e.target.value })}
            className="h-8 px-2.5 text-xs bg-[#FAF7F2] border border-[#E6DFD5] rounded-md text-[#1F1D20] focus:outline-none focus:border-[#5E3A52]"
          >
            <option value="ALL">All Genders</option>
            {bounds.genders.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Age Group"
            value={filters.ageGroup}
            onChange={(e) => onChange({ ...filters, ageGroup: e.target.value })}
            className="h-8 px-2.5 text-xs bg-[#FAF7F2] border border-[#E6DFD5] rounded-md text-[#1F1D20] focus:outline-none focus:border-[#5E3A52]"
          >
            <option value="ALL">All Age Groups</option>
            {bounds.ageGroups.map((a) => (
              <option key={a} value={a}>
                Age {a}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Shopping Behaviour"
            value={filters.shoppingBehaviour}
            onChange={(e) =>
              onChange({ ...filters, shoppingBehaviour: e.target.value })
            }
            className="h-8 px-2.5 text-xs bg-[#FAF7F2] border border-[#E6DFD5] rounded-md text-[#1F1D20] focus:outline-none focus:border-[#5E3A52] max-w-[190px]"
          >
            <option value="ALL">All Behaviours</option>
            {bounds.shoppingBehaviours.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Category"
            value={filters.category}
            onChange={(e) => onChange({ ...filters, category: e.target.value })}
            className="h-8 px-2.5 text-xs bg-[#FAF7F2] border border-[#E6DFD5] rounded-md text-[#1F1D20] focus:outline-none focus:border-[#5E3A52] max-w-[180px]"
          >
            <option value="ALL">All Categories</option>
            {bounds.categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Retention Status"
            value={filters.retentionStatus}
            onChange={(e) =>
              onChange({ ...filters, retentionStatus: e.target.value })
            }
            className="h-8 px-2.5 text-xs bg-[#FAF7F2] border border-[#E6DFD5] rounded-md text-[#1F1D20] focus:outline-none focus:border-[#5E3A52] max-w-[190px]"
          >
            <option value="ALL">All Retention Statuses</option>
            {bounds.retentionStatuses.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        {isFiltered ? (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#5E3A52] hover:bg-[#F3ECF0] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
