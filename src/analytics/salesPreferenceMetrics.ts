import { ProductRow } from "../types/profileiq";
import { FilteredWorkbookSlice } from "./filterEngine";

export interface SalesAndPreferencesAnalytics {
  preferredCategories: Array<{ category: string; customers: number; sharePct: number }>;
  preferredPriceBands: Array<{ priceBand: string; customers: number; sharePct: number }>;
  categoryByAge: Array<{ ageGroup: string; topCategory: string; breakdown: Record<string, number> }>;
  categoryByGender: Array<{ gender: string; topCategory: string; breakdown: Record<string, number> }>;
  priceByBehaviour: Array<{ behaviour: string; topPriceBand: string; breakdown: Record<string, number> }>;
  cityPreferences: Array<{ city: string; topCategory: string; topPriceBand: string; customers: number }>;
  // Aggregate Product Sales (Sales_Lines joined to Product_Master via Product_ID)
  totalUnitsSold: number;
  netSalesInr: number;
  totalDiscountInr: number;
  avgSellingPriceInr: number;
  categorySales: Array<{
    category: string;
    unitsSold: number;
    netSalesInr: number;
    discountInr: number;
    avgSellingPriceInr: number;
    salesSharePct: number;
  }>;
  subcategorySales: Array<{
    subcategory: string;
    category: string;
    unitsSold: number;
    netSalesInr: number;
    avgSellingPriceInr: number;
  }>;
  brandSales: Array<{
    brand: string;
    unitsSold: number;
    netSalesInr: number;
    avgSellingPriceInr: number;
  }>;
  occasionSales: Array<{
    occasion: string;
    unitsSold: number;
    netSalesInr: number;
  }>;
  sizeSales: Array<{
    size: string;
    unitsSold: number;
    netSalesInr: number;
  }>;
  preferenceVsSalesComparison: Array<{
    category: string;
    statedPreferenceSharePct: number;
    aggregateSalesSharePct: number;
    gapPctPoints: number;
  }>;
}

