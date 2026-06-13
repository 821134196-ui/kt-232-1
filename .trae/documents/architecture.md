## 1. 架构设计

```mermaid
graph TB
    subgraph "前端应用层"
        A["React 页面组件"]
        B["状态管理 (Zustand)"]
        C["UI 组件库 (AntD + ECharts)"]
    end

    subgraph "业务逻辑层"
        D["项目/户型模型模块"]
        E["去化计算模块"]
        F["回款追踪模块"]
        G["渠道漏斗模块"]
        H["预警规则模块"]
        I["报表导出模块"]
    end

    subgraph "数据接入层"
        J["CSV 解析器"]
        K["CRM Stub 数据源"]
        L["数据适配器"]
    end

    subgraph "数据层"
        M["Mock 数据 / 本地存储"]
    end

    A --> B
    B --> D
    B --> E
    B --> F
    B --> G
    B --> H
    B --> I
    D --> L
    E --> L
    F --> L
    G --> L
    H --> L
    I --> L
    L --> J
    L --> K
    J --> M
    K --> M
```

## 2. 技术选型说明

- **前端框架**：React@18 + TypeScript
- **构建工具**：Vite@5
- **样式方案**：TailwindCSS@3 + CSS Variables
- **UI 组件库**：Ant Design@5
- **图表库**：ECharts@5
- **状态管理**：Zustand
- **路由**：React Router@6
- **数据处理**：PapaParse (CSV 解析) + Day.js (日期处理)
- **文件导出**：xlsx (Excel 导出) + file-saver
- **后端**：无后端，纯前端 + Mock 数据 / CSV 导入
- **数据持久化**：LocalStorage

## 3. 路由定义

| 路由 | 页面 | 说明 |
|------|------|------|
| / | 重定向到总览 | 默认入口 |
| /overview | 项目总览页 | 库存、楼栋、户型总览 |
| /sales | 去化分析页 | 去化率、速度、对比分析 |
| /payment | 回款追踪页 | 节点、应收实收、周期 |
| /customer | 客户洞察页 | 渠道、漏斗、画像 |
| /price | 价格分析页 | 均价、折扣、走势 |
| /alert | 预警中心页 | 各类预警清单 |
| /report | 报表中心页 | 周报、竞品、导出 |

## 4. 模块划分与职责

### 4.1 项目户型模型模块 (project-model)
- **职责**：楼盘/楼栋/户型三级数据模型定义、数据校验、层级关系维护
- **核心数据结构**：Project → Building → Unit → House
- **核心方法**：getInventoryStats(), getBuildingList(), getUnitTypes()

### 4.2 去化计算模块 (sales-calc)
- **职责**：去化率计算、去化速度统计、户型/楼层维度分析
- **核心指标公式**：
  - 去化率 = 已售套数 / 总可售套数 × 100%
  - 周去化速度 = 本周新增认购套数
  - 月去化速度 = 本月新增签约套数
  - 去化周期(月) = 当前库存 / 近3个月月均去化
- **核心方法**：calcSellThroughRate(), calcSalesVelocity(), calcFloorPreference()

### 4.3 回款追踪模块 (payment-tracker)
- **职责**：回款节点管理、应收实收计算、回款周期分析、逾期识别
- **核心节点**：认购 → 签约 → 首付 → 按揭放款 → 全款到账
- **核心指标公式**：
  - 回款率 = 累计实收金额 / 累计签约金额 × 100%
  - 平均回款周期 = Σ(单笔回款日期 - 认购日期) / 成交笔数
  - 逾期金额 = 应收日期已过但未实收的金额
- **核心方法**：calcPaymentFunnel(), calcReceivables(), calcOverdueList()

### 4.4 渠道漏斗模块 (channel-funnel)
- **职责**：客户来源渠道统计、转化漏斗计算、客户画像分析
- **漏斗层级**：来访 → 意向 → 认购 → 签约
- **核心指标**：
  - 渠道到访量、渠道成交率
  - 各阶段转化率、整体转化率
  - 客户预算分布、面积偏好、户型偏好
