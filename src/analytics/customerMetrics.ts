import {
  Customer360Summary,
  CustomerMasterRow,
  ProfileIQWorkbook,
  RetentionStatus,
  ShoppingBehaviour,
} from "../types/profileiq";
import { FilteredWorkbookSlice } from "./filterEngine";
import { daysBetween } from "./formatters";

export const ALL_SHOPPING_BEHAVIOURS: ShoppingBehaviour[] = [
  "Regular and loyal",
  "Discount-oriented",
  "New customers",
  "Festival and occasion-based",
  "Infrequent shoppers",
];

export const ALL_RETENTION_STATUSES: RetentionStatus[] = [
  "Active",
  "Monitor",
  "At risk",
  "Inactive",
  "New / no linked purchase",
];

export interface CustomerIntelligenceAnalytics {
  totalCustomers: number;
  segmentDistribution: Array<{
    segment: ShoppingBehaviour;
    count: number;
    sharePct: number;
  }>;
  retentionDistribution: Array<{
    status: RetentionStatus;
    count: number;
    sharePct: number;
  }>;
  cityDistribution: Array<{
    city: string;
    customers: number;
    sharePct: number;
  }>;
  ageGroupPatterns: Array<{
    ageGroup: string;
    customers: number;
    topBehaviour: string;
    topCategory: string;
  }>;
  genderDistribution: Array<{
    gender: string;
    customers: number;
    sharePct: number;
  }>;
  visitFrequencyBuckets: Array<{
    bucket: string;
    customers: number;
    purchaseVisits: number;
    nonPurchaseVisits: number;
  }>;
  daysSinceLastPurchaseBuckets: Array<{
    bucket: string;
    customers: number;
  }>;
  citySegmentComparison: Array<{
    city: string;
    regular: number;
    discount: number;
    newCust: number;
    festival: number;
    infrequent: number;
  }>;
  customerRows: Array<{
    customer: CustomerMasterRow;
    totalVisits: number;
    purchaseVisits: number;
    nonPurchaseVisits: number;
    visitConversionPct: number;
    firstVisit: string | null;
    mostRecentVisit: string | null;
    avgIntervalDays: number | null;
    lastPurchaseDate: string | null;
    daysSinceLastPurchase: number | null;
    estimatedNormalIntervalDays: number | null;
    retentionStatus: RetentionStatus;
  }>;
  repeatCustomerIndicators: {
    customersWith2PlusVisits: number;
    customersWith2PlusPurchaseVisits: number;
    repeatVisitSharePct: number;
    repeatPurchaseVisitSharePct: number;
  };
}

