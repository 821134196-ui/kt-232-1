import dayjs from 'dayjs';
import isoWeek from 'dayjs/plugin/isoWeek';
import type { DataSource, SaleRecord, House } from '@/types';
import { HouseStatus } from '@/types';
import type {
  VelocityFilter,
  SalesVelocityTrend,
  WeeklySalesPoint,
  MonthlySalesPoint,
  UnitTypeComparisonItem,
  FloorPreferenceResult,
  FloorPreferenceDetail,
  FloorZoneStats,
} from './types';
import { getRecentWeeks, getRecentMonths, isInRange } from '@/utils/date';
import { calcRate, avgBy, sumBy } from '@/utils/calculation';

dayjs.extend(isoWeek);

const SOLD_STATUSES: HouseStatus[] = [HouseStatus.SIGNED, HouseStatus.SOLD];

export class SalesVelocityCalculator {
  private data: DataSource;

  constructor(data: DataSource) {
    this.data = data;
  }

  private getFilteredHouses(filter: VelocityFilter): House[] {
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

    return houses;
  }

  private getFilteredSaleRecords(filter: VelocityFilter): SaleRecord[] {
    const houseIds = new Set(this.getFilteredHouses(filter).map((h) => h.id));
    let records = this.data.saleRecords.filter((r) => houseIds.has(r.houseId));

    if (filter.dateRange) {
      records = records.filter((r) =>
        isInRange(r.subscribeDate, filter.dateRange!.start, filter.dateRange!.end)
      );
    }

    return records;
  }

  private getHouseSaleRecord(houseId: string): SaleRecord | undefined {
    return this.data.saleRecords.find((r) => r.houseId === houseId);
  }

  calculateSalesVelocity(filter: VelocityFilter = {}): SalesVelocityTrend {
    const records = this.getFilteredSaleRecords(filter);
    const houses = this.getFilteredHouses(filter);
    const remainingHouses = houses.filter((h) => !SOLD_STATUSES.includes(h.status)).length;

    const recentWeeks = getRecentWeeks(12);
    const recentMonths = getRecentMonths(6);

    const weekly: WeeklySalesPoint[] = recentWeeks.map((week) => {
      const weekRecords = records.filter((r) =>
        isInRange(r.subscribeDate, week.start, week.end)
      );
      const count = weekRecords.length;
      const amount = weekRecords.reduce((sum, r) => sum + r.totalPrice, 0);
      const avgPrice = count > 0 ? amount / count : 0;
      return {
        weekStart: week.start,
        weekEnd: week.end,
        weekLabel: week.label,
        count,
        cumulativeCount: 0,
        avgPrice,
        amount,
      };
    });

    let cumWeekly = 0;
    weekly.forEach((w) => {
      cumWeekly += w.count;
      w.cumulativeCount = cumWeekly;
    });

    const monthly: MonthlySalesPoint[] = recentMonths.map((month) => {
      const monthRecords = records.filter((r) =>
        isInRange(r.subscribeDate, month.start, month.end)
      );
      const count = monthRecords.length;
      const amount = monthRecords.reduce((sum, r) => sum + r.totalPrice, 0);
      const avgPrice = count > 0 ? amount / count : 0;
      return {
        month: month.start,
        monthLabel: month.label,
        count,
        cumulativeCount: 0,
        avgPrice,
        amount,
      };
    });

    let cumMonthly = 0;
    monthly.forEach((m) => {
      cumMonthly += m.count;
      m.cumulativeCount = cumMonthly;
    });

    const weeklyCounts = weekly.map((w) => w.count);
    const monthlyCounts = monthly.map((m) => m.count);

    const weeklyAvg4w =
      weeklyCounts.length >= 4
        ? weeklyCounts.slice(-4).reduce((a, b) => a + b, 0) / 4
        : weeklyCounts.length > 0
        ? weeklyCounts.reduce((a, b) => a + b, 0) / weeklyCounts.length
        : 0;

    const weeklyAvg8w =
      weeklyCounts.length >= 8
        ? weeklyCounts.slice(-8).reduce((a, b) => a + b, 0) / 8
        : weeklyAvg4w;

    const monthlyAvg3m =
      monthlyCounts.length >= 3
        ? monthlyCounts.slice(-3).reduce((a, b) => a + b, 0) / 3
        : monthlyCounts.length > 0
        ? monthlyCounts.reduce((a, b) => a + b, 0) / monthlyCounts.length
        : 0;

    const monthlyAvg6m =
      monthlyCounts.length >= 6
        ? monthlyCounts.slice(-6).reduce((a, b) => a + b, 0) / 6
        : monthlyAvg3m;

    const projectedMonthly = monthlyAvg3m > 0 ? monthlyAvg3m : weeklyAvg4w * 4;
    const projectedClearPeriodWeeks = weeklyAvg4w > 0 ? Math.ceil(remainingHouses / weeklyAvg4w) : 0;
    const projectedClearPeriodMonths = projectedMonthly > 0 ? Math.ceil(remainingHouses / projectedMonthly) : 0;

    return {
      weekly,
      monthly,
      weeklyAvg4w,
      weeklyAvg8w,
      monthlyAvg3m,
      monthlyAvg6m,
      projectedMonthly,
      remainingHouses,
      projectedClearPeriodWeeks,
      projectedClearPeriodMonths,
    };
  }

