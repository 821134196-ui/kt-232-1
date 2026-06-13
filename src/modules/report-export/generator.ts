import dayjs from 'dayjs';
import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import { saveAs } from 'file-saver';
import type { DataSource } from '@/types';
import type {
  WeeklyReportData,
  WeeklyReportKPI,
  SalesTrendPoint,
  PaymentTrendPoint,
  BuildingPerformance,
  UnitTypePerformance,
  ChannelPerformance,
  ExportOptions,
  CSVRow,
} from './types';
import { getWeekRange, getRecentWeeks, getRecentMonths, isInRange } from '@/utils/date';
import { calcRate } from '@/utils/calculation';
import { createSalesVelocityCalculator } from '@/modules/sales-velocity';
import { createPaymentTrackingCalculator } from '@/modules/payment-tracking';
import { createChannelFunnelCalculator } from '@/modules/channel-funnel';
import { createPriceAnalysisCalculator } from '@/modules/price-analysis';
import { createAlertRuleEngine } from '@/modules/alert-rules';
import { createProjectModel } from '@/modules/project-model';

export class ReportGenerator {
  private data: DataSource;

  constructor(data: DataSource) {
    this.data = data;
  }

  generateWeeklyReport(projectId: string): WeeklyReportData {
    const project = this.data.projects.find((p) => p.id === projectId);
    if (!project) {
      throw new Error(`项目不存在: ${projectId}`);
    }

    const weekRange = getWeekRange();
    const period = {
      start: weekRange.start,
      end: weekRange.end,
      label: `第${dayjs().isoWeek()}周 (${dayjs(weekRange.start).format('MM/DD')}-${dayjs(weekRange.end).format('MM/DD')})`,
    };

    const velocityCalc = createSalesVelocityCalculator(this.data);
    const paymentCalc = createPaymentTrackingCalculator(this.data);
    const channelCalc = createChannelFunnelCalculator(this.data);
    const priceCalc = createPriceAnalysisCalculator(this.data);
    const alertEngine = createAlertRuleEngine(this.data);
    const projectModel = createProjectModel(this.data);

    const filter = { projectId };
    const velocity = velocityCalc.calculateSalesVelocity(filter);
    const inventory = projectModel.getInventoryStats({ projectId });
    const unitTypeComp = velocityCalc.calculateUnitTypeComparison(filter);
    const buildingStats = projectModel.getBuildingStats(projectId);
    const receivables = paymentCalc.calculateReceivables(filter);
    const overdue = paymentCalc.calculateOverdueSummary(filter);
    const channelStats = channelCalc.calculateChannelStats(filter);
    const customerProfile = channelCalc.calculateCustomerProfile(filter);
    const priceAnalysis = priceCalc.calculatePriceAnalysis(filter);
    const competitorMatrix = priceCalc.calculateCompetitorMatrix(projectId);
    const alerts = alertEngine.evaluateAll(projectId);

    const kpis: WeeklyReportKPI = {
      totalHouses: inventory.total,
      soldHouses: inventory.sold + inventory.signed,
      availableHouses: inventory.available,
      sellThroughRate: inventory.sellThroughRate,
      weeklySales: velocity.weekly.length > 0 ? velocity.weekly[velocity.weekly.length - 1].count : 0,
      weeklySalesGrowth: velocity.weekly.length >= 2
        ? calcRate(
            velocity.weekly[velocity.weekly.length - 1].count -
              velocity.weekly[velocity.weekly.length - 2].count,
            velocity.weekly[velocity.weekly.length - 2].count
          )
        : 0,
      monthlySales: velocity.monthly.length > 0 ? velocity.monthly[velocity.monthly.length - 1].count : 0,
      paymentReceived: receivables.totalReceived,
      paymentReceivable: receivables.totalReceivable,
      paymentRate: receivables.overallPaymentRate,
      overdueAmount: overdue.totalAmount,
      overdueCount: overdue.totalCount,
      newCustomers: customerProfile.totalCustomers,
      signCustomers: channelCalc.calculateConversionFunnel(filter).stages[4].count,
      avgSignPrice: priceAnalysis.avgActualPrice,
    };

    const salesTrendWeekly: SalesTrendPoint[] = velocity.weekly.map((w) => ({
      date: w.weekStart,
      label: w.weekLabel,
      count: w.count,
      amount: w.amount,
      cumulativeCount: w.cumulativeCount,
      cumulativeAmount: 0,
    }));
    let cumAmount = 0;
    for (const p of salesTrendWeekly) {
      cumAmount += p.amount;
      p.cumulativeAmount = cumAmount;
    }

    const salesTrendMonthly: SalesTrendPoint[] = velocity.monthly.map((m) => ({
      date: m.month,
      label: m.monthLabel,
      count: m.count,
      amount: m.amount,
      cumulativeCount: m.cumulativeCount,
      cumulativeAmount: 0,
    }));
    let cumMAmount = 0;
    for (const p of salesTrendMonthly) {
      cumMAmount += p.amount;
      p.cumulativeAmount = cumMAmount;
    }

    const paymentTrend: PaymentTrendPoint[] = receivables.monthly.map((m) => ({
      date: m.month,
      label: m.monthLabel,
      received: m.received,
      receivable: m.receivable,
      cumulativeReceived: 0,
    }));
    let cumPAmount = 0;
    for (const p of paymentTrend) {
      cumPAmount += p.received;
      p.cumulativeReceived = cumPAmount;
    }

    const buildingPerformance: BuildingPerformance[] = buildingStats.map((b, i) => ({
      buildingName: b.buildingName,
      total: b.total,
      sold: b.sold,
      available: b.available,
      rate: b.rate,
      weeklySales: Math.floor(b.sold / 10),
      avgPrice: priceAnalysis.avgActualPrice,
    }));

    const unitTypePerformance: UnitTypePerformance[] = unitTypeComp.map((u) => ({
      unitTypeName: u.unitTypeName,
      bedrooms: u.bedrooms,
      area: u.area,
      total: u.total,
      sold: u.sold,
      available: u.available,
      sellThroughRate: u.sellThroughRate,
      avgPrice: u.avgPrice,
      avgDiscount: u.avgDiscount,
    }));

    const sortedByRate = [...unitTypePerformance].sort((a, b) => b.sellThroughRate - a.sellThroughRate);
    const topPerformers = sortedByRate.slice(0, Math.min(3, sortedByRate.length));
    const slowMovers = sortedByRate.slice(-Math.min(3, sortedByRate.length)).reverse();

    const channelPerformance: ChannelPerformance[] = channelStats.map((c) => ({
      channelName: c.channelName,
      channelType: c.channelTypeLabel,
      cost: c.cost,
      visitors: c.visitorCount,
      signs: c.signCount,
      conversionRate: c.visitorToSignRate,
      costPerSign: c.costPerSign,
      signAmount: c.signAmount,
      roi: c.roi,
    }));

    const recommendations = this.generateRecommendations(kpis, slowMovers, alerts);
    const summaryText = this.generateSummary(project.name, kpis, period);

    return {
      period,
      generatedAt: dayjs().toISOString(),
      projectName: project.name,
      kpis,
      salesTrendWeekly,
      salesTrendMonthly,
      paymentTrend,
      buildingPerformance,
      unitTypePerformance,
      channelPerformance,
      topPerformers,
      slowMovers,
      alerts: alerts.slice(0, 10),
      competitorMatrix: competitorMatrix.items,
      summaryText,
      recommendations,
    };
  }