- **核心方法**：calcChannelStats(), calcConversionFunnel(), calcCustomerProfile()

### 4.5 价格分析模块 (price-analysis)
- **职责**：成交均价计算、折扣分析、价格走势
- **核心指标**：
  - 成交均价 = 总成交金额 / 总成交面积
  - 平均折扣率 = 实际成交价 / 表总价 × 100%
  - 价格走势 = 按周/月聚合的均价变化曲线
- **核心方法**：calcAvgPrice(), calcDiscountRate(), calcPriceTrend()

### 4.6 预警规则模块 (alert-rules)
- **职责**：预警规则配置、预警触发检测、预警等级评定
- **预警类型**：
  - 去化滞后预警：实际去化率 < 目标去化率 × 阈值系数
  - 回款逾期预警：应收日期已过且未回款
  - 库存积压预警：某户型去化率 < 整体去化率 × 50%
- **预警等级**：一般(蓝) / 警告(橙) / 严重(红)
- **核心方法**：checkSalesLagAlert(), checkOverdueAlert(), checkInventoryAlert()

### 4.7 报表导出模块 (report-export)
- **职责**：营销周报生成、竞品对比分析、数据导出
- **报表类型**：
  - 营销周报：周度核心指标汇总 + 趋势 + 预警
  - 竞品对比：周边竞品去化率/价格占位矩阵
  - 数据导出：支持 CSV / Excel，按维度筛选
- **核心方法**：generateWeeklyReport(), generateCompetitorMatrix(), exportData()

## 5. 数据模型

### 5.1 数据模型 ER 图

```mermaid
erDiagram
    PROJECT ||--o{ BUILDING : contains
    BUILDING ||--o{ UNIT_TYPE : has
    BUILDING ||--o{ HOUSE : contains
    UNIT_TYPE ||--o{ HOUSE : "belongs to"
    HOUSE ||--o| SALE_RECORD : "sold as"
    SALE_RECORD ||--o{ PAYMENT_SCHEDULE : has
    SALE_RECORD }o--|| CUSTOMER : "by"
    CUSTOMER }o--|| CHANNEL : "from"
    
    PROJECT {
        string id PK
        string name
        string address
        number totalHouses
        date openDate
    }
    
    BUILDING {
        string id PK
        string projectId FK
        string name
        number floors
        number totalUnits
    }
    
    UNIT_TYPE {
        string id PK
        string buildingId FK
        string name
        number bedrooms
        number bathrooms
        number area
        number listPrice
    }
    
    HOUSE {
        string id PK
        string buildingId FK
        string unitTypeId FK
        string roomNumber
        number floor
        string status
        number actualPrice
    }
    
    SALE_RECORD {
        string id PK
        string houseId FK
        string customerId FK
        date subscribeDate
        date signDate
        number totalPrice
        number discountRate
        string status
    }
    
    PAYMENT_SCHEDULE {
        string id PK
        string saleRecordId FK
        string stage
        number amount
        date dueDate
        date actualDate
        string status
    }
    
    CUSTOMER {
        string id PK
        string name
        string phone
        string channelId FK
        number budgetMin
        number budgetMax
        number preferredArea
    }
    
    CHANNEL {
        string id PK
        string name
        string type
    }
```

### 5.2 核心数据状态枚举

**房屋状态 (HouseStatus)**：
- `AVAILABLE` - 待售
- `LOCKED` - 锁定/诚意金
- `SUBSCRIBED` - 已认购
- `SIGNED` - 已签约
- `SOLD` - 已售（全款到账）

**销售状态 (SaleStatus)**：
- `SUBSCRIBED` - 认购
- `SIGNED` - 签约
- `PARTIAL_PAID` - 部分回款
- `FULLY_PAID` - 全额回款

