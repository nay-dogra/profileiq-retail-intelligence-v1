import { useMemo, useState } from "react";
import {
  BarChart3,
  Boxes,
  Database,
  Layers,
  LayoutDashboard,
  Menu,
  MessageSquareWarning,
  Percent,
  Sparkles,
  Upload,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { computeDashboardBundle } from "./analytics/dashboardAggregator";
import { extractWorkbookBounds } from "./analytics/filterEngine";
import { formatNumber } from "./analytics/formatters";
import { InventoryThresholdConfig } from "./analytics/inventoryMetrics";
import { createReferenceWorkbook } from "./analytics/referenceWorkbook";
import { GlobalFilterBar } from "./components/GlobalFilterBar";
import { GlobalFilters, ProfileIQWorkbook } from "./types/profileiq";
import { AIInsightsView } from "./views/AIInsightsView";
import { CampaignsView } from "./views/CampaignsView";
import { Customer360View } from "./views/Customer360View";
import { CustomerIntelligenceView } from "./views/CustomerIntelligenceView";
import { DataImportView } from "./views/DataImportView";
import { FeedbackView } from "./views/FeedbackView";
import { InventoryView } from "./views/InventoryView";
import { OverviewDashboardView } from "./views/OverviewDashboardView";
import { PreferencesSalesView } from "./views/PreferencesSalesView";
import { SegmentationRetentionView } from "./views/SegmentationRetentionView";

type NavKey =
  | "overview"
  | "customers"
  | "segmentation"
  | "preferences"
  | "campaigns"
  | "customer360"
  | "ai_insights"
  | "inventory"
  | "feedback"
  | "import";

const NAV_ITEMS: Array<{
  id: NavKey;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "overview", label: "Executive Overview", icon: LayoutDashboard },
  { id: "customers", label: "Customer Intelligence", icon: Users },
  { id: "segmentation", label: "Segmentation & Retention", icon: BarChart3 },
  { id: "preferences", label: "Preferences & Sales", icon: Layers },
  { id: "campaigns", label: "Campaigns & Promos", icon: Percent },
  { id: "customer360", label: "Customer 360", icon: UserCheck },
  { id: "ai_insights", label: "AI Insights", icon: Sparkles },
  { id: "inventory", label: "Inventory (Illustrative)", icon: Boxes },
  { id: "feedback", label: "Feedback & Walkouts", icon: MessageSquareWarning },
  { id: "import", label: "Data Import & Hub", icon: Database },
];

