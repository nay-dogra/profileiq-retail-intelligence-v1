import {
  CampaignMasterRow,
  CampaignTargetRow,
  ChurnAnalysisRow,
  CustomerMasterRow,
} from "../types/profileiq";

export interface CampaignMetricsResult {
  totalAssigned: number;
  messagesSent: number;
  responsesReceived: number;
  purchasesAfterResponse: number;
  responseRatePct: number; // responsesReceived / messagesSent
  purchaseAfterResponseRatePct: number; // purchasesAfterResponse / messagesSent
  purchaseRateAmongRespondersPct: number; // purchasesAfterResponse / responsesReceived
  byCampaign: Array<{
    campaignId: string;
    campaignName: string;
    campaignType: string;
    channel: string;
    assigned: number;
    messagesSent: number;
    responses: number;
    purchasesAfterResponse: number;
    responseRatePct: number;
    purchaseRateAmongRespondersPct: number;
  }>;
  byCampaignType: Array<{
    campaignType: string;
    messagesSent: number;
    responses: number;
    purchasesAfterResponse: number;
    responseRatePct: number;
  }>;
  byChannel: Array<{
    channel: string;
    messagesSent: number;
    responses: number;
    purchasesAfterResponse: number;
    responseRatePct: number;
    purchaseRateAmongRespondersPct: number;
  }>;
  byBehaviour: Array<{
    behaviour: string;
    messagesSent: number;
    responses: number;
    purchasesAfterResponse: number;
    responseRatePct: number;
  }>;
  byRetentionSegment: Array<{
    retentionStatus: string;
    messagesSent: number;
    responses: number;
    purchasesAfterResponse: number;
    responseRatePct: number;
  }>;
  respondedNoPurchaseRows: Array<{
    targetId: string;
    customerId: string;
    campaignName: string;
    channel: string;
    responseDate: string | null;
    shoppingBehaviour: string;
    preferredCategory: string;
    city: string;
  }>;
  customerEngagementRows: Array<{
    customerId: string;
    city: string;
    shoppingBehaviour: string;
    assignments: number;
    messagesSent: number;
    responses: number;
    purchasesAfterResponse: number;
    responseRatePct: number;
  }>;
}

