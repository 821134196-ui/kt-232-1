import { useMemo, useState } from 'react';
import { Row, Col, Tabs, Table, Empty, Tag, Select, Statistic } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Tag as TagIcon, TrendingDown, Activity, Building, BarChart2 } from 'lucide-react';
import { useDashboardStore } from '@/store';
import KPICard from '@/components/KPICard';
import PageCard from '@/components/PageCard';
import Chart from '@/components/Chart';
import { createPriceAnalysisCalculator, type UnitTypePriceStat } from '@/modules/price-analysis';
import { formatMoney, formatPercent, formatDate } from '@/utils/format';

type TrendType = 'weekly' | 'monthly';

export default function PricePage() {
  const { data, selectedProjectId } = useDashboardStore();
  const [trendType, setTrendType] = useState<TrendType>('monthly');

  const calculations = useMemo(() => {
    if (!selectedProjectId || data.projects.length === 0) return null;
    const calc = createPriceAnalysisCalculator(data);
    const filter = { projectId: selectedProjectId };

    const analysis = calc.calculatePriceAnalysis(filter);
    const competitor = calc.calculateCompetitorMatrix(selectedProjectId);

    return { analysis, competitor };
  }, [selectedProjectId, data]);

  const trendOption = useMemo(() => {
    if (!calculations) return {};
    const { analysis } = calculations;
    const source = trendType === 'weekly' ? analysis.priceTrendWeekly : analysis.priceTrendMonthly;

    return {
      legend: { data: ['成交均价', '平均折扣'], right: 0, top: 0 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
      grid: { left: 60, right: 60, top: 40, bottom: 40 },
      xAxis: {
        type: 'category',
        data: source.map((p: any) => p.label),
        axisLine: { lineStyle: { color: '#e2e8f0' } },
      },
      yAxis: [
        {
          type: 'value', name: '元/㎡',
          axisLabel: { formatter: (v: number) => (v / 1000).toFixed(0) + 'k' },
          splitLine: { lineStyle: { color: '#f1f5f9' } },
        },
        {
          type: 'value', name: '折扣',
          min: 0.85, max: 1.02,
          axisLabel: { formatter: (v: number) => (v * 10).toFixed(1) + '折' },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: '成交均价',
          type: 'line',
          data: source.map((p: any) => p.avgPricePerSqm),
          smooth: true,
          symbol: 'circle',
          symbolSize: 7,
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
          name: '平均折扣',
          type: 'bar',
          yAxisIndex: 1,
          data: source.map((p: any) => p.avgDiscountRate),
          barWidth: '35%',
          itemStyle: { color: '#fde68a', borderRadius: [4, 4, 0, 0] },
        },
      ],
    };
  }, [calculations, trendType]);

  const unitTypePriceColumns: ColumnsType<UnitTypePriceStat> = [
    {
      title: '户型',
      key: 'type',
      render: (_, r) => (
        <div>
          <div className="font-medium text-slate-800">{r.unitTypeName}</div>
          <div className="text-xs text-slate-500">{r.bedrooms}室 · {r.area}㎡</div>
        </div>
      ),
    },
    { title: '总套数', dataIndex: 'totalCount', key: 'totalCount', align: 'center', width: 80 },
    { title: '已售', dataIndex: 'soldCount', key: 'soldCount', align: 'center', width: 80, render: (v) => <span className="text-emerald-600 font-medium">{v}</span> },
    {
      title: '挂牌单价',
      dataIndex: 'listPricePerSqm',
      key: 'listPricePerSqm',
      align: 'right',
      render: (v) => formatMoney(v) + '/㎡',
    },
    {
      title: '成交单价',
      dataIndex: 'avgActualPricePerSqm',
      key: 'avgActualPricePerSqm',
      align: 'right',
      render: (v, r) => {
        if (v === 0) return <span className="text-slate-400">-</span>;
        const diff = ((v - r.listPricePerSqm) / r.listPricePerSqm);
        return (
          <div className="text-right">
            <div className="font-medium text-indigo-600">{formatMoney(v)}/㎡</div>
            <div className={`text-xs ${diff < 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
              {diff < 0 ? '↓' : '↑'} {Math.abs(diff * 100).toFixed(1)}%
            </div>
          </div>
        );
      },
    },
    {
      title: '平均折扣',
      dataIndex: 'avgDiscountRate',
      key: 'avgDiscountRate',
      align: 'center',
      render: (v) => {
        if (v === 1) return <Tag color="default" bordered={false}>无折扣</Tag>;
        return <Tag color={v < 0.95 ? 'red' : v < 0.98 ? 'orange' : 'blue'} bordered={false}>{(v * 100).toFixed(1)}折</Tag>;
      },
    },
    {
      title: '成交总价区间',
      key: 'range',
      align: 'right',
      render: (_, r) => {
        if (r.minPrice === 0) return '-';
        return `${(r.minPrice / 10000).toFixed(0)}万 ~ ${(r.maxPrice / 10000).toFixed(0)}万`;
      },
    },
  ];

  const priceRangeOption = useMemo(() => {
    if (!calculations) return {};
    const { analysis } = calculations;
    return {
      legend: { data: ['去化率', '均价(万)'], right: 0, top: 0 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: 50, right: 50, top: 40, bottom: 30 },
      xAxis: {
        type: 'category',
        data: analysis.priceRangeAnalysis.map((p) => p.priceRange),
        axisLine: { lineStyle: { color: '#e2e8f0' } },
        axisLabel: { fontSize: 10 },
      },
      yAxis: [
        {
          type: 'value',
          name: '去化率',
          max: 1,
          axisLabel: { formatter: (v: number) => (v * 100).toFixed(0) + '%' },
          splitLine: { lineStyle: { color: '#f1f5f9' } },
        },
        {
          type: 'value',
          name: '万元',
          axisLabel: { formatter: (v: number) => (v / 10000).toFixed(0) },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: '去化率',
          type: 'bar',
          data: analysis.priceRangeAnalysis.map((p) => p.sellThroughRate),
          barWidth: '40%',
          itemStyle: {
            color: (p: any) => p.value >= 0.6 ? '#10b981' : p.value >= 0.4 ? '#6366f1' : '#f59e0b',
            borderRadius: [4, 4, 0, 0],
          },
          label: {
            show: true, position: 'top', fontSize: 10, color: '#64748b',
            formatter: (p: any) => (p.value * 100).toFixed(0) + '%',
          },
        },
        {
          name: '均价(万)',
          type: 'line',
          yAxisIndex: 1,
          data: analysis.priceRangeAnalysis.map((p) => p.avgPrice),
          symbol: 'circle', symbolSize: 7,
          itemStyle: { color: '#f43f5e' },
          lineStyle: { width: 2 },
        },
      ],
    };
  }, [calculations]);

  const competitorScatterOption = useMemo(() => {
    if (!calculations) return {};
    const { competitor } = calculations;
    return {
      tooltip: {
        formatter: (p: any) => {
          const d = p.data;
          return `
            <b>${d[3]}</b>${d[4] ? ' <Tag color="green">(本项目)</Tag>' : ''}<br/>
            均价: ¥${(d[0] / 1000).toFixed(1)}k/㎡<br/>
            去化率: ${formatPercent(d[1], 1)}<br/>
            总套数: ${d[2]}套<br/>
            月均去化: ${d[5].toFixed(1)}套
          `;
        },
      },
      grid: { left: 60, right: 30, top: 20, bottom: 50 },
      xAxis: {
        type: 'value',
        name: '成交单价(元/㎡)',
        axisLabel: { formatter: (v: number) => (v / 1000).toFixed(0) + 'k' },
        splitLine: { lineStyle: { color: '#f1f5f9' } },
      },
      yAxis: {
        type: 'value',
        name: '去化率',
        max: 1,
        axisLabel: { formatter: (v: number) => (v * 100).toFixed(0) + '%' },
        splitLine: { lineStyle: { color: '#f1f5f9' } },
      },
      markLine: {
        silent: true,
        lineStyle: { type: 'dashed', color: '#cbd5e1' },
        data: [
          { xAxis: competitor.marketAvgPrice, label: { formatter: '市场均价', fontSize: 10 } },
          { yAxis: competitor.marketAvgSellThrough, label: { formatter: '市场平均去化', fontSize: 10 } },
        ],
      },
      series: [{
        type: 'scatter',
        symbolSize: (d: number[]) => Math.sqrt(d[2]) * 3 + 15,
        data: competitor.items.map((item) => [
          item.pricePerSqm,
          item.sellThroughRate,
          item.totalHouses,
          item.name,
          item.isSelf,
          item.avgMonthlySales,
        ]),
        itemStyle: {
          color: (p: any) => p.data[4] ? '#6366f1' : '#94a3b8',
          opacity: p => p.data[4] ? 1 : 0.7,
          borderColor: (p: any) => p.data[4] ? '#4338ca' : '#fff',
          borderWidth: 2,
        },
        label: {
          show: true,
          formatter: (p: any) => p.data[3],
          position: 'top',
          fontSize: 10,
          color: (p: any) => p.data[4] ? '#4338ca' : '#64748b',
          fontWeight: (p: any) => p.data[4] ? 'bold' : 'normal',
        },
      }],
    };
  }, [calculations]);

  const discountDistOption = useMemo(() => {
    if (!calculations) return {};
    const { analysis } = calculations;
    return {
      tooltip: { trigger: 'item', formatter: (p: any) => `${p.name}: ${p.value}笔 (${p.percent}%)` },
      series: [{
        type: 'pie',
        radius: ['45%', '72%'],
        center: ['50%', '50%'],
        avoidLabelOverlap: true,
        itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
        label: { show: true, fontSize: 11, formatter: '{b}\n{d}%' },
        data: analysis.discountDistribution.map((d, i) => ({
          value: d.count, name: d.range,
          itemStyle: { color: ['#10b981', '#34d399', '#6366f1', '#f59e0b', '#f43f5e'][i] },
        })),
      }],
    };
  }, [calculations]);

  if (!calculations) {
    return <Empty className="py-20" description="请选择项目查看价格分析" />;
  }

  const { analysis, competitor } = calculations;

  return (
    <div className="space-y-6">
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="挂牌均价"
            value={analysis.avgListPricePerSqm}
            formatType="money"
            icon={<TagIcon size={18} />}
            color="indigo"
            suffix="/㎡"
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="成交均价"
            value={analysis.avgActualPricePerSqm}
            formatType="money"
            icon={<Activity size={18} />}
            color="emerald"
            suffix="/㎡"
            subValue={analysis.avgActualPrice > 0 ? `套均 ${formatMoney(analysis.avgActualPrice)}` : ''}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="平均折扣"
            value={analysis.avgDiscountRate * 10}
            suffix="折"
            icon={<TrendingDown size={18} />}
            color="amber"
            decimals={1}
            subValue={`范围 ${(analysis.minDiscount * 10).toFixed(1)}-${(analysis.maxDiscount * 10).toFixed(1)}折`}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KPICard
            title="市场占有率"
            value={competitor.selfMarketShare}
            formatType="percent"
            icon={<Building size={18} />}
            color="violet"
            subValue={`竞品 ${competitor.items.length - 1} 个`}
          />
        </Col>
      </Row>

      <Tabs
        defaultActiveKey="trend"
        items={[
          {
            key: 'trend',
            label: '价格走势',
            children: (
              <div className="space-y-6">
                <PageCard
                  title="价格与折扣趋势"
                  extra={
                    <Select
                      value={trendType}
                      onChange={setTrendType}
                      size="small"
                      style={{ width: 120 }}
                      options={[
                        { label: '周趋势', value: 'weekly' },
                        { label: '月趋势', value: 'monthly' },
                      ]}
                    />
                  }
                >
                  <Chart option={trendOption} height={380} />
                </PageCard>

                <Row gutter={[16, 16]}>
                  <Col xs={24} lg={14}>
                    <PageCard title="各户型价格分析">
                      <Table
                        columns={unitTypePriceColumns}
                        dataSource={analysis.byUnitType}
                        rowKey="unitTypeId"
                        pagination={{ pageSize: 6, showSizeChanger: false }}
                        size="middle"
                      />
                    </PageCard>
                  </Col>
                  <Col xs={24} lg={10}>
                    <PageCard title="折扣力度分布">
                      <Chart option={discountDistOption} height={360} />
                    </PageCard>
                  </Col>
                </Row>
              </div>
            ),
          },
          {
            key: 'segment',
            label: '价格段分析',
            children: (
              <div className="space-y-6">
                <PageCard title="价格段 vs 去化率" extra={<span className="text-xs text-slate-500">评估定价策略有效性</span>}>
                  <Chart option={priceRangeOption} height={380} />
                </PageCard>
              </div>
            ),
          },
          {
            key: 'competitor',
            label: '竞品对比',
            children: (
              <div className="space-y-6">
                <Row gutter={[16, 16]}>
                  <Col xs={24} sm={8}>
                    <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl p-5 text-white shadow-lg">
                      <div className="flex items-center gap-2 mb-3">
                        <BarChart2 size={18} />
                        <span className="text-sm opacity-90">市场均价</span>
                      </div>
                      <div className="text-2xl font-bold">{formatMoney(competitor.marketAvgPrice)}/㎡</div>
                      <div className="text-xs opacity-80 mt-2">基于 {competitor.items.length} 个样本</div>
                    </div>
                  </Col>
                  <Col xs={24} sm={8}>
                    <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl p-5 text-white shadow-lg">
                      <div className="flex items-center gap-2 mb-3">
                        <Activity size={18} />
                        <span className="text-sm opacity-90">市场平均去化</span>
                      </div>
                      <div className="text-2xl font-bold">{formatPercent(competitor.marketAvgSellThrough, 1)}</div>
                      <div className="text-xs opacity-80 mt-2">月均去化 {competitor.marketAvgMonthlySales.toFixed(1)} 套</div>
                    </div>
                  </Col>
                  <Col xs={24} sm={8}>
                    <div className="bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl p-5 text-white shadow-lg">
                      <div className="flex items-center gap-2 mb-3">
                        <TagIcon size={18} />
                        <span className="text-sm opacity-90">竞争优劣势</span>
                      </div>
                      <div className="text-sm space-y-1">
                        {competitor.competitiveAdvantage.slice(0, 2).map((a, i) => (
                          <div key={i}>✓ {a}</div>
                        ))}
                      </div>
                    </div>
                  </Col>
                </Row>

                <PageCard title="竞品价格-去化矩阵" extra={<span className="text-xs text-slate-500">气泡=项目规模，蓝色=本项目</span>}>
                  <Chart option={competitorScatterOption} height={440} />
                </PageCard>

                <PageCard title="竞品对比详情">
                  <Table
                    columns={[
                      {
                        title: '项目名称',
                        dataIndex: 'name',
                        key: 'name',
                        render: (v, r) => (
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{v}</span>
                            {r.isSelf && <Tag color="blue" bordered={false}>本项目</Tag>}
                          </div>
                        ),
                      },
                      { title: '距离(km)', dataIndex: 'distance', key: 'distance', align: 'center', width: 90, render: (v) => v > 0 ? v : '-' },
                      { title: '总套数', dataIndex: 'totalHouses', key: 'totalHouses', align: 'center', width: 90 },
                      { title: '已售', dataIndex: 'soldHouses', key: 'soldHouses', align: 'center', width: 80, render: (v) => <span className="text-emerald-600">{v}</span> },
                      {
                        title: '去化率',
                        dataIndex: 'sellThroughRate',
                        key: 'sellThroughRate',
                        width: 180,
                        render: (v, r) => (
                          <div className="flex items-center gap-2">
                            <Tag color={r.salesPosition === '快' ? 'green' : r.salesPosition === '慢' ? 'red' : 'default'} bordered={false} style={{ margin: 0 }}>
                              {r.salesPosition}
                            </Tag>
                            <span className="font-medium">{formatPercent(v, 1)}</span>
                          </div>
                        ),
                      },
                      {
                        title: '成交均价',
                        dataIndex: 'avgPrice',
                        key: 'avgPrice',
                        align: 'right',
                        width: 140,
                        render: (v, r) => (
                          <div className="text-right">
                            <div className="font-medium text-indigo-600">{formatMoney(v)}</div>
                            <Tag color={r.pricePosition === '低' ? 'green' : r.pricePosition === '高' ? 'red' : 'default'} bordered={false} style={{ marginTop: 2, fontSize: 10 }}>
                              {r.pricePosition}价位
                            </Tag>
                          </div>
                        ),
                      },
                      { title: '开盘日期', dataIndex: 'openDate', key: 'openDate', render: (v) => formatDate(v), width: 110 },
                    ]}
                    dataSource={competitor.items}
                    rowKey="name"
                    pagination={false}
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
