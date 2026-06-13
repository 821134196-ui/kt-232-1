import type { DateRange, ChannelType } from '@/types';

export interface ChannelFilter {
  projectId?: string;
  dateRange?: DateRange;
  channelId?: string;
  channelType?: ChannelType;
}

export interface ChannelStatsItem {
  channelId: string;
  channelName: string;
  channelType: ChannelType;
  channelTypeLabel: string;
  cost: number;
  visitorCount: number;
  intentionCount: number;
  subscriberCount: number;
  signCount: number;
  visitorToIntentionRate: number;
  visitorToSubscriberRate: number;
  visitorToSignRate: number;
  intentionToSubscriberRate: number;
  subscriberToSignRate: number;
  costPerVisitor: number;
  costPerIntention: number;
  costPerSubscriber: number;
  costPerSign: number;
  signAmount: number;
  avgSignPrice: number;
  roi: number;
}

export interface FunnelStageData {
  name: string;
  count: number;
  amount: number;
  rate: number;
  avgValue: number;
}

export interface ConversionFunnelResult {
  stages: FunnelStageData[];
  visitorToSignRate: number;
  intentionToSignRate: number;
  subscriberToSignRate: number;
}

export interface BudgetBucket {
  range: string;
  min: number;
  max: number;
  count: number;
  percentage: number;
  avgIntention: number;
  signCount: number;
  signRate: number;
}

export interface AreaBucket {
  range: string;
  min: number;
  max: number;
  count: number;
  percentage: number;
  avgIntention: number;
  signCount: number;
  signRate: number;
}

export interface BudgetAreaPoint {
  budget: number;
  area: number;
  count: number;
  signCount: number;
  signRate: number;
}

export interface CustomerProfileResult {
  totalCustomers: number;
  avgBudget: number;
  medianBudget: number;
  avgArea: number;
  medianArea: number;
  avgIntention: number;
  budgetDistribution: BudgetBucket[];
  areaDistribution: AreaBucket[];
  budgetAreaScatter: BudgetAreaPoint[];
  byBedroomPreference: Record<string, { count: number; signCount: number; signRate: number }>;
}

export interface ChannelComparison {
  byType: Record<ChannelType, {
    typeLabel: string;
    channels: ChannelStatsItem[];
    totalCost: number;
    totalVisitors: number;
    totalSigns: number;
    totalSignAmount: number;
    avgCostPerSign: number;
    overallSignRate: number;
    roi: number;
  }>;
  ranking: ChannelStatsItem[];
  bestChannel: ChannelStatsItem | null;
  worstChannel: ChannelStatsItem | null;
}
