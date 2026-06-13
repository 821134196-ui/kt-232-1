export enum HouseStatus {
  AVAILABLE = 'AVAILABLE',
  LOCKED = 'LOCKED',
  SUBSCRIBED = 'SUBSCRIBED',
  SIGNED = 'SIGNED',
  SOLD = 'SOLD',
}

export enum SaleStatus {
  SUBSCRIBED = 'SUBSCRIBED',
  SIGNED = 'SIGNED',
  PARTIAL_PAID = 'PARTIAL_PAID',
  FULLY_PAID = 'FULLY_PAID',
}

export enum PaymentStage {
  EARNEST = 'EARNEST',
  DOWN_PAYMENT = 'DOWN_PAYMENT',
  INSTALLMENT_1 = 'INSTALLMENT_1',
  INSTALLMENT_2 = 'INSTALLMENT_2',
  MORTGAGE = 'MORTGAGE',
  FINAL = 'FINAL',
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  OVERDUE = 'OVERDUE',
}

export enum AlertLevel {
  INFO = 'INFO',
  WARNING = 'WARNING',
  DANGER = 'DANGER',
}

export enum AlertType {
  SALES_LAG = 'SALES_LAG',
  PAYMENT_OVERDUE = 'PAYMENT_OVERDUE',
  INVENTORY_BACKLOG = 'INVENTORY_BACKLOG',
}

export enum ChannelType {
  ONLINE = 'ONLINE',
  OFFLINE = 'OFFLINE',
  AGENT = 'AGENT',
  REFERRAL = 'REFERRAL',
  OTHER = 'OTHER',
}

export interface Project {
  id: string;
  name: string;
  address: string;
  totalHouses: number;
  openDate: string;
  targetSellThroughRate: number;
  monthlyTarget: number;
}

export interface Building {
  id: string;
  projectId: string;
  name: string;
  floors: number;
  totalUnits: number;
  unitsPerFloor: number;
}

export interface UnitType {
  id: string;
  projectId: string;
  buildingId?: string;
  name: string;
  bedrooms: number;
  bathrooms: number;
  area: number;
  listPrice: number;
  totalUnits: number;
}

export interface House {
  id: string;
  buildingId: string;
  unitTypeId: string;
  roomNumber: string;
  floor: number;
  status: HouseStatus;
  listPrice: number;
  actualPrice?: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  channelId: string;
  budgetMin: number;
  budgetMax: number;
  preferredArea: number;
  visitDate: string;
  intentionLevel: number;
}

export interface Channel {
  id: string;
  name: string;
  type: ChannelType;
  cost: number;
}

export interface SaleRecord {
  id: string;
  houseId: string;
  customerId: string;
  subscribeDate: string;
  signDate?: string;
  totalPrice: number;
  discountRate: number;
  status: SaleStatus;
  salesperson: string;
}

export interface PaymentSchedule {
  id: string;
  saleRecordId: string;
  stage: PaymentStage;
  amount: number;
  dueDate: string;
  actualDate?: string;
  status: PaymentStatus;
}

export interface Competitor {
  id: string;
  name: string;
  distance: number;
  totalHouses: number;
  soldHouses: number;
  avgPrice: number;
  openDate: string;
}

export interface DateRange {
  start: string;
  end: string;
}

export interface InventoryStats {
  total: number;
  available: number;
  locked: number;
  subscribed: number;
  signed: number;
  sold: number;
  sellThroughRate: number;
}

export interface SellThroughRateResult {
  overall: number;
  byBuilding: Record<string, number>;
  byUnitType: Record<string, number>;
  byFloor: Record<number, number>;
}

export interface SalesVelocityResult {
  weekly: Array<{ date: string; count: number }>;
  monthly: Array<{ date: string; count: number }>;
  weeklyAvg4w: number;
  monthlyAvg3m: number;
  remainingPeriod: number;
}

export interface FloorPreferenceResult {
  byFloor: Array<{ floor: number; count: number; rate: number }>;
  byZone: {
    low: number;
    mid: number;
    high: number;
  };
  goldenFloors: number[];
}

export interface PaymentFunnelResult {
  subscribeAmount: number;
  subscribeCount: number;
  signAmount: number;
  signCount: number;
  downPaymentAmount: number;
  mortgageAmount: number;
  fullyPaidAmount: number;
  fullyPaidCount: number;
}

export interface ReceivablesResult {
  totalReceivable: number;
  totalReceived: number;
  monthlyReceivables: Array<{ month: string; receivable: number; received: number }>;
  overallPaymentRate: number;
  duePaymentRate: number;
}

export interface PaymentCycleResult {
  avgCycle: number;
  medianCycle: number;
  subscribeToSign: number;
  signToDownPayment: number;
  downPaymentToFull: number;
  distribution: Array<{ range: string; count: number }>;
}

export interface OverdueItem {
  id: string;
  customerName: string;
  houseNumber: string;
  amount: number;
  dueDate: string;
  overdueDays: number;
  stage: PaymentStage;
}

export interface ChannelStats {
  channelId: string;
  channelName: string;
  visitorCount: number;
  subscriberCount: number;
  signCount: number;
  conversionRate: number;
  costPerSign: number;
}

export interface FunnelStage {
  name: string;
  count: number;
  rate: number;
}

export interface ConversionFunnelResult {
  stages: FunnelStage[];
  overallRate: number;
}

export interface CustomerProfileResult {
  budgetDistribution: Array<{ range: string; count: number }>;
  areaDistribution: Array<{ range: string; count: number }>;
  budgetAreaScatter: Array<{ budget: number; area: number; count: number }>;
  avgBudget: number;
  avgArea: number;
}

export interface PriceAnalysisResult {
  avgPrice: number;
  avgDiscountRate: number;
  priceTrend: Array<{ date: string; avgPrice: number; discountRate: number }>;
  priceByUnitType: Record<string, number>;
  priceSellThroughRelation: Array<{ priceRange: string; avgPrice: number; sellThroughRate: number; velocity: number }>;
}

export interface AlertRule {
  id: string;
  type: AlertType;
  name: string;
  threshold: number;
  level: AlertLevel;
  enabled: boolean;
}

export interface Alert {
  id: string;
  type: AlertType;
  level: AlertLevel;
  title: string;
  message: string;
  currentValue: number;
  threshold: number;
  relatedId?: string;
  relatedName?: string;
  createdAt: string;
  acknowledged: boolean;
}

export interface WeeklyReport {
  period: DateRange;
  generatedAt: string;
  kpis: {
    totalHouses: number;
    soldHouses: number;
    sellThroughRate: number;
    weeklySales: number;
    monthlySales: number;
    paymentRate: number;
    overdueAmount: number;
  };
  trends: {
    salesTrend: Array<{ date: string; count: number }>;
    paymentTrend: Array<{ date: string; received: number }>;
  };
  alerts: Alert[];
  topPerformers: Array<{ unitTypeName: string; sellThroughRate: number }>;
  slowMovers: Array<{ unitTypeName: string; sellThroughRate: number }>;
}

export interface CompetitorMatrixItem {
  name: string;
  avgPrice: number;
  sellThroughRate: number;
  pricePosition: 'low' | 'mid' | 'high';
  salesPosition: 'slow' | 'mid' | 'fast';
}

export interface DataSource {
  projects: Project[];
  buildings: Building[];
  unitTypes: UnitType[];
  houses: House[];
  customers: Customer[];
  channels: Channel[];
  saleRecords: SaleRecord[];
  paymentSchedules: PaymentSchedule[];
  competitors: Competitor[];
}
