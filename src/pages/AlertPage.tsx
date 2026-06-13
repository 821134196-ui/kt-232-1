import { useMemo, useState } from 'react';
import { Row, Col, Table, Empty, Tag, Segmented, Statistic, Switch, Form, Modal, InputNumber, Button, message, List } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  AlertTriangle, AlertCircle, AlertOctagon, TrendingDown, Clock, Package,
  Settings, Check, Filter, Search, XCircle, CheckCircle2, Bell,
} from 'lucide-react';
import { useDashboardStore } from '@/store';
import KPICard from '@/components/KPICard';
import PageCard from '@/components/PageCard';
import { createAlertRuleEngine } from '@/modules/alert-rules';
import { formatDate } from '@/utils/format';
import { cn } from '@/lib/utils';
import type { Alert, AlertLevel, AlertType, AlertRule } from '@/types';

const LEVEL_CONFIG: Record<AlertLevel, { label: string; color: string; bg: string; icon: React.ElementType }> = {
  DANGER: { label: '严重', color: 'rose', bg: 'bg-rose-500', icon: AlertOctagon },
  WARNING: { label: '警告', color: 'amber', bg: 'bg-amber-500', icon: AlertTriangle },
  INFO: { label: '提示', color: 'sky', bg: 'bg-sky-500', icon: AlertCircle },
};

const TYPE_CONFIG: Record<AlertType, { label: string; color: string; icon: React.ElementType }> = {
  SALES_LAG: { label: '去化滞后', color: 'amber', icon: TrendingDown },
  PAYMENT_OVERDUE: { label: '回款逾期', color: 'rose', icon: Clock },
  INVENTORY_BACKLOG: { label: '库存积压', color: 'violet', icon: Package },
};