export default function App() {
  const [workbook, setWorkbook] = useState<ProfileIQWorkbook>(() =>
    createReferenceWorkbook()
  );

  const initialBounds = useMemo(
    () => extractWorkbookBounds(workbook),
    [workbook]
  );

  const [filters, setFilters] = useState<GlobalFilters>(() => ({
    dateFrom: initialBounds.minDate,
    dateTo: initialBounds.maxDate,
    city: "ALL",
    storeId: "ALL",
    gender: "ALL",
    ageGroup: "ALL",
    shoppingBehaviour: "ALL",
    category: "ALL",
    retentionStatus: "ALL",
  }));

  const [inventoryThresholds, setInventoryThresholds] =
    useState<InventoryThresholdConfig>({
      maxSellThroughReviewPct: 35,
      minClosingUnitsReview: 20,
    });

  const [activeTab, setActiveTab] = useState<NavKey>("overview");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    () => workbook.customers[0]?.customerId ?? null
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const bundle = useMemo(
    () => computeDashboardBundle(workbook, filters, inventoryThresholds),
    [workbook, filters, inventoryThresholds]
  );

  const handleCommitWorkbook = (next: ProfileIQWorkbook) => {
    const nextBounds = extractWorkbookBounds(next);
    setWorkbook(next);
    setFilters({
      dateFrom: nextBounds.minDate,
      dateTo: nextBounds.maxDate,
      city: "ALL",
      storeId: "ALL",
      gender: "ALL",
      ageGroup: "ALL",
      shoppingBehaviour: "ALL",
      category: "ALL",
      retentionStatus: "ALL",
    });
    setSelectedCustomerId(next.customers[0]?.customerId ?? null);
  };

  const handleRestoreReference = () => {
    handleCommitWorkbook(createReferenceWorkbook());
  };

  const handleRefreshTimestamp = () => {
    setWorkbook((prev) => ({
      ...prev,
      lastRefreshedAt: new Date().toISOString(),
    }));
  };

  const handleResetFilters = () => {
    const bounds = extractWorkbookBounds(workbook);
    setFilters({
      dateFrom: bounds.minDate,
      dateTo: bounds.maxDate,
      city: "ALL",
      storeId: "ALL",
      gender: "ALL",
      ageGroup: "ALL",
      shoppingBehaviour: "ALL",
      category: "ALL",
      retentionStatus: "ALL",
    });
  };

  const handleNavigate = (tab: string) => {
    setActiveTab(tab as NavKey);
    setMobileNavOpen(false);
  };

  const handleSelectCustomer360 = (customerId: string) => {
    setSelectedCustomerId(customerId);
    setActiveTab("customer360");
    setMobileNavOpen(false);
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];
  const showGlobalFilters =
    activeTab !== "import" && activeTab !== "customer360";

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1F1D20] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-[248px] shrink-0 bg-white border-r border-[#E6DFD5] flex-col justify-between sticky top-0 h-screen">
        <div>
          <div className="h-16 px-6 flex items-center border-b border-[#E6DFD5]">
            <button
              type="button"
              onClick={() => handleNavigate("overview")}
              className="text-xl font-bold tracking-tight text-[#1F1D20] whitespace-nowrap cursor-pointer"
            >
              ProfileIQ
            </button>
          </div>

          <nav aria-label="ProfileIQ Modules" className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? "bg-[#5E3A52] text-white"
                      : "text-[#5C555E] hover:bg-[#FAF7F2] hover:text-[#1F1D20]"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Quiet Provenance Summary */}
        <div className="p-4 border-t border-[#E6DFD5] text-[11px] text-[#6E6770] space-y-1">
          <div className="font-medium text-[#1F1D20]">
            {workbook.isReferenceSample
              ? "15-Sheet Reference Sample"
              : "Validated Workbook Active"}
          </div>
          <div className="font-mono tabular-nums">
            {formatNumber(workbook.customers.length)} Cust ·{" "}
            {formatNumber(workbook.visits.length)} Visits ·{" "}
            {formatNumber(workbook.salesLines.length)} Lines
          </div>
          <div className="text-[10px] text-[#857D87]">
            Refreshed{" "}
            {new Date(workbook.lastRefreshedAt).toLocaleTimeString("en-IN", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-white h-full border-r border-[#E6DFD5] flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="h-16 px-5 flex items-center justify-between border-b border-[#E6DFD5]">
                <span className="text-lg font-bold tracking-tight text-[#1F1D20]">
                  ProfileIQ
                </span>
                <button
                  type="button"
                  aria-label="Close navigation"
                  onClick={() => setMobileNavOpen(false)}
                  className="p-1.5 text-[#5C555E]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="p-3 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        active
                          ? "bg-[#5E3A52] text-white"
                          : "text-[#5C555E] hover:bg-[#FAF7F2]"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </div>
          <div
            className="flex-1 bg-black/30"
            onClick={() => setMobileNavOpen(false)}
          />
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-[#E6DFD5] px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#5C555E] hover:text-[#1F1D20]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#6E6770] whitespace-nowrap">
                <span>ProfileIQ</span>
                <span aria-hidden="true">/</span>
                <span className="font-semibold text-[#1F1D20] truncate">
                  {currentNav.label}
                </span>
              </div>
              <div className="text-[11px] text-[#857D87] truncate">
                {workbook.sourceLabel}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => handleNavigate("import")}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-[#E6DFD5] bg-[#FAF7F2] text-[#1F1D20] hover:bg-[#F3EEE6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[#5E3A52]" />
              <span>Upload Workbook</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigate("ai_insights")}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#5E3A52] text-white hover:bg-[#4B2D41] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#E8D5AE]" />
              <span>AI Insights</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-6">
          {showGlobalFilters ? (
            <GlobalFilterBar
              filters={filters}
              bounds={bundle.slice.bounds}
              onChange={setFilters}
              onReset={handleResetFilters}
            />
          ) : null}

          {activeTab === "overview" ? (
            <OverviewDashboardView
              workbook={workbook}
              bundle={bundle}
              onNavigate={handleNavigate}
            />
          ) : null}

          {activeTab === "customers" ? (
            <CustomerIntelligenceView
              bundle={bundle}
              onSelectCustomer={handleSelectCustomer360}
              onNavigate={handleNavigate}
            />
          ) : null}

          {activeTab === "segmentation" ? (
            <SegmentationRetentionView
              bundle={bundle}
              onSelectCustomer={handleSelectCustomer360}
              onNavigate={handleNavigate}
            />
          ) : null}

          {activeTab === "preferences" ? (
            <PreferencesSalesView bundle={bundle} />
          ) : null}

          {activeTab === "campaigns" ? (
            <CampaignsView
              workbook={workbook}
              bundle={bundle}
              onSelectCustomer={handleSelectCustomer360}
              onNavigate={handleNavigate}
            />
          ) : null}

          {activeTab === "customer360" ? (
            <Customer360View
              key={workbook.lastRefreshedAt}
              workbook={workbook}
              selectedCustomerId={selectedCustomerId}
              onSelectCustomer={setSelectedCustomerId}
              onNavigate={handleNavigate}
            />
          ) : null}

          {activeTab === "ai_insights" ? (
            <AIInsightsView
              key={workbook.lastRefreshedAt}
              workbook={workbook}
              bundle={bundle}
              filters={filters}
            />
          ) : null}

          {activeTab === "inventory" ? (
            <InventoryView
              bundle={bundle}
              thresholds={inventoryThresholds}
              onChangeThresholds={setInventoryThresholds}
              onNavigate={handleNavigate}
            />
          ) : null}

          {activeTab === "feedback" ? (
            <FeedbackView
              bundle={bundle}
              onSelectCustomer={handleSelectCustomer360}
              onNavigate={handleNavigate}
            />
          ) : null}

          {activeTab === "import" ? (
            <DataImportView
              workbook={workbook}
              onCommitWorkbook={handleCommitWorkbook}
              onRestoreReference={handleRestoreReference}
              onRefreshTimestamp={handleRefreshTimestamp}
            />
          ) : null}
        </main>
      </div>
    </div>
  );
}
