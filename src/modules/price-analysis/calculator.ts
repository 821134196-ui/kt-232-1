import dayjs from 'dayjs';
import type {
  DataSource,
  SaleRecord,
  House,
  Competitor,
} from '@/types';
import { HouseStatus } from '@/types';
import type {
  PriceFilter,
  PriceAnalysisResult,
  PriceTrendPoint,
  UnitTypePriceStat,
  PriceRangeSellThrough,
  CompetitorMatrix,
  CompetitorComparisonItem,
} from './types';
import { getRecentWeeks, getRecentMonths, isInRange } from '@/utils/date';
import { calcRate, avgBy } from '@/utils/calculation';

const SOLD_STATUSES: HouseStatus[] = [HouseStatus.SIGNED, HouseStatus.SOLD];

const DISCOUNT_RANGES = [
  { label: '无折扣(≥99折)', min: 0.99, max: 1.01 },
  { label: '97-99折', min: 0.97, max: 0.99 },
  { label: '95-97折', min: 0.95, max: 0.97 },
  { label: '93-95折', min: 0.93, max: 0.95 },
  { label: '9折以下', min: 0, max: 0.93 },
];

export class PriceAnalysisCalculator {
  private data: DataSource;

  constructor(data: DataSource) {
    this.data = data;
  }

  private getFilteredData(filter: PriceFilter): { houses: House[]; records: SaleRecord[] } {
    let houses = this.data.houses;

    if (filter.projectId) {
      const buildingIds = this.data.buildings
        .filter((b) => b.projectId === filter.projectId)
        .map((b) => b.id);
      houses = houses.filter((h) => buildingIds.includes(h.buildingId));
    }
    if (filter.buildingId) {
      houses = houses.filter((h) => h.buildingId === filter.buildingId);
    }
    if (filter.unitTypeId) {
      houses = houses.filter((h) => h.unitTypeId === filter.unitTypeId);
    }

    const houseIds = new Set(houses.map((h) => h.id));
    let records = this.data.saleRecords.filter((r) => houseIds.has(r.houseId));

    if (filter.dateRange) {
      records = records.filter(
        (r) => r.signDate && isInRange(r.signDate, filter.dateRange!.start, filter.dateRange!.end)
      );
    }

    return { houses, records };
  }