**回款阶段 (PaymentStage)**：
- `EARNEST` - 定金
- `DOWN_PAYMENT` - 首付
- `INSTALLMENT_1` - 分期1
- `INSTALLMENT_2` - 分期2
- `MORTGAGE` - 按揭放款
- `FINAL` - 尾款

### 5.3 Mock 数据结构

- `/mock/projects.json` - 项目列表
- `/mock/buildings.json` - 楼栋数据
- `/mock/unitTypes.json` - 户型数据
- `/mock/houses.json` - 房屋清单
- `/mock/saleRecords.json` - 销售记录
- `/mock/paymentSchedules.json` - 回款计划
- `/mock/customers.json` - 客户数据
- `/mock/channels.json` - 渠道数据
- `/mock/competitors.json` - 竞品数据

## 6. 目录结构

```
src/
├── assets/              # 静态资源
│   ├── images/
│   ├── icons/
│   └── fonts/
├── components/          # 通用 UI 组件
│   ├── layout/         # 布局组件（Sidebar、Header、MainLayout）
│   ├── charts/         # 图表组件（LineChart、BarChart、PieChart、FunnelChart）
│   ├── cards/          # 卡片组件（KpiCard、AlertCard、StatCard）
│   └── common/         # 通用组件（DateRangePicker、DataTable、StatusTag）
├── pages/              # 页面组件
│   ├── Overview/       # 项目总览页
│   ├── Sales/          # 去化分析页
│   ├── Payment/        # 回款追踪页
│   ├── Customer/       # 客户洞察页
│   ├── Price/          # 价格分析页
│   ├── Alert/          # 预警中心页
│   └── Report/         # 报表中心页
├── store/              # 状态管理 (Zustand)
│   ├── useProjectStore.ts
│   ├── useSalesStore.ts
│   ├── usePaymentStore.ts
│   ├── useCustomerStore.ts
│   ├── usePriceStore.ts
│   ├── useAlertStore.ts
│   └── useReportStore.ts
├── modules/            # 业务模块（核心计算逻辑）
│   ├── project-model/  # 项目户型模型模块
│   │   ├── types.ts
│   │   ├── model.ts
│   │   └── index.ts
│   ├── sales-calc/     # 去化计算模块
│   │   ├── types.ts
│   │   ├── calculator.ts
│   │   └── index.ts
│   ├── payment-tracker/ # 回款追踪模块
│   │   ├── types.ts
│   │   ├── tracker.ts
│   │   └── index.ts
│   ├── channel-funnel/  # 渠道漏斗模块
│   │   ├── types.ts
│   │   ├── funnel.ts
│   │   └── index.ts
│   ├── price-analysis/  # 价格分析模块
│   │   ├── types.ts
│   │   ├── analyzer.ts
│   │   └── index.ts
│   ├── alert-rules/     # 预警规则模块
│   │   ├── types.ts
│   │   ├── rules.ts
│   │   └── index.ts
│   └── report-export/   # 报表导出模块
│       ├── types.ts
│       ├── reportGenerator.ts
│       ├── exporter.ts
│       └── index.ts
├── services/           # 数据服务层
│   ├── dataAdapter.ts  # 数据适配器（统一接口）
│   ├── csvService.ts   # CSV 解析服务
│   ├── crmStubService.ts # CRM 桩数据服务
│   └── mockService.ts  # Mock 数据服务
├── hooks/              # 自定义 Hooks
│   ├── useChartData.ts
│   ├── useDateRange.ts
│   └── useExport.ts
├── utils/              # 工具函数
│   ├── format.ts       # 格式化（金额、百分比、日期）
│   ├── date.ts         # 日期处理
│   ├── calculation.ts  # 通用计算
│   └── validation.ts   # 数据校验
├── styles/             # 全局样式
│   ├── index.css
│   ├── variables.css   # CSS 变量（颜色、字体、间距）
│   └── theme.css       # 主题样式
├── mock/               # Mock 数据
│   ├── projects.json
│   ├── buildings.json
│   └── ...
├── types/              # 全局类型定义
│   └── index.ts
├── App.tsx
├── main.tsx
└── vite-env.d.ts
```