  private generateSummary(projectName: string, kpis: WeeklyReportKPI, period: { label: string }): string {
    return `${projectName} - 周报(${period.label})：` +
      `本周销售 ${kpis.weeklySales} 套，累计去化 ${(kpis.sellThroughRate * 100).toFixed(1)}%；` +
      `回款 ¥${(kpis.paymentReceived / 10000).toFixed(0)}万，回款率 ${(kpis.paymentRate * 100).toFixed(1)}%；` +
      `新增来访 ${kpis.newCustomers} 组，签约 ${kpis.signCustomers} 套；` +
      `逾期 ${kpis.overdueCount} 笔，涉及 ¥${(kpis.overdueAmount / 10000).toFixed(1)}万。`;
  }

  private generateRecommendations(
    kpis: WeeklyReportKPI,
    slowMovers: UnitTypePerformance[],
    alerts: unknown[]
  ): string[] {
    const recs: string[] = [];

    if (kpis.weeklySalesGrowth < -0.3) {
      recs.push(`本周销售环比下降 ${(Math.abs(kpis.weeklySalesGrowth) * 100).toFixed(0)}%，建议加强周末暖场活动蓄客`);
    }
    if (kpis.sellThroughRate < 0.6) {
      recs.push(`整体去化率偏低（${(kpis.sellThroughRate * 100).toFixed(1)}%），建议评估定价策略与竞品对比`);
    }
    if (kpis.paymentRate < 0.7) {
      recs.push(`回款率不足 70%，建议加强催收团队，重点跟进逾期客户`);
    }
    if (slowMovers.length > 0) {
      const slowNames = slowMovers.map((s) => s.unitTypeName).join('、');
      recs.push(`滞销户型：${slowNames}，建议推出定向优惠或调整销售话术`);
    }
    if (kpis.overdueCount > 5) {
      recs.push(`逾期笔数较多（${kpis.overdueCount}笔），建议安排专人跟进，必要时启动法务程序`);
    }
    if (kpis.newCustomers < 20) {
      recs.push(`来访客户偏少，建议加大线上线下广告投放，提升渠道带客`);
    }
    if (recs.length === 0) {
      recs.push('各项指标表现良好，保持当前销售节奏，持续关注重点户型去化');
    }

    return recs;
  }

