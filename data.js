// ==============================
// 业务节点前端系统 - 模拟数据源
// 说明：
// 1. 这里的数据用于纯前端演示，不依赖后端接口。
// 2. 后续接入真实接口时，可以保留字段结构，只替换数据来源。
// ==============================

// 角色中文名称映射：用于页面显示更友好的中文角色名
const ROLE_LABELS = {
  data_user: "数据使用方",
  data_provider: "数据提供方",
  platform_operator: "平台运营方"
};

// 演示账号：用于登录页快速体验不同角色
const USERS = [
  {
    username: "zhangsan",
    password: "123456",
    displayName: "张三",
    role: "data_user",
    org: "星河科技"
  },
  {
    username: "lisi",
    password: "123456",
    displayName: "李四",
    role: "data_provider",
    org: "华东数据中心"
  },
  {
    username: "admin",
    password: "admin123",
    displayName: "平台管理员",
    role: "platform_operator",
    org: "业务节点运营中心"
  }
];

// 数据产品清单：对应“数据产品目录”和“数据产品详情”页面
const PRODUCTS = [
  {
    id: "PRD-001",
    name: "企业工商登记基础数据",
    provider: "华东数据中心",
    category: "政务数据",
    deliveryMethod: "API 实时调用",
    price: "0.08 元 / 次",
    status: "上线",
    description: "提供企业注册信息、状态信息与基础变更记录，用于企业准入和经营分析。",
    usageLimit: "仅可用于企业服务相关业务，不可用于个人画像。",
    imageUrl:
      "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1200&q=80"
  },
  {
    id: "PRD-002",
    name: "城市交通热力指数",
    provider: "城市交通研究院",
    category: "交通数据",
    deliveryMethod: "分钟级文件推送",
    price: "按月 3000 元",
    status: "上线",
    description: "覆盖主干道路段拥堵、车流量和高峰趋势，支持交通规划与网点选址分析。",
    usageLimit: "禁止用于单车追踪和个人行为识别。",
    imageUrl:
      "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1200&q=80"
  },
  {
    id: "PRD-003",
    name: "医疗机构执业信息库",
    provider: "省级卫健平台",
    category: "医疗数据",
    deliveryMethod: "API + 每日全量快照",
    price: "按月 5000 元",
    status: "维护",
    description: "覆盖医疗机构资质、科室范围和执业许可信息，适合医疗合作场景校验。",
    usageLimit: "仅机构主体可申请，不向个人开发者开放。",
    imageUrl:
      "https://images.unsplash.com/photo-1586773860418-d37222d8fce3?auto=format&fit=crop&w=1200&q=80"
  },
  {
    id: "PRD-004",
    name: "工业能耗月度分析数据",
    provider: "工业数联科技",
    category: "工业数据",
    deliveryMethod: "SFTP 文件交付",
    price: "按季度 12000 元",
    status: "上线",
    description: "聚合园区企业能耗趋势和行业对标结果，支持节能评估与产线优化。",
    usageLimit: "禁止外部公开发布原始明细数据。",
    imageUrl:
      "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=1200&q=80"
  },
  {
    id: "PRD-005",
    name: "中小企业信用画像标签",
    provider: "信用服务联合体",
    category: "金融数据",
    deliveryMethod: "API 实时调用",
    price: "0.20 元 / 次",
    status: "下线",
    description: "提供经营稳定性、履约习惯和风险标签，适用于信贷预审与供应链风控。",
    usageLimit: "仅可用于风险管理，不可用于营销骚扰场景。",
    imageUrl:
      "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=1200&q=80"
  },
  {
    id: "PRD-006",
    name: "文旅客流预测与节假日分析",
    provider: "文旅运营研究中心",
    category: "文旅数据",
    deliveryMethod: "API + 消息推送",
    price: "按月 2600 元",
    status: "上线",
    description: "结合历史客流与天气节假日模型，输出景区客流预测和承载压力指标。",
    usageLimit: "不得用于个人身份识别和定位追踪。",
    imageUrl:
      "https://images.unsplash.com/photo-1530521954074-e64f6810b32d?auto=format&fit=crop&w=1200&q=80"
  }
];

