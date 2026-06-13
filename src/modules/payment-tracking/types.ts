import type { DateRange, PaymentStage } from '@/types';

export interface PaymentFilter {
  projectId?: string;
  buildingId?: string;
  dateRange?: DateRange;
  stage?: PaymentStage;
}

export interface PaymentFunnelStage {
  name: string;
  count: number;
  amount: number;
  rate: number;
  avgCycleDays: number;
}

export interface PaymentFunnelResult {
  stages: PaymentFunnelStage[];
  subscribeCount: number;
  subscribeAmount: number;
  signCount: number;
  signAmount: number;
  downPaymentCount: number;
  downPaymentAmount: number;
  mortgageCount: number;
  mortgageAmount: number;
  fullyPaidCount: number;
  fullyPaidAmount: number;
  signConversionRate: number;
  fullyPaidRate: number;
}

export interface MonthlyReceivable {
  month: string;
  monthLabel: string;
  receivable: number;
  received: number;
  overdue: number;
  pending: number;
  paymentRate: number;
}

export interface ReceivablesResult {
  totalReceivable: number;
  totalReceived: number;
  totalOverdue: number;
  totalPending: number;
  overallPaymentRate: number;
  overdueRate: number;
  monthly: MonthlyReceivable[];
  byStage: Record<string, { receivable: number; received: number; overdue: number }>;
}

export interface PaymentCycleDetail {
  subscribeToSign: number[];
  signToDownPayment: number[];
  downPaymentToMortgage: number[];
  mortgageToFinal: number[];
  subscribeToFullyPaid: number[];
}

export interface PaymentCycleResult {
  avgSubscribeToSign: number;
  medianSubscribeToSign: number;
  avgSignToDownPayment: number;
  medianSignToDownPayment: number;
  avgDownPaymentToMortgage: number;
  medianDownPaymentToMortgage: number;
  avgTotalCycle: number;
  medianTotalCycle: number;
  distribution: Array<{ range: string; count: number; percentage: number }>;
  detail: PaymentCycleDetail;
}

export interface OverdueDetail {
  id: string;
  saleRecordId: string;
  customerName: string;
  customerPhone: string;
  houseNumber: string;
  stage: PaymentStage;
  stageLabel: string;
  amount: number;
  dueDate: string;
  overdueDays: number;
  totalPrice: number;
  paidAmount: number;
  remainingAmount: number;
  salesperson: string;
}

export interface OverdueSummary {
  totalCount: number;
  totalAmount: number;
  avgOverdueDays: number;
  byStage: Record<string, { count: number; amount: number }>;
  byOverdueRange: Array<{ range: string; count: number; amount: number }>;
  details: OverdueDetail[];
}
