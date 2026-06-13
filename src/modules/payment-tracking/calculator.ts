import dayjs from 'dayjs';
import type {
  DataSource,
  SaleRecord,
  PaymentSchedule,
  Customer,
  House,
} from '@/types';
import { PaymentStage, PaymentStatus, SaleStatus } from '@/types';
import type {
  PaymentFilter,
  PaymentFunnelResult,
  PaymentFunnelStage,
  ReceivablesResult,
  MonthlyReceivable,
  PaymentCycleResult,
  PaymentCycleDetail,
  OverdueSummary,
  OverdueDetail,
} from './types';
import { getRecentMonths, isInRange, diffDays } from '@/utils/date';
import { calcRate, calcMedian, sumBy } from '@/utils/calculation';

const STAGE_LABELS: Record<PaymentStage, string> = {
  EARNEST: '定金',
  DOWN_PAYMENT: '首付款',
  INSTALLMENT_1: '一期款',
  INSTALLMENT_2: '二期款',
  MORTGAGE: '按揭贷款',
  FINAL: '尾款',
};

export class PaymentTrackingCalculator {
  private data: DataSource;

  constructor(data: DataSource) {
    this.data = data;
  }

  private getFilteredRecords(filter: PaymentFilter): {
    saleRecords: SaleRecord[];
    paymentSchedules: PaymentSchedule[];
  } {
    let saleRecords = this.data.saleRecords;
    let paymentSchedules = this.data.paymentSchedules;

    if (filter.projectId || filter.buildingId) {
      let houseIds = new Set(this.data.houses.map((h) => h.id));

      if (filter.projectId) {
        const buildingIds = this.data.buildings
          .filter((b) => b.projectId === filter.projectId)
          .map((b) => b.id);
        houseIds = new Set(
          this.data.houses.filter((h) => buildingIds.includes(h.buildingId)).map((h) => h.id)
        );
      }

      if (filter.buildingId) {
        houseIds = new Set(
          this.data.houses.filter((h) => h.buildingId === filter.buildingId).map((h) => h.id)
        );
      }

      saleRecords = saleRecords.filter((r) => houseIds.has(r.houseId));
    }

    const saleRecordIds = new Set(saleRecords.map((r) => r.id));
    paymentSchedules = paymentSchedules.filter((p) => saleRecordIds.has(p.saleRecordId));

    if (filter.stage) {
      paymentSchedules = paymentSchedules.filter((p) => p.stage === filter.stage);
    }

    return { saleRecords, paymentSchedules };
  }

  private getHouseById(houseId: string): House | undefined {
    return this.data.houses.find((h) => h.id === houseId);
  }

  private getCustomerById(customerId: string): Customer | undefined {
    return this.data.customers.find((c) => c.id === customerId);
  }

  private getPaymentSchedulesBySaleId(saleId: string): PaymentSchedule[] {
    return this.data.paymentSchedules.filter((p) => p.saleRecordId === saleId);
  }

