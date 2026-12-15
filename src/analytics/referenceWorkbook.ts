import {
  ALL_PROFILEIQ_SHEETS,
  BenchmarkRow,
  CampaignMasterRow,
  CampaignTargetRow,
  ChurnAnalysisRow,
  CityRow,
  CustomerFeedbackRow,
  CustomerMasterRow,
  InactiveSurveyRow,
  InventorySnapshotRow,
  LocalityRow,
  NonPurchaseReasonRow,
  ProductRow,
  ProfileIQWorkbook,
  RetentionStatus,
  SalesLineRow,
  ShoppingBehaviour,
  StoreRow,
  VisitLogRow,
} from "../types/profileiq";
import { validateProfileIQWorkbook } from "./workbookEngine";

function makeRng(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function createReferenceWorkbook(): ProfileIQWorkbook {
  const rng = makeRng(20261215);
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];

  const benchmark: BenchmarkRow[] = [
    {
      metric: "Store footfall",
      previousMonthValue: 14200,
      currentMonthValue: 15480,
      previousMonthRaw: "14200",
      currentMonthRaw: "15480",
      unit: "visits",
      changePct: 9.01,
      higherIsBetter: true,
      notes: "Supplied brief chain footfall count",
      benchmarkValue: "15480",
    },
    {
      metric: "Transactions",
      previousMonthValue: 5680,
      currentMonthValue: 5960,
      previousMonthRaw: "5680",
      currentMonthRaw: "5960",
      unit: "bills",
      changePct: 4.93,
      higherIsBetter: true,
      notes: "Supplied brief completed POS bills",
      benchmarkValue: "5960",
    },
    {
      metric: "Conversion rate",
      previousMonthValue: 40.0,
      currentMonthValue: 38.5,
      previousMonthRaw: "40.00",
      currentMonthRaw: "38.50",
      unit: "%",
      changePct: -3.75,
      higherIsBetter: true,
      notes: "Supplied brief bill-to-footfall conversion",
      benchmarkValue: "38.50%",
    },
    {
      metric: "Average transaction value",
      previousMonthValue: 4260,
      currentMonthValue: 4490,
      previousMonthRaw: "4260",
      currentMonthRaw: "4490",
      unit: "INR",
      changePct: 5.4,
      higherIsBetter: true,
      notes: "Supplied brief average net bill value",
      benchmarkValue: "4490",
    },
    {
      metric: "Monthly sales",
      previousMonthValue: 24196800,
      currentMonthValue: 26760400,
      previousMonthRaw: "24196800",
      currentMonthRaw: "26760400",
      unit: "INR",
      changePct: 10.6,
      higherIsBetter: true,
      notes: "Supplied brief monthly retail revenue",
      benchmarkValue: "26760400",
    },
    {
      metric: "Average garments per bill",
      previousMonthValue: 2.18,
      currentMonthValue: 2.34,
      previousMonthRaw: "2.18",
      currentMonthRaw: "2.34",
      unit: "units/bill",
      changePct: 7.34,
      higherIsBetter: true,
      notes: "Supplied brief units per transaction (UPT)",
      benchmarkValue: "2.34",
    },
    {
      metric: "Repeat customer rate",
      previousMonthValue: 36.4,
      currentMonthValue: 39.8,
      previousMonthRaw: "36.4",
      currentMonthRaw: "39.8",
      unit: "%",
      changePct: 9.34,
      higherIsBetter: true,
      notes: "Supplied brief repeat shopper share",
      benchmarkValue: "39.8%",
    },
    {
      metric: "Return and exchange rate",
      previousMonthValue: 6.2,
      currentMonthValue: 5.1,
      previousMonthRaw: "6.2",
      currentMonthRaw: "5.1",
      unit: "%",
      changePct: -17.74,
      higherIsBetter: false,
      notes: "Lower return & exchange share represents improvement",
      benchmarkValue: "5.1%",
    },
  ];

  const cities: CityRow[] = [
    { cityId: "CTY-01", cityName: "Mumbai", state: "Maharashtra", tier: "Metro" },
    { cityId: "CTY-02", cityName: "New Delhi", state: "Delhi NCR", tier: "Metro" },
    { cityId: "CTY-03", cityName: "Bengaluru", state: "Karnataka", tier: "Metro" },
    { cityId: "CTY-04", cityName: "Pune", state: "Maharashtra", tier: "Tier 1" },
  ];

  const localities: LocalityRow[] = [
    { localityId: "LOC-01", localityName: "Bandra West", cityId: "CTY-01", cityName: "Mumbai" },
    { localityId: "LOC-02", localityName: "Lower Parel", cityId: "CTY-01", cityName: "Mumbai" },
    { localityId: "LOC-03", localityName: "Khan Market", cityId: "CTY-02", cityName: "New Delhi" },
    { localityId: "LOC-04", localityName: "South Extension", cityId: "CTY-02", cityName: "New Delhi" },
    { localityId: "LOC-05", localityName: "Indiranagar", cityId: "CTY-03", cityName: "Bengaluru" },
    { localityId: "LOC-06", localityName: "Jayanagar", cityId: "CTY-03", cityName: "Bengaluru" },
    { localityId: "LOC-07", localityName: "Koregaon Park", cityId: "CTY-04", cityName: "Pune" },
  ];

  const stores: StoreRow[] = [
    { storeId: "STR-MUM-01", storeName: "Bandra Linking Flagship", localityId: "LOC-01", localityName: "Bandra West", city: "Mumbai", storeFormat: "High Street" },
    { storeId: "STR-MUM-02", storeName: "Palladium Atrium", localityId: "LOC-02", localityName: "Lower Parel", city: "Mumbai", storeFormat: "Mall Store" },
    { storeId: "STR-DEL-01", storeName: "Khan Market Heritage", localityId: "LOC-03", localityName: "Khan Market", city: "New Delhi", storeFormat: "High Street" },
    { storeId: "STR-DEL-02", storeName: "South Ex Studio", localityId: "LOC-04", localityName: "South Extension", city: "New Delhi", storeFormat: "High Street" },
    { storeId: "STR-BLR-01", storeName: "Indiranagar 100ft Rd", localityId: "LOC-05", localityName: "Indiranagar", city: "Bengaluru", storeFormat: "Flagship" },
    { storeId: "STR-BLR-02", storeName: "Jayanagar 4th Block", localityId: "LOC-06", localityName: "Jayanagar", city: "Bengaluru", storeFormat: "Neighbourhood" },
    { storeId: "STR-PUN-01", storeName: "Koregaon Lane 7", localityId: "LOC-07", localityName: "Koregaon Park", city: "Pune", storeFormat: "Boutique" },
  ];

  const products: ProductRow[] = [
    { productId: "PRD-101", sku: "ETH-CHND-101", productName: "Chanderi Zari Kurta Set", category: "Ethnic & Festive", subcategory: "Kurta Sets", brand: "Vastra Atelier", occasion: "Festive", size: "M", mrpInr: 6890 },
    { productId: "PRD-102", sku: "ETH-BNRS-102", productName: "Banarasi Silk Anarkali", category: "Ethnic & Festive", subcategory: "Anarkali", brand: "Vastra Atelier", occasion: "Wedding", size: "L", mrpInr: 12490 },
    { productId: "PRD-103", sku: "ETH-NEHR-103", productName: "Raw Silk Nehru Jacket", category: "Ethnic & Festive", subcategory: "Mens Ethnic", brand: "Rivaaj Studio", occasion: "Festive", size: "L", mrpInr: 4990 },
    { productId: "PRD-104", sku: "ETH-SHRW-104", productName: "Textured Bandhgala Set", category: "Ethnic & Festive", subcategory: "Mens Ethnic", brand: "Rivaaj Studio", occasion: "Wedding", size: "XL", mrpInr: 14900 },
    { productId: "PRD-201", sku: "FUS-LNN-201", productName: "Block-Print Linen Kurti", category: "Fusion Kurtis", subcategory: "Straight Kurtis", brand: "Katha Loom", occasion: "Daily Work", size: "M", mrpInr: 2290 },
    { productId: "PRD-202", sku: "FUS-COT-202", productName: "Modal Pleated Tunic", category: "Fusion Kurtis", subcategory: "Tunics", brand: "Katha Loom", occasion: "Daily Work", size: "S", mrpInr: 2790 },
    { productId: "PRD-203", sku: "FUS-CRD-203", productName: "Embroidered Co-Ord Set", category: "Fusion Kurtis", subcategory: "Co-Ords", brand: "Katha Loom", occasion: "Evening Casual", size: "M", mrpInr: 4290 },
    { productId: "PRD-204", sku: "FUS-SHRG-204", productName: "Chiffon Draped Shrug Set", category: "Fusion Kurtis", subcategory: "Indo-Western", brand: "Vastra Atelier", occasion: "Festive", size: "L", mrpInr: 5490 },
    { productId: "PRD-301", sku: "FRM-SHRT-301", productName: "Supima Cotton Formal Shirt", category: "Formal Menswear", subcategory: "Shirts", brand: "Sartoria India", occasion: "Workwear", size: "L", mrpInr: 2990 },
    { productId: "PRD-302", sku: "FRM-TRSR-302", productName: "Stretch Wool-Blend Trouser", category: "Formal Menswear", subcategory: "Trousers", brand: "Sartoria India", occasion: "Workwear", size: "32", mrpInr: 3890 },
    { productId: "PRD-303", sku: "FRM-BLZR-303", productName: "Structured Linen Blazer", category: "Formal Menswear", subcategory: "Blazers", brand: "Sartoria India", occasion: "Evening Casual", size: "L", mrpInr: 8990 },
    { productId: "PRD-304", sku: "FRM-CHNO-304", productName: "Tailored Cotton Chino", category: "Formal Menswear", subcategory: "Trousers", brand: "Sartoria India", occasion: "Workwear", size: "34", mrpInr: 2890 },
    { productId: "PRD-401", sku: "DNM-SLIM-401", productName: "Selvedge Comfort Denim", category: "Denim & Casuals", subcategory: "Jeans", brand: "Deccan Denim", occasion: "Weekend", size: "32", mrpInr: 3490 },
    { productId: "PRD-402", sku: "DNM-RLXD-402", productName: "High-Rise Tapered Jeans", category: "Denim & Casuals", subcategory: "Jeans", brand: "Deccan Denim", occasion: "Weekend", size: "30", mrpInr: 3190 },
    { productId: "PRD-403", sku: "DNM-POLO-403", productName: "Mercerised Knit Polo", category: "Denim & Casuals", subcategory: "Knitwear", brand: "Deccan Denim", occasion: "Weekend", size: "M", mrpInr: 1990 },
    { productId: "PRD-404", sku: "DNM-JCKT-404", productName: "Washed Overshirt Jacket", category: "Denim & Casuals", subcategory: "Outerwear", brand: "Deccan Denim", occasion: "Weekend", size: "L", mrpInr: 4490 },
    { productId: "PRD-501", sku: "ACC-DUPT-501", productName: "Organza Tissue Dupatta", category: "Drapes & Accessories", subcategory: "Dupattas", brand: "Vastra Atelier", occasion: "Festive", size: "Free Size", mrpInr: 2490 },
    { productId: "PRD-502", sku: "ACC-STOL-502", productName: "Kalamkari Modal Stole", category: "Drapes & Accessories", subcategory: "Stoles", brand: "Katha Loom", occasion: "Daily Work", size: "Free Size", mrpInr: 1390 },
    { productId: "PRD-503", sku: "ACC-CLCH-503", productName: "Zardozi Potli Clutch", category: "Drapes & Accessories", subcategory: "Bags", brand: "Vastra Atelier", occasion: "Wedding", size: "Free Size", mrpInr: 2990 },
    { productId: "PRD-504", sku: "ACC-BELT-504", productName: "Full-Grain Leather Belt", category: "Drapes & Accessories", subcategory: "Belts", brand: "Sartoria India", occasion: "Workwear", size: "Free Size", mrpInr: 1690 },
  ];

  const behaviours: ShoppingBehaviour[] = [
    "Regular and loyal",
    "Discount-oriented",
    "New customers",
    "Festival and occasion-based",
    "Infrequent shoppers",
  ];
  const categories = [
    "Ethnic & Festive",
    "Fusion Kurtis",
    "Formal Menswear",
    "Denim & Casuals",
    "Drapes & Accessories",
  ];
  const priceBands = ["Under ₹2,500", "₹2,500 – ₹4,999", "₹5,000 – ₹9,999", "₹10,000+"];
  const ageGroups = ["18–24", "25–34", "35–44", "45–54", "55+"];
  const genders = ["Female", "Male"];

  // 72 Customers across cities/localities/segments
  const customers: CustomerMasterRow[] = [];
  for (let i = 1; i <= 72; i += 1) {
    const loc = localities[(i - 1) % localities.length];
    const age = 21 + ((i * 3) % 38);
    const ageGroup =
      age <= 24
        ? ageGroups[0]
        : age <= 34
        ? ageGroups[1]
        : age <= 44
        ? ageGroups[2]
        : age <= 54
        ? ageGroups[3]
        : ageGroups[4];
    const gender = i % 3 === 0 ? genders[1] : genders[0];
    const behaviour = behaviours[(i - 1) % behaviours.length];
    const prefCat =
      gender === "Male"
        ? i % 2 === 0
          ? "Formal Menswear"
          : "Denim & Casuals"
        : categories[(i - 1) % 3 === 2 ? 4 : (i - 1) % 2];
    const prefBand =
      behaviour === "Festival and occasion-based"
        ? priceBands[2 + (i % 2)]
        : behaviour === "Discount-oriented"
        ? priceBands[i % 2]
        : priceBands[1 + (i % 2)];

    const regMonth = String(1 + (i % 10)).padStart(2, "0");
    const regDay = String(3 + (i % 24)).padStart(2, "0");
    customers.push({
      customerId: `CUST-${String(1000 + i)}`,
      age,
      ageGroup,
      gender,
      city: loc.cityName,
      locality: loc.localityName,
      shoppingBehaviour: behaviour,
      preferredCategory: prefCat,
      preferredPriceBand: prefBand,
      registrationDate: `2026-${regMonth}-${regDay}`,
    });
  }

  // Sales_Lines (Aggregate POS product sales — strictly NO Customer_ID and NO Date!)
  const salesLines: SalesLineRow[] = [];
  const sizesPool = ["S", "M", "L", "XL", "30", "32", "34", "Free Size"];
  for (let s = 1; s <= 180; s += 1) {
    const prod = products[(s * 3) % products.length];
    const units = rng() > 0.8 ? 2 : 1;
    const discRate = s % 4 === 0 ? 0.2 : s % 7 === 0 ? 0.15 : 0;
    const gross = prod.mrpInr * units;
    const disc = Math.round((gross * discRate) / 10) * 10;
    salesLines.push({
      salesLineId: `SL-${String(10000 + s)}`,
      productId: prod.productId,
      unitsSold: units,
      mrpInr: prod.mrpInr,
      discountAmountInr: disc,
      lineNetAmountInr: Math.max(0, gross - disc),
      size: prod.size === "Free Size" ? "Free Size" : pick(sizesPool.slice(0, 6)),
    });
  }

  // Visit_Log (Customer-linked visits + unlinked walk-ins)
  const visitDates = [
    "2026-07-04", "2026-07-12", "2026-07-20", "2026-07-28",
    "2026-08-05", "2026-08-14", "2026-08-22", "2026-08-29",
    "2026-09-06", "2026-09-14", "2026-09-21", "2026-09-29",
    "2026-10-05", "2026-10-12", "2026-10-19", "2026-10-27",
    "2026-11-03", "2026-11-11", "2026-11-19", "2026-11-26",
    "2026-12-02", "2026-12-06", "2026-12-10", "2026-12-14",
  ];

  const visits: VisitLogRow[] = [];
  const nonPurchaseReasons: NonPurchaseReasonRow[] = [];
  const reasonCategories = [
    "Preferred Size Out of Stock",
    "Price / Waiting for Discount",
    "Fabric / Fit Mismatch",
    "Alteration Turnaround Too Long",
    "Browsing for Upcoming Occasion",
  ];

  let vCounter = 1;
  let rCounter = 1;

  for (const cust of customers) {
    const storeMatches = stores.filter((st) => st.city === cust.city);
    const homeStore = storeMatches[0] ?? stores[0];
    let numVisits = 2;
    if (cust.shoppingBehaviour === "Regular and loyal") numVisits = 4;
    else if (cust.shoppingBehaviour === "New customers") numVisits = 1;
    else if (cust.shoppingBehaviour === "Infrequent shoppers") numVisits = 1 + (vCounter % 2);
    else if (cust.shoppingBehaviour === "Festival and occasion-based") numVisits = 2 + (vCounter % 2);

    const startIdx =
      cust.shoppingBehaviour === "New customers"
        ? 20
        : cust.shoppingBehaviour === "Infrequent shoppers"
        ? 0
        : 2;

    for (let k = 0; k < numVisits; k += 1) {
      const dateIdx = Math.min(
        visitDates.length - 1,
        startIdx + k * 4 + (vCounter % 3)
      );
      const purchaseMade =
        cust.shoppingBehaviour === "New customers" && k === 0 && vCounter % 3 === 0
          ? false
          : rng() > 0.34;
      const vid = `VST-${String(2000 + vCounter++)}`;
      visits.push({
        visitId: vid,
        customerId: cust.customerId,
        storeId: homeStore.storeId,
        visitDate: visitDates[dateIdx],
        purchaseMade,
      });

      if (!purchaseMade) {
        nonPurchaseReasons.push({
          reasonId: `NPR-${String(100 + rCounter++)}`,
          visitId: vid,
          reason: pick(reasonCategories),
          notes: "Logged by store floor advisor at trial room exit.",
        });
      }
    }
  }

  // 28 Walk-in visits with null Customer_ID
  for (let w = 0; w < 28; w += 1) {
    const vid = `VST-${String(2000 + vCounter++)}`;
    const store = stores[w % stores.length];
    const purchaseMade = w % 2 === 0;
    visits.push({
      visitId: vid,
      customerId: null,
      storeId: store.storeId,
      visitDate: visitDates[(w * 3) % visitDates.length],
      purchaseMade,
    });
    if (!purchaseMade) {
      nonPurchaseReasons.push({
        reasonId: `NPR-${String(100 + rCounter++)}`,
        visitId: vid,
        reason: reasonCategories[w % reasonCategories.length],
        notes: "Unregistered walk-in shopper feedback.",
      });
    }
  }

  // Churn_Analysis aligned with Retention_Status
  const refDateMs = new Date("2026-12-15T00:00:00Z").getTime();
  const churnAnalysis: ChurnAnalysisRow[] = customers.map((c, idx) => {
    const custPurchaseDates = visits
      .filter((v) => v.customerId === c.customerId && v.purchaseMade)
      .map((v) => v.visitDate)
      .sort();
    const lastPurchase = custPurchaseDates[custPurchaseDates.length - 1] ?? null;
    const daysSince = lastPurchase
      ? Math.max(
          0,
          Math.round(
            (refDateMs - new Date(`${lastPurchase}T00:00:00Z`).getTime()) /
              (1000 * 60 * 60 * 24)
          )
        )
      : null;

    let retentionStatus: RetentionStatus;
    if (!lastPurchase || daysSince === null) {
      retentionStatus = "New / no linked purchase";
    } else if (c.shoppingBehaviour === "New customers" && custPurchaseDates.length <= 1 && daysSince <= 30) {
      retentionStatus = "New / no linked purchase";
    } else if (daysSince <= 35) {
      retentionStatus = "Active";
    } else if (daysSince <= 70) {
      retentionStatus = "Monitor";
    } else if (daysSince <= 110) {
      retentionStatus = "At risk";
    } else {
      retentionStatus = "Inactive";
    }

    const normalInterval =
      c.shoppingBehaviour === "Regular and loyal"
        ? 35
        : c.shoppingBehaviour === "Discount-oriented"
        ? 55
        : c.shoppingBehaviour === "Festival and occasion-based"
        ? 90
        : 75 + (idx % 20);

    return {
      customerId: c.customerId,
      lastPurchaseDate: lastPurchase,
      daysSinceLastPurchase: daysSince,
      estimatedNormalPurchaseIntervalDays: normalInterval,
      retentionStatus,
    };
  });

  // Campaigns & Targets
  const campaigns: CampaignMasterRow[] = [
    {
      campaignId: "CMP-01",
      campaignName: "Diwali Festive Preview",
      campaignType: "Festive Collection",
      channel: "WhatsApp",
      startDate: "2026-10-01",
      endDate: "2026-10-25",
      offerSummary: "Early access to Chanderi & Banarasi Festive Edit",
    },
    {
      campaignId: "CMP-02",
      campaignName: "EOSS Member Flat 25%",
      campaignType: "Markdown / EOSS",
      channel: "SMS",
      startDate: "2026-11-15",
      endDate: "2026-12-10",
      offerSummary: "Flat 25% off on Fusion Kurtis & Casuals",
    },
    {
      campaignId: "CMP-03",
      campaignName: "VIP Stylist Appointment",
      campaignType: "Clienteling",
      channel: "In-Store Call",
      startDate: "2026-09-10",
      endDate: "2026-12-05",
      offerSummary: "Private trial room & complimentary alteration",
    },
    {
      campaignId: "CMP-04",
      campaignName: "Winter Workwear Refresh",
      campaignType: "Category Launch",
      channel: "Email",
      startDate: "2026-11-01",
      endDate: "2026-11-30",
      offerSummary: "₹1,000 off on Formal Blazers & Trousers above ₹6,000",
    },
  ];

  const campaignTargets: CampaignTargetRow[] = [];
  let tgtCounter = 1;
  customers.forEach((c, idx) => {
    const cmp1 = campaigns[idx % campaigns.length];
    const sent1 = idx % 8 !== 0; // ~87.5% sent
    const resp1 = sent1 && (c.shoppingBehaviour === "Regular and loyal" || c.shoppingBehaviour === "Discount-oriented" ? rng() > 0.45 : rng() > 0.72);
    const purch1 = resp1 && rng() > 0.42;

    campaignTargets.push({
      targetId: `TGT-${String(1000 + tgtCounter++)}`,
      campaignId: cmp1.campaignId,
      customerId: c.customerId,
      assignedDate: cmp1.startDate,
      messageSent: sent1,
      responseReceived: resp1,
      responseDate: resp1 ? cmp1.endDate : null,
      purchaseAfterResponse: purch1,
    });

    if (idx % 2 === 0) {
      const cmp2 = campaigns[(idx + 1) % campaigns.length];
      const sent2 = idx % 6 !== 0;
      const resp2 = sent2 && rng() > 0.62;
      const purch2 = resp2 && rng() > 0.5;
      campaignTargets.push({
        targetId: `TGT-${String(1000 + tgtCounter++)}`,
        campaignId: cmp2.campaignId,
        customerId: c.customerId,
        assignedDate: cmp2.startDate,
        messageSent: sent2,
        responseReceived: resp2,
        responseDate: resp2 ? cmp2.endDate : null,
        purchaseAfterResponse: purch2,
      });
    }
  });

  // Inventory_Snapshot (Illustrative!)
  const inventory: InventorySnapshotRow[] = [];
  let invCounter = 1;
  products.forEach((prod, pIdx) => {
    // Assign across 2-3 stores per product
    for (let sIdx = 0; sIdx < 2; sIdx += 1) {
      const st = stores[(pIdx + sIdx) % stores.length];
      const isSlow = (pIdx + sIdx) % 4 === 2;
      const opening = isSlow ? 46 : 28;
      const sold = isSlow ? 6 + (pIdx % 4) : 18 + (pIdx % 7);
      const closing = Math.max(2, opening - sold);
      inventory.push({
        snapshotId: `INV-${String(100 + invCounter++)}`,
        storeId: st.storeId,
        productId: prod.productId,
        size: prod.size,
        openingUnits: opening,
        unitsSold: sold,
        closingUnits: closing,
        snapshotDate: "2026-12-15",
      });
    }
  });

  // Customer_Feedback (mix of linked customer IDs & anonymous store feedback)
  const improvementAreas = [
    "Size Availability",
    "Alteration Speed",
    "Billing Queue Time",
    "Price / Value Perception",
    "Trial Room Comfort",
  ];
  const feedback: CustomerFeedbackRow[] = [];
  for (let f = 1; f <= 48; f += 1) {
    const linkedCust = f <= 30 ? customers[(f * 2) % customers.length].customerId : null;
    const st = stores[f % stores.length];
    feedback.push({
      feedbackId: `FB-${String(300 + f)}`,
      customerId: linkedCust,
      visitId: linkedCust ? visits.find((v) => v.customerId === linkedCust)?.visitId ?? null : null,
      storeId: st.storeId,
      productQualityRating: Number((3.7 + (f % 4) * 0.35).toFixed(1)),
      staffBehaviourRating: Number((3.9 + (f % 3) * 0.4).toFixed(1)),
      billingExperienceRating: Number((3.3 + (f % 4) * 0.4).toFixed(1)),
      valueForMoneyRating: Number((3.2 + (f % 4) * 0.4).toFixed(1)),
      improvementArea: improvementAreas[f % improvementAreas.length],
      comments:
        f % 3 === 0
          ? "Good fabric quality, needed quicker sleeve/length alteration."
          : f % 3 === 1
          ? "Courteous stylists; mid-size M was out of stock in festive kurta."
          : "Smooth UPI checkout and neat display.",
    });
  }

  // Inactive_Customer_Survey (strictly for At risk / Inactive customers)
  const inactiveReasons = [
    "Found better pricing online",
    "Limited fresh styles in preferred size",
    "Relocated / inconvenient store distance",
    "Long alteration turnaround on last visit",
    "Waiting for festive / wedding season",
  ];
  const inactiveSurveys: InactiveSurveyRow[] = churnAnalysis
    .filter((ch) => ch.retentionStatus === "Inactive" || ch.retentionStatus === "At risk")
    .slice(0, 18)
    .map((ch, idx) => ({
      surveyId: `ICS-${String(100 + idx + 1)}`,
      customerId: ch.customerId,
      reasonNotReturning: inactiveReasons[idx % inactiveReasons.length],
      surveyDate: "2026-12-08",
      comments: "Exit / win-back outreach survey response.",
    }));

  const partial = {
    isReferenceSample: true,
    lastRefreshedAt: new Date().toISOString(),
    sourceLabel: "ProfileIQ Reference 15-Sheet Workbook (Illustrative Sample)",
    benchmark,
    cities,
    localities,
    stores,
    products,
    customers,
    salesLines,
    visits,
    nonPurchaseReasons,
    feedback,
    inactiveSurveys,
    inventory,
    campaigns,
    campaignTargets,
    churnAnalysis,
  };

  const sheetColumnsMap: Record<string, string[]> = {
    Benchmark_From_Brief: [
      "Metric",
      "Previous_Month",
      "Current_Month",
      "Unit",
      "Change_Pct",
      "Higher_Is_Better",
      "Notes",
    ],
    City_Master: ["City_ID", "City_Name", "State", "Tier"],
    Locality_Master: ["Locality_ID", "Locality_Name", "City_ID", "City_Name"],
    Store_Master: ["Store_ID", "Store_Name", "Locality_ID", "Locality_Name", "City", "Store_Format"],
    Product_Master: ["Product_ID", "SKU", "Product_Name", "Category", "Subcategory", "Brand", "Occasion", "Size", "MRP_INR"],
    Customer_Master: ["Customer_ID", "Age", "Age_Group", "Gender", "City", "Locality", "Shopping_Behaviour", "Preferred_Category", "Preferred_Price_Band", "Registration_Date"],
    Sales_Lines: ["Sales_Line_ID", "Product_ID", "Units_Sold", "MRP_INR", "Discount_Amount_INR", "Line_Net_Amount_INR", "Size"],
    Visit_Log: ["Visit_ID", "Customer_ID", "Store_ID", "Visit_Date", "Purchase_Made"],
    NonPurchase_Reasons: ["Reason_ID", "Visit_ID", "Reason", "Notes"],
    Customer_Feedback: ["Feedback_ID", "Customer_ID", "Visit_ID", "Store_ID", "Product_Quality_Rating", "Staff_Behaviour_Rating", "Billing_Experience_Rating", "Value_For_Money_Rating", "Improvement_Area", "Comments"],
    Inactive_Customer_Survey: ["Survey_ID", "Customer_ID", "Reason_Not_Returning", "Survey_Date", "Comments"],
    Inventory_Snapshot: ["Snapshot_ID", "Store_ID", "Product_ID", "Size", "Opening_Units", "Units_Sold", "Closing_Units", "Snapshot_Date"],
    Campaign_Master: ["Campaign_ID", "Campaign_Name", "Campaign_Type", "Channel", "Start_Date", "End_Date", "Offer_Summary"],
    Campaign_Targets: ["Target_ID", "Campaign_ID", "Customer_ID", "Assigned_Date", "Message_Sent", "Response_Received", "Response_Date", "Purchase_After_Response"],
    Churn_Analysis: ["Customer_ID", "Last_Purchase_Date", "Days_Since_Last_Purchase", "Estimated_Normal_Purchase_Interval_Days", "Retention_Status"],
  };

  const sheetRowCounts: Record<string, number> = {
    Benchmark_From_Brief: benchmark.length,
    City_Master: cities.length,
    Locality_Master: localities.length,
    Store_Master: stores.length,
    Product_Master: products.length,
    Customer_Master: customers.length,
    Sales_Lines: salesLines.length,
    Visit_Log: visits.length,
    NonPurchase_Reasons: nonPurchaseReasons.length,
    Customer_Feedback: feedback.length,
    Inactive_Customer_Survey: inactiveSurveys.length,
    Inventory_Snapshot: inventory.length,
    Campaign_Master: campaigns.length,
    Campaign_Targets: campaignTargets.length,
    Churn_Analysis: churnAnalysis.length,
  };

  const validation = validateProfileIQWorkbook(
    partial,
    ALL_PROFILEIQ_SHEETS.map((sheetName) => ({
      sheetName,
      recognized: true,
      columnsFound: sheetColumnsMap[sheetName] ?? [],
      missingValuesCount: 0,
      rowCount: sheetRowCounts[sheetName] ?? 0,
    })),
    partial.sourceLabel
  );

  return { ...partial, validation };
}
