import { GlobalFilters, ProfileIQWorkbook } from "../types/profileiq";
import {
  BenchmarkComparisonSummary,
  computeBenchmarkComparisons,
} from "./benchmarkMetrics";
import { CampaignMetricsResult, computeCampaignMetrics } from "./campaignMetrics";
import {
  computeCustomerAndRetentionMetrics,
  CustomerIntelligenceAnalytics,
} from "./customerMetrics";
import { applyProfileIQFilters, FilteredWorkbookSlice } from "./filterEngine";
import {
  computeProfileIQFeedbackMetrics,
  ProfileIQFeedbackAnalytics,
} from "./feedbackMetrics";
import {
  computeProfileIQInventoryMetrics,
  InventorySnapshotAnalytics,
  InventoryThresholdConfig,
} from "./inventoryMetrics";
import {
  computeSalesAndPreferenceMetrics,
  SalesAndPreferencesAnalytics,
} from "./salesPreferenceMetrics";

export interface DashboardAnalyticsBundle {
  slice: FilteredWorkbookSlice;
  overview: {
    registeredCustomers: number;
    totalRecordedVisits: number;
    customerLinkedVisits: number;
    walkInVisits: number;
    totalPurchaseVisits: number;
    nonPurchaseVisits: number;
    visitConversionRatePct: number;
    monthlyVisitTrend: Array<{
      month: string;
      totalVisits: number;
      purchaseVisits: number;
      nonPurchaseVisits: number;
    }>;
    storePerformance: Array<{
      storeId: string;
      storeName: string;
      city: string;
      totalVisits: number;
      customerLinkedVisits: number;
      purchaseVisits: number;
      conversionPct: number;
    }>;
  };
  customerAnalytics: CustomerIntelligenceAnalytics;
  salesAndPreferences: SalesAndPreferencesAnalytics;
  campaigns: CampaignMetricsResult;
  inventory: InventorySnapshotAnalytics;
  feedback: ProfileIQFeedbackAnalytics;
  benchmarks: BenchmarkComparisonSummary;
}

export function computeDashboardBundle(
  wb: ProfileIQWorkbook,
  filters: GlobalFilters,
  inventoryThresholds: InventoryThresholdConfig
): DashboardAnalyticsBundle {
  const slice = applyProfileIQFilters(wb, filters);
  const storeMap = new Map(wb.stores.map((s) => [s.storeId, s]));
  const registeredCustSet = new Set(wb.customers.map((c) => c.customerId));

  let customerLinkedVisits = 0;
  let totalPurchaseVisits = 0;

  const monthMap = new Map<
    string,
    { total: number; purchase: number; nonPurchase: number }
  >();
  const storeAgg = new Map<
    string,
    { total: number; linked: number; purchase: number }
  >();

  for (const v of slice.visits) {
    if (v.customerId && registeredCustSet.has(v.customerId)) {
      customerLinkedVisits += 1;
    }
    if (v.purchaseMade) totalPurchaseVisits += 1;

    if (v.visitDate && v.visitDate !== "Unknown") {
      const month = v.visitDate.slice(0, 7);
      const m = monthMap.get(month) ?? { total: 0, purchase: 0, nonPurchase: 0 };
      m.total += 1;
      if (v.purchaseMade) m.purchase += 1;
      else m.nonPurchase += 1;
      monthMap.set(month, m);
    }

    const st = storeAgg.get(v.storeId) ?? { total: 0, linked: 0, purchase: 0 };
    st.total += 1;
    if (v.customerId && registeredCustSet.has(v.customerId)) st.linked += 1;
    if (v.purchaseMade) st.purchase += 1;
    storeAgg.set(v.storeId, st);
  }

  const totalRecordedVisits = slice.visits.length;
  const nonPurchaseVisits = totalRecordedVisits - totalPurchaseVisits;

  const monthlyVisitTrend = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, d]) => ({
      month,
      totalVisits: d.total,
      purchaseVisits: d.purchase,
      nonPurchaseVisits: d.nonPurchase,
    }));

  const storePerformance = Array.from(storeAgg.entries())
    .map(([storeId, d]) => {
      const info = storeMap.get(storeId);
      return {
        storeId,
        storeName: info?.storeName ?? storeId,
        city: info?.city ?? "—",
        totalVisits: d.total,
        customerLinkedVisits: d.linked,
        purchaseVisits: d.purchase,
        conversionPct: d.total > 0 ? (d.purchase / d.total) * 100 : 0,
      };
    })
    .sort((a, b) => b.totalVisits - a.totalVisits);

  return {
    slice,
    overview: {
      registeredCustomers: slice.customers.length,
      totalRecordedVisits,
      customerLinkedVisits,
      walkInVisits: totalRecordedVisits - customerLinkedVisits,
      totalPurchaseVisits,
      nonPurchaseVisits,
      visitConversionRatePct:
        totalRecordedVisits > 0
          ? (totalPurchaseVisits / totalRecordedVisits) * 100
          : 0,
      monthlyVisitTrend,
      storePerformance,
    },
    customerAnalytics: computeCustomerAndRetentionMetrics(slice),
    salesAndPreferences: computeSalesAndPreferenceMetrics(slice, wb.products),
    campaigns: computeCampaignMetrics({
      targets: slice.campaignTargets,
      campaigns: wb.campaigns,
      customers: wb.customers,
      churnAnalysis: wb.churnAnalysis,
    }),
    inventory: computeProfileIQInventoryMetrics({
      inventory: slice.inventory,
      products: wb.products,
      stores: wb.stores,
      thresholds: inventoryThresholds,
    }),
    feedback: computeProfileIQFeedbackMetrics({
      feedback: slice.feedback,
      nonPurchaseReasons: slice.nonPurchaseReasons,
      inactiveSurveys: slice.inactiveSurveys,
      visits: slice.visits,
      stores: wb.stores,
    }),
    benchmarks: computeBenchmarkComparisons(wb.benchmark),
  };
}