export default function AlertPage() {
  const { data, alertRules, setAlertRules, acknowledgeAlert } = useDashboardStore();
  const [levelFilter, setLevelFilter] = useState<AlertLevel | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<AlertType | 'all'>('all');
  const [acknowledgedFilter, setAcknowledgedFilter] = useState<'all' | 'unread' | 'read'>('unread');
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AlertRule | null>(null);
  const [form] = Form.useForm();

  const alerts = useMemo(() => {
    if (data.projects.length === 0) return [];
    const engine = createAlertRuleEngine(data, { rules: alertRules });
    return engine.evaluateAll();
  }, [data, alertRules]);

  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      if (levelFilter !== 'all' && a.level !== levelFilter) return false;
      if (typeFilter !== 'all' && a.type !== typeFilter) return false;
      if (acknowledgedFilter === 'unread' && a.acknowledged) return false;
      if (acknowledgedFilter === 'read' && !a.acknowledged) return false;
      return true;
    });
  }, [alerts, levelFilter, typeFilter, acknowledgedFilter]);

  const summary = useMemo(() => {
    const total = alerts.length;
    const unread = alerts.filter((a) => !a.acknowledged).length;
    const byLevel = {
      DANGER: alerts.filter((a) => a.level === 'DANGER').length,
      WARNING: alerts.filter((a) => a.level === 'WARNING').length,
      INFO: alerts.filter((a) => a.level === 'INFO').length,
    };
    const byType = {
      SALES_LAG: alerts.filter((a) => a.type === 'SALES_LAG').length,
      PAYMENT_OVERDUE: alerts.filter((a) => a.type === 'PAYMENT_OVERDUE').length,
      INVENTORY_BACKLOG: alerts.filter((a) => a.type === 'INVENTORY_BACKLOG').length,
    };
    return { total, unread, byLevel, byType };
  }, [alerts]);

  const handleToggleRule = (ruleId: string, enabled: boolean) => {
    const updated = alertRules.map((r) => (r.id === ruleId ? { ...r, enabled } : r));
    setAlertRules(updated);
    message.success(enabled ? '预警规则已启用' : '预警规则已停用');
  };

  const handleEditRule = (rule: AlertRule) => {
    setEditingRule(rule);
    form.setFieldsValue({
      name: rule.name,
      threshold: rule.threshold,
      level: rule.level,
      enabled: rule.enabled,
    });
    setRuleModalOpen(true);
  };

  const handleSaveRule = async () => {
    try {
      const values = await form.validateFields();
      if (!editingRule) return;
      const updated = alertRules.map((r) =>
        r.id === editingRule.id ? { ...r, ...values } : r
      );
      setAlertRules(updated);
      setRuleModalOpen(false);
      setEditingRule(null);
      message.success('规则已更新');
    } catch {
      // 表单校验失败
    }
  };

  const alertColumns: ColumnsType<Alert> = [
    {
      title: '级别',
      dataIndex: 'level',
      key: 'level',
      width: 100,
      render: (level: AlertLevel) => {
        const cfg = LEVEL_CONFIG[level];
        const Icon = cfg.icon;
        return (
          <Tag color={cfg.color as any} icon={<Icon size={12} />} className="m-0" bordered={false}>
            {cfg.label}
          </Tag>
        );
      },
    },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 120,
      render: (type: AlertType) => {
        const cfg = TYPE_CONFIG[type];
        const Icon = cfg.icon;
        return (
          <div className="flex items-center gap-1.5 text-sm text-slate-600">
            <Icon size={14} />
            <span>{cfg.label}</span>
          </div>
        );
      },
    },
    {
      title: '预警内容',
      key: 'content',
      render: (_, r) => (
        <div>
          <div className="font-medium text-slate-800">{r.title}</div>
          <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">{r.message}</div>
        </div>
      ),
    },
    {
      title: '关联对象',
      dataIndex: 'relatedName',
      key: 'relatedName',
      width: 140,
      render: (v) => v || <span className="text-slate-400 text-xs">-</span>,
    },
    {
      title: '状态',
      key: 'status',
      width: 100,
      align: 'center',
      render: (_, r) =>
        r.acknowledged ? (
          <Tag icon={<CheckCircle2 size={10} />} color="success" bordered={false} className="m-0">已处理</Tag>
        ) : (
          <Tag icon={<XCircle size={10} />} color="warning" bordered={false} className="m-0">待处理</Tag>
        ),
    },
    {
      title: '时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 150,
      render: (v) => formatDate(v, 'YYYY-MM-DD HH:mm'),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      align: 'center',
      render: (_, r) =>
        !r.acknowledged && (
          <Button type="link" size="small" icon={<Check size={12} />} onClick={() => acknowledgeAlert(r.id)}>
            标记已读
          </Button>
        ),
    },
  ];

  if (data.projects.length === 0) {
    return <Empty className="py-20" description="暂无预警数据" />;
  }

  return (
    <div className="space-y-6">
      <Row gutter={[16, 16]}>
        <Col xs={12} sm={6}>
          <KPICard
            title="预警总数"
            value={summary.total}
            icon={<Bell size={18} />}
            color={summary.unread > 10 ? 'rose' : summary.unread > 5 ? 'amber' : 'indigo'}
            suffix="条"
            subValue={`待处理 ${summary.unread} 条`}
          />
        </Col>
        <Col xs={12} sm={6}>
          <KPICard
            title="严重预警"
            value={summary.byLevel.DANGER}
            icon={<AlertOctagon size={18} />}
            color="rose"
            suffix="条"
          />
        </Col>
        <Col xs={12} sm={6}>
          <KPICard
            title="警告预警"
            value={summary.byLevel.WARNING}
            icon={<AlertTriangle size={18} />}
            color="amber"
            suffix="条"
          />
        </Col>
        <Col xs={12} sm={6}>
          <KPICard
            title="回款逾期类"
            value={summary.byType.PAYMENT_OVERDUE}
            icon={<Clock size={18} />}
            color="violet"
            suffix="条"
            subValue={`去化滞后 ${summary.byType.SALES_LAG} · 库存积压 ${summary.byType.INVENTORY_BACKLOG}`}
          />
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <PageCard
            title="预警列表"
            extra={
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Filter size={12} />
                  级别
                </div>
                <Segmented
                  size="small"
                  value={levelFilter}
                  onChange={setLevelFilter as any}
                  options={[
                    { label: '全部', value: 'all' },
                    { label: <span className="text-rose-600">严重</span>, value: 'DANGER' },
                    { label: <span className="text-amber-600">警告</span>, value: 'WARNING' },
                    { label: <span className="text-sky-600">提示</span>, value: 'INFO' },
                  ]}
                />
                <Segmented
                  size="small"
                  value={acknowledgedFilter}
                  onChange={setAcknowledgedFilter as any}
                  options={[
                    { label: '待处理', value: 'unread' },
                    { label: '已处理', value: 'read' },
                    { label: '全部', value: 'all' },
                  ]}
                />
              </div>
            }
          >
            {filteredAlerts.length === 0 ? (
              <Empty description="暂无匹配的预警" style={{ padding: 40 }} />
            ) : (
              <Table
                columns={alertColumns}
                dataSource={filteredAlerts}
                rowKey="id"
                pagination={{ pageSize: 8, showSizeChanger: false, showQuickJumper: true }}
                size="middle"
                rowClassName={(r) => (r.acknowledged ? 'opacity-60' : '')}
                expandable={{
                  expandedRowRender: (record) => (
                    <div className="text-sm text-slate-600 pl-4 py-2 bg-slate-50 rounded-lg">
                      <div className="mb-2"><b>详细说明:</b> {record.message}</div>
                      <div className="flex gap-6 text-xs text-slate-500">
                        <span>当前值: <b className="text-slate-700">{typeof record.currentValue === 'number' && record.currentValue < 1
                          ? `${(record.currentValue * 100).toFixed(1)}%`
                          : record.currentValue}</b></span>
                        <span>阈值: <b className="text-slate-700">{typeof record.threshold === 'number' && record.threshold < 1
                          ? `${(record.threshold * 100).toFixed(1)}%`
                          : record.threshold}</b></span>
                      </div>
                    </div>
                  ),
                }}
              />
            )}
          </PageCard>
        </Col>

        <Col xs={24} lg={8}>
          <PageCard
            title="预警规则配置"
            extra={
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Settings size={12} />
                共 {alertRules.length} 条规则
              </div>
            }
          >
            <List
              dataSource={alertRules}
              renderItem={(rule) => {
                const typeCfg = TYPE_CONFIG[rule.type];
                const levelCfg = LEVEL_CONFIG[rule.level];
                const TypeIcon = typeCfg.icon;
                return (
                  <List.Item
                    key={rule.id}
                    className={cn(
                      'p-3 rounded-xl mb-2 border transition-all last:mb-0',
                      rule.enabled
                        ? 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-sm'
                        : 'bg-slate-50 border-slate-100 opacity-70'
                    )}
                    style={{ display: 'block' }}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-2.5 flex-1 min-w-0">
                        <div
                          className={cn(
                            'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0',
                            levelCfg.bg,
                            !rule.enabled && 'bg-slate-300'
                          )}
                        >
                          <TypeIcon size={14} className="text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className={cn(
                              'font-medium text-sm',
                              rule.enabled ? 'text-slate-800' : 'text-slate-400'
                            )}>
                              {rule.name}
                            </span>
                            <Tag color={levelCfg.color as any} bordered={false} style={{ fontSize: 10, margin: 0, padding: '0 6px', height: 16, lineHeight: '16px' }}>
                              {levelCfg.label}
                            </Tag>
                          </div>
                          <div className="text-xs text-slate-500 mb-1">
                            {rule.type === 'SALES_LAG' && `去化率 < ${(rule.threshold * 100).toFixed(0)}%`}
                            {rule.type === 'PAYMENT_OVERDUE' && `逾期天数 ≥ ${rule.threshold}天`}
                            {rule.type === 'INVENTORY_BACKLOG' && (
                              rule.threshold < 2
                                ? `去化率 < ${(rule.threshold * 100).toFixed(0)}%`
                                : `清盘周期 ≥ ${rule.threshold}周`
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                        <Button
                          type="text"
                          size="small"
                          icon={<Settings size={12} />}
                          onClick={() => handleEditRule(rule)}
                        />
                        <Switch
                          size="small"
                          checked={rule.enabled}
                          onChange={(v) => handleToggleRule(rule.id, v)}
                        />
                      </div>
                    </div>
                  </List.Item>
                );
              }}
            />
          </PageCard>

          <div className="mt-4 grid grid-cols-3 gap-2">
            {Object.entries(TYPE_CONFIG).map(([type, cfg]) => {
              const Icon = cfg.icon;
              const count = summary.byType[type as AlertType];
              return (
                <button
                  key={type}
                  className={cn(
                    'p-3 rounded-xl border text-left transition-all hover:shadow-sm',
                    count > 0
                      ? 'bg-white border-slate-200 hover:border-indigo-300'
                      : 'bg-slate-50 border-slate-100 opacity-60'
                  )}
                  onClick={() => setTypeFilter(type as AlertType)}
                >
                  <Icon size={16} className={cn(`text-${cfg.color}-500`, 'mb-1')} />
                  <div className="text-lg font-bold text-slate-800">{count}</div>
                  <div className="text-xs text-slate-500 truncate">{cfg.label}</div>
                </button>
              );
            })}
          </div>
        </Col>
      </Row>

      <Modal
        title={editingRule ? `编辑规则: ${editingRule.name}` : '编辑规则'}
        open={ruleModalOpen}
        onCancel={() => { setRuleModalOpen(false); setEditingRule(null); }}
        onOk={handleSaveRule}
        okText="保存"
        cancelText="取消"
      >
        <Form form={form} layout="vertical" className="mt-4">
          <Form.Item name="name" label="规则名称" rules={[{ required: true, message: '请输入规则名称' }]}>
            <InputNumber style={{ width: '100%' }} className="!w-full" />
          </Form.Item>
          <Form.Item name="threshold" label="阈值" rules={[{ required: true, message: '请输入阈值' }]}>
            <InputNumber style={{ width: '100%' }} className="!w-full" />
          </Form.Item>
          <Form.Item name="level" label="预警级别" rules={[{ required: true }]}>
            <Segmented
              options={[
                { label: '严重', value: 'DANGER' },
                { label: '警告', value: 'WARNING' },
                { label: '提示', value: 'INFO' },
              ]}
            />
          </Form.Item>
          <Form.Item name="enabled" valuePropName="checked">
            <Switch defaultChecked /> <span className="ml-2 text-sm text-slate-600">启用此规则</span>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
