import type {
  DataSource,
  Channel,
  Customer,
  SaleRecord,
  ChannelType,
  House,
} from '@/types';
import type {
  ChannelFilter,
  ChannelStatsItem,
  ConversionFunnelResult,
  FunnelStageData,
  CustomerProfileResult,
  BudgetBucket,
  AreaBucket,
  BudgetAreaPoint,
  ChannelComparison,
} from './types';
import { isInRange } from '@/utils/date';
import { calcRate, calcMedian } from '@/utils/calculation';

const CHANNEL_TYPE_LABELS: Record<ChannelType, string> = {
  ONLINE: '线上渠道',
  OFFLINE: '线下门店',
  AGENT: '中介代理',
  REFERRAL: '老带新',
  OTHER: '其他渠道',
};

const DEFAULT_BUDGET_BUCKETS = [
  { label: '200万以下', min: 0, max: 2000000 },
  { label: '200-300万', min: 2000000, max: 3000000 },
  { label: '300-500万', min: 3000000, max: 5000000 },
  { label: '500-800万', min: 5000000, max: 8000000 },
  { label: '800-1000万', min: 8000000, max: 10000000 },
  { label: '1000万以上', min: 10000000, max: Infinity },
];

const DEFAULT_AREA_BUCKETS = [
  { label: '60㎡以下', min: 0, max: 60 },
  { label: '60-90㎡', min: 60, max: 90 },
  { label: '90-120㎡', min: 90, max: 120 },
  { label: '120-144㎡', min: 120, max: 144 },
  { label: '144-180㎡', min: 144, max: 180 },
  { label: '180㎡以上', min: 180, max: Infinity },
];

export class ChannelFunnelCalculator {
  private data: DataSource;

  constructor(data: DataSource) {
    this.data = data;
  }

  private getFilteredCustomers(filter: ChannelFilter): Customer[] {
    let customers = this.data.customers;

    if (filter.channelId) {
      customers = customers.filter((c) => c.channelId === filter.channelId);
    }

    if (filter.channelType) {
      const channelIds = this.data.channels
        .filter((ch) => ch.type === filter.channelType)
        .map((ch) => ch.id);
      customers = customers.filter((c) => channelIds.includes(c.channelId));
    }

    if (filter.dateRange) {
      customers = customers.filter((c) =>
        isInRange(c.visitDate, filter.dateRange!.start, filter.dateRange!.end)
      );
    }

    if (filter.projectId) {
      const buildingIds = this.data.buildings
        .filter((b) => b.projectId === filter.projectId)
        .map((b) => b.id);
      const houseIds = new Set(
        this.data.houses.filter((h) => buildingIds.includes(h.buildingId)).map((h) => h.id)
      );
      const customerIds = new Set(
        this.data.saleRecords
          .filter((r) => houseIds.has(r.houseId))
          .map((r) => r.customerId)
      );
      customers = customers.filter((c) => customerIds.has(c.id));
    }

    return customers;
  }

  private getCustomerChannel(customerId: string): Channel | undefined {
    const customer = this.data.customers.find((c) => c.id === customerId);
    if (!customer) return undefined;
    return this.data.channels.find((ch) => ch.id === customer.channelId);
  }

  private getCustomerSaleRecords(customerId: string): SaleRecord[] {
    return this.data.saleRecords.filter((r) => r.customerId === customerId);
  }

