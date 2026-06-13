import dayjs from 'dayjs';
import type {
  Alert,
  AlertRule,
  DataSource,
} from '@/types';
import {
  AlertLevel,
  AlertType,
  HouseStatus,
} from '@/types';
import type {
  AlertEvaluationContext,
  SalesLagAlertInput,
  PaymentOverdueAlertInput,
  InventoryBacklogAlertInput,
  AlertSummary,
  AlertConfig,
} from './types';
import { calcRate } from '@/utils/calculation';
import { createSalesVelocityCalculator } from '@/modules/sales-velocity';
import { createPaymentTrackingCalculator } from '@/modules/payment-tracking';

const SOLD_STATUSES: HouseStatus[] = [HouseStatus.SIGNED, HouseStatus.SOLD];

const LEVEL_PRIORITY: Record<AlertLevel, number> = {
  [AlertLevel.DANGER]: 3,
  [AlertLevel.WARNING]: 2,
  [AlertLevel.INFO]: 1,
};

function generateAlertId(): string {
  return `alert_${dayjs().format('YYYYMMDDHHmmss')}_${Math.random().toString(36).slice(2, 8)}`;
}

export class AlertRuleEngine {
  private data: DataSource;
  private config: AlertConfig;

  constructor(data: DataSource, config?: Partial<AlertConfig>) {
    this.data = data;
    this.config = {
      rules: config?.rules || this.getDefaultRules(),
      dateRange: config?.dateRange,
    };
  }

  private getDefaultRules(): AlertRule[] {
    return [
      {
        id: 'rule_project_sales_lag',
        type: AlertType.SALES_LAG,
        name: '项目整体去化率低于目标',
        threshold: 0.7,
        level: AlertLevel.WARNING,
        enabled: true,
      },
      {
        id: 'rule_building_sales_lag',
        type: AlertType.SALES_LAG,
        name: '楼栋去化率低于50%',
        threshold: 0.5,
        level: AlertLevel.WARNING,
        enabled: true,
      },
      {
        id: 'rule_payment_overdue_7d',
        type: AlertType.PAYMENT_OVERDUE,
        name: '回款逾期超过7天',
        threshold: 7,
        level: AlertLevel.WARNING,
        enabled: true,
      },
      {
        id: 'rule_payment_overdue_30d',
        type: AlertType.PAYMENT_OVERDUE,
        name: '回款逾期超过30天',
        threshold: 30,
        level: AlertLevel.DANGER,
        enabled: true,
      },
      {
        id: 'rule_unittype_backlog',
        type: AlertType.INVENTORY_BACKLOG,
        name: '户型去化率低于30%',
        threshold: 0.3,
        level: AlertLevel.WARNING,
        enabled: true,
      },
      {
        id: 'rule_unittype_severe_backlog',
        type: AlertType.INVENTORY_BACKLOG,
        name: '户型预计去化超24周',
        threshold: 24,
        level: AlertLevel.DANGER,
        enabled: true,
      },
    ];
  }

  getRules(): AlertRule[] {
    return this.config.rules;
  }

  updateRule(ruleId: string, updates: Partial<AlertRule>): AlertRule | null {
    const index = this.config.rules.findIndex((r) => r.id === ruleId);
    if (index === -1) return null;
    this.config.rules[index] = { ...this.config.rules[index], ...updates };
    return this.config.rules[index];
  }

  evaluateSalesLag(input: SalesLagAlertInput, context: AlertEvaluationContext): Alert[] {
    const alerts: Alert[] = [];
    const rules = this.config.rules.filter((r) => r.type === AlertType.SALES_LAG && r.enabled);

    for (const rule of rules) {
      if (rule.id === 'rule_project_sales_lag') {
        if (input.actualSellThroughRate < input.targetSellThroughRate * rule.threshold) {
          const gap = input.targetSellThroughRate - input.actualSellThroughRate;
          alerts.push({
            id: generateAlertId(),
            type: AlertType.SALES_LAG,
            level: rule.level,
            title: `${input.projectName} 去化率不达标`,
            message: `当前去化率 ${(input.actualSellThroughRate * 100).toFixed(1)}%，低于目标 ${(input.targetSellThroughRate * 100).toFixed(1)}%，差距 ${(gap * 100).toFixed(1)} 个百分点`,
            currentValue: input.actualSellThroughRate,
            threshold: input.targetSellThroughRate,
            relatedId: input.projectId,
            relatedName: input.projectName,
            createdAt: context.evaluationDate,
            acknowledged: false,
          });
        }
      }

      if (rule.id === 'rule_building_sales_lag') {
        for (const building of input.buildingStats) {
          if (building.rate < rule.threshold) {
            alerts.push({
              id: generateAlertId(),
              type: AlertType.SALES_LAG,
              level: building.rate < rule.threshold * 0.7 ? AlertLevel.DANGER : rule.level,
              title: `${building.buildingName} 去化缓慢`,
              message: `楼栋去化率仅 ${(building.rate * 100).toFixed(1)}%，低于警戒值 ${(rule.threshold * 100).toFixed(0)}%`,
              currentValue: building.rate,
              threshold: rule.threshold,
              relatedId: building.buildingId,
              relatedName: building.buildingName,
              createdAt: context.evaluationDate,
              acknowledged: false,
            });
          }
        }
      }
    }

    if (input.monthlyTarget > 0 && input.actualMonthly < input.monthlyTarget * 0.6) {
      alerts.push({
        id: generateAlertId(),
        type: AlertType.SALES_LAG,
        level: AlertLevel.DANGER,
        title: `${input.projectName} 月度销售严重滞后`,
        message: `月均销售 ${input.actualMonthly.toFixed(1)} 套，目标 ${input.monthlyTarget} 套，完成率仅 ${((input.actualMonthly / input.monthlyTarget) * 100).toFixed(1)}%`,
        currentValue: input.actualMonthly,
        threshold: input.monthlyTarget,
        relatedId: input.projectId,
        relatedName: input.projectName,
        createdAt: context.evaluationDate,
        acknowledged: false,
      });
    }

    return alerts;
  }