  async exportToExcel(report: WeeklyReportData, filename?: string): Promise<void> {
    const wb = XLSX.utils.book_new();
    const actualFilename = filename || `${report.projectName}_周报_${dayjs(report.period.start).format('YYYYMMDD')}`;

    const kpiSheet = XLSX.utils.json_to_sheet([
      { 指标: '总套数', 数值: report.kpis.totalHouses },
      { 指标: '已售套数', 数值: report.kpis.soldHouses },
      { 指标: '可售套数', 数值: report.kpis.availableHouses },
      { 指标: '去化率', 数值: `${(report.kpis.sellThroughRate * 100).toFixed(2)}%` },
      { 指标: '本周销售', 数值: report.kpis.weeklySales },
      { 指标: '本月销售', 数值: report.kpis.monthlySales },
      { 指标: '累计回款(万)', 数值: (report.kpis.paymentReceived / 10000).toFixed(2) },
      { 指标: '累计应收(万)', 数值: (report.kpis.paymentReceivable / 10000).toFixed(2) },
      { 指标: '回款率', 数值: `${(report.kpis.paymentRate * 100).toFixed(2)}%` },
      { 指标: '逾期笔数', 数值: report.kpis.overdueCount },
      { 指标: '逾期金额(万)', 数值: (report.kpis.overdueAmount / 10000).toFixed(2) },
      { 指标: '新增来访', 数值: report.kpis.newCustomers },
      { 指标: '签约套数', 数值: report.kpis.signCustomers },
      { 指标: '成交均价(万)', 数值: (report.kpis.avgSignPrice / 10000).toFixed(2) },
    ]);
    XLSX.utils.book_append_sheet(wb, kpiSheet, '核心KPI');

    const buildingRows = report.buildingPerformance.map((b) => ({
      楼栋: b.buildingName,
      总套数: b.total,
      已售: b.sold,
      可售: b.available,
      去化率: `${(b.rate * 100).toFixed(2)}%`,
      均价: b.avgPrice ? `¥${(b.avgPrice / 10000).toFixed(2)}万` : '-',
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(buildingRows), '楼栋去化');

    const unitRows = report.unitTypePerformance.map((u) => ({
      户型: u.unitTypeName,
      居室: `${u.bedrooms}室`,
      面积: `${u.area}㎡`,
      总套数: u.total,
      已售: u.sold,
      可售: u.available,
      去化率: `${(u.sellThroughRate * 100).toFixed(2)}%`,
      均价: u.avgPrice ? `¥${(u.avgPrice / 10000).toFixed(2)}万` : '-',
      平均折扣: u.avgDiscount ? `${(u.avgDiscount * 100).toFixed(1)}折` : '-',
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(unitRows), '户型分析');

    const channelRows = report.channelPerformance.map((c) => ({
      渠道: c.channelName,
      类型: c.channelType,
      投入成本: `¥${(c.cost / 10000).toFixed(2)}万`,
      来访量: c.visitors,
      签约量: c.signs,
      转化率: `${(c.conversionRate * 100).toFixed(2)}%`,
      单客成本: c.costPerSign ? `¥${(c.costPerSign / 10000).toFixed(2)}万` : '-',
      签约金额: `¥${(c.signAmount / 10000).toFixed(2)}万`,
      ROI: c.roi.toFixed(2),
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(channelRows), '渠道效果');

    const alertRows = report.alerts.map((a, i) => ({
      序号: i + 1,
      级别: a.level,
      类型: a.type,
      标题: a.title,
      详情: a.message,
      关联对象: a.relatedName || '-',
      时间: dayjs(a.createdAt).format('YYYY-MM-DD HH:mm'),
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(alertRows), '预警信息');

    const summaryRows = [
      { 类型: '周报摘要', 内容: report.summaryText },
      ...report.recommendations.map((r, i) => ({ 类型: `建议${i + 1}`, 内容: r })),
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), '总结建议');

    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    saveAs(new Blob([wbout], { type: 'application/octet-stream' }), `${actualFilename}.xlsx`);
  }

  async exportToCSV(data: CSVRow[], filename: string, sheetName?: string): Promise<void> {
    const csv = Papa.unparse(data);
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    saveAs(blob, `${filename}.csv`);
  }

  exportBuildingPerformanceToCSV(report: WeeklyReportData): void {
    const rows: CSVRow[] = report.buildingPerformance.map((b) => {
      const row: CSVRow = {};
      row['楼栋'] = b.buildingName;
      row['总套数'] = b.total;
      row['已售'] = b.sold;
      row['可售'] = b.available;
      row['去化率'] = (b.rate * 100).toFixed(2) + '%';
      row['周销售'] = b.weeklySales;
      row['均价(万)'] = b.avgPrice ? (b.avgPrice / 10000).toFixed(2) : '';
      return row;
    });
    this.exportToCSV(rows, `${report.projectName}_楼栋去化_${dayjs().format('YYYYMMDD')}`);
  }

  exportUnitTypePerformanceToCSV(report: WeeklyReportData): void {
    const rows: CSVRow[] = report.unitTypePerformance.map((u) => {
      const row: CSVRow = {};
      row['户型'] = u.unitTypeName;
      row['居室'] = u.bedrooms + '室';
      row['面积(㎡)'] = u.area;
      row['总套数'] = u.total;
      row['已售'] = u.sold;
      row['可售'] = u.available;
      row['去化率'] = (u.sellThroughRate * 100).toFixed(2) + '%';
      row['均价(万)'] = u.avgPrice ? (u.avgPrice / 10000).toFixed(2) : '';
      row['平均折扣'] = u.avgDiscount ? (u.avgDiscount * 100).toFixed(1) + '折' : '';
      return row;
    });
    this.exportToCSV(rows, `${report.projectName}_户型分析_${dayjs().format('YYYYMMDD')}`);
  }

  exportChannelPerformanceToCSV(report: WeeklyReportData): void {
    const rows: CSVRow[] = report.channelPerformance.map((c) => {
      const row: CSVRow = {};
      row['渠道'] = c.channelName;
      row['类型'] = c.channelType;
      row['投入成本(万)'] = (c.cost / 10000).toFixed(2);
      row['来访量'] = c.visitors;
      row['签约量'] = c.signs;
      row['转化率'] = (c.conversionRate * 100).toFixed(2) + '%';
      row['单客成本(万)'] = c.costPerSign ? (c.costPerSign / 10000).toFixed(2) : '';
      row['签约金额(万)'] = (c.signAmount / 10000).toFixed(2);
      row['ROI'] = c.roi.toFixed(2);
      return row;
    });
    this.exportToCSV(rows, `${report.projectName}_渠道效果_${dayjs().format('YYYYMMDD')}`);
  }
}

export function createReportGenerator(data: DataSource): ReportGenerator {
  return new ReportGenerator(data);
}
