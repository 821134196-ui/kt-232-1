import type { DateRange } from '@/types';

export interface VelocityFilter {
  projectId?: string;
  buildingId?: string;
  unitTypeId?: string;
  dateRange?: DateRange;
}

export interface WeeklySalesPoint {
  weekStart: string;
  weekEnd: string;
  weekLabel: string;
  count: number;
  cumulativeCount: number;
  avgPrice: number;
  amount: number;
}

export interface MonthlySalesPoint {
  month: string;
  monthLabel: string;
  count: number;
  cumulativeCount: number;
  avgPrice: number;
  amount: number;
}

export interface SalesVelocityTrend {
  weekly: WeeklySalesPoint[];
  monthly: MonthlySalesPoint[];
  weeklyAvg4w: number;
  weeklyAvg8w: number;
  monthlyAvg3m: number;
  monthlyAvg6m: number;
  projectedMonthly: number;
  remainingHouses: number;
  projectedClearPeriodWeeks: number;
  projectedClearPeriodMonths: number;
}

export interface UnitTypeComparisonItem {
  unitTypeId: string;
  unitTypeName: string;
  bedrooms: number;
  area: number;
  total: number;
  sold: number;
  available: number;
  sellThroughRate: number;
  weeklyAvg: number;
  monthlyAvg: number;
  avgPrice: number;
  avgDiscount: number;
  projectedClearWeeks: number;
}

export interface FloorPreferenceDetail {
  floor: number;
  total: number;
  sold: number;
  available: number;
  sellThroughRate: number;
  avgPrice: number;
  avgPricePerSqm: number;
}

export interface FloorZoneStats {
  zone: 'low' | 'mid' | 'high';
  floorRange: string;
  total: number;
  sold: number;
  sellThroughRate: number;
  avgPrice: number;
}

export interface FloorPreferenceResult {
  byFloor: FloorPreferenceDetail[];
  byZone: FloorZoneStats[];
  goldenFloors: number[];
  slowFloors: number[];
  priceGradient: number[];
}