  calculatePaymentFunnel(filter: PaymentFilter = {}): PaymentFunnelResult {
    const { saleRecords } = this.getFilteredRecords(filter);

    const subscribeCount = saleRecords.length;
    const subscribeAmount = sumBy(saleRecords, 'totalPrice');

    const signedRecords = saleRecords.filter((r) => r.signDate);
    const signCount = signedRecords.length;
    const signAmount = sumBy(signedRecords, 'totalPrice');

    const withDownPayment: SaleRecord[] = [];
    const withMortgage: SaleRecord[] = [];
    const fullyPaid: SaleRecord[] = [];

    for (const record of saleRecords) {
      const schedules = this.getPaymentSchedulesBySaleId(record.id);
      const paidSchedules = schedules.filter((s) => s.status === PaymentStatus.PAID);
      const paidStages = new Set(paidSchedules.map((s) => s.stage));

      if (paidStages.has(PaymentStage.DOWN_PAYMENT) || paidStages.has(PaymentStage.EARNEST)) {
        withDownPayment.push(record);
      }
      if (paidStages.has(PaymentStage.MORTGAGE)) {
        withMortgage.push(record);
      }
      if (record.status === SaleStatus.FULLY_PAID) {
        fullyPaid.push(record);
      }
    }

    const downPaymentCount = withDownPayment.length;
    const downPaymentAmount = sumBy(withDownPayment, 'totalPrice');
    const mortgageCount = withMortgage.length;
    const mortgageAmount = sumBy(withMortgage, 'totalPrice');
    const fullyPaidCount = fullyPaid.length;
    const fullyPaidAmount = sumBy(fullyPaid, 'totalPrice');

    const signConversionRate = calcRate(signCount, subscribeCount);
    const fullyPaidRate = calcRate(fullyPaidCount, subscribeCount);

    const avgCycleSubscribeToSign = this.calcAvgCycle(saleRecords, 'subscribeToSign');
    const avgCycleSignToDown = this.calcAvgCycle(saleRecords, 'signToDownPayment');
    const avgCycleDownToMortgage = this.calcAvgCycle(saleRecords, 'downPaymentToMortgage');
    const avgCycleTotal = this.calcAvgCycle(saleRecords, 'subscribeToFullyPaid');

    const stages: PaymentFunnelStage[] = [
      {
        name: '客户认购',
        count: subscribeCount,
        amount: subscribeAmount,
        rate: 1,
        avgCycleDays: 0,
      },
      {
        name: '正式签约',
        count: signCount,
        amount: signAmount,
        rate: signConversionRate,
        avgCycleDays: avgCycleSubscribeToSign,
      },
      {
        name: '首付款到账',
        count: downPaymentCount,
        amount: downPaymentAmount,
        rate: calcRate(downPaymentCount, subscribeCount),
        avgCycleDays: avgCycleSignToDown,
      },
      {
        name: '按揭放款',
        count: mortgageCount,
        amount: mortgageAmount,
        rate: calcRate(mortgageCount, subscribeCount),
        avgCycleDays: avgCycleDownToMortgage,
      },
      {
        name: '全额回款',
        count: fullyPaidCount,
        amount: fullyPaidAmount,
        rate: fullyPaidRate,
        avgCycleDays: avgCycleTotal,
      },
    ];

    return {
      stages,
      subscribeCount,
      subscribeAmount,
      signCount,
      signAmount,
      downPaymentCount,
      downPaymentAmount,
      mortgageCount,
      mortgageAmount,
      fullyPaidCount,
      fullyPaidAmount,
      signConversionRate,
      fullyPaidRate,
    };
  }

  private calcAvgCycle(records: SaleRecord[], type: keyof PaymentCycleDetail): number {
    const cycles: number[] = [];

    for (const record of records) {
      const schedules = this.getPaymentSchedulesBySaleId(record.id);
      const earnest = schedules.find((s) => s.stage === PaymentStage.EARNEST && s.status === PaymentStatus.PAID);
      const downPayment = schedules.find((s) => s.stage === PaymentStage.DOWN_PAYMENT && s.status === PaymentStatus.PAID);
      const mortgage = schedules.find((s) => s.stage === PaymentStage.MORTGAGE && s.status === PaymentStatus.PAID);
      const final = schedules.find((s) => s.stage === PaymentStage.FINAL && s.status === PaymentStatus.PAID) ||
        (record.status === SaleStatus.FULLY_PAID && schedules.length > 0
          ? [...schedules].sort((a, b) => dayjs(b.actualDate || 0).valueOf() - dayjs(a.actualDate || 0).valueOf())[0]
          : undefined);

      const subscribeDate = record.subscribeDate;
      const signDate = record.signDate;
      const downDate = downPayment?.actualDate || earnest?.actualDate;
      const mortgageDate = mortgage?.actualDate;
      const finalDate = final?.actualDate;

      if (type === 'subscribeToSign' && subscribeDate && signDate) {
        cycles.push(diffDays(subscribeDate, signDate));
      } else if (type === 'signToDownPayment' && signDate && downDate) {
        cycles.push(diffDays(signDate, downDate));
      } else if (type === 'downPaymentToMortgage' && downDate && mortgageDate) {
        cycles.push(diffDays(downDate, mortgageDate));
      } else if (type === 'subscribeToFullyPaid' && subscribeDate && finalDate) {
        cycles.push(diffDays(subscribeDate, finalDate));
      }
    }

    return cycles.length > 0 ? cycles.reduce((a, b) => a + b, 0) / cycles.length : 0;
  }