export function computeSalesAndPreferenceMetrics(
  slice: FilteredWorkbookSlice,
  products: ProductRow[]
): SalesAndPreferencesAnalytics {
  const { customers, salesLines } = slice;
  const totalCust = customers.length;
  const prodMap = new Map(products.map((p) => [p.productId, p]));

  // 1. Customer Stated Preferences
  const catCount = new Map<string, number>();
  const bandCount = new Map<string, number>();
  const ageCatMap = new Map<string, Map<string, number>>();
  const genderCatMap = new Map<string, Map<string, number>>();
  const behBandMap = new Map<string, Map<string, number>>();
  const cityPrefMap = new Map<
    string,
    { count: number; cats: Map<string, number>; bands: Map<string, number> }
  >();

  for (const c of customers) {
    catCount.set(c.preferredCategory, (catCount.get(c.preferredCategory) ?? 0) + 1);
    bandCount.set(c.preferredPriceBand, (bandCount.get(c.preferredPriceBand) ?? 0) + 1);

    const ac = ageCatMap.get(c.ageGroup) ?? new Map<string, number>();
    ac.set(c.preferredCategory, (ac.get(c.preferredCategory) ?? 0) + 1);
    ageCatMap.set(c.ageGroup, ac);

    const gc = genderCatMap.get(c.gender) ?? new Map<string, number>();
    gc.set(c.preferredCategory, (gc.get(c.preferredCategory) ?? 0) + 1);
    genderCatMap.set(c.gender, gc);

    const bb = behBandMap.get(c.shoppingBehaviour) ?? new Map<string, number>();
    bb.set(c.preferredPriceBand, (bb.get(c.preferredPriceBand) ?? 0) + 1);
    behBandMap.set(c.shoppingBehaviour, bb);

    const cp = cityPrefMap.get(c.city) ?? {
      count: 0,
      cats: new Map(),
      bands: new Map(),
    };
    cp.count += 1;
    cp.cats.set(c.preferredCategory, (cp.cats.get(c.preferredCategory) ?? 0) + 1);
    cp.bands.set(c.preferredPriceBand, (cp.bands.get(c.preferredPriceBand) ?? 0) + 1);
    cityPrefMap.set(c.city, cp);
  }

  const preferredCategories = Array.from(catCount.entries())
    .map(([category, count]) => ({
      category,
      customers: count,
      sharePct: totalCust > 0 ? (count / totalCust) * 100 : 0,
    }))
    .sort((a, b) => b.customers - a.customers);

  const preferredPriceBands = Array.from(bandCount.entries())
    .map(([priceBand, count]) => ({
      priceBand,
      customers: count,
      sharePct: totalCust > 0 ? (count / totalCust) * 100 : 0,
    }))
    .sort((a, b) => b.customers - a.customers);

  const categoryByAge = Array.from(ageCatMap.entries())
    .map(([ageGroup, m]) => {
      const topCategory =
        Array.from(m.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—";
      return {
        ageGroup,
        topCategory,
        breakdown: Object.fromEntries(m.entries()),
      };
    })
    .sort((a, b) => a.ageGroup.localeCompare(b.ageGroup));

  const categoryByGender = Array.from(genderCatMap.entries()).map(([gender, m]) => ({
    gender,
    topCategory:
      Array.from(m.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—",
    breakdown: Object.fromEntries(m.entries()),
  }));

  const priceByBehaviour = Array.from(behBandMap.entries()).map(([behaviour, m]) => ({
    behaviour,
    topPriceBand:
      Array.from(m.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—",
    breakdown: Object.fromEntries(m.entries()),
  }));

  const cityPreferences = Array.from(cityPrefMap.entries())
    .map(([city, d]) => ({
      city,
      topCategory:
        Array.from(d.cats.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—",
      topPriceBand:
        Array.from(d.bands.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—",
      customers: d.count,
    }))
    .sort((a, b) => b.customers - a.customers);

  // 2. Aggregate Product Sales (Sales_Lines joined strictly via Product_ID -> Product_Master)
  let totalUnitsSold = 0;
  let netSalesInr = 0;
  let totalDiscountInr = 0;

  const catSalesMap = new Map<string, { units: number; net: number; disc: number }>();
  const subSalesMap = new Map<string, { category: string; units: number; net: number }>();
  const brandSalesMap = new Map<string, { units: number; net: number }>();
  const occSalesMap = new Map<string, { units: number; net: number }>();
  const sizeSalesMap = new Map<string, { units: number; net: number }>();

  for (const sl of salesLines) {
    const prod = prodMap.get(sl.productId);
    const category = prod?.category ?? "Unmatched Product";
    const subcategory = prod?.subcategory ?? "General";
    const brand = prod?.brand ?? "Unspecified";
    const occasion = prod?.occasion ?? "General";
    const size = sl.size || prod?.size || "Unspecified";

    totalUnitsSold += sl.unitsSold;
    netSalesInr += sl.lineNetAmountInr;
    totalDiscountInr += sl.discountAmountInr;

    const cs = catSalesMap.get(category) ?? { units: 0, net: 0, disc: 0 };
    cs.units += sl.unitsSold;
    cs.net += sl.lineNetAmountInr;
    cs.disc += sl.discountAmountInr;
    catSalesMap.set(category, cs);

    const subKey = `${category}|||${subcategory}`;
    const ss = subSalesMap.get(subKey) ?? { category, units: 0, net: 0 };
    ss.units += sl.unitsSold;
    ss.net += sl.lineNetAmountInr;
    subSalesMap.set(subKey, ss);

    const bs = brandSalesMap.get(brand) ?? { units: 0, net: 0 };
    bs.units += sl.unitsSold;
    bs.net += sl.lineNetAmountInr;
    brandSalesMap.set(brand, bs);

    const os = occSalesMap.get(occasion) ?? { units: 0, net: 0 };
    os.units += sl.unitsSold;
    os.net += sl.lineNetAmountInr;
    occSalesMap.set(occasion, os);

    const zs = sizeSalesMap.get(size) ?? { units: 0, net: 0 };
    zs.units += sl.unitsSold;
    zs.net += sl.lineNetAmountInr;
    sizeSalesMap.set(size, zs);
  }

  const avgSellingPriceInr = totalUnitsSold > 0 ? netSalesInr / totalUnitsSold : 0;

  const categorySales = Array.from(catSalesMap.entries())
    .map(([category, d]) => ({
      category,
      unitsSold: d.units,
      netSalesInr: d.net,
      discountInr: d.disc,
      avgSellingPriceInr: d.units > 0 ? d.net / d.units : 0,
      salesSharePct: netSalesInr > 0 ? (d.net / netSalesInr) * 100 : 0,
    }))
    .sort((a, b) => b.netSalesInr - a.netSalesInr);

  const subcategorySales = Array.from(subSalesMap.entries())
    .map(([k, d]) => ({
      subcategory: k.split("|||")[1],
      category: d.category,
      unitsSold: d.units,
      netSalesInr: d.net,
      avgSellingPriceInr: d.units > 0 ? d.net / d.units : 0,
    }))
    .sort((a, b) => b.netSalesInr - a.netSalesInr);

  const brandSales = Array.from(brandSalesMap.entries())
    .map(([brand, d]) => ({
      brand,
      unitsSold: d.units,
      netSalesInr: d.net,
      avgSellingPriceInr: d.units > 0 ? d.net / d.units : 0,
    }))
    .sort((a, b) => b.netSalesInr - a.netSalesInr);

  const occasionSales = Array.from(occSalesMap.entries())
    .map(([occasion, d]) => ({
      occasion,
      unitsSold: d.units,
      netSalesInr: d.net,
    }))
    .sort((a, b) => b.netSalesInr - a.netSalesInr);

  const sizeSales = Array.from(sizeSalesMap.entries())
    .map(([size, d]) => ({
      size,
      unitsSold: d.units,
      netSalesInr: d.net,
    }))
    .sort((a, b) => b.unitsSold - a.unitsSold);

  const allCats = new Set([
    ...preferredCategories.map((p) => p.category),
    ...categorySales.map((s) => s.category),
  ]);
  const prefShareMap = new Map(
    preferredCategories.map((p) => [p.category, p.sharePct])
  );
  const salesShareMap = new Map(
    categorySales.map((s) => [s.category, s.salesSharePct])
  );

  const preferenceVsSalesComparison = Array.from(allCats)
    .map((category) => {
      const stated = prefShareMap.get(category) ?? 0;
      const actual = salesShareMap.get(category) ?? 0;
      return {
        category,
        statedPreferenceSharePct: stated,
        aggregateSalesSharePct: actual,
        gapPctPoints: actual - stated,
      };
    })
    .sort((a, b) => b.aggregateSalesSharePct - a.aggregateSalesSharePct);

  return {
    preferredCategories,
    preferredPriceBands,
    categoryByAge,
    categoryByGender,
    priceByBehaviour,
    cityPreferences,
    totalUnitsSold,
    netSalesInr,
    totalDiscountInr,
    avgSellingPriceInr,
    categorySales,
    subcategorySales,
    brandSales,
    occasionSales,
    sizeSales,
    preferenceVsSalesComparison,
  };
}
