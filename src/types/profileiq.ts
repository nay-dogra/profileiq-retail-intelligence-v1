export type SheetName =
  | "Benchmark_From_Brief"
  | "City_Master"
  | "Locality_Master"
  | "Store_Master"
  | "Product_Master"
  | "Customer_Master"
  | "Sales_Lines"
  | "Visit_Log"
  | "NonPurchase_Reasons"
  | "Customer_Feedback"
  | "Inactive_Customer_Survey"
  | "Inventory_Snapshot"
  | "Campaign_Master"
  | "Campaign_Targets"
  | "Churn_Analysis";

export const ALL_PROFILEIQ_SHEETS: SheetName[] = [
  "Benchmark_From_Brief",
  "City_Master",
  "Locality_Master",
  "Store_Master",
  "Product_Master",
  "Customer_Master",
  "Sales_Lines",
  "Visit_Log",
  "NonPurchase_Reasons",
  "Customer_Feedback",
  "Inactive_Customer_Survey",
  "Inventory_Snapshot",
  "Campaign_Master",
  "Campaign_Targets",
  "Churn_Analysis",
];

export type ShoppingBehaviour =
  | "Regular and loyal"
  | "Discount-oriented"
  | "New customers"
  | "Festival and occasion-based"
  | "Infrequent shoppers";

export type RetentionStatus =
  | "Active"
  | "Monitor"
  | "At risk"
  | "Inactive"
  | "New / no linked purchase";

export type ProvenanceType =
  | "customer-linked"
  | "aggregate-retail"
  | "illustrative"
  | "supplied-benchmark"
  | "calculated"
  | "recorded"
  | "ai";

export interface BenchmarkRow {
  metric: string;
  previousMonthValue: number | null;
  currentMonthValue: number | null;
  previousMonthRaw: string;
  currentMonthRaw: string;
  unit: string;
  changePct: number | null;
  higherIsBetter: boolean;
  notes: string;
  /** Legacy compatibility field when older single-value benchmark sheets are loaded */
  benchmarkValue: string;
}

export interface CityRow {
  cityId: string;
  cityName: string;
  state: string;
  tier: string;
}

export interface LocalityRow {
  localityId: string;
  localityName: string;
  cityId: string;
  cityName: string;
}

export interface StoreRow {
  storeId: string;
  storeName: string;
  localityId: string;
  localityName: string;
  city: string;
  storeFormat: string;
}

export interface ProductRow {
  productId: string;
  sku: string;
  productName: string;
  category: string;
  subcategory: string;
  brand: string;
  occasion: string;
  size: string;
  mrpInr: number;
}

export interface CustomerMasterRow {
  customerId: string;
  age: number | null;
  ageGroup: string;
  gender: string;
  city: string;
  locality: string;
  shoppingBehaviour: ShoppingBehaviour;
  preferredCategory: string;
  preferredPriceBand: string;
  registrationDate: string;
}

/**
 * IMPORTANT: Sales_Lines intentionally has NO Customer_ID and NO transaction date.
 */
export interface SalesLineRow {
  salesLineId: string;
  productId: string;
  unitsSold: number;
  mrpInr: number;
  discountAmountInr: number;
  lineNetAmountInr: number;
  size: string;
}

export interface VisitLogRow {
  visitId: string;
  customerId: string | null;
  storeId: string;
  visitDate: string;
  purchaseMade: boolean;
}

export interface NonPurchaseReasonRow {
  reasonId: string;
  visitId: string;
  reason: string;
  notes: string;
}

export interface CustomerFeedbackRow {
  feedbackId: string;
  customerId: string | null;
  visitId: string | null;
  storeId: string;
  productQualityRating: number | null;
  staffBehaviourRating: number | null;
  billingExperienceRating: number | null;
  valueForMoneyRating: number | null;
  improvementArea: string;
  comments: string;
}

export interface InactiveSurveyRow {
  surveyId: string;
  customerId: string;
  reasonNotReturning: string;
  surveyDate: string;
  comments: string;
}

/**
 * IMPORTANT: Inventory_Snapshot is illustrative reference data.
 */
export interface InventorySnapshotRow {
  snapshotId: string;
  storeId: string;
  productId: string;
  size: string;
  openingUnits: number;
  unitsSold: number;
  closingUnits: number;
  snapshotDate: string;
}