  calculateReceivables(filter: PaymentFilter = {}): ReceivablesResult {
    const { paymentSchedules } = this.getFilteredRecords(filter);
    const recentMonths = getRecentMonths(6);

    const totalReceivable = sumBy(paymentSchedules, 'amount');
    const totalReceived = sumBy(
      paymentSchedules.filter((p) => p.status === PaymentStatus.PAID),
      'amount'
    );

    const now = dayjs();
    const overdueSchedules = paymentSchedules.filter(
      (p) => p.status !== PaymentStatus.PAID && now.isAfter(dayjs(p.dueDate))
    );
    const totalOverdue = sumBy(overdueSchedules, 'amount');
    const totalPending = totalReceivable - totalReceived - totalOverdue;

    const overallPaymentRate = calcRate(totalReceived, totalReceivable);
    const overdueRate = calcRate(totalOverdue, totalReceivable);

    const monthly: MonthlyReceivable[] = recentMonths.map((month) => {
      const monthSchedules = paymentSchedules.filter((p) =>
        isInRange(p.dueDate, month.start, month.end)
      );
      const receivable = sumBy(monthSchedules, 'amount');
      const received = sumBy(
        monthSchedules.filter(
          (p) => p.status === PaymentStatus.PAID && p.actualDate && isInRange(p.actualDate, month.start, month.end)
        ),
        'amount'
      );
      const overdue = sumBy(
        monthSchedules.filter(
          (p) => p.status !== PaymentStatus.PAID && dayjs(p.dueDate).isBefore(dayjs(month.end))
        ),
        'amount'
      );
      const pending = receivable - received;
      const paymentRate = calcRate(received, receivable);

      return {
        month: month.start,
        monthLabel: month.label,
        receivable,
        received,
        overdue,
        pending,
        paymentRate,
      };
    });

    const byStage: Record<string, { receivable: number; received: number; overdue: number }> = {};
    for (const ps of paymentSchedules) {
      const key = ps.stage;
      if (!byStage[key]) {
        byStage[key] = { receivable: 0, received: 0, overdue: 0 };
      }
      byStage[key].receivable += ps.amount;
      if (ps.status === PaymentStatus.PAID) {
        byStage[key].received += ps.amount;
      } else if (now.isAfter(dayjs(ps.dueDate))) {
        byStage[key].overdue += ps.amount;
      }
    }

    return {
      totalReceivable,
      totalReceived,
      totalOverdue,
      totalPending,
      overallPaymentRate,
      overdueRate,
      monthly,
      byStage,
    };
  }

  calculatePaymentCycle(filter: PaymentFilter = {}): PaymentCycleResult {
    const { saleRecords } = this.getFilteredRecords(filter);
    const detail: PaymentCycleDetail = {
      subscribeToSign: [],
      signToDownPayment: [],
      downPaymentToMortgage: [],
      mortgageToFinal: [],
      subscribeToFullyPaid: [],
    };

    for (const record of saleRecords) {
      const schedules = this.getPaymentSchedulesBySaleId(record.id);
      const earnest = schedules.find((s) => s.stage === PaymentStage.EARNEST && s.status === PaymentStatus.PAID);
      const downPayment = schedules.find((s) => s.stage === PaymentStage.DOWN_PAYMENT && s.status === PaymentStatus.PAID);
      const mortgage = schedules.find((s) => s.stage === PaymentStage.MORTGAGE && s.status === PaymentStatus.PAID);
      const finalPaid = schedules.find((s) => s.stage === PaymentStage.FINAL && s.status === PaymentStatus.PAID);

      const subscribeDate = record.subscribeDate;
      const signDate = record.signDate;
      const downDate = downPayment?.actualDate || earnest?.actualDate;
      const mortgageDate = mortgage?.actualDate;
      const finalDate = finalPaid?.actualDate;

      if (subscribeDate && signDate) {
        detail.subscribeToSign.push(diffDays(subscribeDate, signDate));
      }
      if (signDate && downDate) {
        detail.signToDownPayment.push(diffDays(signDate, downDate));
      }
      if (downDate && mortgageDate) {
        detail.downPaymentToMortgage.push(diffDays(downDate, mortgageDate));
      }
      if (mortgageDate && finalDate) {
        detail.mortgageToFinal.push(diffDays(mortgageDate, finalDate));
      }
      if (subscribeDate && finalDate) {
        detail.subscribeToFullyPaid.push(diffDays(subscribeDate, finalDate));
      }
    }

    const avg = (arr: number[]) => (arr.length > 0 ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);

    const totalCycles = detail.subscribeToFullyPaid;
    const distribution = this.buildCycleDistribution(totalCycles);

    return {
      avgSubscribeToSign: avg(detail.subscribeToSign),
      medianSubscribeToSign: calcMedian(detail.subscribeToSign),
      avgSignToDownPayment: avg(detail.signToDownPayment),
      medianSignToDownPayment: calcMedian(detail.signToDownPayment),
      avgDownPaymentToMortgage: avg(detail.downPaymentToMortgage),
      medianDownPaymentToMortgage: calcMedian(detail.downPaymentToMortgage),
      avgTotalCycle: avg(totalCycles),
      medianTotalCycle: calcMedian(totalCycles),
      distribution,
      detail,
    };
  }

