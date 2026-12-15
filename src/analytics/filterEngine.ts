import {
  CampaignTargetRow,
  ChurnAnalysisRow,
  CustomerFeedbackRow,
  CustomerMasterRow,
  GlobalFilters,
  InactiveSurveyRow,
  InventorySnapshotRow,
  NonPurchaseReasonRow,
  ProfileIQWorkbook,
  SalesLineRow,
  VisitLogRow,
} from "../types/profileiq";

export interface FilterBounds {
  cities: string[];
  stores: Array<{ storeId: string; storeName: string; city: string }>;
  genders: string[];
  ageGroups: string[];
  shoppingBehaviours: string[];
  categories: string[];
  retentionStatuses: string[];
  minDate: string;
  maxDate: string;
}

export interface FilteredWorkbookSlice {
  customers: CustomerMasterRow[];
  visits: VisitLogRow[];
  churnAnalysis: ChurnAnalysisRow[];
  campaignTargets: CampaignTargetRow[];
  salesLines: SalesLineRow[];
  inventory: InventorySnapshotRow[];
  feedback: CustomerFeedbackRow[];
  nonPurchaseReasons: NonPurchaseReasonRow[];
  inactiveSurveys: InactiveSurveyRow[];
  bounds: FilterBounds;
}

export function extractWorkbookBounds(wb: ProfileIQWorkbook): FilterBounds {
  const cities = new Set<string>();
  const genders = new Set<string>();
  const ageGroups = new Set<string>();
  const behaviours = new Set<string>();
  const categories = new Set<string>();
  const retentions = new Set<string>();
  const dates: string[] = [];

  for (const c of wb.customers) {
    if (c.city) cities.add(c.city);
    if (c.gender) genders.add(c.gender);
    if (c.ageGroup) ageGroups.add(c.ageGroup);
    behaviours.add(c.shoppingBehaviour);
    if (c.preferredCategory) categories.add(c.preferredCategory);
  }
  for (const s of wb.stores) {
    if (s.city) cities.add(s.city);
  }
  for (const p of wb.products) {
    if (p.category) categories.add(p.category);
  }
  for (const ch of wb.churnAnalysis) {
    retentions.add(ch.retentionStatus);
  }
  for (const v of wb.visits) {
    if (v.visitDate && v.visitDate !== "Unknown") dates.push(v.visitDate);
  }
  for (const ct of wb.campaignTargets) {
    if (ct.assignedDate && ct.assignedDate !== "Unknown") dates.push(ct.assignedDate);
  }
  dates.sort();

  return {
    cities: Array.from(cities).sort(),
    stores: wb.stores.map((s) => ({
      storeId: s.storeId,
      storeName: s.storeName,
      city: s.city,
    })),
    genders: Array.from(genders).sort(),
    ageGroups: Array.from(ageGroups).sort(),
    shoppingBehaviours: Array.from(behaviours),
    categories: Array.from(categories).sort(),
    retentionStatuses: Array.from(retentions),
    minDate: dates[0] ?? "",
    maxDate: dates[dates.length - 1] ?? "",
  };
}

