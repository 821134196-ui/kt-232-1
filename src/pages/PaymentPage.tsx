import { useMemo } from 'react';
import { Row, Col, Tabs, Table, Empty, Progress, Statistic, List, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Wallet, AlertTriangle, Clock, TrendingUp, ArrowRight, Calendar } from 'lucide-react';
import { useDashboardStore } from '@/store';
import KPICard from '@/components/KPICard';
import PageCard from '@/components/PageCard';
import Chart from '@/components/Chart';
import { createPaymentTrackingCalculator, type OverdueDetail } from '@/modules/payment-tracking';
import { formatMoney, formatPercent, formatDate, formatDays } from '@/utils/format';
import { cn } from '@/lib/utils';

export default function PaymentPage() {
  const { data, selectedProjectId } = useDashboardStore();

  const calculations = useMemo(() => {
    if (!selectedProjectId || data.projects.length === 0) return null;
    const calc = createPaymentTrackingCalculator(data);
    const filter = { projectId: selectedProjectId };

    const funnel = calc.calculatePaymentFunnel(filter);
    const receivables = calc.calculateReceivables(filter);
    const cycle = calc.calculatePaymentCycle(filter);
    const overdue = calc.calculateOverdueSummary(filter);

    return { funnel, receivables, cycle, overdue };
  }, [selectedProjectId, data]);

  const funnelOption = useMemo(() => {
    if (!calculations) return {};
    const { funnel } = calculations;

    return {
      tooltip: {
        trigger: 'item',
        formatter: (p: any) =>
          `${p.name}<br/>套数: ${p.value}套<br/>金额: ${formatMoney(p.data.amount)}<br/>占比: ${p.percent}%`,
      },
      series: [
        {
          type: 'funnel',
          left: '8%',
          right: '8%',
          top: 10,
          bottom: 10,
          minSize: '30%',
          sort: 'descending',
          gap: 3,
          label: {
            show: true,
            position: 'inside',
            formatter: (p: any) => {
              const s = funnel.stages[p.dataIndex];
              return `${p.name}\n${p.value}套 (${formatPercent(s.rate, 0)})`;
            },
            color: '#fff',
            fontSize: 11,
            lineHeight: 16,
          },
          itemStyle: {
            borderColor: '#fff',
            borderWidth: 2,
          },
          data: funnel.stages.map((s, i) => ({
            value: s.count,
            name: s.name,
            amount: s.amount,
            itemStyle: {
              color: [
                '#6366f1',
                '#8b5cf6',
                '#10b981',
                '#0ea5e9',
                '#14b8a6',
              ][i],
            },
          })),
        },
      ],
    };
  }, [calculations]);

  const receivableOption = useMemo(() => {
    if (!calculations) return {};
    const { receivables } = calculations;

    return {
      legend: { data: ['应收', '实收', '逾期'], right: 0, top: 0 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: 60, right: 30, top: 40, bottom: 30 },
      xAxis: {
        type: 'category',
        data: receivables.monthly.map((m) => m.monthLabel.replace('2026年', '').replace('年', '')),
        axisLine: { lineStyle: { color: '#e2e8f0' } },
      },
      yAxis: {
        type: 'value',
        name: '万元',
        axisLabel: { formatter: (v: number) => (v / 10000).toFixed(0) },
        splitLine: { lineStyle: { color: '#f1f5f9' } },
      },
      series: [
        {
          name: '应收',
          type: 'bar',
          stack: 'total',
          data: receivables.monthly.map((m) => m.receivable),
          itemStyle: { color: '#e0e7ff' },
          barWidth: '45%',
        },
        {
          name: '实收',
          type: 'bar',
          stack: 'total',
          data: receivables.monthly.map((m) => m.received),
          itemStyle: {
            color: {
              type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: '#10b981' },
                { offset: 1, color: '#34d399' },
              ],
            },
            borderRadius: [4, 4, 0, 0],
          },
        },
        {
          name: '逾期',
          type: 'bar',
          stack: 'total',
          data: receivables.monthly.map((m) => m.overdue),
          itemStyle: { color: '#fca5a5' },
        },
        {
          name: '回款率',
          type: 'line',
          data: receivables.monthly.map((m) => m.paymentRate * 100),
          yAxisIndex: 0,
          symbol: 'circle',
          symbolSize: 7,
          itemStyle: { color: '#f59e0b' },
          lineStyle: { width: 2 },
        },
      ],
    };
  }, [calculations]);

  const cycleDistributionOption = useMemo(() => {
    if (!calculations) return {};
    const { cycle } = calculations;

    return {
      tooltip: { trigger: 'item', formatter: (p: any) => `${p.name}: ${p.value}笔 (${p.percent}%)` },
      grid: { left: 20, right: 20, top: 20, bottom: 20 },
      xAxis: {
        type: 'category',
        data: cycle.distribution.map((d) => d.range),
        axisLabel: { fontSize: 10, color: '#64748b' },
        axisLine: { lineStyle: { color: '#e2e8f0' } },
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: '#64748b' },
        splitLine: { lineStyle: { color: '#f1f5f9' } },
      },
      series: [
        {
          type: 'bar',
          data: cycle.distribution.map((d, i) => ({
            value: d.count,
            itemStyle: {
              color: ['#c7d2fe', '#a5b4fc', '#818cf8', '#6366f1', '#4f46e5'][i] || '#6366f1',
              borderRadius: [4, 4, 0, 0],
            },
          })),
          label: {
            show: true,
            position: 'top',
            formatter: (p: any) => `${p.value}笔\n${(cycle.distribution[p.dataIndex].percentage * 100).toFixed(0)}%`,
            fontSize: 10,
            color: '#64748b',
          },
          barWidth: '50%',
        },
      ],
    };
  }, [calculations]);

  const overdueColumns: ColumnsType<OverdueDetail> = [
    {
      title: '客户信息',
      key: 'customer',
      render: (_, r) => (
        <div>
          <div className="font-medium text-slate-800">{r.customerName}</div>
          <div className="text-xs text-slate-500">{r.customerPhone}</div>
        </div>
      ),
      width: 150,
    },
    {
      title: '房源',
      dataIndex: 'houseNumber',
      key: 'houseNumber',
      width: 100,
      render: (v) => <Tag color="indigo" bordered={false}>{v}</Tag>,
    },
    {
      title: '逾期阶段',
      dataIndex: 'stageLabel',
      key: 'stageLabel',
      width: 100,
      render: (v) => <Tag color="orange" bordered={false}>{v}</Tag>,
    },
    {
      title: '逾期金额',
      dataIndex: 'amount',
      key: 'amount',
      width: 130,
      align: 'right',
      render: (v) => <span className="font-medium text-rose-600">{formatMoney(v)}</span>,
      sorter: (a, b) => a.amount - b.amount,
    },
    {
      title: '到期日期',
      dataIndex: 'dueDate',
      key: 'dueDate',
      width: 120,
      render: (v) => formatDate(v),
    },
    {
      title: '逾期天数',
      dataIndex: 'overdueDays',
      key: 'overdueDays',
      width: 120,
      render: (v) => (
        <span
          className={cn(
            'inline-flex items-center px-2 py-0.5 rounded text-xs font-medium',
            v > 30
              ? 'bg-rose-100 text-rose-700'
              : v > 14
              ? 'bg-amber-100 text-amber-700'
              : 'bg-orange-100 text-orange-700'
          )}
        >
          <Clock size={10} className="mr-1" />
          {v} 天
        </span>
      ),
      sorter: (a, b) => a.overdueDays - b.overdueDays,
    },
    {
      title: '成交总价',
      dataIndex: 'totalPrice',
      key: 'totalPrice',
      width: 130,
      align: 'right',
      render: (v) => formatMoney(v),
    },
    {
      title: '已回款',
      dataIndex: 'paidAmount',
      key: 'paidAmount',
      width: 130,
      align: 'right',
      render: (v, r) => (
        <div className="text-right">
          <div>{formatMoney(v)}</div>
          <Progress
            percent={Math.round((v / r.totalPrice) * 100)}
            size="small"
            showInfo={false}
            strokeColor="#10b981"
            style={{ width: 80, marginLeft: 'auto', marginTop: 4 }}
          />
        </div>
      ),
    },
    {
      title: '销售员',
      dataIndex: 'salesperson',
      key: 'salesperson',
      width: 90,
    },
  ];

  if (!calculations) {
    return <Empty className="py-20" description="请选择项目查看回款追踪" />;
  }

  const { funnel, receivables, cycle, overdue } = calculations;

  return (
    <div className="space-y-6">
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="累计应收款"
            value={receivables.totalReceivable}
            formatType="money"
            icon={<Wallet size={18} />}
            color="indigo"
            subValue={`${funnel.subscribeCount}笔合同`}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="累计实收款"
            value={receivables.totalReceived}
            formatType="money"
            icon={<TrendingUp size={18} />}
            color="emerald"
            progress={receivables.overallPaymentRate}
            progressLabel="整体回款率"
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="逾期金额"
            value={overdue.totalAmount}
            formatType="money"
            icon={<AlertTriangle size={18} />}
            color="rose"
            subValue={`${overdue.totalCount}笔 · 平均${overdue.avgOverdueDays.toFixed(0)}天`}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="平均回款周期"
            value={cycle.avgTotalCycle.toFixed(0)}
            suffix="天"
            icon={<Calendar size={18} />}
            color="violet"
            subValue={`中位 ${cycle.medianTotalCycle.toFixed(0)} 天`}
          />
        </Col>
      </Row>

      <Tabs
        defaultActiveKey="funnel"
        items={[
          {
            key: 'funnel',
            label: '回款漏斗',
            children: (
              <div className="space-y-6">
                <Row gutter={[16, 16]}>
                  <Col xs={24} lg={10}>
                    <PageCard
                      title="回款转化漏斗"
                      extra={
                        <div className="flex gap-4 text-sm">
                          <span>
                            签约率 <b className="text-indigo-600">{formatPercent(funnel.signConversionRate, 1)}</b>
                          </span>
                          <ArrowRight size={14} className="text-slate-400 mt-1" />
                          <span>
                            全额回款率 <b className="text-emerald-600">{formatPercent(funnel.fullyPaidRate, 1)}</b>
                          </span>
                        </div>
                      }
                    >
                      <Chart option={funnelOption} height={380} />
                    </PageCard>
                  </Col>
                  <Col xs={24} lg={14}>
                    <PageCard title="各阶段回款明细">
                      <List
                        dataSource={funnel.stages}
                        renderItem={(s, i) => (
                          <List.Item key={s.name} className="py-4 border-b border-slate-100 last:border-0">
                            <div className="flex items-center w-full gap-4">
                              <div
                                className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                                style={{
                                  backgroundColor: [
                                    '#eef2ff',
                                    '#f5f3ff',
                                    '#ecfdf5',
                                    '#e0f2fe',
                                    '#f0fdfa',
                                  ][i],
                                  color: ['#6366f1', '#8b5cf6', '#10b981', '#0ea5e9', '#14b8a6'][i],
                                }}
                              >
                                <span className="font-bold text-sm">{i + 1}</span>
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between mb-1">
                                  <span className="font-medium text-slate-800">{s.name}</span>
                                  <Tag color={i === 4 ? 'green' : i === 0 ? 'indigo' : 'blue'} bordered={false}>
                                    {formatPercent(s.rate, 1)}
                                  </Tag>
                                </div>
                                <div className="flex items-center justify-between text-xs text-slate-500">
                                  <span>
                                    {s.count} 套 · {formatMoney(s.amount)}
                                  </span>
                                  {s.avgCycleDays > 0 && (
                                    <span className="text-amber-600">
                                      <Clock size={10} className="inline mr-0.5" />
                                      平均 {s.avgCycleDays.toFixed(0)} 天
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </List.Item>
                        )}
                      />
                    </PageCard>
                  </Col>
                </Row>
              </div>
            ),
          },
          {
            key: 'receivable',
            label: '应收实收',
            children: (
              <div className="space-y-6">
                <PageCard
                  title="月度应收实收分析"
                  extra={
                    <div className="flex gap-6">
                      <Statistic
                        title={<span className="text-xs text-slate-500">整体回款率</span>}
                        value={formatPercent(receivables.overallPaymentRate, 1)}
                        valueStyle={{ fontSize: 16, color: '#10b981' }}
                      />
                      <Statistic
                        title={<span className="text-xs text-slate-500">逾期率</span>}
                        value={formatPercent(receivables.overdueRate, 2)}
                        valueStyle={{ fontSize: 16, color: '#f43f5e' }}
                      />
                    </div>
                  }
                >
                  <Chart option={receivableOption} height={360} />
                </PageCard>

                <PageCard title="按付款阶段统计">
                  <Row gutter={[16, 16]}>
                    {Object.entries(receivables.byStage).map(([stage, value], i) => {
                      const stageLabels: Record<string, string> = {
                        EARNEST: '定金',
                        DOWN_PAYMENT: '首付款',
                        INSTALLMENT_1: '一期款',
                        INSTALLMENT_2: '二期款',
                        MORTGAGE: '按揭贷款',
                        FINAL: '尾款',
                      };
                      const rate = value.receivable > 0 ? value.received / value.receivable : 0;
                      const colors = [
                        'from-indigo-400 to-indigo-500',
                        'from-violet-400 to-violet-500',
                        'from-sky-400 to-sky-500',
                        'from-emerald-400 to-emerald-500',
                        'from-teal-400 to-teal-500',
                        'from-amber-400 to-amber-500',
                      ];
                      return (
                        <Col xs={12} sm={8} md={4} key={stage}>
                          <div
                            className={`rounded-xl bg-gradient-to-br ${colors[i % colors.length]} p-4 text-white shadow-sm`}
                          >
                            <div className="text-xs opacity-80 mb-1">{stageLabels[stage] || stage}</div>
                            <div className="text-lg font-bold mb-2">{formatMoney(value.received)}</div>
                            <div className="flex items-center justify-between text-xs opacity-90">
                              <span>应收 {formatMoney(value.receivable)}</span>
                              <span>{formatPercent(rate, 0)}</span>
                            </div>
                            <Progress
                              percent={Math.round(rate * 100)}
                              size="small"
                              showInfo={false}
                              strokeColor="rgba(255,255,255,0.9)"
                              trailColor="rgba(255,255,255,0.25)"
                              style={{ marginTop: 8 }}
                            />
                            {value.overdue > 0 && (
                              <div className="mt-2 text-xs bg-white/20 rounded px-2 py-1 inline-block">
                                逾期 {formatMoney(value.overdue)}
                              </div>
                            )}
                          </div>
                        </Col>
                      );
                    })}
                  </Row>
                </PageCard>
              </div>
            ),
          },
          {
            key: 'cycle',
            label: '回款周期',
            children: (
              <div className="space-y-6">
                <Row gutter={[16, 16]}>
                  <Col xs={12} sm={6}>
                    <div className="bg-white border border-slate-200 rounded-xl p-4">
                      <div className="text-xs text-slate-500 mb-1">认购→签约</div>
                      <div className="text-2xl font-bold text-indigo-600">
                        {cycle.avgSubscribeToSign.toFixed(0)}
                        <span className="text-sm font-normal text-slate-500 ml-1">天</span>
                      </div>
                      <div className="text-xs text-slate-400 mt-1">中位 {cycle.medianSubscribeToSign.toFixed(0)} 天</div>
                    </div>
                  </Col>
                  <Col xs={12} sm={6}>
                    <div className="bg-white border border-slate-200 rounded-xl p-4">
                      <div className="text-xs text-slate-500 mb-1">签约→首付</div>
                      <div className="text-2xl font-bold text-violet-600">
                        {cycle.avgSignToDownPayment.toFixed(0)}
                        <span className="text-sm font-normal text-slate-500 ml-1">天</span>
                      </div>
                      <div className="text-xs text-slate-400 mt-1">中位 {cycle.medianSignToDownPayment.toFixed(0)} 天</div>
                    </div>
                  </Col>
                  <Col xs={12} sm={6}>
                    <div className="bg-white border border-slate-200 rounded-xl p-4">
                      <div className="text-xs text-slate-500 mb-1">首付→按揭</div>
                      <div className="text-2xl font-bold text-sky-600">
                        {cycle.avgDownPaymentToMortgage.toFixed(0)}
                        <span className="text-sm font-normal text-slate-500 ml-1">天</span>
                      </div>
                      <div className="text-xs text-slate-400 mt-1">中位 {cycle.medianDownPaymentToMortgage.toFixed(0)} 天</div>
                    </div>
                  </Col>
                  <Col xs={12} sm={6}>
                    <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl p-4 text-white shadow-sm">
                      <div className="text-xs opacity-80 mb-1">总回款周期</div>
                      <div className="text-2xl font-bold">
                        {cycle.avgTotalCycle.toFixed(0)}
                        <span className="text-sm font-normal opacity-80 ml-1">天</span>
                      </div>
                      <div className="text-xs opacity-80 mt-1">中位 {cycle.medianTotalCycle.toFixed(0)} 天</div>
                    </div>
                  </Col>
                </Row>

                <PageCard title="回款周期分布">
                  <Chart option={cycleDistributionOption} height={280} />
                </PageCard>
              </div>
            ),
          },
          {
            key: 'overdue',
            label: '逾期管理',
            children: (
              <div className="space-y-6">
                <Row gutter={[16, 16]}>
                  <Col xs={24} sm={8}>
                    <div className="bg-rose-50 border border-rose-200 rounded-xl p-5">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm text-rose-700 font-medium">逾期笔数</span>
                        <AlertTriangle size={18} className="text-rose-500" />
                      </div>
                      <div className="text-3xl font-bold text-rose-600">{overdue.totalCount}</div>
                      <div className="text-xs text-rose-500 mt-2">平均逾期 {formatDays(overdue.avgOverdueDays)}</div>
                    </div>
                  </Col>
                  <Col xs={24} sm={8}>
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-5">
                      <div className="text-sm text-amber-700 font-medium mb-3">按阶段分布</div>
                      <div className="space-y-2">
                        {Object.entries(overdue.byStage).map(([stage, v]) => (
                          <div key={stage} className="flex items-center justify-between text-xs">
                            <span className="text-slate-600">{stage}</span>
                            <span className="font-medium text-amber-700">{v.count}笔 · {formatMoney(v.amount)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </Col>
                  <Col xs={24} sm={8}>
                    <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-5">
                      <div className="text-sm text-indigo-700 font-medium mb-3">按逾期天数分布</div>
                      <div className="space-y-2">
                        {overdue.byOverdueRange.map((r) => (
                          <div key={r.range} className="flex items-center justify-between text-xs">
                            <span className="text-slate-600">{r.range}</span>
                            <span className="font-medium text-indigo-700">{r.count}笔 · {(r.amount / 10000).toFixed(0)}万</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </Col>
                </Row>

                <PageCard
                  title={`逾期明细 (${overdue.details.length}笔)`}
                >
                  <Table
                    columns={overdueColumns}
                    dataSource={overdue.details}
                    rowKey="id"
                    pagination={{ pageSize: 8, showSizeChanger: false }}
                    size="middle"
                  />
                </PageCard>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