  calculateChannelStats(filter: ChannelFilter = {}): ChannelStatsItem[] {
    const channels = filter.channelId
      ? this.data.channels.filter((ch) => ch.id === filter.channelId)
      : filter.channelType
      ? this.data.channels.filter((ch) => ch.type === filter.channelType)
      : this.data.channels;

    const result: ChannelStatsItem[] = [];

    for (const channel of channels) {
      const channelFilter = { ...filter, channelId: channel.id, channelType: undefined };
      const customers = this.getFilteredCustomers(channelFilter);

      const visitorCount = customers.length;
      const intentionCount = customers.filter((c) => c.intentionLevel >= 3).length;

      const customerIds = new Set(customers.map((c) => c.id));
      const saleRecords = this.data.saleRecords.filter((r) => customerIds.has(r.customerId));

      const subscriberCount = saleRecords.length;
      const signCount = saleRecords.filter((r) => r.signDate).length;
      const signAmount = saleRecords
        .filter((r) => r.signDate)
        .reduce((sum, r) => sum + r.totalPrice, 0);

      const visitorToIntentionRate = calcRate(intentionCount, visitorCount);
      const visitorToSubscriberRate = calcRate(subscriberCount, visitorCount);
      const visitorToSignRate = calcRate(signCount, visitorCount);
      const intentionToSubscriberRate = calcRate(subscriberCount, intentionCount);
      const subscriberToSignRate = calcRate(signCount, subscriberCount);

      const cost = channel.cost;
      const costPerVisitor = calcRate(cost, visitorCount);
      const costPerIntention = calcRate(cost, intentionCount);
      const costPerSubscriber = calcRate(cost, subscriberCount);
      const costPerSign = calcRate(cost, signCount);
      const avgSignPrice = calcRate(signAmount, signCount);
      const roi = cost > 0 ? signAmount / cost : 0;

      result.push({
        channelId: channel.id,
        channelName: channel.name,
        channelType: channel.type,
        channelTypeLabel: CHANNEL_TYPE_LABELS[channel.type],
        cost,
        visitorCount,
        intentionCount,
        subscriberCount,
        signCount,
        visitorToIntentionRate,
        visitorToSubscriberRate,
        visitorToSignRate,
        intentionToSubscriberRate,
        subscriberToSignRate,
        costPerVisitor,
        costPerIntention,
        costPerSubscriber,
        costPerSign,
        signAmount,
        avgSignPrice,
        roi,
      });
    }

    return result.sort((a, b) => b.signCount - a.signCount);
  }

  calculateConversionFunnel(filter: ChannelFilter = {}): ConversionFunnelResult {
    const customers = this.getFilteredCustomers(filter);
    const customerIds = new Set(customers.map((c) => c.id));
    const saleRecords = this.data.saleRecords.filter((r) => customerIds.has(r.customerId));

    const visitorCount = customers.length;
    const intentionCount = customers.filter((c) => c.intentionLevel >= 3).length;
    const highIntentionCount = customers.filter((c) => c.intentionLevel >= 4).length;
    const subscriberCount = saleRecords.length;
    const signCount = saleRecords.filter((r) => r.signDate).length;
    const fullyPaidCount = saleRecords.filter((r) => r.status === 'FULLY_PAID').length;

    const subscribeAmount = saleRecords.reduce((sum, r) => sum + r.totalPrice, 0);
    const signAmount = saleRecords.filter((r) => r.signDate).reduce((sum, r) => sum + r.totalPrice, 0);
    const fullyPaidAmount = saleRecords
      .filter((r) => r.status === 'FULLY_PAID')
      .reduce((sum, r) => sum + r.totalPrice, 0);

    const stages: FunnelStageData[] = [
      {
        name: '来访客户',
        count: visitorCount,
        amount: 0,
        rate: 1,
        avgValue: 0,
      },
      {
        name: '意向客户',
        count: intentionCount,
        amount: 0,
        rate: calcRate(intentionCount, visitorCount),
        avgValue: 0,
      },
      {
        name: '高意向客户',
        count: highIntentionCount,
        amount: 0,
        rate: calcRate(highIntentionCount, visitorCount),
        avgValue: 0,
      },
      {
        name: '认购',
        count: subscriberCount,
        amount: subscribeAmount,
        rate: calcRate(subscriberCount, visitorCount),
        avgValue: calcRate(subscribeAmount, subscriberCount),
      },
      {
        name: '签约',
        count: signCount,
        amount: signAmount,
        rate: calcRate(signCount, visitorCount),
        avgValue: calcRate(signAmount, signCount),
      },
      {
        name: '全额回款',
        count: fullyPaidCount,
        amount: fullyPaidAmount,
        rate: calcRate(fullyPaidCount, visitorCount),
        avgValue: calcRate(fullyPaidAmount, fullyPaidCount),
      },
    ];

    return {
      stages,
      visitorToSignRate: calcRate(signCount, visitorCount),
      intentionToSignRate: calcRate(signCount, intentionCount),
      subscriberToSignRate: calcRate(signCount, subscriberCount),
    };
  }