export function computeCampaignMetrics(params: {
  targets: CampaignTargetRow[];
  campaigns: CampaignMasterRow[];
  customers: CustomerMasterRow[];
  churnAnalysis: ChurnAnalysisRow[];
}): CampaignMetricsResult {
  const { targets, campaigns, customers, churnAnalysis } = params;
  const cmpMap = new Map(campaigns.map((c) => [c.campaignId, c]));
  const custMap = new Map(customers.map((c) => [c.customerId, c]));
  const churnMap = new Map(churnAnalysis.map((c) => [c.customerId, c]));

  const totalAssigned = targets.length;
  // STRICT RULE: Only Message_Sent = Yes is used as denominator for campaign response metrics
  const sentTargets = targets.filter((t) => t.messageSent);
  const messagesSent = sentTargets.length;
  const responsesReceived = sentTargets.filter((t) => t.responseReceived).length;
  const purchasesAfterResponse = sentTargets.filter(
    (t) => t.responseReceived && t.purchaseAfterResponse
  ).length;

  const responseRatePct =
    messagesSent > 0 ? (responsesReceived / messagesSent) * 100 : 0;
  const purchaseAfterResponseRatePct =
    messagesSent > 0 ? (purchasesAfterResponse / messagesSent) * 100 : 0;
  const purchaseRateAmongRespondersPct =
    responsesReceived > 0 ? (purchasesAfterResponse / responsesReceived) * 100 : 0;

  const cmpAgg = new Map<
    string,
    { assigned: number; sent: number; resp: number; purch: number }
  >();
  const typeAgg = new Map<string, { sent: number; resp: number; purch: number }>();
  const chanAgg = new Map<string, { sent: number; resp: number; purch: number }>();
  const behAgg = new Map<string, { sent: number; resp: number; purch: number }>();
  const retAgg = new Map<string, { sent: number; resp: number; purch: number }>();
  const custAgg = new Map<
    string,
    { assigned: number; sent: number; resp: number; purch: number }
  >();

  const respondedNoPurchaseRows: CampaignMetricsResult["respondedNoPurchaseRows"] = [];

  for (const t of targets) {
    const cmp = cmpMap.get(t.campaignId);
    const cust = custMap.get(t.customerId);
    const churn = churnMap.get(t.customerId);

    const ca = cmpAgg.get(t.campaignId) ?? {
      assigned: 0,
      sent: 0,
      resp: 0,
      purch: 0,
    };
    ca.assigned += 1;
    if (t.messageSent) {
      ca.sent += 1;
      if (t.responseReceived) ca.resp += 1;
      if (t.responseReceived && t.purchaseAfterResponse) ca.purch += 1;
    }
    cmpAgg.set(t.campaignId, ca);

    const cu = custAgg.get(t.customerId) ?? {
      assigned: 0,
      sent: 0,
      resp: 0,
      purch: 0,
    };
    cu.assigned += 1;
    if (t.messageSent) {
      cu.sent += 1;
      if (t.responseReceived) cu.resp += 1;
      if (t.responseReceived && t.purchaseAfterResponse) cu.purch += 1;
    }
    custAgg.set(t.customerId, cu);

    if (!t.messageSent) continue;

    const cType = cmp?.campaignType ?? "Unspecified";
    const ta = typeAgg.get(cType) ?? { sent: 0, resp: 0, purch: 0 };
    ta.sent += 1;
    if (t.responseReceived) ta.resp += 1;
    if (t.responseReceived && t.purchaseAfterResponse) ta.purch += 1;
    typeAgg.set(cType, ta);

    const channel = cmp?.channel ?? "Unspecified";
    const cha = chanAgg.get(channel) ?? { sent: 0, resp: 0, purch: 0 };
    cha.sent += 1;
    if (t.responseReceived) cha.resp += 1;
    if (t.responseReceived && t.purchaseAfterResponse) cha.purch += 1;
    chanAgg.set(channel, cha);

    const behaviour = cust?.shoppingBehaviour ?? "Unmatched Customer";
    const ba = behAgg.get(behaviour) ?? { sent: 0, resp: 0, purch: 0 };
    ba.sent += 1;
    if (t.responseReceived) ba.resp += 1;
    if (t.responseReceived && t.purchaseAfterResponse) ba.purch += 1;
    behAgg.set(behaviour, ba);

    const ret = churn?.retentionStatus ?? "New / no linked purchase";
    const ra = retAgg.get(ret) ?? { sent: 0, resp: 0, purch: 0 };
    ra.sent += 1;
    if (t.responseReceived) ra.resp += 1;
    if (t.responseReceived && t.purchaseAfterResponse) ra.purch += 1;
    retAgg.set(ret, ra);

    if (t.responseReceived && !t.purchaseAfterResponse) {
      respondedNoPurchaseRows.push({
        targetId: t.targetId,
        customerId: t.customerId,
        campaignName: cmp?.campaignName ?? t.campaignId,
        channel,
        responseDate: t.responseDate,
        shoppingBehaviour: cust?.shoppingBehaviour ?? "—",
        preferredCategory: cust?.preferredCategory ?? "—",
        city: cust?.city ?? "—",
      });
    }
  }

  const byCampaign = Array.from(cmpAgg.entries()).map(([campaignId, d]) => {
    const cmp = cmpMap.get(campaignId);
    return {
      campaignId,
      campaignName: cmp?.campaignName ?? campaignId,
      campaignType: cmp?.campaignType ?? "—",
      channel: cmp?.channel ?? "—",
      assigned: d.assigned,
      messagesSent: d.sent,
      responses: d.resp,
      purchasesAfterResponse: d.purch,
      responseRatePct: d.sent > 0 ? (d.resp / d.sent) * 100 : 0,
      purchaseRateAmongRespondersPct: d.resp > 0 ? (d.purch / d.resp) * 100 : 0,
    };
  });

  const byCampaignType = Array.from(typeAgg.entries()).map(([campaignType, d]) => ({
    campaignType,
    messagesSent: d.sent,
    responses: d.resp,
    purchasesAfterResponse: d.purch,
    responseRatePct: d.sent > 0 ? (d.resp / d.sent) * 100 : 0,
  }));

  const byChannel = Array.from(chanAgg.entries()).map(([channel, d]) => ({
    channel,
    messagesSent: d.sent,
    responses: d.resp,
    purchasesAfterResponse: d.purch,
    responseRatePct: d.sent > 0 ? (d.resp / d.sent) * 100 : 0,
    purchaseRateAmongRespondersPct: d.resp > 0 ? (d.purch / d.resp) * 100 : 0,
  }));

  const byBehaviour = Array.from(behAgg.entries()).map(([behaviour, d]) => ({
    behaviour,
    messagesSent: d.sent,
    responses: d.resp,
    purchasesAfterResponse: d.purch,
    responseRatePct: d.sent > 0 ? (d.resp / d.sent) * 100 : 0,
  }));

  const byRetentionSegment = Array.from(retAgg.entries()).map(
    ([retentionStatus, d]) => ({
      retentionStatus,
      messagesSent: d.sent,
      responses: d.resp,
      purchasesAfterResponse: d.purch,
      responseRatePct: d.sent > 0 ? (d.resp / d.sent) * 100 : 0,
    })
  );

  const customerEngagementRows = Array.from(custAgg.entries())
    .map(([customerId, d]) => {
      const cust = custMap.get(customerId);
      return {
        customerId,
        city: cust?.city ?? "—",
        shoppingBehaviour: cust?.shoppingBehaviour ?? "—",
        assignments: d.assigned,
        messagesSent: d.sent,
        responses: d.resp,
        purchasesAfterResponse: d.purch,
        responseRatePct: d.sent > 0 ? (d.resp / d.sent) * 100 : 0,
      };
    })
    .sort((a, b) => b.responses - a.responses || b.messagesSent - a.messagesSent);

  return {
    totalAssigned,
    messagesSent,
    responsesReceived,
    purchasesAfterResponse,
    responseRatePct,
    purchaseAfterResponseRatePct,
    purchaseRateAmongRespondersPct,
    byCampaign,
    byCampaignType,
    byChannel,
    byBehaviour,
    byRetentionSegment,
    respondedNoPurchaseRows,
    customerEngagementRows,
  };
}
