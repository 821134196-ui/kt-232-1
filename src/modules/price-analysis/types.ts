import type { DateRange } from '@/types';

export interface PriceFilter {
  projectId?: string;
  buildingId?: string;
  unitTypeId?: string;
  dateRange?: DateRange;
}

export interface PriceTrendPoint {
  date: string;
  label: string;
  count: number;
  avgPrice: number;
  avgPricePerSqm: number;
  avgDiscountRate: number;
  totalAmount: number;
}

export interface UnitTypePriceStat {
  unitTypeId: string;
  unitTypeName: string;
  bedrooms: number;
  area: number;
  listPrice: number;
  listPricePerSqm: number;
  avgActualPrice: number;
  avgActualPricePerSqm: number;
  avgDiscountRate: number;
  minPrice: number;
  maxPrice: number;
  soldCount: number;
  totalCount: number;
}

export interface PriceRangeSellThrough {
  priceRange: string;
  min: number;
  max: number;
  count: number;
  sold: number;
  available: number;
  sellThroughRate: number;
  avgPrice: number;
  velocity: number;
}

export interface PriceAnalysisResult {
  avgListPrice: number;
  avgListPricePerSqm: number;
  avgActualPrice: number;
  avgActualPricePerSqm: number;
  avgDiscountRate: number;
  maxDiscount: number;
  minDiscount: number;
  priceTrendWeekly: PriceTrendPoint[];
  priceTrendMonthly: PriceTrendPoint[];
  byUnitType: UnitTypePriceStat[];
  priceRangeAnalysis: PriceRangeSellThrough[];
  discountDistribution: Array<{ range: string; count: number; percentage: number }>;
}

export interface CompetitorComparisonItem {
  name: string;
  isSelf: boolean;
  distance: number;
  totalHouses: number;
  soldHouses: number;
  sellThroughRate: number;
  avgPrice: number;
  pricePerSqm: number;
  openDate: string;
  monthsOnMarket: number;
  avgMonthlySales: number;
  pricePositionIndex: number;
  salesPositionIndex: number;
  pricePosition: '低' | '中' | '高';
  salesPosition: '慢' | '中' | '快';
}

export interface CompetitorMatrix {
  items: CompetitorComparisonItem[];
  marketAvgPrice: number;
  marketAvgSellThrough: number;
  marketAvgMonthlySales: number;
  selfMarketShare: number;
  competitiveAdvantage: string[];
  competitiveDisadvantage: string[];
}
