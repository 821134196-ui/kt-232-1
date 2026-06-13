import { useMemo, useState } from 'react';
import dayjs from 'dayjs';
import { Row, Col, Tabs, Radio, Table, Empty, Progress, Select } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { TrendingUp, Target, Clock, Building, ArrowRight } from 'lucide-react';
import { useDashboardStore } from '@/store';
import KPICard from '@/components/KPICard';
import PageCard from '@/components/PageCard';
import Chart from '@/components/Chart';
import { createSalesVelocityCalculator, type UnitTypeComparisonItem } from '@/modules/sales-velocity';
import { formatMoney, formatPercent, formatNumber } from '@/utils/format';

type TrendType = 'weekly' | 'monthly';

export default function SalesAnalysisPage() {
  const { data, selectedProjectId } = useDashboardStore();
  const [trendType, setTrendType] = useState<TrendType>('weekly');
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);

  const calculations = useMemo(() => {
    if (!selectedProjectId || data.projects.length === 0) return null;
    const calc = createSalesVelocityCalculator(data);
    const filter = selectedBuildingId
      ? { projectId: selectedProjectId, buildingId: selectedBuildingId }
      : { projectId: selectedProjectId };

    const velocity = calc.calculateSalesVelocity(filter);
    const unitTypeComp = calc.calculateUnitTypeComparison(filter);
    const target = calc.calculateTargetAchievement(selectedProjectId);

    const buildingIds = selectedProjectId
      ? data.buildings.filter((b) => b.projectId === selectedProjectId).map((b) => b.id)
      : [];

    const floorPreferences: Record<string, ReturnType<typeof calc.calculateFloorPreference>> = {};
    for (const bid of buildingIds) {
      floorPreferences[bid] = calc.calculateFloorPreference(bid);
    }

    return { velocity, unitTypeComp, target, floorPreferences, buildingIds };
  }, [selectedProjectId, selectedBuildingId, data]);

  const trendOption = useMemo(() => {
    if (!calculations) return {};
    const { velocity } = calculations;
    const source = trendType === 'weekly' ? velocity.weekly : velocity.monthly;

    return {
      legend: {
        data: ['销售套数', '销售金额(万)'],
        right: 0,
        top: 0,
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'cross' },
      },
      xAxis: {
        type: 'category',
        data: source.map((p: any) =>
          trendType === 'weekly'
            ? dayjs((p as any).weekStart).format('MM/DD')
            : (p as any).monthLabel.replace('2026年', '').replace('2025年', '')
        ),
        axisLine: { lineStyle: { color: '#e2e8f0' } },
      },
      yAxis: [
        {
          type: 'value',
          name: '套数',
          splitLine: { lineStyle: { color: '#f1f5f9' } },
        },
        {
          type: 'value',
          name: '万元',
          splitLine: { show: false },
          axisLabel: { formatter: (v: number) => (v / 10000).toFixed(0) },
        },
      ],
      series: [
        {
          name: '销售套数',
          type: 'bar',
          data: source.map((p: any) => (p as any).count),
          barWidth: '45%',
          itemStyle: {
            color: {
              type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: '#6366f1' },
                { offset: 1, color: '#a5b4fc' },
              ],
            },
            borderRadius: [4, 4, 0, 0],
          },
          label: { show: true, position: 'top', color: '#64748b', fontSize: 11 },
        },
        {
          name: '销售金额(万)',
          type: 'line',
          yAxisIndex: 1,
          data: source.map((p: any) => (p as any).amount),
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          itemStyle: { color: '#10b981' },
          lineStyle: { width: 2 },
          areaStyle: {
            color: {
              type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(16, 185, 129, 0.25)' },
                { offset: 1, color: 'rgba(16, 185, 129, 0)' },
              ],
            },
          },
        },
      ],
    };
  }, [calculations, trendType]);

  const cumulativeOption = useMemo(() => {
    if (!calculations) return {};
    const { velocity, target } = calculations;
    const source = trendType === 'weekly' ? velocity.weekly : velocity.monthly;

    return {
      legend: { data: ['实际累计', '目标进度'], right: 0, top: 0 },
      tooltip: { trigger: 'axis' },
      xAxis: {
        type: 'category',
        data: source.map((p: any) =>
          trendType === 'weekly'
            ? dayjs((p as any).weekStart).format('MM/DD')
            : (p as any).monthLabel.replace('2026年', '').replace('2025年', '')
        ),
        axisLine: { lineStyle: { color: '#e2e8f0' } },
      },
      yAxis: {
        type: 'value',
        name: '累计套数',
        splitLine: { lineStyle: { color: '#f1f5f9' } },
      },
      series: [
        {
          name: '实际累计',
          type: 'line',
          data: source.map((p: any) => (p as any).cumulativeCount),
          smooth: true,
          symbol: 'circle',
          symbolSize: 6,
          itemStyle: { color: '#6366f1' },
          lineStyle: { width: 3 },
          areaStyle: {
            color: {
              type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(99, 102, 241, 0.25)' },
                { offset: 1, color: 'rgba(99, 102, 241, 0)' },
              ],
            },
          },
        },
        {
          name: '目标进度',
          type: 'line',
          data: source.map((_, i) => {
            const project = data.projects.find((p) => p.id === selectedProjectId);
            if (!project) return 0;
            const totalMonths = source.length;
            const targetTotal = project.targetSellThroughRate * project.totalHouses;
            return Math.round((targetTotal / totalMonths) * (i + 1));
          }),
          smooth: false,
          symbol: 'none',
          itemStyle: { color: '#f59e0b' },
          lineStyle: { width: 2, type: 'dashed' },
        },
      ],
    };
  }, [calculations, trendType, data.projects, selectedProjectId]);

  const unitTypeScatterOption = useMemo(() => {
    if (!calculations) return {};
    const { unitTypeComp } = calculations;

    return {
      tooltip: {
        trigger: 'item',
        formatter: (p: any) => {
          const d = p.data;
          return `
            <b>${d[3]}</b><br/>
            均价: ${formatMoney(d[0])}<br/>
            去化率: ${formatPercent(d[1], 1)}<br/>
            总套数: ${d[2]}套
          `;
        },
      },
      grid: { left: 60, right: 30, top: 20, bottom: 40 },
      xAxis: {
        type: 'value',
        name: '成交均价',
        axisLabel: {
          formatter: (v: number) => (v / 10000).toFixed(0) + '万',
        },
        splitLine: { lineStyle: { color: '#f1f5f9' } },
      },
      yAxis: {
        type: 'value',
        name: '去化率',
        max: 1,
        axisLabel: { formatter: (v: number) => (v * 100).toFixed(0) + '%' },
        splitLine: { lineStyle: { color: '#f1f5f9' } },
      },
      series: [
        {
          type: 'scatter',
          symbolSize: (d: number[]) => Math.sqrt(d[2]) * 8 + 10,
          data: unitTypeComp.map((u) => [u.avgPrice, u.sellThroughRate, u.total, u.unitTypeName]),
          itemStyle: {
            color: (p: any) => {
              const r = p.data[1];
              if (r >= 0.7) return '#10b981';
              if (r >= 0.5) return '#6366f1';
              if (r >= 0.3) return '#f59e0b';
              return '#f43f5e';
            },
            opacity: 0.85,
          },
          label: {
            show: true,
            formatter: (p: any) => p.data[3],
            position: 'top',
            fontSize: 11,
            color: '#475569',
          },
        },
      ],
      markLine: {
        silent: true,
        lineStyle: { type: 'dashed', color: '#cbd5e1' },
        data: [{ yAxis: 0.5 }],
      },
    };
  }, [calculations]);

  const floorHeatmapOption = useMemo(() => {
    if (!calculations || !calculations.buildingIds.length) return {};
    const targetBuildingId =
      selectedBuildingId && calculations.floorPreferences[selectedBuildingId]
        ? selectedBuildingId
        : calculations.buildingIds[0];
    const fp = calculations.floorPreferences[targetBuildingId];
    if (!fp) return {};

    const data = fp.byFloor
      .filter((f) => f.total > 0)
      .map((f) => [f.floor, 0, Math.round(f.sellThroughRate * 100)]);

    const maxFloor = Math.max(...fp.byFloor.map((f) => f.floor));

    return {
      tooltip: {
        formatter: (p: any) => {
          const f = fp.byFloor.find((x) => x.floor === p.data[0]);
          if (!f) return '';
          return `
            <b>${f.floor}层</b><br/>
            去化率: ${formatPercent(f.sellThroughRate, 1)}<br/>
            ${f.sold}/${f.total}套<br/>
            均价: ${f.avgPricePerSqm ? formatMoney(f.avgPricePerSqm) + '/㎡' : '-'}
          `;
        },
      },
      grid: { top: 30, left: 40, right: 40, bottom: 30 },
      xAxis: {
        type: 'category',
        data: ['去化情况'],
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { show: false },
      },
      yAxis: {
        type: 'value',
        min: 1,
        max: maxFloor,
        interval: 1,
        name: '楼层',
        nameLocation: 'middle',
        nameGap: 30,
        axisLine: { lineStyle: { color: '#e2e8f0' } },
      },
      visualMap: {
        min: 0,
        max: 100,
        calculable: true,
        orient: 'horizontal',
        left: 'center',
        bottom: 0,
        inRange: {
          color: ['#fef2f2', '#fecaca', '#fca5a5', '#86efac', '#22c55e'],
        },
        text: ['高', '低'],
        textStyle: { fontSize: 10, color: '#64748b' },
      },
      series: [
        {
          type: 'heatmap',
          data,
          label: {
            show: true,
            formatter: (p: any) => p.data[2] + '%',
            color: '#334155',
            fontSize: 11,
            fontWeight: 500,
          },
          itemStyle: { borderColor: '#fff', borderWidth: 2, borderRadius: 4 },
        },
      ],
    };
  }, [calculations, selectedBuildingId]);

  const unitTypeColumns: ColumnsType<UnitTypeComparisonItem> = [
    {
      title: '户型',
      dataIndex: 'unitTypeName',
      key: 'unitTypeName',
      render: (name, r) => (
        <div>
          <div className="font-medium text-slate-800">{name}</div>
          <div className="text-xs text-slate-500">{r.bedrooms}室 · {r.area}㎡</div>
        </div>
      ),
    },
    { title: '总套数', dataIndex: 'total', key: 'total', width: 80, align: 'center' },
    {
      title: '已售',
      dataIndex: 'sold',
      key: 'sold',
      width: 80,
      align: 'center',
      render: (v) => <span className="text-emerald-600 font-medium">{v}</span>,
    },
    {
      title: '去化率',
      dataIndex: 'sellThroughRate',
      key: 'sellThroughRate',
      width: 200,
      render: (rate) => (
        <div className="flex items-center gap-2">
          <Progress
            percent={Math.round(rate * 100)}
            size="small"
            showInfo={false}
            strokeColor={rate >= 0.7 ? '#10b981' : rate >= 0.5 ? '#6366f1' : rate >= 0.3 ? '#f59e0b' : '#f43f5e'}
            style={{ minWidth: 100 }}
          />
          <span className="font-medium text-sm" style={{ color: rate >= 0.7 ? '#10b981' : rate >= 0.5 ? '#6366f1' : rate >= 0.3 ? '#f59e0b' : '#f43f5e' }}>
            {formatPercent(rate, 1)}
          </span>
        </div>
      ),
    },
    { title: '周均销售', dataIndex: 'weeklyAvg', key: 'weeklyAvg', width: 100, align: 'center', render: (v) => `${v.toFixed(1)}套` },
    { title: '月均销售', dataIndex: 'monthlyAvg', key: 'monthlyAvg', width: 100, align: 'center', render: (v) => `${v.toFixed(1)}套` },
    {
      title: '预计清盘',
      dataIndex: 'projectedClearWeeks',
      key: 'projectedClearWeeks',
      width: 120,
      align: 'center',
      render: (v, r) => {
        if (r.available === 0) return <span className="text-emerald-600">已清盘</span>;
        if (v === 0) return <span className="text-slate-500">-</span>;
        return (
          <span className={v > 24 ? 'text-rose-600 font-medium' : v > 12 ? 'text-amber-600' : 'text-slate-700'}>
            {v}周
          </span>
        );
      },
    },
    {
      title: '均价',
      dataIndex: 'avgPrice',
      key: 'avgPrice',
      width: 130,
      align: 'right',
      render: (v) => (v ? formatMoney(v) : '-'),
    },
    {
      title: '平均折扣',
      dataIndex: 'avgDiscount',
      key: 'avgDiscount',
      width: 100,
      align: 'center',
      render: (v) => <span>{v ? `${(v * 100).toFixed(1)}折` : '-'}</span>,
    },
  ];

  if (!calculations) {
    return <Empty className="py-20" description="请选择项目查看去化分析" />;
  }

  const { velocity, unitTypeComp, target } = calculations;
  const buildings = selectedProjectId
    ? data.buildings.filter((b) => b.projectId === selectedProjectId)
    : [];

  return (
    <div className="space-y-6">
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="4周平均去化速度"
            value={velocity.weeklyAvg4w}
            suffix="套/周"
            icon={<TrendingUp size={18} />}
            color="indigo"
            subValue={`8周均值 ${velocity.weeklyAvg8w.toFixed(1)}套`}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="3月平均去化速度"
            value={velocity.monthlyAvg3m}
            suffix="套/月"
            icon={<Target size={18} />}
            color="emerald"
            progress={target.achievementRate}
            progressLabel="月度目标完成"
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="剩余房源"
            value={velocity.remainingHouses}
            suffix="套"
            icon={<Building size={18} />}
            color="sky"
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="预计清盘周期"
            value={velocity.projectedClearPeriodMonths}
            suffix="个月"
            icon={<Clock size={18} />}
            color={velocity.projectedClearPeriodMonths > 12 ? 'rose' : 'amber'}
            subValue={`约 ${velocity.projectedClearPeriodWeeks} 周`}
          />
        </Col>
      </Row>

      <Tabs
        defaultActiveKey="trend"
        items={[
          {
            key: 'trend',
            label: '去化趋势',
            children: (
              <div className="space-y-6">
                <PageCard
                  title="销售趋势分析"
                  extra={
                    <Radio.Group
                      value={trendType}
                      onChange={(e) => setTrendType(e.target.value)}
                      size="small"
                      optionType="button"
                      buttonStyle="solid"
                    >
                      <Radio.Button value="weekly">周趋势</Radio.Button>
                      <Radio.Button value="monthly">月趋势</Radio.Button>
                    </Radio.Group>
                  }
                >
                  <Chart option={trendOption} height={340} />
                </PageCard>

                <PageCard
                  title="累计销售 vs 目标进度"
                  extra={
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-slate-500">去化目标差距</span>
                      <span className={target.sellThroughGap >= 0 ? 'text-emerald-600 font-medium' : 'text-rose-600 font-medium'}>
                        {target.sellThroughGap >= 0 ? '+' : ''}
                        {(target.sellThroughGap * 100).toFixed(1)}%
                      </span>
                    </div>
                  }
                >
                  <Chart option={cumulativeOption} height={320} />
                </PageCard>
              </div>
            ),
          },
          {
            key: 'unitType',
            label: '户型对比',
            children: (
              <div className="space-y-6">
                <Row gutter={[16, 16]}>
                  <Col xs={24} lg={10}>
                    <PageCard title="户型价格-去化率散点图" extra={<span className="text-xs text-slate-500">气泡大小=套数</span>}>
                      <Chart option={unitTypeScatterOption} height={380} />
                    </PageCard>
                  </Col>
                  <Col xs={24} lg={14}>
                    <PageCard title="户型对比详情">
                      <Table
                        columns={unitTypeColumns}
                        dataSource={unitTypeComp}
                        rowKey="unitTypeId"
                        pagination={{ pageSize: 6, showSizeChanger: false }}
                        size="middle"
                      />
                    </PageCard>
                  </Col>
                </Row>
              </div>
            ),
          },
          {
            key: 'floor',
            label: '楼层偏好',
            children: (
              <div className="space-y-6">
                <PageCard
                  title="楼层去化热力图"
                  extra={
                    <Select
                      value={selectedBuildingId || buildings[0]?.id}
                      onChange={setSelectedBuildingId}
                      style={{ width: 200 }}
                      size="small"
                      options={buildings.map((b) => ({ label: b.name, value: b.id }))}
                    />
                  }
                >
                  {calculations.floorPreferences && Object.keys(calculations.floorPreferences).length > 0 ? (
                    <Chart option={floorHeatmapOption} height={400} />
                  ) : (
                    <Empty description="暂无数据" />
                  )}
                </PageCard>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
