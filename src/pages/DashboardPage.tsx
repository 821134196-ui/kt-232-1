import { useMemo } from 'react';
import dayjs from 'dayjs';
import { Row, Col, List, Tag, Empty } from 'antd';
import {
  Building2,
  Home,
  TrendingUp,
  Wallet,
  Users,
  DollarSign,
  AlertTriangle,
  Clock,
  ChevronRight,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDashboardStore } from '@/store';
import KPICard from '@/components/KPICard';
import PageCard from '@/components/PageCard';
import Chart from '@/components/Chart';
import { createSalesVelocityCalculator } from '@/modules/sales-velocity';
import { createPaymentTrackingCalculator } from '@/modules/payment-tracking';
import { createChannelFunnelCalculator } from '@/modules/channel-funnel';
import { createAlertRuleEngine } from '@/modules/alert-rules';
import { createProjectModel } from '@/modules/project-model';
import { formatMoney, formatPercent, formatDate } from '@/utils/format';
import { cn } from '@/lib/utils';

const ALERT_TYPE_COLOR: Record<string, string> = {
  SALES_LAG: 'amber',
  PAYMENT_OVERDUE: 'rose',
  INVENTORY_BACKLOG: 'violet',
};

const ALERT_TYPE_LABEL: Record<string, string> = {
  SALES_LAG: '去化滞后',
  PAYMENT_OVERDUE: '回款逾期',
  INVENTORY_BACKLOG: '库存积压',
};

