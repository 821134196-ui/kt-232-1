import { create } from 'zustand';
import type {
  DataSource,
  Project,
  Building,
  UnitType,
  House,
  Customer,
  Channel,
  SaleRecord,
  PaymentSchedule,
  Competitor,
  Alert,
  AlertRule,
} from '@/types';
import { AlertType, AlertLevel } from '@/types';
import type { ProjectFilter } from '@/modules/project-model';
import { createProjectModel, ProjectModel } from '@/modules/project-model';

interface DashboardState {
  data: DataSource;
  projectModel: ProjectModel | null;
  selectedProjectId: string | null;
  filters: ProjectFilter;
  loading: boolean;
  alerts: Alert[];
  alertRules: AlertRule[];

  loadData: () => Promise<void>;
  setSelectedProjectId: (id: string | null) => void;
  setFilters: (filters: Partial<ProjectFilter>) => void;
  resetFilters: () => void;
  getProjectById: (id: string) => Project | undefined;
  getBuildingById: (id: string) => Building | undefined;
  getUnitTypeById: (id: string) => UnitType | undefined;
  getHouseById: (id: string) => House | undefined;
  getCustomerById: (id: string) => Customer | undefined;
  getChannelById: (id: string) => Channel | undefined;
  getSaleRecordById: (id: string) => SaleRecord | undefined;
  getPaymentSchedulesBySaleId: (saleId: string) => PaymentSchedule[];
  acknowledgeAlert: (alertId: string) => void;
  setAlertRules: (rules: AlertRule[]) => void;
}

const DEFAULT_ALERT_RULES: AlertRule[] = [
  {
    id: 'rule_sales_lag',
    type: AlertType.SALES_LAG,
    name: '去化率低于目标',
    threshold: 0.6,
    level: AlertLevel.WARNING,
    enabled: true,
  },
  {
    id: 'rule_payment_overdue',
    type: AlertType.PAYMENT_OVERDUE,
    name: '回款逾期超过7天',
    threshold: 7,
    level: AlertLevel.DANGER,
    enabled: true,
  },
  {
    id: 'rule_inventory_backlog',
    type: AlertType.INVENTORY_BACKLOG,
    name: '户型去化率低于30%',
    threshold: 0.3,
    level: AlertLevel.WARNING,
    enabled: true,
  },
];

export const useDashboardStore = create<DashboardState>((set, get) => ({
  data: {
    projects: [],
    buildings: [],
    unitTypes: [],
    houses: [],
    customers: [],
    channels: [],
    saleRecords: [],
    paymentSchedules: [],
    competitors: [],
  },
  projectModel: null,
  selectedProjectId: null,
  filters: {},
  loading: false,
  alerts: [],
  alertRules: DEFAULT_ALERT_RULES,

  loadData: async () => {
    set({ loading: true });
    try {
      const [projects, buildings, unitTypes, houses, customers, channels, saleRecords, paymentSchedules, competitors] =
        await Promise.all([
          fetch('/mock/projects.json').then((r) => r.json()),
          fetch('/mock/buildings.json').then((r) => r.json()),
          fetch('/mock/unitTypes.json').then((r) => r.json()),
          fetch('/mock/houses.json').then((r) => r.json()),
          fetch('/mock/customers.json').then((r) => r.json()),
          fetch('/mock/channels.json').then((r) => r.json()),
          fetch('/mock/saleRecords.json').then((r) => r.json()),
          fetch('/mock/paymentSchedules.json').then((r) => r.json()),
          fetch('/mock/competitors.json').then((r) => r.json()),
        ]);

      const data: DataSource = {
        projects,
        buildings,
        unitTypes,
        houses,
        customers,
        channels,
        saleRecords,
        paymentSchedules,
        competitors,
      };

      const projectModel = createProjectModel(data);
      const firstProjectId = projects.length > 0 ? projects[0].id : null;

      set({
        data,
        projectModel,
        selectedProjectId: firstProjectId,
        filters: { projectId: firstProjectId || undefined },
        loading: false,
      });
    } catch (error) {
      console.error('加载数据失败:', error);
      set({ loading: false });
    }
  },

  setSelectedProjectId: (id) => {
    set({ selectedProjectId: id, filters: { projectId: id || undefined } });
  },

  setFilters: (newFilters) => {
    set((state) => ({
      filters: { ...state.filters, ...newFilters },
    }));
  },

  resetFilters: () => {
    set((state) => ({
      filters: { projectId: state.selectedProjectId || undefined },
    }));
  },

  getProjectById: (id) => get().data.projects.find((p) => p.id === id),
  getBuildingById: (id) => get().data.buildings.find((b) => b.id === id),
  getUnitTypeById: (id) => get().data.unitTypes.find((u) => u.id === id),
  getHouseById: (id) => get().data.houses.find((h) => h.id === id),
  getCustomerById: (id) => get().data.customers.find((c) => c.id === id),
  getChannelById: (id) => get().data.channels.find((c) => c.id === id),
  getSaleRecordById: (id) => get().data.saleRecords.find((s) => s.id === id),
  getPaymentSchedulesBySaleId: (saleId) =>
    get().data.paymentSchedules.filter((p) => p.saleRecordId === saleId),

  acknowledgeAlert: (alertId) => {
    set((state) => ({
      alerts: state.alerts.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a)),
    }));
  },

  setAlertRules: (rules) => set({ alertRules: rules }),
}));