  calculateCustomerProfile(filter: ChannelFilter = {}): CustomerProfileResult {
    const customers = this.getFilteredCustomers(filter);
    const customerIds = new Set(customers.map((c) => c.id));
    const saleRecords = this.data.saleRecords.filter((r) => customerIds.has(r.customerId));
    const signedCustomerIds = new Set(
      saleRecords.filter((r) => r.signDate).map((r) => r.customerId)
    );

    const totalCustomers = customers.length;
    const budgets = customers.map((c) => (c.budgetMin + c.budgetMax) / 2);
    const areas = customers.map((c) => c.preferredArea);
    const intentions = customers.map((c) => c.intentionLevel);

    const avgBudget = budgets.length > 0 ? budgets.reduce((a, b) => a + b, 0) / budgets.length : 0;
    const medianBudget = calcMedian(budgets);
    const avgArea = areas.length > 0 ? areas.reduce((a, b) => a + b, 0) / areas.length : 0;
    const medianArea = calcMedian(areas);
    const avgIntention =
      intentions.length > 0 ? intentions.reduce((a, b) => a + b, 0) / intentions.length : 0;

    const budgetDistribution: BudgetBucket[] = DEFAULT_BUDGET_BUCKETS.map((bucket) => {
      const matched = customers.filter((c) => {
        const avg = (c.budgetMin + c.budgetMax) / 2;
        return avg >= bucket.min && avg < bucket.max;
      });
      const signCount = matched.filter((c) => signedCustomerIds.has(c.id)).length;
      return {
        range: bucket.label,
        min: bucket.min,
        max: bucket.max,
        count: matched.length,
        percentage: calcRate(matched.length, totalCustomers),
        avgIntention:
          matched.length > 0
            ? matched.reduce((sum, c) => sum + c.intentionLevel, 0) / matched.length
            : 0,
        signCount,
        signRate: calcRate(signCount, matched.length),
      };
    });

    const areaDistribution: AreaBucket[] = DEFAULT_AREA_BUCKETS.map((bucket) => {
      const matched = customers.filter(
        (c) => c.preferredArea >= bucket.min && c.preferredArea < bucket.max
      );
      const signCount = matched.filter((c) => signedCustomerIds.has(c.id)).length;
      return {
        range: bucket.label,
        min: bucket.min,
        max: bucket.max,
        count: matched.length,
        percentage: calcRate(matched.length, totalCustomers),
        avgIntention:
          matched.length > 0
            ? matched.reduce((sum, c) => sum + c.intentionLevel, 0) / matched.length
            : 0,
        signCount,
        signRate: calcRate(signCount, matched.length),
      };
    });

    const budgetAreaGrid = new Map<string, BudgetAreaPoint>();
    for (const budgetBucket of DEFAULT_BUDGET_BUCKETS.slice(0, 4)) {
      for (const areaBucket of DEFAULT_AREA_BUCKETS.slice(0, 4)) {
        const key = `${budgetBucket.label}-${areaBucket.label}`;
        const matched = customers.filter((c) => {
          const avgBudget = (c.budgetMin + c.budgetMax) / 2;
          return (
            avgBudget >= budgetBucket.min &&
            avgBudget < budgetBucket.max &&
            c.preferredArea >= areaBucket.min &&
            c.preferredArea < areaBucket.max
          );
        });
        const signCount = matched.filter((c) => signedCustomerIds.has(c.id)).length;
        budgetAreaGrid.set(key, {
          budget: (budgetBucket.min + budgetBucket.max) / 2 / 10000,
          area: (areaBucket.min + areaBucket.max) / 2,
          count: matched.length,
          signCount,
          signRate: calcRate(signCount, matched.length),
        });
      }
    }
    const budgetAreaScatter = Array.from(budgetAreaGrid.values()).filter((p) => p.count > 0);

    const byBedroomPreference: Record<string, { count: number; signCount: number; signRate: number }> = {};
    const unitTypeMap = new Map(this.data.unitTypes.map((u) => [u.id, u]));

    for (const customer of customers) {
      const customerSales = this.getCustomerSaleRecords(customer.id);
      let bedroomKey = '未明确';
      if (customerSales.length > 0) {
        const house = this.data.houses.find((h) => h.id === customerSales[0].houseId);
        if (house) {
          const ut = unitTypeMap.get(house.unitTypeId);
          if (ut) bedroomKey = `${ut.bedrooms}室`;
        }
      }
      if (!byBedroomPreference[bedroomKey]) {
        byBedroomPreference[bedroomKey] = { count: 0, signCount: 0, signRate: 0 };
      }
      byBedroomPreference[bedroomKey].count++;
      if (signedCustomerIds.has(customer.id)) {
        byBedroomPreference[bedroomKey].signCount++;
      }
    }

    for (const key of Object.keys(byBedroomPreference)) {
      const v = byBedroomPreference[key];
      v.signRate = calcRate(v.signCount, v.count);
    }

    return {
      totalCustomers,
      avgBudget,
      medianBudget,
      avgArea,
      medianArea,
      avgIntention,
      budgetDistribution,
      areaDistribution,
      budgetAreaScatter,
      byBedroomPreference,
    };
  }