  calculateUnitTypeComparison(filter: VelocityFilter = {}): UnitTypeComparisonItem[] {
    const houses = this.getFilteredHouses(filter);
    const velocity = this.calculateSalesVelocity(filter);

    const unitTypeMap = new Map<string, House[]>();
    for (const house of houses) {
      if (!unitTypeMap.has(house.unitTypeId)) {
        unitTypeMap.set(house.unitTypeId, []);
      }
      unitTypeMap.get(house.unitTypeId)!.push(house);
    }

    const result: UnitTypeComparisonItem[] = [];

    for (const [unitTypeId, unitHouses] of unitTypeMap) {
      const unitType = this.data.unitTypes.find((u) => u.id === unitTypeId);
      if (!unitType) continue;

      const total = unitHouses.length;
      const sold = unitHouses.filter((h) => SOLD_STATUSES.includes(h.status)).length;
      const available = total - sold;
      const sellThroughRate = calcRate(sold, total);

      const soldRecords = unitHouses
        .map((h) => this.getHouseSaleRecord(h.id))
        .filter(Boolean) as SaleRecord[];

      const unitTypeFilter = { ...filter, unitTypeId };
      const unitVelocity = this.calculateSalesVelocity(unitTypeFilter);
      const weeklyAvg = unitVelocity.weeklyAvg4w;
      const monthlyAvg = unitVelocity.monthlyAvg3m;

      const avgPrice = avgBy(soldRecords, 'totalPrice');
      const avgDiscount = soldRecords.length > 0
        ? soldRecords.reduce((sum, r) => sum + r.discountRate, 0) / soldRecords.length
        : 1;

      const projectedClearWeeks = weeklyAvg > 0 ? Math.ceil(available / weeklyAvg) : 0;

      result.push({
        unitTypeId,
        unitTypeName: unitType.name,
        bedrooms: unitType.bedrooms,
        area: unitType.area,
        total,
        sold,
        available,
        sellThroughRate,
        weeklyAvg,
        monthlyAvg,
        avgPrice,
        avgDiscount,
        projectedClearWeeks,
      });
    }

    return result.sort((a, b) => b.sellThroughRate - a.sellThroughRate);
  }