  calculatePriceAnalysis(filter: PriceFilter = {}): PriceAnalysisResult {
    const { houses, records } = this.getFilteredData(filter);

    const avgListPrice = avgBy(houses, 'listPrice');
    const soldHouses = houses.filter((h) => SOLD_STATUSES.includes(h.status));
    const avgActualPrice = avgBy(
      soldHouses.map((h) => ({ actualPrice: h.actualPrice ?? 0 })),
      'actualPrice'
    );

    const utMap = new Map(this.data.unitTypes.map((u) => [u.id, u]));
    const listPricesPerSqm = houses
      .map((h) => {
        const ut = utMap.get(h.unitTypeId);
        return ut ? h.listPrice / ut.area : 0;
      })
      .filter((v) => v > 0);
    const avgListPricePerSqm =
      listPricesPerSqm.length > 0
        ? listPricesPerSqm.reduce((a, b) => a + b, 0) / listPricesPerSqm.length
        : 0;

    const actualPricesPerSqm = soldHouses
      .map((h) => {
        const ut = utMap.get(h.unitTypeId);
        return ut && h.actualPrice ? h.actualPrice / ut.area : 0;
      })
      .filter((v) => v > 0);
    const avgActualPricePerSqm =
      actualPricesPerSqm.length > 0
        ? actualPricesPerSqm.reduce((a, b) => a + b, 0) / actualPricesPerSqm.length
        : 0;

    const discounts = records.map((r) => r.discountRate);
    const avgDiscountRate = discounts.length > 0
      ? discounts.reduce((a, b) => a + b, 0) / discounts.length
      : 1;
    const maxDiscount = discounts.length > 0 ? Math.max(...discounts) : 1;
    const minDiscount = discounts.length > 0 ? Math.min(...discounts) : 1;

    const recentWeeks = getRecentWeeks(12);
    const recentMonths = getRecentMonths(6);

    const buildTrendPoint = (
      dateKey: string,
      label: string,
      range: { start: string; end: string },
      sourceRecords: SaleRecord[]
    ): PriceTrendPoint => {
      const periodRecords = sourceRecords.filter(
        (r) => r.signDate && isInRange(r.signDate, range.start, range.end)
      );
      const count = periodRecords.length;
      const totalAmount = periodRecords.reduce((sum, r) => sum + r.totalPrice, 0);
      const avgPrice = count > 0 ? totalAmount / count : 0;
      const avgDiscount = count > 0
        ? periodRecords.reduce((sum, r) => sum + r.discountRate, 0) / count
        : 1;

      const avgPerSqmList = periodRecords
        .map((r) => {
          const house = this.data.houses.find((h) => h.id === r.houseId);
          const ut = house ? utMap.get(house.unitTypeId) : undefined;
          return ut ? r.totalPrice / ut.area : 0;
        })
        .filter((v) => v > 0);
      const avgPricePerSqm =
        avgPerSqmList.length > 0
          ? avgPerSqmList.reduce((a, b) => a + b, 0) / avgPerSqmList.length
          : 0;

      return {
        date: dateKey,
        label,
        count,
        avgPrice,
        avgPricePerSqm,
        avgDiscountRate: avgDiscount,
        totalAmount,
      };
    };

    const priceTrendWeekly = recentWeeks.map((w) =>
      buildTrendPoint(w.start, w.label, { start: w.start, end: w.end }, records)
    );
    const priceTrendMonthly = recentMonths.map((m) =>
      buildTrendPoint(m.start, m.label, { start: m.start, end: m.end }, records)
    );

    const byUnitType: UnitTypePriceStat[] = [];
    const unitTypeHouses = new Map<string, House[]>();
    for (const h of houses) {
      if (!unitTypeHouses.has(h.unitTypeId)) unitTypeHouses.set(h.unitTypeId, []);
      unitTypeHouses.get(h.unitTypeId)!.push(h);
    }

    for (const [utId, utHouses] of unitTypeHouses) {
      const ut = utMap.get(utId);
      if (!ut) continue;

      const soldUt = utHouses.filter((h) => SOLD_STATUSES.includes(h.status));
      const actualPrices = soldUt.map((h) => h.actualPrice || 0).filter((v) => v > 0);
      const unitRecords = records.filter((r) => {
        const house = this.data.houses.find((h) => h.id === r.houseId);
        return house?.unitTypeId === utId;
      });

      byUnitType.push({
        unitTypeId: utId,
        unitTypeName: ut.name,
        bedrooms: ut.bedrooms,
        area: ut.area,
        listPrice: ut.listPrice,
        listPricePerSqm: ut.listPrice / ut.area,
        avgActualPrice: actualPrices.length > 0
          ? actualPrices.reduce((a, b) => a + b, 0) / actualPrices.length
          : 0,
        avgActualPricePerSqm: actualPrices.length > 0
          ? actualPrices.reduce((a, b) => a + b, 0) / actualPrices.length / ut.area
          : 0,
        avgDiscountRate: unitRecords.length > 0
          ? unitRecords.reduce((sum, r) => sum + r.discountRate, 0) / unitRecords.length
          : 1,
        minPrice: actualPrices.length > 0 ? Math.min(...actualPrices) : 0,
        maxPrice: actualPrices.length > 0 ? Math.max(...actualPrices) : 0,
        soldCount: soldUt.length,
        totalCount: utHouses.length,
      });
    }

    const priceRangeBuckets = [
      { label: '200万以下', min: 0, max: 2000000 },
      { label: '200-300万', min: 2000000, max: 3000000 },
      { label: '300-500万', min: 3000000, max: 5000000 },
      { label: '500-800万', min: 5000000, max: 8000000 },
      { label: '800-1000万', min: 8000000, max: 10000000 },
      { label: '1000万以上', min: 10000000, max: Infinity },
    ];

    const priceRangeAnalysis: PriceRangeSellThrough[] = priceRangeBuckets.map((b) => {
      const matched = houses.filter(
        (h) => h.listPrice >= b.min && h.listPrice < b.max
      );
      const sold = matched.filter((h) => SOLD_STATUSES.includes(h.status)).length;
      const prices = matched.map((h) => h.listPrice);
      const avgPrice = prices.length > 0 ? prices.reduce((a, p) => a + p, 0) / prices.length : 0;

      return {
        priceRange: b.label,
        min: b.min,
        max: b.max,
        count: matched.length,
        sold,
        available: matched.length - sold,
        sellThroughRate: calcRate(sold, matched.length),
        avgPrice,
        velocity: 0,
      };
    });

    const discountDistribution = DISCOUNT_RANGES.map((r) => {
      const count = discounts.filter((d) => d >= r.min && d < r.max).length;
      return {
        range: r.label,
        count,
        percentage: calcRate(count, discounts.length),
      };
    });

    return {
      avgListPrice,
      avgListPricePerSqm,
      avgActualPrice,
      avgActualPricePerSqm,
      avgDiscountRate,
      maxDiscount,
      minDiscount,
      priceTrendWeekly,
      priceTrendMonthly,
      byUnitType,
      priceRangeAnalysis,
      discountDistribution,
    };
  }

