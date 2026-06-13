import type { WeeklyReport, Alert } from '@/types';
import type { CompetitorComparisonItem } from '@/modules/price-analysis/types';

export interface ReportDateRange {
  start: string;
  end: string;
  label: string;
}

export interface WeeklyReportKPI {
  totalHouses: number;
  soldHouses: number;
  availableHouses: number;
  sellThroughRate: number;
  weeklySales: number;
  weeklySalesGrowth: number;
  monthlySales: number;
  paymentReceived: number;
  paymentReceivable: number;
  paymentRate: number;
  overdueAmount: number;
  overdueCount: number;
  newCustomers: number;
  signCustomers: number;
  avgSignPrice: number;
}

export interface SalesTrendPoint {
  date: string;
  label: string;
  count: number;
  amount: number;
  cumulativeCount: number;
  cumulativeAmount: number;
}

export interface PaymentTrendPoint {
  date: string;
  label: string;
  received: number;
  receivable: number;
  cumulativeReceived: number;
}

export interface BuildingPerformance {
  buildingName: string;
  total: number;
  sold: number;
  available: number;
  rate: number;
  weeklySales: number;
  avgPrice: number;
}

export interface UnitTypePerformance {
  unitTypeName: string;
  bedrooms: number;
  area: number;
  total: number;
  sold: number;
  available: number;
  sellThroughRate: number;
  avgPrice: number;
  avgDiscount: number;
}

export interface ChannelPerformance {
  channelName: string;
  channelType: string;
  cost: number;
  visitors: number;
  signs: number;
  conversionRate: number;
  costPerSign: number;
  signAmount: number;
  roi: number;
}

export interface WeeklyReportData {
  period: ReportDateRange;
  generatedAt: string;
  projectName: string;
  kpis: WeeklyReportKPI;
  salesTrendWeekly: SalesTrendPoint[];
  salesTrendMonthly: SalesTrendPoint[];
  paymentTrend: PaymentTrendPoint[];
  buildingPerformance: BuildingPerformance[];
  unitTypePerformance: UnitTypePerformance[];
  channelPerformance: ChannelPerformance[];
  topPerformers: UnitTypePerformance[];
  slowMovers: UnitTypePerformance[];
  alerts: Alert[];
  competitorMatrix: CompetitorComparisonItem[];
  summaryText: string;
  recommendations: string[];
}

export type ExportFormat = 'xlsx' | 'csv' | 'pdf';

export interface ExportOptions {
  format: ExportFormat;
  filename?: string;
  includeCharts?: boolean;
  sheets?: string[];
}

export interface CSVRow {
  [key: string]: string | number | boolean;
}
