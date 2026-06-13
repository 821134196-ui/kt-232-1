import { useMemo } from 'react';
import { Row, Col, Tabs, Table, Empty, Tag, Progress, Statistic } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Users, Target, DollarSign, MapPin, Award, ChevronDown } from 'lucide-react';
import { useDashboardStore } from '@/store';
import KPICard from '@/components/KPICard';
import PageCard from '@/components/PageCard';
import Chart from '@/components/Chart';
import { createChannelFunnelCalculator, type ChannelStatsItem } from '@/modules/channel-funnel';
import { formatMoney, formatPercent } from '@/utils/format';

export default function CustomerPage() {
  const { data, selectedProjectId } = useDashboardStore();

  const calculations = useMemo(() => {
    if (!selectedProjectId || data.projects.length === 0) return null;
    const calc = createChannelFunnelCalculator(data);
    const filter = { projectId: selectedProjectId };

    const funnel = calc.calculateConversionFunnel(filter);
    const profile = calc.calculateCustomerProfile(filter);
    const channelStats = calc.calculateChannelStats(filter);
    const comparison = calc.calculateChannelComparison(filter);

    return { funnel, profile, channelStats, comparison };
  }, [selectedProjectId, data]);

  const funnelOption = useMemo(() => {
    if (!calculations) return {};
    const { funnel } = calculations;
    return {
      tooltip: { trigger: 'item', formatter: (p: any) => `${p.name}: ${p.value}人 (${p.percent}%)` },
      series: [{
        type: 'funnel',
        left: '10%', right: '10%', top: 10, bottom: 10, width: '80%',
        sort: 'descending', gap: 2,
        label: {
          show: true, position: 'inside',
          formatter: (p: any) => `${p.name}\n${p.value}人`,
          color: '#fff', fontSize: 12,
        },
        itemStyle: { borderColor: '#fff', borderWidth: 2 },
        data: funnel.stages.map((s, i) => ({
          value: s.count, name: s.name,
          itemStyle: { color: ['#6366f1', '#8b5cf6', '#a78bfa', '#10b981', '#14b8a6', '#0ea5e9'][i] },
        })),
      }],
    };
  }, [calculations]);

  const budgetDistOption = useMemo(() => {
    if (!calculations) return {};
    const { profile } = calculations;
    return {
      tooltip: {
        trigger: 'item',
        formatter: (p: any) => {
          const d = profile.budgetDistribution[p.dataIndex];
          return `${d.range}<br/>客户数: ${d.count}人 (${formatPercent(d.percentage, 1)})<br/>签约数: ${d.signCount}人<br/>签约率: ${formatPercent(d.signRate, 1)}`;
        },
      },
      grid: { left: 50, right: 20, top: 20, bottom: 40 },
      xAxis: {
        type: 'category',
        data: profile.budgetDistribution.map((b) => b.range),
        axisLabel: { fontSize: 10, rotate: 20, color: '#64748b' },
        axisLine: { lineStyle: { color: '#e2e8f0' } },
      },
      yAxis: { type: 'value', splitLine: { lineStyle: { color: '#f1f5f9' } } },
      series: [{
        type: 'bar',
        data: profile.budgetDistribution.map((b, i) => ({
          value: b.count,
          itemStyle: {
            color: b.signRate >= 0.15 ? '#10b981' : b.signRate >= 0.08 ? '#6366f1' : '#94a3b8',
            borderRadius: [4, 4, 0, 0],
          },
        })),
        barWidth: '55%',
        label: {
          show: true, position: 'top', fontSize: 10, color: '#64748b',
          formatter: (p: any) => `${formatPercent(profile.budgetDistribution[p.dataIndex].signRate, 1)}`,
        },
      }],
    };
  }, [calculations]);

  const areaDistOption = useMemo(() => {
    if (!calculations) return {};
    const { profile } = calculations;
    return {
      tooltip: { trigger: 'item' },
      legend: { bottom: 0, icon: 'circle' },
      series: [{
        type: 'pie',
        radius: ['45%', '72%'],
        center: ['50%', '45%'],
        avoidLabelOverlap: true,
        itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
        label: {
          show: true, fontSize: 11,
          formatter: (p: any) => `${p.name}\n${p.percent}%`,
        },
        data: profile.areaDistribution.map((a, i) => ({
          value: a.count, name: a.range,
          itemStyle: { color: ['#6366f1', '#8b5cf6', '#10b981', '#0ea5e9', '#14b8a6', '#f59e0b'][i] },
        })),
      }],
    };
  }, [calculations]);

  const scatterOption = useMemo(() => {
    if (!calculations) return {};
    const { profile } = calculations;
    return {
      tooltip: {
        formatter: (p: any) => {
          const d = p.data;
          return `预算: ¥${d[0].toFixed(0)}万<br/>面积: ${d[1]}㎡<br/>客户数: ${d[2]}人<br/>签约率: ${formatPercent(d[3], 1)}`;
        },
      },
      grid: { left: 50, right: 20, top: 20, bottom: 40 },
      xAxis: { name: '预算(万元)', type: 'value', splitLine: { lineStyle: { color: '#f1f5f9' } } },
      yAxis: { name: '偏好面积(㎡)', type: 'value', splitLine: { lineStyle: { color: '#f1f5f9' } } },
      series: [{
        type: 'scatter',
        symbolSize: (d: number[]) => Math.sqrt(d[2]) * 6 + 8,
        data: profile.budgetAreaScatter.map((p) => [p.budget, p.area, p.count, p.signRate]),
        itemStyle: {
          color: (p: any) => {
            const r = p.data[3];
            if (r >= 0.2) return '#10b981';
            if (r >= 0.1) return '#6366f1';
            return '#f59e0b';
          },
          opacity: 0.8,
        },
      }],
    };
  }, [calculations]);

  const channelRadarOption = useMemo(() => {
    if (!calculations) return {};
    const { comparison } = calculations;
    const channels = comparison.ranking.slice(0, 6);
    const norm = (v: number, max: number) => (max > 0 ? (v / max) * 100 : 0);
    const maxVisitor = Math.max(...channels.map((c) => c.visitorCount), 1);
    const maxSign = Math.max(...channels.map((c) => c.signCount), 1);
    const maxRoi = Math.max(...channels.map((c) => c.roi), 1);
    const maxConv = Math.max(...channels.map((c) => c.visitorToSignRate), 0.01);

    return {
      tooltip: {},
      legend: { bottom: 0, data: channels.map((c) => c.channelName), icon: 'circle' },
      radar: {
        indicator: [
          { name: '来访量', max: 100 },
          { name: '签约量', max: 100 },
          { name: 'ROI', max: 100 },
          { name: '转化率', max: 100 },
          { name: '成本效率', max: 100 },
        ],
        center: ['50%', '50%'],
        radius: '65%',
      },
      series: [{
        type: 'radar',
        data: channels.map((c, i) => ({
          value: [
            norm(c.visitorCount, maxVisitor),
            norm(c.signCount, maxSign),
            norm(c.roi, maxRoi),
            norm(c.visitorToSignRate, maxConv),
            c.costPerSign > 0 ? norm(1 / (c.costPerSign / 10000), 10) : 0,
          ],
          name: c.channelName,
          lineStyle: { width: 1.5 },
          areaStyle: { opacity: 0.15 },
          itemStyle: { color: ['#6366f1', '#10b981', '#f59e0b', '#0ea5e9', '#8b5cf6', '#ec4899'][i] },
        })),
      }],
    };
  }, [calculations]);

  const channelColumns: ColumnsType<ChannelStatsItem> = [
    {
      title: '渠道',
      key: 'channel',
      render: (_, r) => (
        <div>
          <div className="font-medium text-slate-800">{r.channelName}</div>
          <Tag color={
            r.channelType === 'ONLINE' ? 'blue' :
            r.channelType === 'OFFLINE' ? 'green' :
            r.channelType === 'AGENT' ? 'orange' :
            r.channelType === 'REFERRAL' ? 'purple' : 'default'
          } bordered={false} style={{ marginTop: 4, fontSize: 10 }}>
            {r.channelTypeLabel}
          </Tag>
        </div>
      ),
    },
    { title: '投入成本', dataIndex: 'cost', key: 'cost', render: (v) => formatMoney(v), align: 'right' },
    { title: '来访', dataIndex: 'visitorCount', key: 'visitorCount', align: 'center' },
    { title: '意向', dataIndex: 'intentionCount', key: 'intentionCount', align: 'center' },
    { title: '认购', dataIndex: 'subscriberCount', key: 'subscriberCount', align: 'center' },
    {
      title: '签约',
      dataIndex: 'signCount',
      key: 'signCount',
      align: 'center',
      render: (v) => <span className="font-medium text-emerald-600">{v}</span>,
    },
    {
      title: '来访→签约',
      dataIndex: 'visitorToSignRate',
      key: 'visitorToSignRate',
      width: 180,
      render: (v, r) => (
        <div className="flex items-center gap-2">
          <Progress percent={Math.round(v * 100)} size="small" showInfo={false} strokeColor="#6366f1" style={{ minWidth: 80 }} />
          <span className="text-sm font-medium text-indigo-600">{formatPercent(v, 1)}</span>
        </div>
      ),
    },
    {
      title: '单客成本',
      dataIndex: 'costPerSign',
      key: 'costPerSign',
      render: (v) => v > 0 ? `¥${(v / 10000).toFixed(1)}万` : '-',
      align: 'right',
    },
    {
      title: 'ROI',
      dataIndex: 'roi',
      key: 'roi',
      align: 'center',
      render: (v) => (
        <Tag color={v >= 3 ? 'green' : v >= 1.5 ? 'blue' : v >= 1 ? 'orange' : 'red'} bordered={false}>
          {v.toFixed(2)}x
        </Tag>
      ),
      sorter: (a, b) => a.roi - b.roi,
    },
    { title: '签约金额', dataIndex: 'signAmount', key: 'signAmount', render: (v) => formatMoney(v), align: 'right' },
  ];

  if (!calculations) {
    return <Empty className="py-20" description="请选择项目查看客户分析" />;
  }

  const { funnel, profile, channelStats, comparison } = calculations;

  return (
    <div className="space-y-6">
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <KPICard title="总来访客户" value={profile.totalCustomers} icon={<Users size={18} />} color="indigo" suffix="组" />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="来访→签约率"
            value={funnel.visitorToSignRate}
            formatType="percent"
            icon={<Target size={18} />}
            color="emerald"
            subValue={`签约 ${funnel.stages[4].count} 组`}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="客户平均预算"
            value={profile.avgBudget}
            formatType="money"
            icon={<DollarSign size={18} />}
            color="amber"
            subValue={`中位 ${formatMoney(profile.medianBudget)}`}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="偏好面积"
            value={profile.avgArea.toFixed(0)}
            suffix="㎡"
            icon={<MapPin size={18} />}
            color="violet"
            subValue={`中位 ${profile.medianArea.toFixed(0)}㎡`}
          />
        </Col>
      </Row>

      <Tabs
        defaultActiveKey="channel"
        items={[
          {
            key: 'channel',
            label: '渠道效果',
            children: (
              <div className="space-y-6">
                <Row gutter={[16, 16]}>
                  <Col xs={24} lg={16}>
                    <PageCard title="渠道转化效果排行">
                      <Table
                        columns={channelColumns}
                        dataSource={channelStats}
                        rowKey="channelId"
                        pagination={{ pageSize: 6, showSizeChanger: false }}
                        size="middle"
                      />
                    </PageCard>
                  </Col>
                  <Col xs={24} lg={8}>
                    <PageCard
                      title="渠道能力对比"
                      extra={
                        comparison.bestChannel && (
                          <Tag color="green" icon={<Award size={12} />} bordered={false}>
                            最佳 {comparison.bestChannel.channelName}
                          </Tag>
                        )
                      }
                    >
                      <Chart option={channelRadarOption} height={380} />
                    </PageCard>
                  </Col>
                </Row>
              </div>
            ),
          },
          {
            key: 'funnel',
            label: '转化漏斗',
            children: (
              <div className="space-y-6">
                <Row gutter={[16, 16]}>
                  <Col xs={24} lg={10}>
                    <PageCard
                      title="客户转化漏斗"
                      extra={
                        <div className="flex gap-4 text-sm">
                          <span>意向→签约 <b className="text-indigo-600">{formatPercent(funnel.intentionToSignRate, 1)}</b></span>
                        </div>
                      }
                    >
                      <Chart option={funnelOption} height={400} />
                    </PageCard>
                  </Col>
                  <Col xs={24} lg={14}>
                    <PageCard title="转化阶段明细">
                      {funnel.stages.map((stage, i) => (
                        <div key={stage.name} className="mb-4 last:mb-0">
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-sm font-medium text-slate-700">
                              {i + 1}. {stage.name}
                            </span>
                            <span className="text-sm text-slate-500">
                              <b className="text-slate-800">{stage.count}</b> 人
                              {stage.amount > 0 && ` · ${formatMoney(stage.amount)}`}
                            </span>
                          </div>
                          <Progress
                            percent={Math.round(stage.rate * 100)}
                            showInfo={false}
                            size="small"
                            strokeColor={['#6366f1', '#8b5cf6', '#a78bfa', '#10b981', '#14b8a6', '#0ea5e9'][i]}
                          />
                          <div className="flex justify-between text-xs text-slate-400 mt-1">
                            <span>占来访 {formatPercent(stage.rate, 1)}</span>
                            {stage.avgValue > 0 && <span>客单 {formatMoney(stage.avgValue)}</span>}
                          </div>
                        </div>
                      ))}
                    </PageCard>
                  </Col>
                </Row>
              </div>
            ),
          },
          {
            key: 'profile',
            label: '客户画像',
            children: (
              <div className="space-y-6">
                <Row gutter={[16, 16]}>
                  <Col xs={24} lg={12}>
                    <PageCard title="预算分布" extra={<span className="text-xs text-slate-500">标签=签约率</span>}>
                      <Chart option={budgetDistOption} height={320} />
                    </PageCard>
                  </Col>
                  <Col xs={24} lg={12}>
                    <PageCard title="面积偏好分布">
                      <Chart option={areaDistOption} height={320} />
                    </PageCard>
                  </Col>
                </Row>

                <PageCard title="预算-面积偏好交叉分析" extra={<span className="text-xs text-slate-500">气泡=客户数，颜色=签约率</span>}>
                  <Chart option={scatterOption} height={360} />
                </PageCard>

                <PageCard title="户型偏好">
                  <Row gutter={[16, 16]}>
                    {Object.entries(profile.byBedroomPreference).map(([key, v], i) => (
                      <Col xs={12} sm={8} md={6} key={key}>
                        <div className={`rounded-xl p-4 border ${
                          v.signRate >= 0.1 ? 'border-emerald-200 bg-emerald-50' :
                          v.signRate >= 0.05 ? 'border-indigo-200 bg-indigo-50' :
                          'border-slate-200 bg-slate-50'
                        }`}>
                          <div className="text-sm text-slate-600 mb-2">{key}</div>
                          <Row gutter={8}>
                            <Col span={12}>
                              <Statistic
                                title={<span className="text-xs">客户数</span>}
                                value={v.count}
                                valueStyle={{ fontSize: 20 }}
                              />
                            </Col>
                            <Col span={12}>
                              <Statistic
                                title={<span className="text-xs">签约率</span>}
                                value={formatPercent(v.signRate, 0)}
                                valueStyle={{
                                  fontSize: 20,
                                  color: v.signRate >= 0.1 ? '#10b981' : v.signRate >= 0.05 ? '#6366f1' : '#64748b',
                                }}
                              />
                            </Col>
                          </Row>
                        </div>
                      </Col>
                    ))}
                  </Row>
                </PageCard>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