export interface CampaignMasterRow {
  campaignId: string;
  campaignName: string;
  campaignType: string;
  channel: string;
  startDate: string;
  endDate: string;
  offerSummary: string;
}

export interface CampaignTargetRow {
  targetId: string;
  campaignId: string;
  customerId: string;
  assignedDate: string;
  messageSent: boolean;
  responseReceived: boolean;
  responseDate: string | null;
  purchaseAfterResponse: boolean;
}

export interface ChurnAnalysisRow {
  customerId: string;
  lastPurchaseDate: string | null;
  daysSinceLastPurchase: number | null;
  estimatedNormalPurchaseIntervalDays: number | null;
  retentionStatus: RetentionStatus;
}

export interface SheetValidationReport {
  sheetName: SheetName | string;
  recognized: boolean;
  rowCount: number;
  columnsFound: string[];
  missingRequiredColumns: string[];
  missingValuesCount: number;
  duplicatePrimaryKeys: number;
  invalidForeignKeys: Array<{
    relationship: string;
    invalidCount: number;
    sampleIds: string[];
  }>;
  status: "valid" | "warning" | "error";
}

export interface WorkbookValidationSummary {
  passed: boolean;
  sourceName: string;
  importedAt: string;
  recognizedSheets: SheetName[];
  unrecognizedSheets: string[];
  sheetReports: SheetValidationReport[];
  totalRows: number;
  totalMissingValues: number;
  totalDuplicateKeys: number;
  totalInvalidForeignIds: number;
  errors: string[];
}

export interface ProfileIQWorkbook {
  isReferenceSample: boolean;
  lastRefreshedAt: string;
  sourceLabel: string;
  benchmark: BenchmarkRow[];
  cities: CityRow[];
  localities: LocalityRow[];
  stores: StoreRow[];
  products: ProductRow[];
  customers: CustomerMasterRow[];
  salesLines: SalesLineRow[];
  visits: VisitLogRow[];
  nonPurchaseReasons: NonPurchaseReasonRow[];
  feedback: CustomerFeedbackRow[];
  inactiveSurveys: InactiveSurveyRow[];
  inventory: InventorySnapshotRow[];
  campaigns: CampaignMasterRow[];
  campaignTargets: CampaignTargetRow[];
  churnAnalysis: ChurnAnalysisRow[];
  validation: WorkbookValidationSummary;
}

export interface GlobalFilters {
  dateFrom: string;
  dateTo: string;
  city: string;
  storeId: string;
  gender: string;
  ageGroup: string;
  shoppingBehaviour: string;
  category: string;
  retentionStatus: string;
}

export interface Customer360Summary {
  customer: CustomerMasterRow;
  totalRecordedVisits: number;
  purchaseVisits: number;
  nonPurchaseVisits: number;
  visitConversionRatePct: number;
  firstRecordedVisit: string | null;
  mostRecentRecordedVisit: string | null;
  avgIntervalBetweenVisitsDays: number | null;
  lastPurchaseDate: string | null;
  daysSinceLastPurchase: number | null;
  estimatedNormalIntervalDays: number | null;
  retentionStatus: RetentionStatus;
  campaignAssignments: number;
  messagesSent: number;
  responsesReceived: number;
  purchasesAfterResponse: number;
  campaignsDetail: Array<{
    campaignId: string;
    campaignName: string;
    campaignType: string;
    channel: string;
    assignedDate: string;
    messageSent: boolean;
    responseReceived: boolean;
    purchaseAfterResponse: boolean;
  }>;
  linkedVisitsDetail: Array<{
    visitId: string;
    visitDate: string;
    storeName: string;
    city: string;
    purchaseMade: boolean;
    nonPurchaseReason: string | null;
  }>;
  linkedFeedback: CustomerFeedbackRow[];
  linkedInactiveSurveys: InactiveSurveyRow[];
}

export interface AIInsightItem {
  category: string;
  title: string;
  observation: string;
  supportingEvidence: string;
  businessInterpretation: string;
  suggestedAction: string;
  confidenceIndicator: string;
}

export interface AIInsightsResponse {
  storeManagerSummary: string;
  insights: AIInsightItem[];
  dataCaveats: string[];
  generatedAt: string;
  model: string;
}

export interface AICustomerBriefResponse {
  customerSummary: string;
  retentionAssessment: string;
  promotionalGuidance: string;
  suggestedStoreAction: string;
  dataScopeNote: string;
  generatedAt: string;
  model: string;
}