export function computeCustomerAndRetentionMetrics(
  slice: FilteredWorkbookSlice
): CustomerIntelligenceAnalytics {
  const { customers, visits, churnAnalysis } = slice;
  const totalCustomers = customers.length;

  const churnMap = new Map(churnAnalysis.map((c) => [c.customerId, c]));
  const visitsByCust = new Map<string, typeof visits>();

  for (const v of visits) {
    if (!v.customerId) continue;
    const arr = visitsByCust.get(v.customerId) ?? [];
    arr.push(v);
    visitsByCust.set(v.customerId, arr);
  }

  const segCounts = new Map<ShoppingBehaviour, number>();
  ALL_SHOPPING_BEHAVIOURS.forEach((b) => segCounts.set(b, 0));

  const retCounts = new Map<RetentionStatus, number>();
  ALL_RETENTION_STATUSES.forEach((r) => retCounts.set(r, 0));

  const cityCounts = new Map<string, number>();
  const genderCounts = new Map<string, number>();
  const ageMap = new Map<
    string,
    { count: number; behaviours: Map<string, number>; categories: Map<string, number> }
  >();

  const citySegMap = new Map<
    string,
    { regular: number; discount: number; newCust: number; festival: number; infrequent: number }
  >();

  const freqBuckets = {
    "0 Visits": { customers: 0, purchaseVisits: 0, nonPurchaseVisits: 0 },
    "1 Visit": { customers: 0, purchaseVisits: 0, nonPurchaseVisits: 0 },
    "2 Visits": { customers: 0, purchaseVisits: 0, nonPurchaseVisits: 0 },
    "3+ Visits": { customers: 0, purchaseVisits: 0, nonPurchaseVisits: 0 },
  };

  const recencyBuckets = {
    "0–30 Days": 0,
    "31–60 Days": 0,
    "61–90 Days": 0,
    "91+ Days": 0,
    "No Linked Purchase": 0,
  };

  let customersWith2PlusVisits = 0;
  let customersWith2PlusPurchaseVisits = 0;

  const customerRows = customers.map((customer) => {
    segCounts.set(
      customer.shoppingBehaviour,
      (segCounts.get(customer.shoppingBehaviour) ?? 0) + 1
    );
    cityCounts.set(customer.city, (cityCounts.get(customer.city) ?? 0) + 1);
    genderCounts.set(customer.gender, (genderCounts.get(customer.gender) ?? 0) + 1);

    const ag = ageMap.get(customer.ageGroup) ?? {
      count: 0,
      behaviours: new Map(),
      categories: new Map(),
    };
    ag.count += 1;
    ag.behaviours.set(
      customer.shoppingBehaviour,
      (ag.behaviours.get(customer.shoppingBehaviour) ?? 0) + 1
    );
    ag.categories.set(
      customer.preferredCategory,
      (ag.categories.get(customer.preferredCategory) ?? 0) + 1
    );
    ageMap.set(customer.ageGroup, ag);

    const cs = citySegMap.get(customer.city) ?? {
      regular: 0,
      discount: 0,
      newCust: 0,
      festival: 0,
      infrequent: 0,
    };
    if (customer.shoppingBehaviour === "Regular and loyal") cs.regular += 1;
    else if (customer.shoppingBehaviour === "Discount-oriented") cs.discount += 1;
    else if (customer.shoppingBehaviour === "New customers") cs.newCust += 1;
    else if (customer.shoppingBehaviour === "Festival and occasion-based") cs.festival += 1;
    else cs.infrequent += 1;
    citySegMap.set(customer.city, cs);

    const cVisits = (visitsByCust.get(customer.customerId) ?? [])
      .slice()
      .sort((a, b) => a.visitDate.localeCompare(b.visitDate));

    const totalVisits = cVisits.length;
    const purchaseVisits = cVisits.filter((v) => v.purchaseMade).length;
    const nonPurchaseVisits = totalVisits - purchaseVisits;
    const visitConversionPct =
      totalVisits > 0 ? (purchaseVisits / totalVisits) * 100 : 0;

    if (totalVisits >= 2) customersWith2PlusVisits += 1;
    if (purchaseVisits >= 2) customersWith2PlusPurchaseVisits += 1;

    const validVisitDates = cVisits
      .map((v) => v.visitDate)
      .filter((d) => d !== "Unknown");

    const firstVisit = validVisitDates[0] ?? null;
    const mostRecentVisit = validVisitDates[validVisitDates.length - 1] ?? null;

    let avgIntervalDays: number | null = null;
    if (validVisitDates.length >= 2) {
      let gapSum = 0;
      for (let i = 1; i < validVisitDates.length; i += 1) {
        gapSum += daysBetween(validVisitDates[i - 1], validVisitDates[i]);
      }
      avgIntervalDays = Math.round(gapSum / (validVisitDates.length - 1));
    }

    const bucketKey: keyof typeof freqBuckets =
      totalVisits === 0
        ? "0 Visits"
        : totalVisits === 1
        ? "1 Visit"
        : totalVisits === 2
        ? "2 Visits"
        : "3+ Visits";
    freqBuckets[bucketKey].customers += 1;
    freqBuckets[bucketKey].purchaseVisits += purchaseVisits;
    freqBuckets[bucketKey].nonPurchaseVisits += nonPurchaseVisits;

    const churn = churnMap.get(customer.customerId);
    const retentionStatus: RetentionStatus =
      churn?.retentionStatus ?? "New / no linked purchase";
    retCounts.set(retentionStatus, (retCounts.get(retentionStatus) ?? 0) + 1);

    const dslp = churn?.daysSinceLastPurchase ?? null;
    if (dslp === null) recencyBuckets["No Linked Purchase"] += 1;
    else if (dslp <= 30) recencyBuckets["0–30 Days"] += 1;
    else if (dslp <= 60) recencyBuckets["31–60 Days"] += 1;
    else if (dslp <= 90) recencyBuckets["61–90 Days"] += 1;
    else recencyBuckets["91+ Days"] += 1;

    return {
      customer,
      totalVisits,
      purchaseVisits,
      nonPurchaseVisits,
      visitConversionPct,
      firstVisit,
      mostRecentVisit,
      avgIntervalDays,
      lastPurchaseDate: churn?.lastPurchaseDate ?? null,
      daysSinceLastPurchase: dslp,
      estimatedNormalIntervalDays: churn?.estimatedNormalPurchaseIntervalDays ?? null,
      retentionStatus,
    };
  });

  const segmentDistribution = ALL_SHOPPING_BEHAVIOURS.map((segment) => {
    const count = segCounts.get(segment) ?? 0;
    return {
      segment,
      count,
      sharePct: totalCustomers > 0 ? (count / totalCustomers) * 100 : 0,
    };
  });

  const retentionDistribution = ALL_RETENTION_STATUSES.map((status) => {
    const count = retCounts.get(status) ?? 0;
    return {
      status,
      count,
      sharePct: totalCustomers > 0 ? (count / totalCustomers) * 100 : 0,
    };
  });

  const cityDistribution = Array.from(cityCounts.entries())
    .map(([city, count]) => ({
      city,
      customers: count,
      sharePct: totalCustomers > 0 ? (count / totalCustomers) * 100 : 0,
    }))
    .sort((a, b) => b.customers - a.customers);

  const ageGroupPatterns = Array.from(ageMap.entries())
    .map(([ageGroup, d]) => ({
      ageGroup,
      customers: d.count,
      topBehaviour:
        Array.from(d.behaviours.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—",
      topCategory:
        Array.from(d.categories.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—",
    }))
    .sort((a, b) => a.ageGroup.localeCompare(b.ageGroup));

  const genderDistribution = Array.from(genderCounts.entries())
    .map(([gender, count]) => ({
      gender,
      customers: count,
      sharePct: totalCustomers > 0 ? (count / totalCustomers) * 100 : 0,
    }))
    .sort((a, b) => b.customers - a.customers);

  const visitFrequencyBuckets = Object.entries(freqBuckets).map(([bucket, d]) => ({
    bucket,
    ...d,
  }));

  const daysSinceLastPurchaseBuckets = Object.entries(recencyBuckets).map(
    ([bucket, customersCount]) => ({
      bucket,
      customers: customersCount,
    })
  );

  const citySegmentComparison = Array.from(citySegMap.entries())
    .map(([city, d]) => ({ city, ...d }))
    .sort(
      (a, b) =>
        b.regular + b.discount + b.newCust + b.festival + b.infrequent -
        (a.regular + a.discount + a.newCust + a.festival + a.infrequent)
    );

  return {
    totalCustomers,
    segmentDistribution,
    retentionDistribution,
    cityDistribution,
    ageGroupPatterns,
    genderDistribution,
    visitFrequencyBuckets,
    daysSinceLastPurchaseBuckets,
    citySegmentComparison,
    customerRows,
    repeatCustomerIndicators: {
      customersWith2PlusVisits,
      customersWith2PlusPurchaseVisits,
      repeatVisitSharePct:
        totalCustomers > 0 ? (customersWith2PlusVisits / totalCustomers) * 100 : 0,
      repeatPurchaseVisitSharePct:
        totalCustomers > 0
          ? (customersWith2PlusPurchaseVisits / totalCustomers) * 100
          : 0,
    },
  };
}

export function buildCustomer360(
  wb: ProfileIQWorkbook,
  customerId: string
): Customer360Summary | null {
  const customer = wb.customers.find((c) => c.customerId === customerId);
  if (!customer) return null;

  const storeMap = new Map(wb.stores.map((s) => [s.storeId, s]));
  const reasonByVisit = new Map(
    wb.nonPurchaseReasons.map((r) => [r.visitId, r.reason])
  );
  const campaignMap = new Map(wb.campaigns.map((c) => [c.campaignId, c]));

  const cVisits = wb.visits
    .filter((v) => v.customerId === customerId)
    .slice()
    .sort((a, b) => a.visitDate.localeCompare(b.visitDate));

  const totalRecordedVisits = cVisits.length;
  const purchaseVisits = cVisits.filter((v) => v.purchaseMade).length;
  const nonPurchaseVisits = totalRecordedVisits - purchaseVisits;
  const visitConversionRatePct =
    totalRecordedVisits > 0 ? (purchaseVisits / totalRecordedVisits) * 100 : 0;

  const validDates = cVisits
    .map((v) => v.visitDate)
    .filter((d) => d !== "Unknown");

  let avgIntervalBetweenVisitsDays: number | null = null;
  if (validDates.length >= 2) {
    let sum = 0;
    for (let i = 1; i < validDates.length; i += 1) {
      sum += daysBetween(validDates[i - 1], validDates[i]);
    }
    avgIntervalBetweenVisitsDays = Math.round(sum / (validDates.length - 1));
  }

  const churn = wb.churnAnalysis.find((c) => c.customerId === customerId);

  const targets = wb.campaignTargets.filter((t) => t.customerId === customerId);
  const messagesSent = targets.filter((t) => t.messageSent).length;
  const responsesReceived = targets.filter(
    (t) => t.messageSent && t.responseReceived
  ).length;
  const purchasesAfterResponse = targets.filter(
    (t) => t.messageSent && t.responseReceived && t.purchaseAfterResponse
  ).length;

  return {
    customer,
    totalRecordedVisits,
    purchaseVisits,
    nonPurchaseVisits,
    visitConversionRatePct,
    firstRecordedVisit: validDates[0] ?? null,
    mostRecentRecordedVisit: validDates[validDates.length - 1] ?? null,
    avgIntervalBetweenVisitsDays,
    lastPurchaseDate: churn?.lastPurchaseDate ?? null,
    daysSinceLastPurchase: churn?.daysSinceLastPurchase ?? null,
    estimatedNormalIntervalDays:
      churn?.estimatedNormalPurchaseIntervalDays ?? null,
    retentionStatus: churn?.retentionStatus ?? "New / no linked purchase",
    campaignAssignments: targets.length,
    messagesSent,
    responsesReceived,
    purchasesAfterResponse,
    campaignsDetail: targets.map((t) => {
      const cmp = campaignMap.get(t.campaignId);
      return {
        campaignId: t.campaignId,
        campaignName: cmp?.campaignName ?? t.campaignId,
        campaignType: cmp?.campaignType ?? "—",
        channel: cmp?.channel ?? "—",
        assignedDate: t.assignedDate,
        messageSent: t.messageSent,
        responseReceived: t.responseReceived,
        purchaseAfterResponse: t.purchaseAfterResponse,
      };
    }),
    linkedVisitsDetail: cVisits.map((v) => {
      const st = storeMap.get(v.storeId);
      return {
        visitId: v.visitId,
        visitDate: v.visitDate,
        storeName: st?.storeName ?? v.storeId,
        city: st?.city ?? "—",
        purchaseMade: v.purchaseMade,
        nonPurchaseReason: v.purchaseMade
          ? null
          : reasonByVisit.get(v.visitId) ?? "Unspecified",
      };
    }),
    linkedFeedback: wb.feedback.filter((f) => f.customerId === customerId),
    linkedInactiveSurveys: wb.inactiveSurveys.filter(
      (s) => s.customerId === customerId
    ),
  };
}