  evaluatePaymentOverdue(input: PaymentOverdueAlertInput, context: AlertEvaluationContext): Alert[] {
    const alerts: Alert[] = [];
    const rules = this.config.rules.filter((r) => r.type === AlertType.PAYMENT_OVERDUE && r.enabled);

    for (const rule of rules) {
      const matchedItems = input.overdueItems.filter((i) => i.overdueDays >= rule.threshold);
      if (matchedItems.length === 0) continue;

      const totalAmount = matchedItems.reduce((sum, i) => sum + i.amount, 0);

      if (rule.id === 'rule_payment_overdue_30d') {
        for (const item of matchedItems) {
          alerts.push({
            id: generateAlertId(),
            type: AlertType.PAYMENT_OVERDUE,
            level: rule.level,
            title: `${item.houseNumber} 回款严重逾期`,
            message: `客户 ${item.customerName} 的${item.stage}已逾期 ${item.overdueDays} 天，逾期金额 ¥${(item.amount / 10000).toFixed(2)}万`,
            currentValue: item.overdueDays,
            threshold: rule.threshold,
            relatedId: item.id,
            relatedName: `${item.houseNumber}-${item.customerName}`,
            createdAt: context.evaluationDate,
            acknowledged: false,
          });
        }
      }

      if (rule.id === 'rule_payment_overdue_7d' && matchedItems.length > 0) {
        alerts.push({
          id: generateAlertId(),
          type: AlertType.PAYMENT_OVERDUE,
          level: rule.level,
          title: `${matchedItems.length} 笔回款逾期预警`,
          message: `共有 ${matchedItems.length} 笔回款逾期超过 ${Math.floor(rule.threshold)} 天，涉及金额 ¥${(totalAmount / 10000).toFixed(2)}万，请及时催收`,
          currentValue: matchedItems.length,
          threshold: rule.threshold,
          createdAt: context.evaluationDate,
          acknowledged: false,
        });
      }
    }

    return alerts;
  }

  evaluateInventoryBacklog(input: InventoryBacklogAlertInput, context: AlertEvaluationContext): Alert[] {
    const alerts: Alert[] = [];
    const rules = this.config.rules.filter((r) => r.type === AlertType.INVENTORY_BACKLOG && r.enabled);

    for (const rule of rules) {
      if (rule.id === 'rule_unittype_backlog') {
        const backlogTypes = input.unitTypeStats.filter(
          (s) => s.rate < rule.threshold && s.total > 3
        );
        for (const ut of backlogTypes) {
          alerts.push({
            id: generateAlertId(),
            type: AlertType.INVENTORY_BACKLOG,
            level: rule.level,
            title: `${ut.unitTypeName} 库存积压`,
            message: `户型去化率仅 ${(ut.rate * 100).toFixed(1)}%，剩余 ${ut.available} 套待售，建议关注销售策略`,
            currentValue: ut.rate,
            threshold: rule.threshold,
            relatedId: ut.unitTypeId,
            relatedName: ut.unitTypeName,
            createdAt: context.evaluationDate,
            acknowledged: false,
          });
        }
      }

      if (rule.id === 'rule_unittype_severe_backlog') {
        const severeTypes = input.unitTypeStats.filter(
          (s) => s.projectedClearWeeks >= rule.threshold && s.available > 0
        );
        for (const ut of severeTypes) {
          alerts.push({
            id: generateAlertId(),
            type: AlertType.INVENTORY_BACKLOG,
            level: rule.level,
            title: `${ut.unitTypeName} 去化周期过长`,
            message: `按当前速度预计需 ${ut.projectedClearWeeks} 周才能清盘，超过警戒值 ${rule.threshold} 周，建议促销或调整定价`,
            currentValue: ut.projectedClearWeeks,
            threshold: rule.threshold,
            relatedId: ut.unitTypeId,
            relatedName: ut.unitTypeName,
            createdAt: context.evaluationDate,
            acknowledged: false,
          });
        }
      }
    }

    return alerts;
  }

