import type { Alert, AlertLevel, AlertType, AlertRule, DateRange } from '@/types';

export interface AlertEvaluationContext {
  projectId?: string;
  evaluationDate: string;
}

export interface SalesLagAlertInput {
  projectId: string;
  projectName: string;
  targetSellThroughRate: number;
  actualSellThroughRate: number;
  monthlyTarget: number;
  actualMonthly: number;
  buildingStats: Array<{ buildingId: string; buildingName: string; rate: number }>;
  unitTypeStats: Array<{ unitTypeId: string; unitTypeName: string; rate: number }>;
}

export interface PaymentOverdueAlertInput {
  projectId?: string;
  overdueItems: Array<{
    id: string;
    customerName: string;
    houseNumber: string;
    amount: number;
    overdueDays: number;
    stage: string;
  }>;
  totalOverdueAmount: number;
  totalOverdueCount: number;
}

export interface InventoryBacklogAlertInput {
  projectId?: string;
  unitTypeStats: Array<{
    unitTypeId: string;
    unitTypeName: string;
    total: number;
    available: number;
    rate: number;
    projectedClearWeeks: number;
  }>;
}

export interface AlertSummary {
  totalCount: number;
  unacknowledgedCount: number;
  byLevel: Record<AlertLevel, { count: number; percentage: number }>;
  byType: Record<AlertType, { count: number; percentage: number }>;
  latestAlerts: Alert[];
}

export interface AlertConfig {
  rules: AlertRule[];
  dateRange?: DateRange;
}
