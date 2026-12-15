import {
  InventorySnapshotRow,
  ProductRow,
  StoreRow,
} from "../types/profileiq";

export interface InventoryThresholdConfig {
  maxSellThroughReviewPct: number; // Flag if sell-through <= threshold
  minClosingUnitsReview: number; // AND closing units >= threshold
}

export interface InventorySnapshotAnalytics {
  totalOpeningUnits: number;
  totalUnitsSold: number;
  totalClosingUnits: number;
  overallSellThroughPct: number;
  flaggedForReviewCount: number;
  byCategory: Array<{
    category: string;
    openingUnits: number;
    unitsSold: number;
    closingUnits: number;
    sellThroughPct: number;
  }>;
  byStore: Array<{
    storeId: string;
    storeName: string;
    city: string;
    openingUnits: number;
    unitsSold: number;
    closingUnits: number;
    sellThroughPct: number;
  }>;
  bySize: Array<{
    size: string;
    openingUnits: number;
    unitsSold: number;
    closingUnits: number;
    sellThroughPct: number;
  }>;
  rows: Array<{
    snapshotId: string;
    storeId: string;
    storeName: string;
    city: string;
    productId: string;
    productName: string;
    category: string;
    size: string;
    openingUnits: number;
    unitsSold: number;
    closingUnits: number;
    sellThroughPct: number;
    flaggedForReview: boolean;
    flagReason: string;
    snapshotDate: string;
  }>;
}

export function computeProfileIQInventoryMetrics(params: {
  inventory: InventorySnapshotRow[];
  products: ProductRow[];
  stores: StoreRow[];
  thresholds: InventoryThresholdConfig;
}): InventorySnapshotAnalytics {
  const { inventory, products, stores, thresholds } = params;
  const prodMap = new Map(products.map((p) => [p.productId, p]));
  const storeMap = new Map(stores.map((s) => [s.storeId, s]));

  let totalOpeningUnits = 0;
  let totalUnitsSold = 0;
  let totalClosingUnits = 0;
  let flaggedForReviewCount = 0;

  const catMap = new Map<string, { open: number; sold: number; close: number }>();
  const stMap = new Map<
    string,
    { storeName: string; city: string; open: number; sold: number; close: number }
  >();
  const sizeMap = new Map<string, { open: number; sold: number; close: number }>();

  const rows = inventory.map((inv) => {
    const prod = prodMap.get(inv.productId);
    const st = storeMap.get(inv.storeId);
    const category = prod?.category ?? "Uncategorised";
    const productName = prod?.productName ?? inv.productId;
    const storeName = st?.storeName ?? inv.storeId;
    const city = st?.city ?? "—";

    const sellThroughPct =
      inv.openingUnits > 0 ? (inv.unitsSold / inv.openingUnits) * 100 : 0;

    const isLowMovement = sellThroughPct <= thresholds.maxSellThroughReviewPct;
    const isHighStock = inv.closingUnits >= thresholds.minClosingUnitsReview;
    const flaggedForReview = isLowMovement && isHighStock;
    if (flaggedForReview) flaggedForReviewCount += 1;

    const flagReason = flaggedForReview
      ? `Closing ${inv.closingUnits}u ≥ ${thresholds.minClosingUnitsReview}u & Sell-Through ${sellThroughPct.toFixed(1)}% ≤ ${thresholds.maxSellThroughReviewPct}%`
      : isLowMovement
      ? "Low sell-through (below unit threshold)"
      : "Normal movement";

    totalOpeningUnits += inv.openingUnits;
    totalUnitsSold += inv.unitsSold;
    totalClosingUnits += inv.closingUnits;

    const c = catMap.get(category) ?? { open: 0, sold: 0, close: 0 };
    c.open += inv.openingUnits;
    c.sold += inv.unitsSold;
    c.close += inv.closingUnits;
    catMap.set(category, c);

    const s = stMap.get(inv.storeId) ?? {
      storeName,
      city,
      open: 0,
      sold: 0,
      close: 0,
    };
    s.open += inv.openingUnits;
    s.sold += inv.unitsSold;
    s.close += inv.closingUnits;
    stMap.set(inv.storeId, s);

    const z = sizeMap.get(inv.size) ?? { open: 0, sold: 0, close: 0 };
    z.open += inv.openingUnits;
    z.sold += inv.unitsSold;
    z.close += inv.closingUnits;
    sizeMap.set(inv.size, z);

    return {
      snapshotId: inv.snapshotId,
      storeId: inv.storeId,
      storeName,
      city,
      productId: inv.productId,
      productName,
      category,
      size: inv.size,
      openingUnits: inv.openingUnits,
      unitsSold: inv.unitsSold,
      closingUnits: inv.closingUnits,
      sellThroughPct,
      flaggedForReview,
      flagReason,
      snapshotDate: inv.snapshotDate,
    };
  });

  rows.sort((a, b) => a.sellThroughPct - b.sellThroughPct);

  return {
    totalOpeningUnits,
    totalUnitsSold,
    totalClosingUnits,
    overallSellThroughPct:
      totalOpeningUnits > 0 ? (totalUnitsSold / totalOpeningUnits) * 100 : 0,
    flaggedForReviewCount,
    byCategory: Array.from(catMap.entries()).map(([category, d]) => ({
      category,
      openingUnits: d.open,
      unitsSold: d.sold,
      closingUnits: d.close,
      sellThroughPct: d.open > 0 ? (d.sold / d.open) * 100 : 0,
    })),
    byStore: Array.from(stMap.entries()).map(([storeId, d]) => ({
      storeId,
      storeName: d.storeName,
      city: d.city,
      openingUnits: d.open,
      unitsSold: d.sold,
      closingUnits: d.close,
      sellThroughPct: d.open > 0 ? (d.sold / d.open) * 100 : 0,
    })),
    bySize: Array.from(sizeMap.entries()).map(([size, d]) => ({
      size,
      openingUnits: d.open,
      unitsSold: d.sold,
      closingUnits: d.close,
      sellThroughPct: d.open > 0 ? (d.sold / d.open) * 100 : 0,
    })),
    rows,
  };
}