const ALERT_LEVEL_COLOR: Record<string, string> = {
  DANGER: 'bg-rose-50 text-rose-700 border-rose-200',
  WARNING: 'bg-amber-50 text-amber-700 border-amber-200',
  INFO: 'bg-sky-50 text-sky-700 border-sky-200',
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const { data, selectedProjectId, loading } = useDashboardStore();

  const calculations = useMemo(() => {
    if (!selectedProjectId || data.projects.length === 0) return null;

    const velocityCalc = createSalesVelocityCalculator(data);
    const paymentCalc = createPaymentTrackingCalculator(data);
    const channelCalc = createChannelFunnelCalculator(data);
    const alertEngine = createAlertRuleEngine(data);
    const projectModel = createProjectModel(data);

    const filter = { projectId: selectedProjectId };

    const velocity = velocityCalc.calculateSalesVelocity(filter);
    const inventory = projectModel.getInventoryStats({ projectId: selectedProjectId });
    const target = velocityCalc.calculateTargetAchievement(selectedProjectId);
    const receivables = paymentCalc.calculateReceivables(filter);
    const overdue = paymentCalc.calculateOverdueSummary(filter);
    const paymentFunnel = paymentCalc.calculatePaymentFunnel(filter);
    const conversion = channelCalc.calculateConversionFunnel(filter);
    const channelStats = channelCalc.calculateChannelStats(filter);
    const alerts = alertEngine.evaluateAll(selectedProjectId);

    return {
      velocity,
      inventory,
      target,
      receivables,
      overdue,
      paymentFunnel,
      conversion,
      channelStats,
      alerts,
    };
  }, [selectedProjectId, data]);

  const salesTrendOption = useMemo(() => {
    if (!calculations) return {};
    const { velocity } = calculations;

    return {
      legend: {
        data: ['周销售套数', '累计销售'],
        right: 0,
        top: 0,
      },
      xAxis: {
        type: 'category',
        data: velocity.weekly.map((w) => dayjs(w.weekStart).format('MM/DD')),
        axisLine: { lineStyle: { color: '#e2e8f0' } },
        axisLabel: { color: '#64748b' },
      },
      yAxis: [
        {
          type: 'value',
          name: '套数',
          splitLine: { lineStyle: { color: '#f1f5f9' } },
          axisLabel: { color: '#64748b' },
        },
        {
          type: 'value',
          name: '累计',
          splitLine: { show: false },
          axisLabel: { color: '#64748b' },
        },
      ],
      series: [
        {
          name: '周销售套数',
          type: 'bar',
          data: velocity.weekly.map((w) => w.count),
          barWidth: '50%',
          itemStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: '#6366f1' },
                { offset: 1, color: '#818cf8' },
              ],
            },
            borderRadius: [4, 4, 0, 0],
          },
        },
        {
          name: '累计销售',
          type: 'line',
          yAxisIndex: 1,
          data: velocity.weekly.map((w) => w.cumulativeCount),
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          itemStyle: { color: '#10b981' },
          lineStyle: { width: 2 },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(16, 185, 129, 0.2)' },
                { offset: 1, color: 'rgba(16, 185, 129, 0)' },
              ],
            },
          },
        },
      ],
    };
  }, [calculations]);

  const paymentTrendOption = useMemo(() => {
    if (!calculations) return {};
    const { receivables } = calculations;

    return {
      legend: {
        data: ['应收款', '已回款'],
        right: 0,
        top: 0,
      },
      xAxis: {
        type: 'category',
        data: receivables.monthly.map((m) => m.monthLabel.replace('2026年', '').replace('年', '')),
        axisLine: { lineStyle: { color: '#e2e8f0' } },
        axisLabel: { color: '#64748b' },
      },
      yAxis: {
        type: 'value',
        name: '万元',
        axisLabel: {
          color: '#64748b',
          formatter: (v: number) => (v / 10000).toFixed(0),
        },
        splitLine: { lineStyle: { color: '#f1f5f9' } },
      },
      series: [
        {
          name: '应收款',
          type: 'bar',
          stack: 'total',
          data: receivables.monthly.map((m) => m.receivable),
          barWidth: '45%',
          itemStyle: { color: '#e0e7ff', borderRadius: [4, 4, 0, 0] },
        },
        {
          name: '已回款',
          type: 'bar',
          stack: 'total',
          data: receivables.monthly.map((m) => m.received),
          barWidth: '45%',
          itemStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: '#10b981' },
                { offset: 1, color: '#34d399' },
              ],
            },
            borderRadius: [4, 4, 0, 0],
          },
        },
      ],
    };
  }, [calculations]);

  const unitTypeOption = useMemo(() => {
    if (!selectedProjectId || data.projects.length === 0) return {};

    const velocityCalc = createSalesVelocityCalculator(data);
    const comp = velocityCalc.calculateUnitTypeComparison({ projectId: selectedProjectId });

    return {
      legend: {
        data: ['去化率', '已售套数'],
        right: 0,
        top: 0,
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
      },
      grid: {
        left: 100,
        right: 60,
        top: 40,
        bottom: 20,
        containLabel: false,
      },
      xAxis: [
        {
          type: 'value',
          name: '去化率',
          max: 1,
          axisLabel: {
            color: '#64748b',
            formatter: (v: number) => (v * 100).toFixed(0) + '%',
          },
          splitLine: { lineStyle: { color: '#f1f5f9' } },
        },
        {
          type: 'value',
          name: '套数',
          axisLabel: { color: '#64748b' },
          splitLine: { show: false },
        },
      ],
      yAxis: {
        type: 'category',
        data: comp.map((c) => c.unitTypeName),
        axisLine: { lineStyle: { color: '#e2e8f0' } },
        axisLabel: { color: '#64748b' },
      },
      series: [
        {
          name: '去化率',
          type: 'bar',
          data: comp.map((c) => c.sellThroughRate),
          barWidth: '35%',
          itemStyle: {
            color: (p: { value: number }) => {
              if (p.value >= 0.7) return '#10b981';
              if (p.value >= 0.5) return '#6366f1';
              if (p.value >= 0.3) return '#f59e0b';
              return '#f43f5e';
            },
            borderRadius: [0, 4, 4, 0],
          },
          label: {
            show: true,
            position: 'right',
            formatter: (p: { value: number }) => (p.value * 100).toFixed(1) + '%',
            color: '#64748b',
            fontSize: 11,
          },
        },
        {
          name: '已售套数',
          type: 'line',
          xAxisIndex: 1,
          data: comp.map((c) => c.sold),
          symbol: 'circle',
          symbolSize: 8,
          itemStyle: { color: '#0ea5e9' },
          lineStyle: { width: 2 },
        },
      ],
    };
  }, [selectedProjectId, data]);

  const conversionFunnelOption = useMemo(() => {
    if (!calculations) return {};
    const { conversion } = calculations;

    return {
      tooltip: {
        trigger: 'item',
        formatter: (p: { name: string; value: number; percent: number }) =>
          `${p.name}: ${p.value}人 (${p.percent}%)`,
      },
      series: [
        {
          type: 'funnel',
          left: '10%',
          right: '10%',
          top: 20,
          bottom: 20,
          width: '80%',
          min: 0,
          max: conversion.stages[0]?.count || 100,
          sort: 'descending',
          gap: 2,
          label: {
            show: true,
            position: 'inside',
            formatter: (p: { name: string; value: number }) =>
              `${p.name}\n${p.value}人`,
            color: '#fff',
            fontSize: 11,
          },
          labelLine: { show: false },
          itemStyle: {
            borderColor: '#fff',
            borderWidth: 1,
          },
          emphasis: {
            label: { fontSize: 13, fontWeight: 'bold' },
          },
          data: conversion.stages.map((s, i) => ({
            value: s.count,
            name: s.name,
            itemStyle: {
              color:
                i === 0
                  ? '#6366f1'
                  : i === 1
                  ? '#8b5cf6'
                  : i === 2
                  ? '#a78bfa'
                  : i === 3
                  ? '#10b981'
                  : i === 4
                  ? '#14b8a6'
                  : '#0ea5e9',
            },
          })),
        },
      ],
    };
  }, [calculations]);

  if (!calculations) {
    return (
      <div className="h-full flex items-center justify-center">
        <Empty description="请选择项目查看数据" />
      </div>
    );
  }

  const {
    inventory,
    target,
    velocity,
    receivables,
    overdue,
    paymentFunnel,
    conversion,
    alerts,
  } = calculations;

  return (
    <div className="space-y-6">
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="总套数"
            value={inventory.total}
            icon={<Building2 size={20} />}
            color="indigo"
            subValue={`楼栋 ${data.buildings.filter((b) => b.projectId === selectedProjectId).length} 栋`}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="已售 / 去化率"
            value={inventory.sold + inventory.signed}
            suffix={` / ${formatPercent(inventory.sellThroughRate, 0)}`}
            icon={<Home size={20} />}
            color="emerald"
            progress={inventory.sellThroughRate}
            progressLabel={`目标 ${formatPercent(target.targetSellThrough, 0)}`}
            trend={target.sellThroughGap >= 0 ? target.sellThroughGap : -Math.abs(target.sellThroughGap)}
            trendLabel="较目标"
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="待售房源"
            value={inventory.available}
            icon={<TrendingUp size={20} />}
            color="sky"
            suffix="套"
            subValue={`预计 ${velocity.projectedClearPeriodMonths} 个月清盘`}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="月均销售 / 目标"
            value={velocity.monthlyAvg3m}
            suffix={` / ${target.monthlyTarget} 套`}
            icon={<Clock size={20} />}
            color="violet"
            progress={target.achievementRate}
            progressLabel="月度完成率"
          />
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="累计回款"
            value={receivables.totalReceived}
            formatType="money"
            icon={<Wallet size={20} />}
            color="emerald"
            progress={receivables.overallPaymentRate}
            progressLabel="回款率"
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="待回款金额"
            value={receivables.totalReceivable - receivables.totalReceived}
            formatType="money"
            icon={<DollarSign size={20} />}
            color="amber"
            subValue={`应收 ${formatMoney(receivables.totalReceivable)}`}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="逾期金额"
            value={overdue.totalAmount}
            formatType="money"
            icon={<AlertTriangle size={20} />}
            color="rose"
            subValue={`${overdue.totalCount} 笔 / 平均 ${overdue.avgOverdueDays.toFixed(0)} 天`}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="签约转化率"
            value={paymentFunnel.signConversionRate}
            formatType="percent"
            icon={<Users size={20} />}
            color="violet"
            subValue={`认购 ${paymentFunnel.subscribeCount} → 签约 ${paymentFunnel.signCount}`}
          />
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <PageCard
            title="销售趋势分析"
            extra={
              <Tag color="indigo" className="border-none">
                近12周
              </Tag>
            }
          >
            <Chart option={salesTrendOption} height={320} />
          </PageCard>
        </Col>
        <Col xs={24} lg={8}>
          <PageCard
            title="客户转化漏斗"
            extra={
              <span className="text-sm text-slate-500">
                最终成交率 <b className="text-emerald-600">{formatPercent(conversion.visitorToSignRate, 1)}</b>
              </span>
            }
          >
            <Chart option={conversionFunnelOption} height={320} />
          </PageCard>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <PageCard
            title="户型去化对比"
            extra={
              <button
                className="text-sm text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1"
                onClick={() => navigate('/sales')}
              >
                详细分析 <ChevronRight size={14} />
              </button>
            }
          >
            <Chart option={unitTypeOption} height={320} />
          </PageCard>
        </Col>
        <Col xs={24} lg={10}>
          <PageCard
            title="月度回款情况"
            extra={
              <span className="text-sm text-slate-500">
                回款率 <b className="text-emerald-600">{formatPercent(receivables.overallPaymentRate, 1)}</b>
              </span>
            }
          >
            <Chart option={paymentTrendOption} height={320} />
          </PageCard>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={14}>
          <PageCard
            title="预警提醒"
            extra={
              <button
                className="text-sm text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1"
                onClick={() => navigate('/alert')}
              >
                全部预警 ({alerts.length}) <ChevronRight size={14} />
              </button>
            }
          >
            {alerts.length === 0 ? (
              <Empty description="暂无预警" style={{ padding: 40 }} />
            ) : (
              <List
                dataSource={alerts.slice(0, 6)}
                renderItem={(alert) => (
                  <List.Item
                    key={alert.id}
                    className="border-b border-slate-100 last:border-0 py-3 hover:bg-slate-50 -mx-5 px-5 cursor-pointer"
                    onClick={() => navigate('/alert')}
                  >
                    <div className="flex items-start gap-3 w-full">
                      <div
                        className={cn(
                          'w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0',
                          alert.level === 'DANGER'
                            ? 'bg-rose-50 text-rose-600'
                            : alert.level === 'WARNING'
                            ? 'bg-amber-50 text-amber-600'
                            : 'bg-sky-50 text-sky-600'
                        )}
                      >
                        <AlertTriangle size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-slate-800 text-sm">{alert.title}</span>
                          <Tag
                            color={ALERT_TYPE_COLOR[alert.type] as 'amber' | 'rose' | 'violet'}
                            bordered={false}
                            className="m-0"
                            style={{ fontSize: 10, padding: '0 6px', height: 18, lineHeight: '18px' }}
                          >
                            {ALERT_TYPE_LABEL[alert.type]}
                          </Tag>
                        </div>
                        <p className="text-xs text-slate-500 leading-relaxed line-clamp-2 mb-1">
                          {alert.message}
                        </p>
                        <span className="text-xs text-slate-400">
                          {formatDate(alert.createdAt, 'MM-DD HH:mm')}
                        </span>
                      </div>
                    </div>
                  </List.Item>
                )}
              />
            )}
          </PageCard>
        </Col>
        <Col xs={24} lg={10}>
          <PageCard
            title="渠道效果 TOP"
            extra={
              <button
                className="text-sm text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1"
                onClick={() => navigate('/customer')}
              >
                渠道分析 <ChevronRight size={14} />
              </button>
            }
          >
            {calculations.channelStats.length === 0 ? (
              <Empty description="暂无渠道数据" style={{ padding: 40 }} />
            ) : (
              <List
                dataSource={calculations.channelStats.slice(0, 5)}
                renderItem={(ch, index) => (
                  <List.Item
                    key={ch.channelId}
                    className="border-b border-slate-100 last:border-0 py-3 -mx-5 px-5"
                  >
                    <div className="flex items-center gap-3 w-full">
                      <div
                        className={cn(
                          'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-white text-sm font-bold',
                          index === 0
                            ? 'bg-gradient-to-br from-amber-400 to-amber-500'
                            : index === 1
                            ? 'bg-gradient-to-br from-slate-400 to-slate-500'
                            : index === 2
                            ? 'bg-gradient-to-br from-orange-400 to-orange-500'
                            : 'bg-slate-300'
                        )}
                      >
                        {index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-slate-800 text-sm truncate">
                            {ch.channelName}
                          </span>
                          <Tag
                            color={
                              ch.roi >= 3
                                ? 'green'
                                : ch.roi >= 1.5
                                ? 'blue'
                                : ch.roi >= 1
                                ? 'default'
                                : 'red'
                            }
                            bordered={false}
                            style={{ fontSize: 11, margin: 0 }}
                          >
                            ROI {ch.roi.toFixed(1)}x
                          </Tag>
                        </div>
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span>
                            来访 {ch.visitorCount} · 签约 {ch.signCount}
                          </span>
                          <span className="font-medium text-slate-600">
                            {formatPercent(ch.visitorToSignRate, 1)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </List.Item>
                )}
              />
            )}
          </PageCard>
        </Col>
      </Row>
    </div>
  );
}
