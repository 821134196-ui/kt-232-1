import { useMemo, useState } from 'react';
import {
  Row, Col, Card, Empty, Tag, Button, Table, Tabs, DatePicker, Statistic,
  List, Progress, Tooltip, Divider, message, Space, Alert,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  FileSpreadsheet, Download, TrendingUp, FileText, Calendar, Users,
  Wallet, BarChart3, Eye, CheckCircle, Clock, AlertTriangle,
} from 'lucide-react';
import { useDashboardStore } from '@/store';
import KPICard from '@/components/KPICard';
import PageCard from '@/components/PageCard';
import Chart from '@/components/Chart';
import { createReportGenerator, type WeeklyReportData } from '@/modules/report-export';
import { createSalesVelocityCalculator } from '@/modules/sales-velocity';
import { createPaymentTrackingCalculator } from '@/modules/payment-tracking';
import { formatMoney, formatPercent, formatDate, formatNumber } from '@/utils/format';
import { cn } from '@/lib/utils';
import dayjs from 'dayjs';

const { RangePicker } = DatePicker;

type ReportType = 'weekly' | 'building' | 'unitType' | 'channel';

interface SavedReport {
  id: string;
  type: ReportType;
  name: string;
  projectName: string;
  period: string;
  createdAt: string;
  format: 'xlsx' | 'csv';
}