  calculateChannelComparison(filter: ChannelFilter = {}): ChannelComparison {
    const stats = this.calculateChannelStats(filter);
    const byType: ChannelComparison['byType'] = {} as ChannelComparison['byType'];
    const typeMap: Record<ChannelType, ChannelStatsItem[]> = {
      ONLINE: [],
      OFFLINE: [],
      AGENT: [],
      REFERRAL: [],
      OTHER: [],
    };

    for (const s of stats) {
      typeMap[s.channelType].push(s);
    }

    for (const [type, items] of Object.entries(typeMap) as [ChannelType, ChannelStatsItem[]][]) {
      if (items.length === 0) continue;
      const totalCost = items.reduce((sum, i) => sum + i.cost, 0);
      const totalVisitors = items.reduce((sum, i) => sum + i.visitorCount, 0);
      const totalSigns = items.reduce((sum, i) => sum + i.signCount, 0);
      const totalSignAmount = items.reduce((sum, i) => sum + i.signAmount, 0);
      byType[type] = {
        typeLabel: CHANNEL_TYPE_LABELS[type],
        channels: items,
        totalCost,
        totalVisitors,
        totalSigns,
        totalSignAmount,
        avgCostPerSign: calcRate(totalCost, totalSigns),
        overallSignRate: calcRate(totalSigns, totalVisitors),
        roi: totalCost > 0 ? totalSignAmount / totalCost : 0,
      };
    }

    const ranking = [...stats].sort((a, b) => b.roi - a.roi);
    const withSigns = stats.filter((s) => s.signCount > 0);
    const bestChannel = withSigns.length > 0 ? [...withSigns].sort((a, b) => b.roi - a.roi)[0] : null;
    const worstChannel = withSigns.length > 0 ? [...withSigns].sort((a, b) => a.roi - b.roi)[0] : null;

    return { byType, ranking, bestChannel, worstChannel };
  }
}

export function createChannelFunnelCalculator(data: DataSource): ChannelFunnelCalculator {
  return new ChannelFunnelCalculator(data);
}