  calculateCompetitorMatrix(projectId: string): CompetitorMatrix {
    const project = this.data.projects.find((p) => p.id === projectId);
    if (!project) {
      return {
        items: [],
        marketAvgPrice: 0,
        marketAvgSellThrough: 0,
        marketAvgMonthlySales: 0,
        selfMarketShare: 0,
        competitiveAdvantage: [],
        competitiveDisadvantage: [],
      };
    }

    const selfBuildingIds = this.data.buildings
      .filter((b) => b.projectId === projectId)
      .map((b) => b.id);
    const selfHouses = this.data.houses.filter((h) => selfBuildingIds.includes(h.buildingId));
    const selfSold = selfHouses.filter((h) => SOLD_STATUSES.includes(h.status)).length;
    const selfSellThrough = calcRate(selfSold, selfHouses.length);

    const selfPrices = selfHouses.filter((h) => h.actualPrice).map((h) => h.actualPrice!);
    const selfAvgPrice = selfPrices.length > 0
      ? selfPrices.reduce((a, b) => a + b, 0) / selfPrices.length
      : 0;

    const selfUtAreas = new Map<string, number>();
    for (const ut of this.data.unitTypes.filter((u) => u.projectId === projectId)) {
      selfUtAreas.set(ut.id, ut.area);
    }
    const selfPricesPerSqm = selfHouses
      .map((h) => {
        const area = selfUtAreas.get(h.unitTypeId);
        const price = h.actualPrice || h.listPrice;
        return area ? price / area : 0;
      })
      .filter((v) => v > 0);
    const selfAvgPricePerSqm = selfPricesPerSqm.length > 0
      ? selfPricesPerSqm.reduce((a, b) => a + b, 0) / selfPricesPerSqm.length
      : 0;

    const openDate = dayjs(project.openDate);
    const monthsOnMarket = Math.max(1, dayjs().diff(openDate, 'month'));
    const selfAvgMonthlySales = selfSold / monthsOnMarket;

    const items: CompetitorComparisonItem[] = [
      {
        name: project.name,
        isSelf: true,
        distance: 0,
        totalHouses: selfHouses.length,
        soldHouses: selfSold,
        sellThroughRate: selfSellThrough,
        avgPrice: selfAvgPrice,
        pricePerSqm: selfAvgPricePerSqm,
        openDate: project.openDate,
        monthsOnMarket,
        avgMonthlySales: selfAvgMonthlySales,
        pricePositionIndex: 0,
        salesPositionIndex: 0,
        pricePosition: '中',
        salesPosition: '中',
      },
    ];

    const competitors = this.data.competitors;
    for (const comp of competitors) {
      const compSellThrough = calcRate(comp.soldHouses, comp.totalHouses);
      const compMonths = Math.max(1, dayjs().diff(dayjs(comp.openDate), 'month'));
      items.push({
        name: comp.name,
        isSelf: false,
        distance: comp.distance,
        totalHouses: comp.totalHouses,
        soldHouses: comp.soldHouses,
        sellThroughRate: compSellThrough,
        avgPrice: comp.avgPrice,
        pricePerSqm: comp.avgPrice / 100,
        openDate: comp.openDate,
        monthsOnMarket: compMonths,
        avgMonthlySales: comp.soldHouses / compMonths,
        pricePositionIndex: 0,
        salesPositionIndex: 0,
        pricePosition: '中',
        salesPosition: '中',
      });
    }

    const allPrices = items.map((i) => i.pricePerSqm).filter((v) => v > 0);
    const allSellThrough = items.map((i) => i.sellThroughRate);
    const allMonthly = items.map((i) => i.avgMonthlySales);

    const marketAvgPrice = allPrices.length > 0
      ? allPrices.reduce((a, b) => a + b, 0) / allPrices.length
      : 0;
    const marketAvgSellThrough = allSellThrough.length > 0
      ? allSellThrough.reduce((a, b) => a + b, 0) / allSellThrough.length
      : 0;
    const marketAvgMonthlySales = allMonthly.length > 0
      ? allMonthly.reduce((a, b) => a + b, 0) / allMonthly.length
      : 0;

    for (const item of items) {
      item.pricePositionIndex = marketAvgPrice > 0 ? item.pricePerSqm / marketAvgPrice : 1;
      item.salesPositionIndex =
        marketAvgSellThrough > 0 ? item.sellThroughRate / marketAvgSellThrough : 1;
      item.pricePosition =
        item.pricePositionIndex < 0.95 ? '低' : item.pricePositionIndex > 1.05 ? '高' : '中';
      item.salesPosition =
        item.salesPositionIndex < 0.9 ? '慢' : item.salesPositionIndex > 1.1 ? '快' : '中';
    }

    const totalMarketHouses = items.reduce((sum, i) => sum + i.totalHouses, 0);
    const selfMarketShare = totalMarketHouses > 0 ? selfHouses.length / totalMarketHouses : 0;

    const competitiveAdvantage: string[] = [];
    const competitiveDisadvantage: string[] = [];

    if (selfSellThrough > marketAvgSellThrough) {
      competitiveAdvantage.push(`去化率高于市场平均 ${((selfSellThrough - marketAvgSellThrough) * 100).toFixed(1)}%`);
    } else {
      competitiveDisadvantage.push(`去化率低于市场平均 ${((marketAvgSellThrough - selfSellThrough) * 100).toFixed(1)}%`);
    }
    if (selfAvgPricePerSqm < marketAvgPrice) {
      competitiveAdvantage.push('单价具有竞争力');
    } else if (selfAvgPricePerSqm > marketAvgPrice * 1.1) {
      competitiveDisadvantage.push('单价偏高');
    }
    if (selfAvgMonthlySales > marketAvgMonthlySales) {
      competitiveAdvantage.push('月均去化速度领先');
    } else {
      competitiveDisadvantage.push('月均去化速度落后');
    }

    return {
      items,
      marketAvgPrice,
      marketAvgSellThrough,
      marketAvgMonthlySales,
      selfMarketShare,
      competitiveAdvantage,
      competitiveDisadvantage,
    };
  }
}

export function createPriceAnalysisCalculator(data: DataSource): PriceAnalysisCalculator {
  return new PriceAnalysisCalculator(data);
}