export function buildAIMetricsDigest(
  wb: ProfileIQWorkbook,
  bundle: DashboardAnalyticsBundle,
  filters: GlobalFilters
) {
  return {
    dataScope: {
      isReferenceSample: wb.isReferenceSample,
      activeFilters: filters,
      suppliedBriefBenchmarksNote:
        "Benchmark_From_Brief contains supplied previous-month vs current-month brief figures independent of customer transaction records and date filters.",
      suppliedBriefBenchmarks: bundle.benchmarks.cards.map((c) => ({
        metric: c.metric,
        previousMonth: c.previousFormatted,
        currentMonth: c.currentFormatted,
        pctChange: c.pctChangeFormatted,
        status: c.status,
      })),
    },
    customerIntelligence: {
      registeredCustomers: bundle.overview.registeredCustomers,
      segmentDistribution: bundle.customerAnalytics.segmentDistribution,
      retentionDistribution: bundle.customerAnalytics.retentionDistribution,
      repeatCustomerIndicators: bundle.customerAnalytics.repeatCustomerIndicators,
      cityDistribution: bundle.customerAnalytics.cityDistribution,
    },
    visitConversion: {
      totalRecordedVisits: bundle.overview.totalRecordedVisits,
      customerLinkedVisits: bundle.overview.customerLinkedVisits,
      purchaseVisits: bundle.overview.totalPurchaseVisits,
      visitConversionRatePct: Number(
        bundle.overview.visitConversionRatePct.toFixed(1)
      ),
      storePerformance: bundle.overview.storePerformance.slice(0, 6),
    },
    preferencesVsAggregateSales: {
      note: "Sales_Lines has no Customer_ID or transaction date; aggregate product sales cannot be attributed to individual customers.",
      preferredCategories: bundle.salesAndPreferences.preferredCategories,
      preferredPriceBands: bundle.salesAndPreferences.preferredPriceBands,
      aggregateUnitsSold: bundle.salesAndPreferences.totalUnitsSold,
      aggregateNetSalesInr: Math.round(bundle.salesAndPreferences.netSalesInr),
      categorySales: bundle.salesAndPreferences.categorySales,
      preferenceVsSalesComparison:
        bundle.salesAndPreferences.preferenceVsSalesComparison,
    },
    campaigns: {
      note: "Response rates use Message_Sent = Yes as denominator. Purchase_After_Response does not prove causal attribution.",
      messagesSent: bundle.campaigns.messagesSent,
      responsesReceived: bundle.campaigns.responsesReceived,
      purchasesAfterResponse: bundle.campaigns.purchasesAfterResponse,
      responseRatePct: Number(bundle.campaigns.responseRatePct.toFixed(1)),
      purchaseAfterResponseRatePct: Number(
        bundle.campaigns.purchaseAfterResponseRatePct.toFixed(1)
      ),
      purchaseRateAmongRespondersPct: Number(
        bundle.campaigns.purchaseRateAmongRespondersPct.toFixed(1)
      ),
      byChannel: bundle.campaigns.byChannel,
      byBehaviour: bundle.campaigns.byBehaviour,
    },
    illustrativeInventory: {
      note: "Inventory_Snapshot is illustrative reference data.",
      totalOpeningUnits: bundle.inventory.totalOpeningUnits,
      totalClosingUnits: bundle.inventory.totalClosingUnits,
      overallSellThroughPct: Number(
        bundle.inventory.overallSellThroughPct.toFixed(1)
      ),
      flaggedForReviewCount: bundle.inventory.flaggedForReviewCount,
      byCategory: bundle.inventory.byCategory,
    },
    feedbackAndWalkouts: {
      avgRatings: bundle.feedback.avgRatings,
      topImprovementAreas: bundle.feedback.improvementAreas.slice(0, 4),
      topNonPurchaseReasons: bundle.feedback.nonPurchaseReasons.slice(0, 4),
      topInactiveReasons: bundle.feedback.inactiveReasons.slice(0, 4),
    },
  };
}