## 7. 核心指标计算结构

### 7.1 去化指标计算树

```
去化分析指标
├── 库存指标
│   ├── 总套数 = SUM(各楼栋可售套数)
│   ├── 已售套数 = COUNT(status IN [SIGNED, SOLD])
│   ├── 待售套数 = COUNT(status = AVAILABLE)
│   └── 锁定套数 = COUNT(status IN [LOCKED, SUBSCRIBED])
├── 去化率
│   ├── 整体去化率 = 已售套数 / 总可售套数
│   ├── 楼栋去化率 = 各楼栋已售 / 各楼栋总套数
│   └── 户型去化率 = 各户型已售 / 各户型总套数
├── 去化速度
│   ├── 周去化套数 = COUNT(认购日期在本周内)
│   ├── 月去化套数 = COUNT(签约日期在本月内)
│   ├── 周均去化(近4周) = 近4周去化套数 / 4
│   └── 月均去化(近3月) = 近3月去化套数 / 3
├── 去化周期
│   ├── 剩余去化周期 = 当前库存 / 月均去化速度
│   └── 已售去化周期 = 开盘至今月数 / 整体去化率
├── 户型对比
│   ├── 各户型去化率排名
│   ├── 各户型去化速度对比
│   └── 各户型销售额占比
└── 楼层偏好
    ├── 各楼层去化率
    ├── 高/中/低区去化对比
    └── 黄金楼层识别
```

### 7.2 回款指标计算树

```
回款追踪指标
├── 节点漏斗
│   ├── 认购金额 = SUM(认购状态的总房价)
│   ├── 签约金额 = SUM(签约状态的总房价)
│   ├── 首付金额 = SUM(已到账首付)
│   ├── 按揭金额 = SUM(已到账按揭)
│   └── 全款金额 = SUM(已全额到账)
├── 应收实收
│   ├── 累计应收 = SUM(到期的回款计划金额)
│   ├── 累计实收 = SUM(已到账的回款金额)
│   ├── 当月应收 = SUM(本月到期的回款金额)
│   └── 当月实收 = SUM(本月到账的回款金额)
├── 回款率
│   ├── 整体回款率 = 累计实收 / 签约总额
│   ├── 到期回款率 = 累计实收 / 累计应收
│   └── 当月回款率 = 当月实收 / 当月应收
├── 回款周期
│   ├── 平均回款周期 = AVG(到账日期 - 认购日期)
│   ├── 认购→签约周期 = AVG(签约日期 - 认购日期)
│   ├── 签约→首付周期 = AVG(首付到账日 - 签约日)
│   └── 首付→全款周期 = AVG(全款到账日 - 首付到账日)
└── 逾期分析
    ├── 逾期笔数 = COUNT(到期日 < 今日 AND 未到账)
    ├── 逾期金额 = SUM(逾期的回款计划金额)
    ├── 逾期天数分布 = GROUP BY 逾期天数组距
    └── 逾期率 = 逾期金额 / 累计应收
```

## 8. 数据流设计

### 8.1 单向数据流

```
用户操作 → 页面组件 → Store Action → 业务模块计算 → 更新 Store → 页面重渲染
     ↑                                                          │
     └────────────────── 数据订阅 (Selector) ───────────────────┘
```

### 8.2 数据初始化流程

1. 应用启动 → 加载 Mock 数据 / 读取 LocalStorage 缓存
2. 数据适配器统一格式化数据
3. 各业务模块基于原始数据计算衍生指标
4. Store 存储计算结果，供页面组件订阅使用

### 8.3 CSV 导入流程

1. 用户上传 CSV 文件
2. PapaParse 解析为 JSON
3. 数据校验（字段完整性、格式正确性）
4. 数据合并 / 覆盖到对应数据集
5. 触发各模块重新计算指标
6. 更新 Store，页面自动刷新