export default function ReportPage() {
  const { data, selectedProjectId } = useDashboardStore();
  const [activeTab, setActiveTab] = useState<string>('generate');
  const [generating, setGenerating] = useState(false);
  const [previewData, setPreviewData] = useState<WeeklyReportData | null>(null);
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs]>([
    dayjs().startOf('week'),
    dayjs().endOf('week'),
  ]);
  const [savedReports, setSavedReports] = useState<SavedReport[]>([
    {
      id: '1',
      type: 'weekly',
      name: '滨江壹号营销周报',
      projectName: '滨江壹号',
      period: '第24周 (06/08-06/14)',
      createdAt: dayjs().subtract(1, 'day').toISOString(),
      format: 'xlsx',
    },
    {
      id: '2',
      type: 'unitType',
      name: '户型去化月度分析',
      projectName: '滨江壹号',
      period: '2026年5月',
      createdAt: dayjs().subtract(3, 'day').toISOString(),
      format: 'csv',
    },
  ]);

  const weeklyPreview = useMemo((): WeeklyReportData | null => {
    if (!selectedProjectId || data.projects.length === 0) return null;
    const generator = createReportGenerator(data);
    try {
      return generator.generateWeeklyReport(selectedProjectId);
    } catch {
      return null;
    }
  }, [selectedProjectId, data]);

  const handleGenerate = async (type: 'xlsx' | 'csv' = 'xlsx') => {
    if (!weeklyPreview) {
      message.warning('请先选择项目');
      return;
    }
    setGenerating(true);
    try {
      const generator = createReportGenerator(data);
      if (type === 'xlsx') {
        await generator.exportToExcel(weeklyPreview);
        message.success('Excel 报表已下载');
      } else {
        generator.exportBuildingPerformanceToCSV(weeklyPreview);
        generator.exportUnitTypePerformanceToCSV(weeklyPreview);
        generator.exportChannelPerformanceToCSV(weeklyPreview);
        message.success('CSV 文件已批量下载');
      }
      setSavedReports(prev => [
        {
          id: Date.now().toString(),
          type: 'weekly',
          name: `${weeklyPreview.projectName}营销周报`,
          projectName: weeklyPreview.projectName,
          period: weeklyPreview.period.label,
          createdAt: new Date().toISOString(),
          format: type,
        },
        ...prev.slice(0, 9),
      ]);
    } catch (e) {
      message.error('生成报表失败');
    } finally {
      setGenerating(false);
    }
  };

  const salesTrendOption = weeklyPreview ? {
    legend: { data: ['周销售', '累计销售'], right: 0, top: 0 },
    tooltip: { trigger: 'axis' },
    grid: { left: 40, right: 40, top: 40, bottom: 30 },
    xAxis: {
      type: 'category',
      data: weeklyPreview.salesTrendWeekly.map(p => dayjs(p.date).format('MM/DD')),
      axisLine: { lineStyle: { color: '#e2e8f0' } },
    },
    yAxis: [{ type: 'value', splitLine: { lineStyle: { color: '#f1f5f9' } } }],
    series: [
      {
        name: '周销售', type: 'bar', data: weeklyPreview.salesTrendWeekly.map(p => p.count),
        barWidth: '45%', itemStyle: { color: '#6366f1', borderRadius: [4, 4, 0, 0] },
      },
      {
        name: '累计销售', type: 'line', data: weeklyPreview.salesTrendWeekly.map(p => p.cumulativeCount),
        smooth: true, symbol: 'circle', symbolSize: 6, itemStyle: { color: '#10b981' },
      },
    ],
  } : {};

  const buildingColumns: ColumnsType<any> = [
    { title: '楼栋', dataIndex: 'buildingName', key: 'buildingName' },
    { title: '总套数', dataIndex: 'total', key: 'total', align: 'center', width: 80 },
    { title: '已售', dataIndex: 'sold', key: 'sold', align: 'center', width: 80, render: v => <span className="text-emerald-600 font-medium">{v}</span> },
    { title: '可售', dataIndex: 'available', key: 'available', align: 'center', width: 80 },
    {
      title: '去化率', dataIndex: 'rate', key: 'rate', width: 180,
      render: v => (
        <div className="flex items-center gap-2">
          <Progress percent={Math.round(v * 100)} size="small" showInfo={false} strokeColor={v >= 0.6 ? '#10b981' : v >= 0.4 ? '#6366f1' : '#f59e0b'} style={{ minWidth: 100 }} />
          <span className="text-sm font-medium">{formatPercent(v, 1)}</span>
        </div>
      ),
    },
  ];

  const reportTypeOptions: { type: ReportType; title: string; desc: string; icon: React.ElementType; color: string }[] = [
    { type: 'weekly', title: '营销周报', desc: '核心KPI + 趋势 + 建议', icon: FileSpreadsheet, color: 'from-indigo-500 to-purple-600' },
    { type: 'building', title: '楼栋去化报表', desc: '各楼栋销售进度明细', icon: BarChart3, color: 'from-emerald-500 to-teal-600' },
    { type: 'unitType', title: '户型分析报表', desc: '户型去化对比 + 价格带', icon: FileText, color: 'from-sky-500 to-blue-600' },
    { type: 'channel', title: '渠道效果报表', desc: '渠道ROI + 转化明细', icon: Users, color: 'from-amber-500 to-orange-600' },
  ];

  if (data.projects.length === 0) {
    return <Empty className="py-20" description="请先加载数据" />;
  }

  return (
    <div className="space-y-6">
      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: 'generate',
            label: (
              <span className="flex items-center gap-1.5">
                <FileSpreadsheet size={16} /> 生成报表
              </span>
            ),
            children: (
              <div className="space-y-6">
                <Row gutter={[16, 16]}>
                  {reportTypeOptions.map(opt => {
                    const Icon = opt.icon;
                    return (
                      <Col xs={24} sm={12} lg={6} key={opt.type}>
                        <Card
                          className="cursor-pointer hover:shadow-lg transition-all border-slate-200 rounded-2xl overflow-hidden group"
                          styles={{ body: { padding: 0 } }}
                        >
                          <div className={`h-20 bg-gradient-to-br ${opt.color} p-4 flex items-center justify-between relative overflow-hidden`}>
                            <div className="text-white">
                              <div className="font-bold text-lg">{opt.title}</div>
                              <div className="text-xs opacity-80 mt-0.5">{opt.desc}</div>
                            </div>
                            <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
                              <Icon size={22} className="text-white" />
                            </div>
                            <div className="absolute -right-4 -bottom-4 w-20 h-20 rounded-full bg-white/10" />
                          </div>
                          <div className="p-4 flex items-center justify-between">
                            <div className="text-xs text-slate-500">支持 Excel / CSV</div>
                            <Button type="primary" size="small" icon={<Download size={12} />} onClick={() => handleGenerate('xlsx')}>
                              生成
                            </Button>
                          </div>
                        </Card>
                      </Col>
                    );
                  })}
                </Row>

                <PageCard
                  title="周报预览"
                  extra={
                    weeklyPreview && (
                      <div className="flex items-center gap-3">
                        <div className="text-sm text-slate-500">
                          报告期: <b className="text-slate-800">{weeklyPreview.period.label}</b>
                        </div>
                        <Space>
                          <Button icon={<Eye size={14} />} size="small" onClick={() => setPreviewData(weeklyPreview)}>
                            预览
                          </Button>
                          <Button
                            type="primary"
                            icon={<Download size={14} />}
                            size="small"
                            loading={generating}
                            onClick={() => handleGenerate('xlsx')}
                          >
                            下载 Excel
                          </Button>
                          <Button
                            icon={<Download size={14} />}
                            size="small"
                            loading={generating}
                            onClick={() => handleGenerate('csv')}
                          >
                            CSV
                          </Button>
                        </Space>
                      </div>
                    )
                  }
                >
                  {!weeklyPreview ? (
                    <Empty description="请选择项目生成周报" style={{ padding: 40 }} />
                  ) : (
                    <div className="space-y-6">
                      <Alert
                        type="info"
                        showIcon
                        message={weeklyPreview.summaryText}
                        description={
                          <ul className="mt-2 space-y-1">
                            {weeklyPreview.recommendations.slice(0, 3).map((r, i) => (
                              <li key={i} className="text-xs">• {r}</li>
                            ))}
                          </ul>
                        }
                      />

                      <Row gutter={[16, 16]}>
                        <Col xs={12} sm={6}>
                          <Statistic title={<span className="text-xs text-slate-500">总套数</span>} value={weeklyPreview.kpis.totalHouses} valueStyle={{ fontSize: 20 }} />
                        </Col>
                        <Col xs={12} sm={6}>
                          <Statistic title={<span className="text-xs text-slate-500">已售 / 去化</span>} value={`${weeklyPreview.kpis.soldHouses} / ${formatPercent(weeklyPreview.kpis.sellThroughRate, 0)}`} valueStyle={{ fontSize: 20, color: '#10b981' }} />
                        </Col>
                        <Col xs={12} sm={6}>
                          <Statistic title={<span className="text-xs text-slate-500">本周销售</span>} value={weeklyPreview.kpis.weeklySales} suffix="套" valueStyle={{ fontSize: 20, color: '#6366f1' }} />
                        </Col>
                        <Col xs={12} sm={6}>
                          <Statistic title={<span className="text-xs text-slate-500">回款率</span>} value={formatPercent(weeklyPreview.kpis.paymentRate, 0)} valueStyle={{ fontSize: 20, color: '#0ea5e9' }} />
                        </Col>
                      </Row>

                      <Chart option={salesTrendOption} height={280} />

                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                            <CheckCircle size={14} className="text-emerald-500" /> TOP 户型
                          </h3>
                          <h3 className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                            <Clock size={14} className="text-amber-500" /> 滞销户型
                          </h3>
                        </div>
                        <Row gutter={[16, 16]}>
                          <Col xs={24} md={12}>
                            <div className="space-y-2">
                              {weeklyPreview.topPerformers.map((p, i) => (
                                <div key={i} className="bg-emerald-50 rounded-lg p-3 flex items-center justify-between border border-emerald-100">
                                  <div className="flex items-center gap-2">
                                    <span className="w-6 h-6 rounded-md bg-emerald-500 text-white text-xs font-bold flex items-center justify-center">{i + 1}</span>
                                    <span className="font-medium text-slate-800 text-sm">{p.unitTypeName}</span>
                                  </div>
                                  <span className="font-bold text-emerald-600 text-sm">{formatPercent(p.sellThroughRate, 1)}</span>
                                </div>
                              ))}
                            </div>
                          </Col>
                          <Col xs={24} md={12}>
                            <div className="space-y-2">
                              {weeklyPreview.slowMovers.map((p, i) => (
                                <div key={i} className="bg-amber-50 rounded-lg p-3 flex items-center justify-between border border-amber-100">
                                  <div className="flex items-center gap-2">
                                    <span className="w-6 h-6 rounded-md bg-amber-500 text-white text-xs font-bold flex items-center justify-center">{i + 1}</span>
                                    <span className="font-medium text-slate-800 text-sm">{p.unitTypeName}</span>
                                  </div>
                                  <span className="font-bold text-amber-600 text-sm">{formatPercent(p.sellThroughRate, 1)}</span>
                                </div>
                              ))}
                            </div>
                          </Col>
                        </Row>
                      </div>

                      {weeklyPreview.alerts.length > 0 && (
                        <div>
                          <div className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-1.5">
                            <AlertTriangle size={14} className="text-rose-500" /> 本周预警 ({weeklyPreview.alerts.length})
                          </div>
                          <List
                            size="small"
                            dataSource={weeklyPreview.alerts.slice(0, 4)}
                            renderItem={a => (
                              <List.Item className="border-b border-slate-100 last:border-0 py-2">
                                <div className="flex items-start gap-2 w-full">
                                  <Tag color={a.level === 'DANGER' ? 'red' : a.level === 'WARNING' ? 'orange' : 'blue'} bordered={false} style={{ fontSize: 10 }}>
                                    {a.level === 'DANGER' ? '严重' : a.level === 'WARNING' ? '警告' : '提示'}
                                  </Tag>
                                  <div className="flex-1 min-w-0">
                                    <div className="text-sm font-medium text-slate-800">{a.title}</div>
                                    <div className="text-xs text-slate-500 truncate">{a.message}</div>
                                  </div>
                                </div>
                              </List.Item>
                            )}
                          />
                        </div>
                      )}

                      <div>
                        <div className="text-sm font-semibold text-slate-700 mb-3">楼栋去化明细</div>
                        <Table
                          columns={buildingColumns}
                          dataSource={weeklyPreview.buildingPerformance}
                          rowKey="buildingName"
                          pagination={false}
                          size="small"
                        />
                      </div>
                    </div>
                  )}
                </PageCard>
              </div>
            ),
          },
          {
            key: 'history',
            label: (
              <span className="flex items-center gap-1.5">
                <Clock size={16} /> 历史报表
              </span>
            ),
            children: (
              <PageCard title={`已生成报表 (${savedReports.length})`}>
                {savedReports.length === 0 ? (
                  <Empty description="暂无已生成的报表" />
                ) : (
                  <List
                    dataSource={savedReports}
                    renderItem={r => {
                      const typeOpt = reportTypeOptions.find(o => o.type === r.type);
                      const Icon = typeOpt?.icon || FileText;
                      return (
                        <List.Item
                          key={r.id}
                          className="border-b border-slate-100 last:border-0 py-4 hover:bg-slate-50 -mx-5 px-5 rounded-lg cursor-pointer transition-all"
                        >
                          <div className="flex items-center gap-4 w-full">
                            <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${typeOpt?.color || 'from-slate-500 to-slate-600'} flex items-center justify-center`}>
                              <Icon size={20} className="text-white" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-0.5">
                                <span className="font-medium text-slate-800">{r.name}</span>
                                <Tag color="indigo" bordered={false} style={{ fontSize: 10 }}>{r.projectName}</Tag>
                                <Tag color={r.format === 'xlsx' ? 'green' : 'blue'} bordered={false} style={{ fontSize: 10 }}>
                                  {r.format.toUpperCase()}
                                </Tag>
                              </div>
                              <div className="text-xs text-slate-500 flex items-center gap-3">
                                <Calendar size={10} /> {r.period}
                                <span>·</span>
                                <Clock size={10} /> {formatDate(r.createdAt, 'MM-DD HH:mm')}
                              </div>
                            </div>
                            <Space>
                              <Button size="small" icon={<Eye size={12} />}>预览</Button>
                              <Button size="small" type="primary" icon={<Download size={12} />}>下载</Button>
                            </Space>
                          </div>
                        </List.Item>
                      );
                    }}
                  />
                )}
              </PageCard>
            ),
          },
        ]}
      />
    </div>
  );
}
