import { useMemo, useState } from 'react';
import { Row, Col, Table, Tag, Progress, Tabs, Select, Statistic, Tooltip } from 'antd';
import type { ColumnsType, TableProps } from 'antd/es/table';
import { Home, Building2, Users, AlertCircle, Info } from 'lucide-react';
import { useDashboardStore } from '@/store';
import KPICard from '@/components/KPICard';
import PageCard from '@/components/PageCard';
import Chart from '@/components/Chart';
import { createProjectModel } from '@/modules/project-model';
import { createSalesVelocityCalculator } from '@/modules/sales-velocity';
import { createAlertRuleEngine } from '@/modules/alert-rules';
import { formatMoney, formatPercent, formatDate } from '@/utils/format';
import { Building, UnitType, House, HouseStatus } from '@/types';

const HOUSE_STATUS_MAP: Record<HouseStatus, { label: string; color: string }> = {
  AVAILABLE: { label: '待售', color: 'default' },
  LOCKED: { label: '锁定', color: 'purple' },
  SUBSCRIBED: { label: '已认购', color: 'blue' },
  SIGNED: { label: '已签约', color: 'geekblue' },
  SOLD: { label: '已售', color: 'green' },
};

export default function ProjectPage() {
  const { data, selectedProjectId, getBuildingById } = useDashboardStore();
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);

  const projectData = useMemo(() => {
    if (!selectedProjectId || data.projects.length === 0) return null;

    const project = data.projects.find((p) => p.id === selectedProjectId);
    if (!project) return null;

    const projectModel = createProjectModel(data);
    const velocityCalc = createSalesVelocityCalculator(data);
    const alertEngine = createAlertRuleEngine(data);

    const filter = { projectId: selectedProjectId };
    const inventory = projectModel.getInventoryStats(filter);
    const buildingStats = projectModel.getBuildingStats(selectedProjectId);
    const unitTypeStats = projectModel.getUnitTypeStats(filter);
    const target = velocityCalc.calculateTargetAchievement(selectedProjectId);
    const alerts = alertEngine.evaluateAll(selectedProjectId);

    return { project, inventory, buildingStats, unitTypeStats, target, alerts };
  }, [selectedProjectId, data]);

  const buildingColumns: ColumnsType<Building> = [
    {
      title: '楼栋名称',
      dataIndex: 'name',
      key: 'name',
      width: 160,
      render: (name, record) => (
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-50 flex items-center justify-center">
            <Building2 size={14} className="text-indigo-600" />
          </div>
          <span
            className="font-medium cursor-pointer text-slate-800 hover:text-indigo-600"
            onClick={() => setSelectedBuildingId(record.id)}
          >
            {name}
          </span>
        </div>
      ),
    },
    {
      title: '层数',
      dataIndex: 'floors',
      key: 'floors',
      width: 80,
      align: 'center',
      render: (v) => <span>{v}层</span>,
    },
    {
      title: '总套数',
      dataIndex: 'totalUnits',
      key: 'totalUnits',
      width: 90,
      align: 'center',
    },
  ];

  const buildingStatsColumns = useMemo(() => {
    const statsMap = new Map<string, { rate: number; sold: number; available: number; total: number }>();
    projectData?.buildingStats.forEach((b) => {
      statsMap.set(b.buildingId, { rate: b.rate, sold: b.sold, available: b.available, total: b.total });
    });

    const cols: ColumnsType<Building> = [
      ...buildingColumns,
      {
        title: '已售',
        key: 'sold',
        width: 80,
        align: 'center',
        render: (_, r) => <span className="text-emerald-600 font-medium">{statsMap.get(r.id)?.sold || 0}</span>,
      },
      {
        title: '待售',
        key: 'available',
        width: 80,
        align: 'center',
        render: (_, r) => <span className="text-slate-600">{statsMap.get(r.id)?.available || 0}</span>,
      },
      {
        title: '去化率',
        key: 'rate',
        width: 220,
        render: (_, r) => {
          const s = statsMap.get(r.id);
          const rate = s?.rate || 0;
          return (
            <div className="flex items-center gap-2 min-w-[180px]">
              <Progress
                percent={Math.round(rate * 100)}
                size="small"
                showInfo={false}
                strokeColor={rate >= 0.7 ? '#10b981' : rate >= 0.5 ? '#6366f1' : rate >= 0.3 ? '#f59e0b' : '#f43f5e'}
                style={{ minWidth: 100 }}
              />
              <span
                className={
                  rate >= 0.7
                    ? 'text-emerald-600 font-medium text-sm'
                    : rate >= 0.5
                    ? 'text-indigo-600 font-medium text-sm'
                    : rate >= 0.3
                    ? 'text-amber-600 font-medium text-sm'
                    : 'text-rose-600 font-medium text-sm'
                }
              >
                {formatPercent(rate, 1)}
              </span>
            </div>
          );
        },
      },
    ];
    return cols;
  }, [projectData, buildingColumns]);

  const buildingsForTable = useMemo(
    () => (selectedProjectId ? data.buildings.filter((b) => b.projectId === selectedProjectId) : []),
    [selectedProjectId, data.buildings]
  );

  const unitTypeColumns: ColumnsType<any> = [
    {
      title: '户型',
      dataIndex: 'unitTypeName',
      key: 'unitTypeName',
      render: (name, record) => {
        const ut = data.unitTypes.find((u) => u.id === record.unitTypeId);
        return (
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center">
              <Home size={14} className="text-emerald-600" />
            </div>
            <div>
              <div className="font-medium text-slate-800">{name}</div>
              <div className="text-xs text-slate-500">
                {ut ? `${ut.bedrooms}室${ut.bathrooms}卫 · ${ut.area}㎡` : ''}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      title: '总面积',
      dataIndex: 'area',
      key: 'area',
      width: 100,
      align: 'center',
      render: (v) => `${v}㎡`,
    },
    {
      title: '总套数',
      dataIndex: 'total',
      key: 'total',
      width: 90,
      align: 'center',
    },
    {
      title: '已售',
      dataIndex: 'sold',
      key: 'sold',
      width: 80,
      align: 'center',
      render: (v) => <span className="text-emerald-600 font-medium">{v}</span>,
    },
    {
      title: '待售',
      dataIndex: ' ' as any,
      key: 'available',
      width: 80,
      align: 'center',
      render: (_, r) => <span className="text-slate-600">{r.total - r.sold}</span>,
    },
    {
      title: '去化率',
      dataIndex: 'rate',
      key: 'rate',
      width: 220,
      render: (rate) => (
        <div className="flex items-center gap-2 min-w-[180px]">
          <Progress
            percent={Math.round(rate * 100)}
            size="small"
            showInfo={false}
            strokeColor={rate >= 0.7 ? '#10b981' : rate >= 0.5 ? '#6366f1' : rate >= 0.3 ? '#f59e0b' : '#f43f5e'}
            style={{ minWidth: 100 }}
          />
          <span
            className={
              rate >= 0.7
                ? 'text-emerald-600 font-medium text-sm'
                : rate >= 0.5
                ? 'text-indigo-600 font-medium text-sm'
                : rate >= 0.3
                ? 'text-amber-600 font-medium text-sm'
                : 'text-rose-600 font-medium text-sm'
            }
          >
            {formatPercent(rate, 1)}
          </span>
        </div>
      ),
    },
    {
      title: '均价',
      dataIndex: 'avgPrice',
      key: 'avgPrice',
      width: 140,
      align: 'right',
      render: (v) => (v ? formatMoney(v) : '-'),
    },
  ];

  const buildingHeatmapData = useMemo(() => {
    if (!selectedBuildingId) return null;
    const projectModel = createProjectModel(data);
    return projectModel.getBuildingHeatmap(selectedBuildingId);
  }, [selectedBuildingId, data]);

  const buildingPieOption = useMemo(() => {
    if (!projectData) return {};
    const soldStatues: HouseStatus[] = [HouseStatus.SIGNED, HouseStatus.SOLD];
    const houses = selectedProjectId
      ? data.houses.filter((h) => {
          const b = getBuildingById(h.buildingId);
          return b?.projectId === selectedProjectId;
        })
      : [];
    const statusCounts = new Map<HouseStatus, number>();
    for (const h of houses) {
      statusCounts.set(h.status, (statusCounts.get(h.status) || 0) + 1);
    }
    const pieData = Array.from(statusCounts.entries()).map(([status, count]) => ({
      value: count,
      name: HOUSE_STATUS_MAP[status].label,
      itemStyle: {
        color:
          status === HouseStatus.AVAILABLE
            ? '#94a3b8'
            : status === HouseStatus.LOCKED
            ? '#a78bfa'
            : status === HouseStatus.SUBSCRIBED
            ? '#60a5fa'
            : status === HouseStatus.SIGNED
            ? '#3b82f6'
            : '#10b981',
      },
    }));

    return {
      tooltip: { trigger: 'item', formatter: (p: { name: string; value: number; percent: number }) => `${p.name}: ${p.value}套 (${p.percent}%)` },
      legend: { bottom: 0, icon: 'circle' },
      series: [
        {
          type: 'pie',
          radius: ['55%', '78%'],
          center: ['50%', '42%'],
          avoidLabelOverlap: false,
          itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 2 },
          label: { show: true, formatter: '{b}\n{d}%', fontSize: 11 },
          data: pieData,
        },
      ],
    };
  }, [projectData, selectedProjectId, data.houses, getBuildingById]);

  if (!projectData) {
    return <div className="text-center text-slate-500 py-20">请选择项目查看详情</div>;
  }

  const { project, inventory, buildingStats, unitTypeStats, target } = projectData;

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl p-6 text-white shadow-lg">
        <Row gutter={[24, 16]} align="middle">
          <Col xs={24} md={16}>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
                <Building2 size={24} />
              </div>
              <div>
                <h2 className="text-2xl font-bold">{project.name}</h2>
                <p className="text-white/70 text-sm flex items-center gap-1 mt-0.5">
                  <Info size={12} /> {project.address}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-6 text-sm">
              <Statistic title={<span className="text-white/70">开盘日期</span>} value={formatDate(project.openDate)} valueStyle={{ color: '#fff', fontSize: 16 }} />
              <Statistic title={<span className="text-white/70">目标去化</span>} value={formatPercent(project.targetSellThroughRate, 0)} valueStyle={{ color: '#fff', fontSize: 16 }} />
              <Statistic title={<span className="text-white/70">月度目标</span>} value={project.monthlyTarget} suffix="套" valueStyle={{ color: '#fff', fontSize: 16 }} />
            </div>
          </Col>
          <Col xs={24} md={8}>
            <div className="bg-white/10 backdrop-blur rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-white/80 text-sm">月度销售完成率</span>
                <span className="font-bold text-lg">{formatPercent(target.achievementRate, 0)}</span>
              </div>
              <Progress
                percent={Math.min(target.achievementRate * 100, 100)}
                showInfo={false}
                strokeColor={{ from: '#34d399', to: '#10b981' }}
                trailColor="rgba(255,255,255,0.2)"
                size={[0, 10]}
              />
              <div className="flex justify-between text-xs mt-2 text-white/60">
                <span>实际 {target.actualMonthly.toFixed(1)} 套</span>
                <span>目标 {project.monthlyTarget} 套</span>
              </div>
            </div>
          </Col>
        </Row>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={12} sm={6}>
          <KPICard title="总套数" value={inventory.total} icon={<Building2 size={18} />} color="indigo" />
        </Col>
        <Col xs={12} sm={6}>
          <KPICard
            title="已售 / 签约"
            value={inventory.sold + inventory.signed}
            suffix={` / ${formatPercent(inventory.sellThroughRate, 0)}`}
            icon={<Home size={18} />}
            color="emerald"
          />
        </Col>
        <Col xs={12} sm={6}>
          <KPICard title="待售" value={inventory.available} icon={<Users size={18} />} color="sky" suffix="套" />
        </Col>
        <Col xs={12} sm={6}>
          <KPICard
            title="认购 / 锁定"
            value={inventory.subscribed + inventory.locked}
            icon={<AlertCircle size={18} />}
            color="amber"
            suffix="套"
          />
        </Col>
      </Row>

      <Tabs
        defaultActiveKey="buildings"
        items={[
          {
            key: 'buildings',
            label: '楼栋管理',
            children: (
              <div className="space-y-6">
                <Row gutter={[16, 16]}>
                  <Col xs={24} lg={16}>
                    <PageCard title="楼栋去化情况">
                      <Table
                        columns={buildingStatsColumns}
                        dataSource={buildingsForTable}
                        rowKey="id"
                        pagination={false}
                        size="middle"
                      />
                    </PageCard>
                  </Col>
                  <Col xs={24} lg={8}>
                    <PageCard title="房源状态分布">
                      <Chart option={buildingPieOption} height={300} />
                    </PageCard>
                  </Col>
                </Row>

                {selectedBuildingId && buildingHeatmapData && (
                  <PageCard
                    title={`${getBuildingById(selectedBuildingId)?.name || ''} 销控表`}
                    extra={
                      <Select
                        value={selectedBuildingId}
                        onChange={setSelectedBuildingId}
                        style={{ width: 180 }}
                        size="small"
                        options={buildingsForTable.map((b) => ({ label: b.name, value: b.id }))}
                      />
                    }
                  >
                    <div className="space-y-2">
                      <div className="flex items-center gap-4 text-xs text-slate-500 mb-3">
                        {Object.entries(HOUSE_STATUS_MAP).map(([k, v]) => (
                          <div key={k} className="flex items-center gap-1.5">
                            <Tag color={v.color as any} style={{ margin: 0, fontSize: 10 }}>{v.label}</Tag>
                          </div>
                        ))}
                      </div>
                      {buildingHeatmapData.map((floor) => (
                        <div key={floor.floor} className="flex items-center gap-3">
                          <div className="w-16 text-sm text-slate-500 text-right flex-shrink-0 font-medium">
                            {String(floor.floor).padStart(2, '0')}F
                          </div>
                          <div className="flex-1 flex gap-2 flex-wrap">
                            {floor.units.map((unit) => {
                              const status = HOUSE_STATUS_MAP[unit.status];
                              return (
                                <Tooltip
                                  key={unit.houseId}
                                  title={
                                    <div className="text-xs space-y-1">
                                      <div><b>房号:</b> {unit.roomNumber}</div>
                                      <div><b>状态:</b> {status.label}</div>
                                      <div><b>价格:</b> {formatMoney(unit.price)}</div>
                                    </div>
                                  }
                                >
                                  <div
                                    className={`w-16 h-14 rounded-lg border-2 flex flex-col items-center justify-center cursor-pointer transition-all hover:scale-105 hover:shadow-md ${
                                      unit.status === 'AVAILABLE'
                                        ? 'bg-white border-slate-200 text-slate-700 hover:border-indigo-400'
                                        : unit.status === 'LOCKED'
                                        ? 'bg-purple-50 border-purple-300 text-purple-700'
                                        : unit.status === 'SUBSCRIBED'
                                        ? 'bg-blue-50 border-blue-300 text-blue-700'
                                        : unit.status === 'SIGNED'
                                        ? 'bg-indigo-50 border-indigo-400 text-indigo-700'
                                        : 'bg-emerald-50 border-emerald-400 text-emerald-700'
                                    }`}
                                  >
                                    <span className="text-xs font-bold">{unit.roomNumber}</span>
                                    <span className="text-[10px] opacity-80">
                                      {unit.price ? `${(unit.price / 10000).toFixed(0)}万` : '-'}
                                    </span>
                                  </div>
                                </Tooltip>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </PageCard>
                )}
              </div>
            ),
          },
          {
            key: 'unitTypes',
            label: '户型管理',
            children: (
              <PageCard title="户型去化明细">
                <Table
                  columns={unitTypeColumns}
                  dataSource={unitTypeStats}
                  rowKey="unitTypeId"
                  pagination={{ pageSize: 8, showSizeChanger: false }}
                  size="middle"
                />
              </PageCard>
            ),
          },
        ]}
      />
    </div>
  );
}