  private buildCycleDistribution(cycles: number[]): Array<{ range: string; count: number; percentage: number }> {
    const ranges = [
      { label: '30天以内', min: 0, max: 30 },
      { label: '31-60天', min: 31, max: 60 },
      { label: '61-90天', min: 61, max: 90 },
      { label: '91-180天', min: 91, max: 180 },
      { label: '180天以上', min: 181, max: Infinity },
    ];

    const total = cycles.length;
    return ranges.map((r) => {
      const count = cycles.filter((c) => c >= r.min && c <= r.max).length;
      return {
        range: r.label,
        count,
        percentage: total > 0 ? count / total : 0,
      };
    });
  }

  calculateOverdueSummary(filter: PaymentFilter = {}): OverdueSummary {
    const { paymentSchedules, saleRecords } = this.getFilteredRecords(filter);
    const now = dayjs();
    const saleRecordMap = new Map(saleRecords.map((r) => [r.id, r]));

    const overdueList = paymentSchedules.filter(
      (p) => p.status !== 'PAID' && now.isAfter(dayjs(p.dueDate))
    );

    const details: OverdueDetail[] = overdueList.map((ps) => {
      const saleRecord = saleRecordMap.get(ps.saleRecordId);
      const customer = saleRecord ? this.getCustomerById(saleRecord.customerId) : undefined;
      const house = saleRecord ? this.getHouseById(saleRecord.houseId) : undefined;

      const allSchedules = this.getPaymentSchedulesBySaleId(ps.saleRecordId);
      const paidAmount = sumBy(
        allSchedules.filter((s) => s.status === PaymentStatus.PAID),
        'amount'
      );

      const totalPrice = saleRecord?.totalPrice || 0;

      return {
        id: ps.id,
        saleRecordId: ps.saleRecordId,
        customerName: customer?.name || '未知客户',
        customerPhone: customer?.phone || '',
        houseNumber: house?.roomNumber || '',
        stage: ps.stage,
        stageLabel: STAGE_LABELS[ps.stage],
        amount: ps.amount,
        dueDate: ps.dueDate,
        overdueDays: now.diff(dayjs(ps.dueDate), 'day'),
        totalPrice,
        paidAmount,
        remainingAmount: totalPrice - paidAmount,
        salesperson: saleRecord?.salesperson || '',
      };
    });

    const totalCount = details.length;
    const totalAmount = sumBy(details, 'amount');
    const avgOverdueDays = totalCount > 0
      ? details.reduce((sum, d) => sum + d.overdueDays, 0) / totalCount
      : 0;

    const byStage: Record<string, { count: number; amount: number }> = {};
    for (const d of details) {
      const key = d.stageLabel;
      if (!byStage[key]) {
        byStage[key] = { count: 0, amount: 0 };
      }
      byStage[key].count++;
      byStage[key].amount += d.amount;
    }

    const overdueRanges = [
      { label: '1-7天', min: 1, max: 7 },
      { label: '8-15天', min: 8, max: 15 },
      { label: '16-30天', min: 16, max: 30 },
      { label: '31-60天', min: 31, max: 60 },
      { label: '60天以上', min: 61, max: Infinity },
    ];
    const byOverdueRange = overdueRanges.map((r) => {
      const matched = details.filter((d) => d.overdueDays >= r.min && d.overdueDays <= r.max);
      return {
        range: r.label,
        count: matched.length,
        amount: sumBy(matched, 'amount'),
      };
    });

    return {
      totalCount,
      totalAmount,
      avgOverdueDays,
      byStage,
      byOverdueRange,
      details: details.sort((a, b) => b.overdueDays - a.overdueDays),
    };
  }
}

export function createPaymentTrackingCalculator(data: DataSource): PaymentTrackingCalculator {
  return new PaymentTrackingCalculator(data);
}