// 初始申请数据：用于“申请列表”和“双阶段审批”页面演示
const INITIAL_APPLICATIONS = [
  {
    id: "APP-20260410-001",
    productId: "PRD-001",
    purpose: "用于企业客户准入校验",
    duration: "12 个月",
    scope: "风控系统",
    note: "仅内部服务调用",
    submittedBy: "zhangsan",
    submittedAt: "2026-04-10 09:20",

    providerStatus: "已通过",
    providerComment: "用途清晰，允许按月限额调用。",
    providerReviewer: "李四",
    providerReviewedAt: "2026-04-10 13:05",

    adminStatus: "已通过",
    adminComment: "合规边界明确，批准开通。",
    adminReviewer: "平台管理员",
    adminReviewedAt: "2026-04-10 15:12",

    status: "审核通过",
    reviewComment: "管理员审批通过。"
  },
  {
    id: "APP-20260412-001",
    productId: "PRD-001",
    purpose: "用于新客户名单核验",
    duration: "6 个月",
    scope: "客户准入系统",
    note: "按日批量处理",
    submittedBy: "zhangsan",
    submittedAt: "2026-04-12 14:36",

    providerStatus: "待审批",
    providerComment: "",
    providerReviewer: "",
    providerReviewedAt: "",

    adminStatus: "未到此环节",
    adminComment: "",
    adminReviewer: "",
    adminReviewedAt: "",

    status: "待卖方审批",
    reviewComment: "申请已提交，待卖方审批。"
  },
  {
    id: "APP-20260413-002",
    productId: "PRD-004",
    purpose: "用于园区节能项目评估",
    duration: "3 个月",
    scope: "能源管理系统",
    note: "按项目批次使用",
    submittedBy: "zhangsan",
    submittedAt: "2026-04-13 18:10",

    providerStatus: "已通过",
    providerComment: "场景合理，同意进入平台审批。",
    providerReviewer: "模拟卖方审批员",
    providerReviewedAt: "2026-04-13 20:02",

    adminStatus: "待审批",
    adminComment: "",
    adminReviewer: "",
    adminReviewedAt: "",

    status: "待管理员审批",
    reviewComment: "卖方已通过，待管理员审批。"
  },
  {
    id: "APP-20260414-001",
    productId: "PRD-001",
    purpose: "用于外部渠道营销",
    duration: "12 个月",
    scope: "营销自动化平台",
    note: "希望导出客户画像标签",
    submittedBy: "zhangsan",
    submittedAt: "2026-04-14 10:15",

    providerStatus: "已驳回",
    providerComment: "用途超出授权范围，涉及营销触达，暂不支持。",
    providerReviewer: "李四",
    providerReviewedAt: "2026-04-14 11:06",

    adminStatus: "未到此环节",
    adminComment: "",
    adminReviewer: "",
    adminReviewedAt: "",

    status: "卖方驳回",
    reviewComment: "卖方驳回：用途超出授权范围。"
  }
];

// 连接器状态演示数据：对应“连接器状态（预留）”页面
const CONNECTORS = [
  {
    id: "CON-001",
    name: "政务交换连接器",
    status: "在线",
    throughput: "2200 req/min",
    errorRate: "0.08%",
    latestAlert: "无"
  },
  {
    id: "CON-002",
    name: "金融风控连接器",
    status: "在线",
    throughput: "1460 req/min",
    errorRate: "0.21%",
    latestAlert: "2026-04-14 22:18 出现瞬时抖动，已恢复"
  },
  {
    id: "CON-003",
    name: "文旅分析连接器",
    status: "离线",
    throughput: "0 req/min",
    errorRate: "N/A",
    latestAlert: "2026-04-15 08:03 维护窗口中"
  }
];

// 日志审计演示数据：对应“日志审计”页面
const AUDIT_LOGS = [
  {
    id: "LOG-001",
    user: "zhangsan",
    action: "登录系统",
    target: "业务节点前端",
    time: "2026-04-15 09:12"
  },
  {
    id: "LOG-002",
    user: "zhangsan",
    action: "提交申请",
    target: "APP-20260412-001 企业工商登记基础数据",
    time: "2026-04-15 09:30"
  },
  {
    id: "LOG-003",
    user: "lisi",
    action: "卖方审批通过",
    target: "APP-20260410-001",
    time: "2026-04-15 10:06"
  },
  {
    id: "LOG-004",
    user: "admin",
    action: "管理员审批通过",
    target: "APP-20260410-001",
    time: "2026-04-15 11:24"
  },
  {
    id: "LOG-005",
    user: "admin",
    action: "查看连接器",
    target: "CON-003 文旅分析连接器",
    time: "2026-04-15 13:15"
  }
];

// 把数据挂到全局对象上，供 app.js 在非模块模式下读取。
window.BIZ_NODE_DATA = {
  ROLE_LABELS,
  USERS,
  PRODUCTS,
  INITIAL_APPLICATIONS,
  CONNECTORS,
  AUDIT_LOGS
};
