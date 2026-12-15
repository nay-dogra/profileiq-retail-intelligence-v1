import {
  CustomerFeedbackRow,
  InactiveSurveyRow,
  NonPurchaseReasonRow,
  StoreRow,
  VisitLogRow,
} from "../types/profileiq";

export interface ProfileIQFeedbackAnalytics {
  totalFeedbackResponses: number;
  avgRatings: {
    productQuality: number;
    staffBehaviour: number;
    billingExperience: number;
    valueForMoney: number;
  };
  ratingsChartData: Array<{ dimension: string; avgRating: number }>;
  improvementAreas: Array<{ area: string; count: number; sharePct: number }>;
  nonPurchaseReasons: Array<{ reason: string; count: number; sharePct: number }>;
  inactiveReasons: Array<{ reason: string; count: number; sharePct: number }>;
  cityFeedbackPatterns: Array<{
    city: string;
    feedbackCount: number;
    avgOverallRating: number;
    topImprovementArea: string;
    nonPurchaseCount: number;
  }>;
  feedbackRows: Array<
    CustomerFeedbackRow & { storeName: string; city: string }
  >;
  nonPurchaseDetailRows: Array<{
    reasonId: string;
    visitId: string;
    visitDate: string;
    customerId: string | null;
    storeName: string;
    city: string;
    reason: string;
    notes: string;
  }>;
  inactiveDetailRows: InactiveSurveyRow[];
}

export function computeProfileIQFeedbackMetrics(params: {
  feedback: CustomerFeedbackRow[];
  nonPurchaseReasons: NonPurchaseReasonRow[];
  inactiveSurveys: InactiveSurveyRow[];
  visits: VisitLogRow[];
  stores: StoreRow[];
}): ProfileIQFeedbackAnalytics {
  const { feedback, nonPurchaseReasons, inactiveSurveys, visits, stores } = params;
  const storeMap = new Map(stores.map((s) => [s.storeId, s]));
  const visitMap = new Map(visits.map((v) => [v.visitId, v]));

  let pqSum = 0, pqN = 0;
  let sbSum = 0, sbN = 0;
  let beSum = 0, beN = 0;
  let vmSum = 0, vmN = 0;

  const impMap = new Map<string, number>();
  const cityFbMap = new Map<
    string,
    { count: number; ratingSum: number; ratingCount: number; areas: Map<string, number>; npCount: number }
  >();

  const feedbackRows = feedback.map((f) => {
    const st = storeMap.get(f.storeId);
    const city = st?.city ?? "Unspecified";
    const storeName = st?.storeName ?? f.storeId;

    if (f.productQualityRating !== null) { pqSum += f.productQualityRating; pqN += 1; }
    if (f.staffBehaviourRating !== null) { sbSum += f.staffBehaviourRating; sbN += 1; }
    if (f.billingExperienceRating !== null) { beSum += f.billingExperienceRating; beN += 1; }
    if (f.valueForMoneyRating !== null) { vmSum += f.valueForMoneyRating; vmN += 1; }

    if (f.improvementArea && f.improvementArea !== "None") {
      impMap.set(f.improvementArea, (impMap.get(f.improvementArea) ?? 0) + 1);
    }

    const cf = cityFbMap.get(city) ?? {
      count: 0,
      ratingSum: 0,
      ratingCount: 0,
      areas: new Map(),
      npCount: 0,
    };
    cf.count += 1;
    const vals = [
      f.productQualityRating,
      f.staffBehaviourRating,
      f.billingExperienceRating,
      f.valueForMoneyRating,
    ].filter((x): x is number => x !== null);
    if (vals.length > 0) {
      cf.ratingSum += vals.reduce((a, b) => a + b, 0) / vals.length;
      cf.ratingCount += 1;
    }
    if (f.improvementArea && f.improvementArea !== "None") {
      cf.areas.set(f.improvementArea, (cf.areas.get(f.improvementArea) ?? 0) + 1);
    }
    cityFbMap.set(city, cf);

    return { ...f, storeName, city };
  });

  const avgRatings = {
    productQuality: pqN > 0 ? pqSum / pqN : 0,
    staffBehaviour: sbN > 0 ? sbSum / sbN : 0,
    billingExperience: beN > 0 ? beSum / beN : 0,
    valueForMoney: vmN > 0 ? vmSum / vmN : 0,
  };

  const ratingsChartData = [
    { dimension: "Product Quality", avgRating: Number(avgRatings.productQuality.toFixed(2)) },
    { dimension: "Staff Behaviour", avgRating: Number(avgRatings.staffBehaviour.toFixed(2)) },
    { dimension: "Billing Experience", avgRating: Number(avgRatings.billingExperience.toFixed(2)) },
    { dimension: "Value for Money", avgRating: Number(avgRatings.valueForMoney.toFixed(2)) },
  ];

  const totalImp = Array.from(impMap.values()).reduce((s, v) => s + v, 0);
  const improvementAreas = Array.from(impMap.entries())
    .map(([area, count]) => ({
      area,
      count,
      sharePct: totalImp > 0 ? (count / totalImp) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const npMap = new Map<string, number>();
  const nonPurchaseDetailRows = nonPurchaseReasons.map((r) => {
    const v = visitMap.get(r.visitId);
    const st = v ? storeMap.get(v.storeId) : undefined;
    const city = st?.city ?? "Unspecified";
    const storeName = st?.storeName ?? v?.storeId ?? "—";

    npMap.set(r.reason, (npMap.get(r.reason) ?? 0) + 1);
    const cf = cityFbMap.get(city) ?? {
      count: 0,
      ratingSum: 0,
      ratingCount: 0,
      areas: new Map(),
      npCount: 0,
    };
    cf.npCount += 1;
    cityFbMap.set(city, cf);

    return {
      reasonId: r.reasonId,
      visitId: r.visitId,
      visitDate: v?.visitDate ?? "Unknown",
      customerId: v?.customerId ?? null,
      storeName,
      city,
      reason: r.reason,
      notes: r.notes,
    };
  });

  const totalNp = nonPurchaseReasons.length;
  const nonPurchaseReasonsSummary = Array.from(npMap.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      sharePct: totalNp > 0 ? (count / totalNp) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const inactMap = new Map<string, number>();
  for (const s of inactiveSurveys) {
    inactMap.set(s.reasonNotReturning, (inactMap.get(s.reasonNotReturning) ?? 0) + 1);
  }
  const totalInact = inactiveSurveys.length;
  const inactiveReasons = Array.from(inactMap.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      sharePct: totalInact > 0 ? (count / totalInact) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const cityFeedbackPatterns = Array.from(cityFbMap.entries())
    .map(([city, d]) => ({
      city,
      feedbackCount: d.count,
      avgOverallRating: d.ratingCount > 0 ? d.ratingSum / d.ratingCount : 0,
      topImprovementArea:
        Array.from(d.areas.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "None",
      nonPurchaseCount: d.npCount,
    }))
    .sort((a, b) => b.feedbackCount - a.feedbackCount);

  return {
    totalFeedbackResponses: feedback.length,
    avgRatings,
    ratingsChartData,
    improvementAreas,
    nonPurchaseReasons: nonPurchaseReasonsSummary,
    inactiveReasons,
    cityFeedbackPatterns,
    feedbackRows,
    nonPurchaseDetailRows,
    inactiveDetailRows: inactiveSurveys,
  };
}