  calculateFloorPreference(buildingId: string): FloorPreferenceResult {
    const building = this.data.buildings.find((b) => b.id === buildingId);
    if (!building) {
      return {
        byFloor: [],
        byZone: [],
        goldenFloors: [],
        slowFloors: [],
        priceGradient: [],
      };
    }

    const houses = this.data.houses.filter((h) => h.buildingId === buildingId);
    const totalFloors = building.floors;

    const floorMap = new Map<number, House[]>();
    for (const house of houses) {
      if (!floorMap.has(house.floor)) {
        floorMap.set(house.floor, []);
      }
      floorMap.get(house.floor)!.push(house);
    }

    const byFloor: FloorPreferenceDetail[] = [];
    for (let f = 1; f <= totalFloors; f++) {
      const floorHouses = floorMap.get(f) || [];
      const total = floorHouses.length;
      const sold = floorHouses.filter((h) => SOLD_STATUSES.includes(h.status)).length;
      const available = total - sold;
      const sellThroughRate = calcRate(sold, total);

      const soldRecords = floorHouses
        .map((h) => this.getHouseSaleRecord(h.id))
        .filter(Boolean) as SaleRecord[];

      const unitType = this.data.unitTypes.find((u) =>
        floorHouses.length > 0 ? u.id === floorHouses[0].unitTypeId : false
      );
      const area = unitType?.area || 0;

      const avgPrice = avgBy(soldRecords, 'totalPrice');
      const avgPricePerSqm = area > 0 ? avgPrice / area : 0;

      byFloor.push({
        floor: f,
        total,
        sold,
        available,
        sellThroughRate,
        avgPrice,
        avgPricePerSqm,
      });
    }

    const lowFloorEnd = Math.ceil(totalFloors * 0.33);
    const midFloorEnd = Math.ceil(totalFloors * 0.66);

    const zoneRanges = [
      { zone: 'low' as const, start: 1, end: lowFloorEnd },
      { zone: 'mid' as const, start: lowFloorEnd + 1, end: midFloorEnd },
      { zone: 'high' as const, start: midFloorEnd + 1, end: totalFloors },
    ];

    const byZone: FloorZoneStats[] = zoneRanges.map(({ zone, start, end }) => {
      const zoneFloors = byFloor.filter((f) => f.floor >= start && f.floor <= end);
      const total = sumBy(zoneFloors, 'total');
      const sold = sumBy(zoneFloors, 'sold');
      const sellThroughRate = calcRate(sold, total);
      const priced = zoneFloors.filter((f) => f.avgPrice > 0);
      const avgPrice = priced.length > 0
        ? priced.reduce((sum, f) => sum + f.avgPrice, 0) / priced.length
        : 0;

      return {
        zone,
        floorRange: `${start}-${end}层`,
        total,
        sold,
        sellThroughRate,
        avgPrice,
      };
    });

    const avgSellThrough = byFloor.length > 0
      ? byFloor.reduce((sum, f) => sum + f.sellThroughRate, 0) / byFloor.length
      : 0;

    const goldenFloors = byFloor
      .filter((f) => f.total > 0 && f.sellThroughRate >= avgSellThrough * 1.2)
      .map((f) => f.floor);

    const slowFloors = byFloor
      .filter((f) => f.total > 0 && f.sellThroughRate <= avgSellThrough * 0.6 && f.sellThroughRate < 0.5)
      .map((f) => f.floor);

    const validPrices = byFloor
      .filter((f) => f.avgPricePerSqm > 0)
      .map((f) => f.avgPricePerSqm);

    const priceGradient: number[] = [];
    for (let i = 1; i < validPrices.length; i++) {
      if (validPrices[i - 1] > 0) {
        priceGradient.push(((validPrices[i] - validPrices[i - 1]) / validPrices[i - 1]) * 100);
      } else {
        priceGradient.push(0);
      }
    }

    return {
      byFloor,
      byZone,
      goldenFloors,
      slowFloors,
      priceGradient,
    };
  }

  calculateTargetAchievement(projectId: string): {
    monthlyTarget: number;
    actualMonthly: number;
    achievementRate: number;
    targetSellThrough: number;
    actualSellThrough: number;
    sellThroughGap: number;
  } {
    const project = this.data.projects.find((p) => p.id === projectId);
    if (!project) {
      return {
        monthlyTarget: 0,
        actualMonthly: 0,
        achievementRate: 0,
        targetSellThrough: 0,
        actualSellThrough: 0,
        sellThroughGap: 0,
      };
    }

    const velocity = this.calculateSalesVelocity({ projectId });
    const actualMonthly = velocity.monthlyAvg3m;

    const houses = this.getFilteredHouses({ projectId });
    const total = houses.length;
    const sold = houses.filter((h) => SOLD_STATUSES.includes(h.status)).length;
    const actualSellThrough = calcRate(sold, total);

    const openDate = dayjs(project.openDate);
    const monthsElapsed = dayjs().diff(openDate, 'month');
    const targetSellThrough = project.targetSellThroughRate;

    const achievementRate = project.monthlyTarget > 0 ? actualMonthly / project.monthlyTarget : 0;
    const sellThroughGap = actualSellThrough - targetSellThrough;

    return {
      monthlyTarget: project.monthlyTarget,
      actualMonthly,
      achievementRate,
      targetSellThrough,
      actualSellThrough,
      sellThroughGap,
    };
  }
}

export function createSalesVelocityCalculator(data: DataSource): SalesVelocityCalculator {
  return new SalesVelocityCalculator(data);
}