export function applyProfileIQFilters(
  wb: ProfileIQWorkbook,
  filters: GlobalFilters
): FilteredWorkbookSlice {
  const bounds = extractWorkbookBounds(wb);
  const storeCityMap = new Map(wb.stores.map((s) => [s.storeId, s.city]));
  const churnMap = new Map(wb.churnAnalysis.map((c) => [c.customerId, c]));
  const productCatMap = new Map(wb.products.map((p) => [p.productId, p.category]));

  // 1. Filter Customer_Master
  const customers = wb.customers.filter((c) => {
    if (filters.city !== "ALL" && c.city !== filters.city) return false;
    if (filters.gender !== "ALL" && c.gender !== filters.gender) return false;
    if (filters.ageGroup !== "ALL" && c.ageGroup !== filters.ageGroup) return false;
    if (
      filters.shoppingBehaviour !== "ALL" &&
      c.shoppingBehaviour !== filters.shoppingBehaviour
    ) {
      return false;
    }
    if (filters.category !== "ALL" && c.preferredCategory !== filters.category) {
      return false;
    }
    if (filters.retentionStatus !== "ALL") {
      const ch = churnMap.get(c.customerId);
      const st = ch?.retentionStatus ?? "New / no linked purchase";
      if (st !== filters.retentionStatus) return false;
    }
    return true;
  });

  const hasCustomerDemogOrBehaviourFilter =
    filters.gender !== "ALL" ||
    filters.ageGroup !== "ALL" ||
    filters.shoppingBehaviour !== "ALL" ||
    filters.category !== "ALL" ||
    filters.retentionStatus !== "ALL";

  const hasAnyCustomerFilter =
    filters.city !== "ALL" || hasCustomerDemogOrBehaviourFilter;

  const filteredCustomerIds = new Set(customers.map((c) => c.customerId));

  // 2. Filter Visit_Log:
  //    - Date, Store, and City apply to all store visits (including unlinked walk-ins at stores in the selected City)
  //    - Customer demographics/behaviour/preference/retention filters apply strictly to customer-linked visits
  const visits = wb.visits.filter((v) => {
    if (filters.dateFrom && v.visitDate !== "Unknown" && v.visitDate < filters.dateFrom) {
      return false;
    }
    if (filters.dateTo && v.visitDate !== "Unknown" && v.visitDate > filters.dateTo) {
      return false;
    }
    if (filters.storeId !== "ALL" && v.storeId !== filters.storeId) return false;
    if (filters.city !== "ALL") {
      const sCity = storeCityMap.get(v.storeId);
      if (sCity !== filters.city) return false;
    }
    if (hasCustomerDemogOrBehaviourFilter) {
      if (!v.customerId || !filteredCustomerIds.has(v.customerId)) return false;
    }
    return true;
  });

  const visitIdSet = new Set(visits.map((v) => v.visitId));
  const allVisitIdSet = new Set(wb.visits.map((v) => v.visitId));

  // 3. Churn_Analysis filtered to matching customers
  const churnAnalysis = wb.churnAnalysis.filter((ch) =>
    filteredCustomerIds.has(ch.customerId)
  );

  // 4. Campaign_Targets filtered by date + customer attributes (including city)
  const campaignTargets = wb.campaignTargets.filter((ct) => {
    if (
      filters.dateFrom &&
      ct.assignedDate !== "Unknown" &&
      ct.assignedDate < filters.dateFrom
    ) {
      return false;
    }
    if (
      filters.dateTo &&
      ct.assignedDate !== "Unknown" &&
      ct.assignedDate > filters.dateTo
    ) {
      return false;
    }
    if (hasAnyCustomerFilter && !filteredCustomerIds.has(ct.customerId)) {
      return false;
    }
    return true;
  });

  // 5. Sales_Lines: strictly aggregate (no Customer_ID, no date). Filter ONLY by Product Category!
  const salesLines = wb.salesLines.filter((sl) => {
    if (filters.category !== "ALL") {
      const pCat = productCatMap.get(sl.productId);
      if (pCat !== filters.category) return false;
    }
    return true;
  });

  // 6. Inventory_Snapshot: filter by store, city, category
  const inventory = wb.inventory.filter((inv) => {
    if (filters.storeId !== "ALL" && inv.storeId !== filters.storeId) return false;
    if (filters.city !== "ALL" && storeCityMap.get(inv.storeId) !== filters.city) {
      return false;
    }
    if (filters.category !== "ALL" && productCatMap.get(inv.productId) !== filters.category) {
      return false;
    }
    return true;
  });

  // 7. Feedback, NonPurchase_Reasons, Inactive_Customer_Survey
  const feedback = wb.feedback.filter((fb) => {
    if (filters.storeId !== "ALL" && fb.storeId !== filters.storeId) return false;
    if (filters.city !== "ALL" && storeCityMap.get(fb.storeId) !== filters.city) {
      return false;
    }
    if (fb.visitId && allVisitIdSet.has(fb.visitId) && !visitIdSet.has(fb.visitId)) {
      return false;
    }
    if (hasCustomerDemogOrBehaviourFilter) {
      if (!fb.customerId || !filteredCustomerIds.has(fb.customerId)) return false;
    }
    return true;
  });

  const nonPurchaseReasons = wb.nonPurchaseReasons.filter((r) =>
    visitIdSet.has(r.visitId)
  );

  const inactiveSurveys = wb.inactiveSurveys.filter((s) => {
    if (!filteredCustomerIds.has(s.customerId)) return false;
    if (filters.dateFrom && s.surveyDate !== "Unknown" && s.surveyDate < filters.dateFrom) {
      return false;
    }
    if (filters.dateTo && s.surveyDate !== "Unknown" && s.surveyDate > filters.dateTo) {
      return false;
    }
    return true;
  });

  return {
    customers,
    visits,
    churnAnalysis,
    campaignTargets,
    salesLines,
    inventory,
    feedback,
    nonPurchaseReasons,
    inactiveSurveys,
    bounds,
  };
}