  evaluateAll(projectId?: string): Alert[] {
    const context: AlertEvaluationContext = {
      projectId,
      evaluationDate: dayjs().toISOString(),
    };

    const allAlerts: Alert[] = [];
    const projects = projectId
      ? this.data.projects.filter((p) => p.id === projectId)
      : this.data.projects;

    const velocityCalc = createSalesVelocityCalculator(this.data);
    const paymentCalc = createPaymentTrackingCalculator(this.data);

    for (const project of projects) {
      const target = velocityCalc.calculateTargetAchievement(project.id);
      const projectModel = this.createProjectModelLocal(project.id);
      const buildingStats = projectModel.getBuildingStats(project.id).map((b) => ({
        buildingId: b.buildingId,
        buildingName: b.buildingName,
        rate: b.rate,
      }));
      const unitTypeComp = velocityCalc.calculateUnitTypeComparison({ projectId: project.id });
      const unitTypeStats = unitTypeComp.map((u) => ({
        unitTypeId: u.unitTypeId,
        unitTypeName: u.unitTypeName,
        total: u.total,
        available: u.available,
        rate: u.sellThroughRate,
        projectedClearWeeks: u.projectedClearWeeks,
      }));
      const unitTypeStats2 = unitTypeComp.map((u) => ({
        unitTypeId: u.unitTypeId,
        unitTypeName: u.unitTypeName,
        rate: u.sellThroughRate,
      }));

      allAlerts.push(
        ...this.evaluateSalesLag(
          {
            projectId: project.id,
            projectName: project.name,
            targetSellThroughRate: project.targetSellThroughRate,
            actualSellThroughRate: target.actualSellThrough,
            monthlyTarget: project.monthlyTarget,
            actualMonthly: target.actualMonthly,
            buildingStats,
            unitTypeStats: unitTypeStats2,
          },
          context
        )
      );

      const overdue = paymentCalc.calculateOverdueSummary({ projectId: project.id });
      allAlerts.push(
        ...this.evaluatePaymentOverdue(
          {
            projectId: project.id,
            overdueItems: overdue.details.map((d) => ({
              id: d.id,
              customerName: d.customerName,
              houseNumber: d.houseNumber,
              amount: d.amount,
              overdueDays: d.overdueDays,
              stage: d.stageLabel,
            })),
            totalOverdueAmount: overdue.totalAmount,
            totalOverdueCount: overdue.totalCount,
          },
          context
        )
      );

      allAlerts.push(
        ...this.evaluateInventoryBacklog(
          {
            projectId: project.id,
            unitTypeStats,
          },
          context
        )
      );
    }

    return allAlerts.sort(
      (a, b) => LEVEL_PRIORITY[b.level] - LEVEL_PRIORITY[a.level] ||
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  private createProjectModelLocal(projectId: string) {
    const filteredData: DataSource = {
      ...this.data,
      buildings: this.data.buildings.filter((b) => b.projectId === projectId),
    };
    const { ProjectModel } = require('@/modules/project-model');
    return new ProjectModel(filteredData);
  }

  getAlertSummary(alerts: Alert[]): AlertSummary {
    const totalCount = alerts.length;
    const unacknowledgedCount = alerts.filter((a) => !a.acknowledged).length;

    const byLevel: Record<AlertLevel, { count: number; percentage: number }> = {
      INFO: { count: 0, percentage: 0 },
      WARNING: { count: 0, percentage: 0 },
      DANGER: { count: 0, percentage: 0 },
    };
    const byType: Record<AlertType, { count: number; percentage: number }> = {
      SALES_LAG: { count: 0, percentage: 0 },
      PAYMENT_OVERDUE: { count: 0, percentage: 0 },
      INVENTORY_BACKLOG: { count: 0, percentage: 0 },
    };

    for (const alert of alerts) {
      byLevel[alert.level].count++;
      byType[alert.type].count++;
    }

    for (const key of Object.keys(byLevel) as AlertLevel[]) {
      byLevel[key].percentage = calcRate(byLevel[key].count, totalCount);
    }
    for (const key of Object.keys(byType) as AlertType[]) {
      byType[key].percentage = calcRate(byType[key].count, totalCount);
    }

    const latestAlerts = [...alerts]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10);

    return {
      totalCount,
      unacknowledgedCount,
      byLevel,
      byType,
      latestAlerts,
    };
  }
}

export function createAlertRuleEngine(data: DataSource, config?: Partial<AlertConfig>): AlertRuleEngine {
  return new AlertRuleEngine(data, config);
}
