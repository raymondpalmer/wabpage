// 从全局对象读取演示数据，保证在非模块模式下也能使用。
const globalData = window.BIZ_NODE_DATA || {};
const {
  AUDIT_LOGS = [],
  CONNECTORS = [],
  INITIAL_APPLICATIONS = [],
  PRODUCTS = [],
  ROLE_LABELS = {},
  USERS = []
} = globalData;

// 保留一份初始数据快照，后续会结合 localStorage 做可持久化读写。
const INITIAL_PRODUCTS = PRODUCTS;
const INITIAL_LOGS = AUDIT_LOGS;

// ==============================
// 本地存储键名
// 说明：把会话、产品、申请和日志都存到浏览器，刷新后不丢。
// ==============================
const SESSION_KEY = "biz-node-session";
const PRODUCTS_KEY = "biz-node-products";
const APPLICATIONS_KEY = "biz-node-applications";
const LOGS_KEY = "biz-node-logs";

// 统一缓存常用 DOM 节点，后续直接复用，避免重复查询。
const dom = {
  topbar: document.querySelector("#topbar"),
  sidebar: document.querySelector("#sidebar"),
  workspace: document.querySelector("#workspace"),
  main: document.querySelector("#main-content"),
  userName: document.querySelector("#topbar-user-name"),
  userRole: document.querySelector("#topbar-user-role"),
  logoutBtn: document.querySelector("#logout-btn")
};

// 全局状态：页面渲染主要依赖这个对象。
const state = {
  currentUser: null,
  products: [],
  applications: [],
  auditLogs: [],
  catalogFilters: {
    keyword: "",
    category: "",
    provider: "",
    status: ""
  },
  logFilters: {
    keyword: "",
    action: ""
  },
  selectedApplicationId: "",
  selectedApprovalId: "",
  notice: null
};

let noticeTimer = null;

// ==============================
// 启动入口
// ==============================
try {
  init();
} catch (error) {
  renderFatalError(error);
  // eslint-disable-next-line no-console
  console.error("应用启动失败：", error);
}

function init() {
  // 数据脚本不存在时，给出明确提示，避免出现白屏。
  if (!USERS.length || !INITIAL_PRODUCTS.length) {
    renderBootError();
    return;
  }

  loadSessionFromStorage();
  loadProductsFromStorage();
  loadApplicationsFromStorage();
  loadLogsFromStorage();
  bindEvents();
  ensureInitialRoute();
  renderCurrentRoute();
}

function renderBootError() {
  dom.main.innerHTML = `
    <section class="page" style="padding-top: 28px;">
      <header class="page-head">
        <h1 class="page-title">页面初始化失败</h1>
        <p class="page-desc">
          未加载到业务数据，请确认 <code>data.js</code>（或 <code>data.legacy.js</code>）与 <code>index.html</code> 在同一目录。
        </p>
      </header>
    </section>
  `;
}

function renderFatalError(error) {
  const message = error && error.message ? error.message : "未知错误";
  dom.main.innerHTML = `
    <section class="page" style="padding-top: 28px;">
      <header class="page-head">
        <h1 class="page-title">页面运行异常</h1>
        <p class="page-desc">
          系统运行时出现错误：${escapeHtml(message)}。请刷新后重试；如仍有问题，请继续联系我修复。
        </p>
      </header>
    </section>
  `;
}

function bindEvents() {
  // hash 变化时，根据路由重渲染页面。
  window.addEventListener("hashchange", renderCurrentRoute);

  // 左侧导航点击：根据 data-nav 切换页面。
  dom.sidebar.addEventListener("click", (event) => {
    const target = event.target.closest("[data-nav]");
    if (!target) {
      return;
    }
    go(target.dataset.nav);
  });

  // 顶部品牌点击回到控制台。
  dom.topbar.addEventListener("click", (event) => {
    const target = event.target.closest("[data-nav]");
    if (target) {
      go(target.dataset.nav);
    }
  });

  // 退出登录。
  dom.logoutBtn.addEventListener("click", () => {
    state.currentUser = null;
    saveSessionToStorage();
    state.selectedApplicationId = "";
    state.selectedApprovalId = "";
    showNotice("已退出登录。", "success");
    go("login");
  });

  // 主区域统一使用事件委托，减少重复绑定。
  dom.main.addEventListener("click", handleMainClick);
  dom.main.addEventListener("submit", handleMainSubmit);
  dom.main.addEventListener("input", handleMainFilterInput);
  dom.main.addEventListener("change", handleMainFilterInput);
}

function ensureInitialRoute() {
  // 首次进入且地址栏没有 hash 时，根据登录态给默认路由。
  if (!window.location.hash) {
    if (state.currentUser) {
      go("dashboard");
    } else {
      go("login");
    }
  }
}

function handleMainClick(event) {
  const actionNode = event.target.closest("[data-action]");
  if (!actionNode) {
    return;
  }

  const action = actionNode.dataset.action;
  const id = actionNode.dataset.id || "";

  if (action === "open-dashboard") {
    go("dashboard");
    return;
  }
  if (action === "open-catalog") {
    go("catalog");
    return;
  }
  if (action === "open-applications") {
    go("applications");
    return;
  }
  if (action === "open-product-create") {
    go("product-create");
    return;
  }
  if (action === "open-approvals") {
    go("approvals");
    return;
  }
  if (action === "open-connectors") {
    go("connectors");
    return;
  }
  if (action === "open-logs") {
    go("logs");
    return;
  }
  if (action === "view-product") {
    go(`product/${id}`);
    return;
  }
  if (action === "apply-product") {
    go(`apply/${id}`);
    return;
  }
  if (action === "back-catalog") {
    go("catalog");
    return;
  }
  if (action === "view-application") {
    state.selectedApplicationId = id;
    renderCurrentRoute();
    return;
  }
  if (action === "view-approval") {
    state.selectedApprovalId = id;
    renderCurrentRoute();
  }
}

function handleMainSubmit(event) {
  if (!(event.target instanceof HTMLFormElement)) {
    return;
  }

  if (event.target.id === "login-form") {
    event.preventDefault();
    handleLogin(event.target);
    return;
  }

  if (event.target.id === "apply-form") {
    event.preventDefault();
    handleCreateApplication(event.target);
    return;
  }

  if (event.target.id === "product-create-form") {
    event.preventDefault();
    handleCreateProduct(event.target);
    return;
  }

  if (event.target.id === "approval-form") {
    event.preventDefault();

    // submitter 是本次点击的提交按钮（通过/驳回），用于区分审批动作。
    let decision = "";
    if (event.submitter && event.submitter.value) {
      decision = String(event.submitter.value);
    }
    if (!decision) {
      const formData = new FormData(event.target);
      decision = String(formData.get("decision") || "");
    }

    handleApproval(event.target, decision);
  }
}

function handleMainFilterInput(event) {
  const target = event.target;
  if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) {
    return;
  }

  // 目录筛选：输入变化后实时刷新。
  if (target.dataset.filterGroup === "catalog") {
    state.catalogFilters[target.name] = target.value.trim();
    renderCurrentRoute();
    return;
  }

  // 日志筛选：输入变化后实时刷新。
  if (target.dataset.filterGroup === "logs") {
    state.logFilters[target.name] = target.value.trim();
    renderCurrentRoute();
  }
}

function handleLogin(form) {
  const formData = new FormData(form);
  const username = String(formData.get("username") || "").trim();
  const password = String(formData.get("password") || "");

  if (!username || !password) {
    showNotice("请输入账号和密码。", "error");
    renderCurrentRoute();
    return;
  }

  // 为兼容更广泛浏览器场景，这里用 for 循环而非 Array.find。
  let matchedUser = null;
  for (let i = 0; i < USERS.length; i += 1) {
    const user = USERS[i];
    if (user.username === username && user.password === password) {
      matchedUser = user;
      break;
    }
  }

  if (!matchedUser) {
    showNotice("账号或密码错误，请重试。", "error");
    renderCurrentRoute();
    return;
  }

  // 登录态只保留必要字段，不保存密码。
  state.currentUser = {
    username: matchedUser.username,
    displayName: matchedUser.displayName,
    role: matchedUser.role,
    org: matchedUser.org
  };
  saveSessionToStorage();

  addAuditLog("登录系统", "业务节点前端");
  showNotice(`欢迎回来，${matchedUser.displayName}。`, "success");
  go("dashboard");
}

function handleCreateApplication(form) {
  if (!state.currentUser) {
    showNotice("请先登录后再提交申请。", "error");
    go("login");
    return;
  }

  // 业务约束：仅数据使用方可以发起申请。
  if (!isDataUser()) {
    showNotice("当前角色仅可查看，不可发起使用申请。", "error");
    go("catalog");
    return;
  }

  const productId = form.dataset.productId || "";
  const product = getProductById(productId);
  if (!product) {
    showNotice("未找到对应数据产品，请返回目录重试。", "error");
    go("catalog");
    return;
  }

  if (product.status !== "上线") {
    showNotice("当前产品不在“上线”状态，暂不可申请。", "error");
    go(`product/${product.id}`);
    return;
  }

  const formData = new FormData(form);
  const purpose = String(formData.get("purpose") || "").trim();
  const duration = String(formData.get("duration") || "").trim();
  const scope = String(formData.get("scope") || "").trim();
  const note = String(formData.get("note") || "").trim();

  if (!purpose || !duration || !scope) {
    showNotice("请完整填写申请用途、使用期限和使用范围。", "error");
    renderCurrentRoute();
    return;
  }

  const application = {
    id: buildApplicationId(),
    productId: product.id,
    purpose,
    duration,
    scope,
    note,
    submittedBy: state.currentUser.username,
    submittedAt: formatDateTime(new Date()),

    // 双阶段审批字段：第一阶段卖方，第二阶段管理员。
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
  };

  state.applications.unshift(application);
  state.selectedApplicationId = application.id;
  saveApplicationsToStorage();

  addAuditLog("提交申请", `${application.id} ${product.name}`);
  showNotice("申请已提交，已进入卖方审批环节。", "success");
  go("applications");
}

function handleCreateProduct(form) {
  if (!state.currentUser) {
    showNotice("请先登录后再新增产品。", "error");
    go("login");
    return;
  }

  if (!canCreateProducts()) {
    showNotice("当前角色无权限新增数据产品。", "error");
    go("dashboard");
    return;
  }

  const formData = new FormData(form);
  const name = String(formData.get("name") || "").trim();
  const category = String(formData.get("category") || "").trim();
  const providerInput = String(formData.get("provider") || "").trim();
  const deliveryMethod = String(formData.get("deliveryMethod") || "").trim();
  const price = String(formData.get("price") || "").trim();
  const status = String(formData.get("status") || "上线").trim();
  const description = String(formData.get("description") || "").trim();
  const usageLimit = String(formData.get("usageLimit") || "").trim();
  const imageUrl = String(formData.get("imageUrl") || "").trim();

  // 数据提供方只能创建自己机构的产品，管理员可自定义提供方。
  const provider = isDataProvider() ? state.currentUser.org : providerInput;

  if (!name || !category || !provider || !deliveryMethod || !price || !description || !usageLimit) {
    showNotice("请完整填写产品信息（除封面图外均为必填）。", "error");
    renderCurrentRoute();
    return;
  }

  const product = {
    id: buildProductId(),
    name,
    provider,
    category,
    deliveryMethod,
    price,
    status: status || "上线",
    description,
    usageLimit,
    imageUrl:
      imageUrl ||
      "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1200&q=80"
  };

  state.products.unshift(product);
  saveProductsToStorage();

  addAuditLog("新增数据产品", `${product.id} ${product.name}`);
  showNotice(`数据产品已创建：${product.name}`, "success");
  go(`product/${product.id}`);
}

function handleApproval(form, decision) {
  if (!state.currentUser) {
    showNotice("请先登录后再进行审批。", "error");
    go("login");
    return;
  }

  if (!canAccessApprovals()) {
    showNotice("当前角色无审批权限。", "error");
    go("dashboard");
    return;
  }

  const applicationId = form.dataset.applicationId || "";
  const application = getApplicationById(applicationId);
  if (!application) {
    showNotice("未找到该申请，可能已被删除或不存在。", "error");
    renderCurrentRoute();
    return;
  }

  if (decision !== "approve" && decision !== "reject") {
    showNotice("审批动作无效，请点击“通过”或“驳回”。", "error");
    renderCurrentRoute();
    return;
  }

  const formData = new FormData(form);
  const comment = String(formData.get("comment") || "").trim();

  // 业务约束：驳回必须写意见，避免申请方看不到原因。
  if (decision === "reject" && !comment) {
    showNotice("驳回时必须填写审批意见。", "error");
    renderCurrentRoute();
    return;
  }

  const nowText = formatDateTime(new Date());
  const reviewerName = state.currentUser.displayName;
  const safeComment = comment || "同意。";

  if (isDataProvider()) {
    if (!canReviewAsProvider(application)) {
      showNotice("该申请当前不在你的卖方审批范围内。", "error");
      renderCurrentRoute();
      return;
    }

    application.providerReviewer = reviewerName;
    application.providerReviewedAt = nowText;
    application.providerComment = safeComment;

    if (decision === "approve") {
      application.providerStatus = "已通过";
      application.adminStatus = "待审批";
      application.status = "待管理员审批";
      application.reviewComment = `卖方已通过，待管理员审批。卖方意见：${safeComment}`;
      addAuditLog("卖方审批通过", application.id);
      showNotice("卖方审批已通过，已流转到管理员审批。", "success");
    } else {
      application.providerStatus = "已驳回";
      application.adminStatus = "未到此环节";
      application.status = "卖方驳回";
      application.reviewComment = `卖方驳回：${safeComment}`;
      addAuditLog("卖方审批驳回", application.id);
      showNotice("已完成驳回，申请流程结束。", "success");
    }
  } else if (isPlatformOperator()) {
    if (!canReviewAsAdmin(application)) {
      showNotice("该申请当前不在管理员审批阶段。", "error");
      renderCurrentRoute();
      return;
    }

    application.adminReviewer = reviewerName;
    application.adminReviewedAt = nowText;
    application.adminComment = safeComment;

    if (decision === "approve") {
      application.adminStatus = "已通过";
      application.status = "审核通过";
      application.reviewComment = `管理员审批通过。管理员意见：${safeComment}`;
      addAuditLog("管理员审批通过", application.id);
      showNotice("管理员审批通过，申请已生效。", "success");
    } else {
      application.adminStatus = "已驳回";
      application.status = "管理员驳回";
      application.reviewComment = `管理员驳回：${safeComment}`;
      addAuditLog("管理员审批驳回", application.id);
      showNotice("管理员已驳回该申请。", "success");
    }
  }

  saveApplicationsToStorage();
  state.selectedApprovalId = application.id;
  state.selectedApplicationId = application.id;
  renderCurrentRoute();
}

function parseRoute() {
  const cleanHash = window.location.hash.replace(/^#\/?/, "");
  if (!cleanHash) {
    return {
      view: state.currentUser ? "dashboard" : "login",
      id: ""
    };
  }

  const parts = cleanHash.split("/").filter(Boolean);
  return {
    view: parts[0] || "dashboard",
    id: parts[1] || ""
  };
}

function go(path) {
  window.location.hash = `/${path}`;
}

function renderCurrentRoute() {
  const route = parseRoute();

  // 登录态保护：未登录只能访问 login，已登录访问 login 会自动跳回 dashboard。
  if (!state.currentUser && route.view !== "login") {
    go("login");
    return;
  }
  if (state.currentUser && route.view === "login") {
    go("dashboard");
    return;
  }

  const isLoginPage = route.view === "login";
  toggleShellByRoute(isLoginPage);

  if (!isLoginPage && state.currentUser) {
    dom.userName.textContent = state.currentUser.displayName;
    dom.userRole.textContent = `${ROLE_LABELS[state.currentUser.role] || "未知角色"} · ${state.currentUser.org}`;
    updateNavVisibility();
    updateActiveNav(route.view);
  }

  if (route.view === "login") {
    renderLoginPage();
    return;
  }
  if (route.view === "dashboard") {
    renderDashboardPage();
    return;
  }
  if (route.view === "catalog") {
    renderCatalogPage();
    return;
  }
  if (route.view === "product") {
    renderProductDetailPage(route.id);
    return;
  }
  if (route.view === "apply") {
    renderApplyPage(route.id);
    return;
  }
  if (route.view === "applications") {
    renderApplicationsPage();
    return;
  }
  if (route.view === "product-create") {
    if (!canCreateProducts()) {
      showNotice("当前角色无权限新增数据产品。", "error");
      go("dashboard");
      return;
    }
    renderProductCreatePage();
    return;
  }
  if (route.view === "approvals") {
    if (!canAccessApprovals()) {
      showNotice("当前角色无审批权限。", "error");
      go("dashboard");
      return;
    }
    renderApprovalsPage();
    return;
  }
  if (route.view === "connectors") {
    renderConnectorsPage();
    return;
  }
  if (route.view === "logs") {
    renderLogsPage();
    return;
  }

  renderNotFoundPage();
}

function toggleShellByRoute(isLoginPage) {
  dom.topbar.classList.toggle("hidden", isLoginPage);
  dom.sidebar.classList.toggle("hidden", isLoginPage);
  dom.workspace.classList.toggle("login-mode", isLoginPage);
}

function updateNavVisibility() {
  const buttons = dom.sidebar.querySelectorAll(".nav-btn");
  const currentRole = state.currentUser ? state.currentUser.role : "";

  buttons.forEach((button) => {
    const visibleRoles = String(button.dataset.visibleRoles || "").trim();
    if (!visibleRoles) {
      button.classList.remove("hidden");
      return;
    }

    const roleList = visibleRoles
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    const canShow = roleList.indexOf(currentRole) !== -1;
    button.classList.toggle("hidden", !canShow);
  });
}

function updateActiveNav(viewName) {
  const buttons = dom.sidebar.querySelectorAll(".nav-btn");
  buttons.forEach((button) => {
    button.classList.toggle("active", button.dataset.nav === viewName);
  });
}

// ==============================
// 页面渲染函数
// ==============================
function renderLoginPage() {
  dom.main.innerHTML = `
    <section class="login-page">
      <div class="login-visual">
        <img
          src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1400&q=80"
          alt="数据平台登录背景图"
        />
      </div>
      <div class="login-panel">
        <h1 class="login-title">业务节点前端系统</h1>
        <p class="login-subtitle">
          统一承载数据产品浏览、申请流程、双阶段审批和运营管理。请使用账号密码登录系统。
        </p>
        ${renderNotice()}
        <form id="login-form" class="form-grid">
          <label class="field-label">
            用户名 / 账号
            <input class="field-input" name="username" type="text" placeholder="请输入账号" />
          </label>
          <label class="field-label">
            密码
            <input class="field-input" name="password" type="password" placeholder="请输入密码" />
          </label>
          <button type="submit" class="btn btn-primary">登录</button>
        </form>

        <div class="demo-hint">
          <p>演示账号（可直接复制使用）：</p>
          <table class="demo-table">
            <thead>
              <tr>
                <th>角色</th>
                <th>账号</th>
                <th>密码</th>
              </tr>
            </thead>
            <tbody>
              ${USERS.map(
                (user) => `
                  <tr>
                    <td>${escapeHtml(ROLE_LABELS[user.role] || user.role)}</td>
                    <td>${escapeHtml(user.username)}</td>
                    <td>${escapeHtml(user.password)}</td>
                  </tr>
                `
              ).join("")}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  `;
}

function renderDashboardPage() {
  const onlineCount = state.products.filter((product) => product.status === "上线").length;
  const visibleApplications = getVisibleApplications();
  const pendingCount = getPendingCountForCurrentUser();

  let roleHint = "你可以在目录中浏览产品并追踪申请状态。";
  if (isDataProvider()) {
    roleHint = "你可以新增数据产品，并在审批中心处理卖方审批任务。";
  }
  if (isPlatformOperator()) {
    roleHint = "你可以查看全量申请，并在审批中心完成最终管理员审批。";
  }

  dom.main.innerHTML = `
    <section class="page">
      <header class="page-head">
        <h1 class="page-title">首页 / 控制台</h1>
        <p class="page-desc">
          欢迎你，${escapeHtml(state.currentUser.displayName)}。${escapeHtml(roleHint)}
        </p>
      </header>
      ${renderNotice()}

      <img
        class="dashboard-cover"
        src="https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1400&q=80"
        alt="控制台概览配图"
      />

      <section class="stats">
        <article class="stat-item">
          <p class="stat-label">数据产品总数</p>
          <p class="stat-value">${state.products.length}</p>
        </article>
        <article class="stat-item">
          <p class="stat-label">上线产品数</p>
          <p class="stat-value">${onlineCount}</p>
        </article>
        <article class="stat-item">
          <p class="stat-label">可见申请数</p>
          <p class="stat-value">${visibleApplications.length}</p>
        </article>
        <article class="stat-item">
          <p class="stat-label">待我处理</p>
          <p class="stat-value">${pendingCount}</p>
        </article>
      </section>

      <section class="section">
        <h2 class="section-title">快捷入口</h2>
        <div class="quick-actions">
          <button class="btn btn-primary" data-action="open-catalog" type="button">去数据产品目录</button>
          <button class="btn btn-secondary" data-action="open-applications" type="button">去申请列表</button>
          ${
            canCreateProducts()
              ? '<button class="btn btn-outline" data-action="open-product-create" type="button">去新增数据产品</button>'
              : ""
          }
          ${
            canAccessApprovals()
              ? '<button class="btn btn-outline" data-action="open-approvals" type="button">去审批中心</button>'
              : ""
          }
          <button class="btn btn-outline" data-action="open-connectors" type="button">去连接器状态（预留）</button>
          <button class="btn btn-outline" data-action="open-logs" type="button">去日志审计</button>
        </div>
      </section>
    </section>
  `;
}

function renderCatalogPage() {
  const categories = uniqueValues(state.products.map((product) => product.category));
  const providers = uniqueValues(state.products.map((product) => product.provider));
  const statuses = uniqueValues(state.products.map((product) => product.status));
  const filteredProducts = getFilteredProducts();

  dom.main.innerHTML = `
    <section class="page">
      <header class="page-head page-head-row">
        <div>
          <h1 class="page-title">数据产品目录</h1>
          <p class="page-desc">浏览、检索并按分类/提供方/状态筛选数据产品。</p>
        </div>
        <div class="page-head-actions">
          ${
            canCreateProducts()
              ? '<button class="btn btn-primary" data-action="open-product-create" type="button">新增数据产品</button>'
              : ""
          }
        </div>
      </header>
      ${renderNotice()}

      <section class="section">
        <h2 class="section-title">检索与筛选</h2>
        <div class="filters">
          <input
            class="field-input"
            data-filter-group="catalog"
            name="keyword"
            placeholder="搜索产品名称或描述"
            value="${escapeHtml(state.catalogFilters.keyword)}"
          />
          <select class="field-select" data-filter-group="catalog" name="category">
            ${buildSelectOptions("全部分类", categories, state.catalogFilters.category)}
          </select>
          <select class="field-select" data-filter-group="catalog" name="provider">
            ${buildSelectOptions("全部提供方", providers, state.catalogFilters.provider)}
          </select>
          <select class="field-select" data-filter-group="catalog" name="status">
            ${buildSelectOptions("全部状态", statuses, state.catalogFilters.status)}
          </select>
        </div>

        ${
          filteredProducts.length === 0
            ? '<p class="empty">没有匹配的数据产品，请调整筛选条件后重试。</p>'
            : `<div class="product-list">${filteredProducts.map((product) => renderProductItem(product)).join("")}</div>`
        }
      </section>
    </section>
  `;
}

function renderProductItem(product) {
  const canApply = isDataUser() && product.status === "上线";
  const applyLabel = isDataUser() ? "发起申请" : "仅数据使用方可申请";

  return `
    <article class="product-item">
      <img src="${escapeHtml(product.imageUrl)}" alt="${escapeHtml(product.name)}" />
      <div>
        <h3>${escapeHtml(product.name)}</h3>
        <p>${escapeHtml(product.description)}</p>
        <p class="meta-line">
          提供方：${escapeHtml(product.provider)} ｜ 分类：${escapeHtml(product.category)} ｜ 交付方式：${escapeHtml(
            product.deliveryMethod
          )}
        </p>
        <p class="meta-line">
          价格：${escapeHtml(product.price)} ｜ 状态：${renderStatusBadge(product.status)}
        </p>
        <div class="actions">
          <button class="btn btn-outline" data-action="view-product" data-id="${escapeHtml(product.id)}" type="button">
            查看详情
          </button>
          <button
            class="btn btn-primary"
            data-action="apply-product"
            data-id="${escapeHtml(product.id)}"
            type="button"
            ${canApply ? "" : "disabled"}
          >
            ${applyLabel}
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderProductDetailPage(productId) {
  const product = getProductById(productId);

  if (!product) {
    dom.main.innerHTML = `
      <section class="page">
        <header class="page-head">
          <h1 class="page-title">数据产品详情</h1>
        </header>
        <p class="empty">未找到该产品信息，请返回目录重新选择。</p>
        <div class="actions">
          <button class="btn btn-outline" data-action="back-catalog" type="button">返回目录</button>
        </div>
      </section>
    `;
    return;
  }

  const canApply = isDataUser() && product.status === "上线";

  dom.main.innerHTML = `
    <section class="page">
      <header class="page-head">
        <h1 class="page-title">数据产品详情</h1>
        <p class="page-desc">查看产品完整信息，并决定是否发起使用申请。</p>
      </header>
      ${renderNotice()}

      <section class="section">
        <div class="detail-layout">
          <img class="detail-image" src="${escapeHtml(product.imageUrl)}" alt="${escapeHtml(product.name)}" />
          <div>
            <h2 class="section-title">${escapeHtml(product.name)}</h2>
            <dl class="detail-grid">
              <dt>产品编号</dt><dd>${escapeHtml(product.id)}</dd>
              <dt>提供方</dt><dd>${escapeHtml(product.provider)}</dd>
              <dt>分类</dt><dd>${escapeHtml(product.category)}</dd>
              <dt>交付方式</dt><dd>${escapeHtml(product.deliveryMethod)}</dd>
              <dt>价格</dt><dd>${escapeHtml(product.price)}</dd>
              <dt>状态</dt><dd>${renderStatusBadge(product.status)}</dd>
            </dl>
            <p class="section-text" style="margin-top: 12px;">${escapeHtml(product.description)}</p>
            <p class="section-text" style="margin-top: 10px;">
              使用限制：${escapeHtml(product.usageLimit)}
            </p>
            <div class="actions" style="margin-top: 14px;">
              <button class="btn btn-outline" data-action="back-catalog" type="button">返回目录</button>
              <button
                class="btn btn-primary"
                data-action="apply-product"
                data-id="${escapeHtml(product.id)}"
                type="button"
                ${canApply ? "" : "disabled"}
              >
                ${isDataUser() ? "发起申请" : "仅数据使用方可申请"}
              </button>
            </div>
          </div>
        </div>
      </section>
    </section>
  `;
}

function renderApplyPage(productId) {
  const product = getProductById(productId);

  if (!product) {
    dom.main.innerHTML = `
      <section class="page">
        <header class="page-head">
          <h1 class="page-title">使用申请</h1>
        </header>
        <p class="empty">目标产品不存在，请返回产品目录重新发起申请。</p>
        <div class="actions">
          <button class="btn btn-outline" data-action="back-catalog" type="button">返回目录</button>
        </div>
      </section>
    `;
    return;
  }

  if (!isDataUser()) {
    dom.main.innerHTML = `
      <section class="page">
        <header class="page-head">
          <h1 class="page-title">使用申请</h1>
        </header>
        ${renderNotice()}
        <p class="empty">当前角色无申请权限。请使用“数据使用方”账号提交申请。</p>
        <div class="actions">
          <button class="btn btn-outline" data-action="back-catalog" type="button">返回目录</button>
        </div>
      </section>
    `;
    return;
  }

  dom.main.innerHTML = `
    <section class="page">
      <header class="page-head">
        <h1 class="page-title">使用申请</h1>
        <p class="page-desc">请填写使用目的、期限与范围，提交后将依次进入卖方审批和管理员审批。</p>
      </header>
      ${renderNotice()}

      <section class="section">
        <form id="apply-form" data-product-id="${escapeHtml(product.id)}" class="form-grid">
          <label class="field-label">
            产品名称
            <input class="field-input" type="text" value="${escapeHtml(product.name)}" readonly />
          </label>
          <label class="field-label">
            申请用途
            <textarea class="field-textarea" name="purpose" placeholder="例如：用于企业风控准入校验"></textarea>
          </label>
          <label class="field-label">
            使用期限
            <input class="field-input" name="duration" type="text" placeholder="例如：6 个月" />
          </label>
          <label class="field-label">
            使用范围
            <input class="field-input" name="scope" type="text" placeholder="例如：内部风控系统" />
          </label>
          <label class="field-label">
            补充说明
            <textarea class="field-textarea" name="note" placeholder="可选：补充技术方案、使用边界等"></textarea>
          </label>
          <div class="actions">
            <button class="btn btn-outline" data-action="back-catalog" type="button">返回目录</button>
            <button class="btn btn-primary" type="submit" ${product.status === "上线" ? "" : "disabled"}>提交申请</button>
          </div>
        </form>
      </section>
    </section>
  `;
}

function renderApplicationsPage() {
  const visibleApplications = getVisibleApplications();

  // 如果当前选中的申请不在可见列表中，自动切换到第一条。
  let selectedExists = false;
  for (let i = 0; i < visibleApplications.length; i += 1) {
    if (visibleApplications[i].id === state.selectedApplicationId) {
      selectedExists = true;
      break;
    }
  }

  if (!selectedExists) {
    state.selectedApplicationId = visibleApplications[0] ? visibleApplications[0].id : "";
  }

  let selectedApplication = null;
  for (let i = 0; i < visibleApplications.length; i += 1) {
    if (visibleApplications[i].id === state.selectedApplicationId) {
      selectedApplication = visibleApplications[i];
      break;
    }
  }

  const title = isDataUser() ? "我的申请" : "申请列表";
  const description = isDataUser()
    ? "查看申请提交情况和双阶段审批结果。"
    : "查看你可见范围内的申请，并查看审批进度详情。";

  dom.main.innerHTML = `
    <section class="page">
      <header class="page-head page-head-row">
        <div>
          <h1 class="page-title">${title}</h1>
          <p class="page-desc">${description}</p>
        </div>
        <div class="page-head-actions">
          ${
            canAccessApprovals()
              ? '<button class="btn btn-primary" data-action="open-approvals" type="button">进入审批中心</button>'
              : ""
          }
        </div>
      </header>
      ${renderNotice()}

      <section class="section">
        <h2 class="section-title">申请列表</h2>
        ${
          visibleApplications.length === 0
            ? '<p class="empty">当前没有可查看的申请记录。</p>'
            : `<div class="data-table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>申请编号</th>
                      <th>产品名称</th>
                      <th>申请方</th>
                      <th>卖方审批</th>
                      <th>管理员审批</th>
                      <th>当前状态</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${visibleApplications
                      .map((application) => {
                        const product = getProductById(application.productId);
                        const applicant = getUserDisplayName(application.submittedBy);
                        return `
                          <tr>
                            <td>${escapeHtml(application.id)}</td>
                            <td>${escapeHtml(product ? product.name : application.productId)}</td>
                            <td>${escapeHtml(applicant)}</td>
                            <td>${renderStatusBadge(application.providerStatus)}</td>
                            <td>${renderStatusBadge(application.adminStatus)}</td>
                            <td>${renderStatusBadge(application.status)}</td>
                            <td>
                              <button
                                class="btn btn-outline"
                                data-action="view-application"
                                data-id="${escapeHtml(application.id)}"
                                type="button"
                              >
                                查看详情
                              </button>
                            </td>
                          </tr>
                        `;
                      })
                      .join("")}
                  </tbody>
                </table>
              </div>`
        }
      </section>

      ${
        selectedApplication
          ? renderApplicationDetail(selectedApplication)
          : '<section class="section"><p class="section-text">请选择一条申请查看详情。</p></section>'
      }
    </section>
  `;
}

function renderApplicationDetail(application) {
  const product = getProductById(application.productId);
  const applicantName = getUserDisplayName(application.submittedBy);

  return `
    <section class="section">
      <h2 class="section-title">申请详情</h2>
      <dl class="detail-grid">
        <dt>申请编号</dt><dd>${escapeHtml(application.id)}</dd>
        <dt>产品信息</dt><dd>${escapeHtml(product ? product.name : application.productId)}</dd>
        <dt>申请方</dt><dd>${escapeHtml(applicantName)}</dd>
        <dt>申请用途</dt><dd>${escapeHtml(application.purpose)}</dd>
        <dt>使用期限</dt><dd>${escapeHtml(application.duration)}</dd>
        <dt>使用范围</dt><dd>${escapeHtml(application.scope)}</dd>
        <dt>补充说明</dt><dd>${escapeHtml(application.note || "无")}</dd>
        <dt>提交时间</dt><dd>${escapeHtml(application.submittedAt)}</dd>
        <dt>当前状态</dt><dd>${renderStatusBadge(application.status)}</dd>
        <dt>汇总意见</dt><dd>${escapeHtml(application.reviewComment || "暂无")}</dd>
      </dl>

      <h3 class="section-subtitle">审批进度</h3>
      ${renderApprovalFlow(application)}
    </section>
  `;
}

function renderApprovalFlow(application) {
  return `
    <div class="approval-stage-grid">
      ${renderApprovalStageCard(
        "卖方审批",
        application.providerStatus,
        application.providerReviewer,
        application.providerReviewedAt,
        application.providerComment
      )}
      ${renderApprovalStageCard(
        "管理员审批",
        application.adminStatus,
        application.adminReviewer,
        application.adminReviewedAt,
        application.adminComment
      )}
    </div>
  `;
}

function renderApprovalStageCard(title, status, reviewer, reviewedAt, comment) {
  const reviewerText = reviewer || "-";
  const reviewedAtText = reviewedAt || "-";
  const commentText = comment || (status === "待审批" ? "待处理" : "-");

  return `
    <article class="approval-stage-card">
      <h4>${escapeHtml(title)}</h4>
      <p class="approval-stage-row">状态：${renderStatusBadge(status)}</p>
      <p class="approval-stage-row">审批人：${escapeHtml(reviewerText)}</p>
      <p class="approval-stage-row">审批时间：${escapeHtml(reviewedAtText)}</p>
      <p class="approval-stage-row">审批意见：${escapeHtml(commentText)}</p>
    </article>
  `;
}

function renderProductCreatePage() {
  const defaultProvider = isDataProvider() ? state.currentUser.org : "";

  dom.main.innerHTML = `
    <section class="page">
      <header class="page-head">
        <h1 class="page-title">新增数据产品</h1>
        <p class="page-desc">填写产品基本信息，提交后会立即出现在数据产品目录中。</p>
      </header>
      ${renderNotice()}

      <section class="section">
        <form id="product-create-form" class="form-grid">
          <label class="field-label">
            产品名称
            <input class="field-input" name="name" type="text" placeholder="例如：区域企业经营活力指数" />
          </label>

          <label class="field-label">
            产品分类
            <input class="field-input" name="category" type="text" placeholder="例如：金融数据" />
          </label>

          <label class="field-label">
            提供方
            <input
              class="field-input"
              name="provider"
              type="text"
              value="${escapeHtml(defaultProvider)}"
              placeholder="例如：华东数据中心"
              ${isDataProvider() ? "readonly" : ""}
            />
          </label>

          <label class="field-label">
            交付方式
            <input class="field-input" name="deliveryMethod" type="text" placeholder="例如：API 实时调用" />
          </label>

          <label class="field-label">
            价格
            <input class="field-input" name="price" type="text" placeholder="例如：0.15 元 / 次" />
          </label>

          <label class="field-label">
            产品状态
            <select class="field-select" name="status">
              <option value="上线">上线</option>
              <option value="维护">维护</option>
              <option value="下线">下线</option>
            </select>
          </label>

          <label class="field-label">
            产品描述
            <textarea class="field-textarea" name="description" placeholder="描述产品内容和主要应用场景"></textarea>
          </label>

          <label class="field-label">
            使用限制
            <textarea class="field-textarea" name="usageLimit" placeholder="描述合规限制、适用范围和禁止用途"></textarea>
          </label>

          <label class="field-label">
            封面图链接（可选）
            <input class="field-input" name="imageUrl" type="text" placeholder="https://..." />
          </label>

          <div class="actions">
            <button class="btn btn-outline" data-action="open-catalog" type="button">返回目录</button>
            <button class="btn btn-primary" type="submit">提交产品</button>
          </div>
        </form>
      </section>
    </section>
  `;
}

function renderApprovalsPage() {
  const pendingApplications = getPendingApprovalsForCurrentUser();

  let selectedExists = false;
  for (let i = 0; i < pendingApplications.length; i += 1) {
    if (pendingApplications[i].id === state.selectedApprovalId) {
      selectedExists = true;
      break;
    }
  }

  if (!selectedExists) {
    state.selectedApprovalId = pendingApplications[0] ? pendingApplications[0].id : "";
  }

  let selectedApplication = null;
  for (let i = 0; i < pendingApplications.length; i += 1) {
    if (pendingApplications[i].id === state.selectedApprovalId) {
      selectedApplication = pendingApplications[i];
      break;
    }
  }

  const pageTitle = isDataProvider() ? "审批中心（卖方）" : "审批中心（管理员）";
  const pageDesc = isDataProvider()
    ? "处理你所属机构产品的申请审批。"
    : "处理已完成卖方审批、待管理员审批的申请。";

  dom.main.innerHTML = `
    <section class="page">
      <header class="page-head page-head-row">
        <div>
          <h1 class="page-title">${pageTitle}</h1>
          <p class="page-desc">${pageDesc}</p>
        </div>
        <div class="page-head-actions">
          <button class="btn btn-outline" data-action="open-applications" type="button">查看申请总览</button>
        </div>
      </header>
      ${renderNotice()}

      <section class="section">
        <h2 class="section-title">待审批列表</h2>
        ${
          pendingApplications.length === 0
            ? '<p class="empty">当前没有待你审批的申请。</p>'
            : `<div class="data-table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>申请编号</th>
                      <th>产品名称</th>
                      <th>申请方</th>
                      <th>提交时间</th>
                      <th>当前环节</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${pendingApplications
                      .map((application) => {
                        const product = getProductById(application.productId);
                        const applicant = getUserDisplayName(application.submittedBy);
                        const stageLabel = getPendingStageLabel(application);
                        return `
                          <tr>
                            <td>${escapeHtml(application.id)}</td>
                            <td>${escapeHtml(product ? product.name : application.productId)}</td>
                            <td>${escapeHtml(applicant)}</td>
                            <td>${escapeHtml(application.submittedAt)}</td>
                            <td>${renderStatusBadge(stageLabel)}</td>
                            <td>
                              <button
                                class="btn btn-outline"
                                data-action="view-approval"
                                data-id="${escapeHtml(application.id)}"
                                type="button"
                              >
                                审批处理
                              </button>
                            </td>
                          </tr>
                        `;
                      })
                      .join("")}
                  </tbody>
                </table>
              </div>`
        }
      </section>

      ${
        selectedApplication
          ? renderApprovalDetail(selectedApplication)
          : '<section class="section"><p class="section-text">请选择一条申请进行审批处理。</p></section>'
      }
    </section>
  `;
}

function renderApprovalDetail(application) {
  const product = getProductById(application.productId);
  const applicantName = getUserDisplayName(application.submittedBy);
  const stageLabel = getPendingStageLabel(application);

  return `
    <section class="section">
      <h2 class="section-title">审批处理</h2>
      <dl class="detail-grid">
        <dt>申请编号</dt><dd>${escapeHtml(application.id)}</dd>
        <dt>产品名称</dt><dd>${escapeHtml(product ? product.name : application.productId)}</dd>
        <dt>申请方</dt><dd>${escapeHtml(applicantName)}</dd>
        <dt>申请用途</dt><dd>${escapeHtml(application.purpose)}</dd>
        <dt>使用期限</dt><dd>${escapeHtml(application.duration)}</dd>
        <dt>使用范围</dt><dd>${escapeHtml(application.scope)}</dd>
        <dt>补充说明</dt><dd>${escapeHtml(application.note || "无")}</dd>
        <dt>当前环节</dt><dd>${renderStatusBadge(stageLabel)}</dd>
      </dl>

      <div class="hint-box" style="margin-top: 12px;">
        说明：通过可流转到下一环节（或完成审批）；驳回会结束流程，申请方可根据意见重新提交。
      </div>

      <form id="approval-form" data-application-id="${escapeHtml(application.id)}" class="approval-form" style="margin-top: 14px;">
        <label class="field-label">
          审批意见
          <textarea class="field-textarea" name="comment" placeholder="建议填写审批理由；驳回时必须填写。"></textarea>
        </label>
        <div class="actions">
          <button class="btn btn-primary" type="submit" name="decision" value="approve">通过</button>
          <button class="btn btn-danger" type="submit" name="decision" value="reject">驳回</button>
        </div>
      </form>
    </section>
  `;
}

function renderConnectorsPage() {
  dom.main.innerHTML = `
    <section class="page">
      <header class="page-head">
        <h1 class="page-title">连接器状态（预留）</h1>
        <p class="page-desc">展示连接器在线状态、运行指标和最近告警。</p>
      </header>
      ${renderNotice()}

      <section class="section">
        <h2 class="section-title">连接器列表</h2>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>连接器编号</th>
                <th>连接器名称</th>
                <th>在线状态</th>
                <th>吞吐量</th>
                <th>错误率</th>
                <th>最近告警</th>
              </tr>
            </thead>
            <tbody>
              ${CONNECTORS.map(
                (connector) => `
                  <tr>
                    <td>${escapeHtml(connector.id)}</td>
                    <td>${escapeHtml(connector.name)}</td>
                    <td>${renderStatusBadge(connector.status)}</td>
                    <td>${escapeHtml(connector.throughput)}</td>
                    <td>${escapeHtml(connector.errorRate)}</td>
                    <td>${escapeHtml(connector.latestAlert)}</td>
                  </tr>
                `
              ).join("")}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  `;
}

function renderLogsPage() {
  const actionOptions = uniqueValues(state.auditLogs.map((log) => log.action));
  const filteredLogs = getFilteredLogs();

  dom.main.innerHTML = `
    <section class="page">
      <header class="page-head">
        <h1 class="page-title">日志审计</h1>
        <p class="page-desc">按关键字和动作筛选系统日志，查看新增产品、申请提交、审批动作等记录。</p>
      </header>
      ${renderNotice()}

      <section class="section">
        <h2 class="section-title">日志查询</h2>
        <div class="filters" style="grid-template-columns: minmax(220px, 2fr) minmax(200px, 1fr);">
          <input
            class="field-input"
            data-filter-group="logs"
            name="keyword"
            placeholder="搜索用户、对象或编号"
            value="${escapeHtml(state.logFilters.keyword)}"
          />
          <select class="field-select" data-filter-group="logs" name="action">
            ${buildSelectOptions("全部动作", actionOptions, state.logFilters.action)}
          </select>
        </div>

        ${
          filteredLogs.length === 0
            ? '<p class="empty">没有匹配的日志记录。</p>'
            : `<div class="data-table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>日志编号</th>
                      <th>用户</th>
                      <th>动作</th>
                      <th>对象</th>
                      <th>时间</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${filteredLogs
                      .map(
                        (log) => `
                          <tr>
                            <td>${escapeHtml(log.id)}</td>
                            <td>${escapeHtml(log.user)}</td>
                            <td>${escapeHtml(log.action)}</td>
                            <td>${escapeHtml(log.target)}</td>
                            <td>${escapeHtml(log.time)}</td>
                          </tr>
                        `
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>`
        }
      </section>
    </section>
  `;
}

function renderNotFoundPage() {
  dom.main.innerHTML = `
    <section class="page">
      <header class="page-head">
        <h1 class="page-title">页面不存在</h1>
        <p class="page-desc">你访问的页面路径无效，请返回控制台继续操作。</p>
      </header>
      <div class="actions">
        <button class="btn btn-primary" data-action="open-dashboard" type="button">返回控制台</button>
      </div>
    </section>
  `;
}

// ==============================
// 权限与业务辅助函数
// ==============================
function isDataUser() {
  return !!state.currentUser && state.currentUser.role === "data_user";
}

function isDataProvider() {
  return !!state.currentUser && state.currentUser.role === "data_provider";
}

function isPlatformOperator() {
  return !!state.currentUser && state.currentUser.role === "platform_operator";
}

function canCreateProducts() {
  return isDataProvider() || isPlatformOperator();
}

function canAccessApprovals() {
  return isDataProvider() || isPlatformOperator();
}

function getProductById(productId) {
  for (let i = 0; i < state.products.length; i += 1) {
    if (state.products[i].id === productId) {
      return state.products[i];
    }
  }
  return null;
}

function getApplicationById(applicationId) {
  for (let i = 0; i < state.applications.length; i += 1) {
    if (state.applications[i].id === applicationId) {
      return state.applications[i];
    }
  }
  return null;
}

function getUserDisplayName(username) {
  for (let i = 0; i < USERS.length; i += 1) {
    if (USERS[i].username === username) {
      return `${USERS[i].displayName}（${USERS[i].username}）`;
    }
  }
  return username;
}

function getFilteredProducts() {
  const keyword = state.catalogFilters.keyword.toLowerCase();
  const category = state.catalogFilters.category;
  const provider = state.catalogFilters.provider;
  const status = state.catalogFilters.status;

  return state.products.filter((product) => {
    const matchesKeyword =
      !keyword ||
      product.name.toLowerCase().indexOf(keyword) !== -1 ||
      product.description.toLowerCase().indexOf(keyword) !== -1;
    const matchesCategory = !category || product.category === category;
    const matchesProvider = !provider || product.provider === provider;
    const matchesStatus = !status || product.status === status;
    return matchesKeyword && matchesCategory && matchesProvider && matchesStatus;
  });
}

function getVisibleApplications() {
  if (!state.currentUser) {
    return [];
  }

  // 使用方：只能看自己提交的申请。
  if (isDataUser()) {
    return state.applications
      .filter((application) => application.submittedBy === state.currentUser.username)
      .sort(compareByTimeDesc);
  }

  // 提供方：看自己机构产品相关申请。
  if (isDataProvider()) {
    const ownProductIdMap = {};
    state.products.forEach((product) => {
      if (product.provider === state.currentUser.org) {
        ownProductIdMap[product.id] = true;
      }
    });
    return state.applications
      .filter((application) => ownProductIdMap[application.productId] === true)
      .sort(compareByTimeDesc);
  }

  // 管理员：看全部申请。
  return [...state.applications].sort(compareByTimeDesc);
}

function canReviewAsProvider(application) {
  if (!isDataProvider()) {
    return false;
  }
  const product = getProductById(application.productId);
  if (!product) {
    return false;
  }
  return product.provider === state.currentUser.org && application.providerStatus === "待审批";
}

function canReviewAsAdmin(application) {
  return isPlatformOperator() && application.adminStatus === "待审批";
}

function getPendingApprovalsForCurrentUser() {
  if (!state.currentUser) {
    return [];
  }

  if (isDataProvider()) {
    return state.applications.filter((application) => canReviewAsProvider(application)).sort(compareByTimeDesc);
  }

  if (isPlatformOperator()) {
    return state.applications.filter((application) => canReviewAsAdmin(application)).sort(compareByTimeDesc);
  }

  return [];
}

function getPendingCountForCurrentUser() {
  if (!state.currentUser) {
    return 0;
  }

  if (canAccessApprovals()) {
    return getPendingApprovalsForCurrentUser().length;
  }

  const visibleApplications = getVisibleApplications();
  return visibleApplications.filter(
    (application) => application.status === "待卖方审批" || application.status === "待管理员审批"
  ).length;
}

function getPendingStageLabel(application) {
  if (application.providerStatus === "待审批") {
    return "待卖方审批";
  }
  if (application.adminStatus === "待审批") {
    return "待管理员审批";
  }
  return application.status;
}

function getFilteredLogs() {
  const keyword = state.logFilters.keyword.toLowerCase();
  const action = state.logFilters.action;

  return state.auditLogs.filter((log) => {
    const matchesAction = !action || log.action === action;
    const matchesKeyword =
      !keyword ||
      log.id.toLowerCase().indexOf(keyword) !== -1 ||
      log.user.toLowerCase().indexOf(keyword) !== -1 ||
      log.target.toLowerCase().indexOf(keyword) !== -1;
    return matchesAction && matchesKeyword;
  });
}

function buildProductId() {
  // 读取所有 PRD-xxx 编号，取最大值 + 1。
  let maxNumber = 0;
  state.products.forEach((product) => {
    const match = /^PRD-(\d+)$/i.exec(product.id);
    if (match) {
      const current = Number(match[1]);
      if (current > maxNumber) {
        maxNumber = current;
      }
    }
  });
  return `PRD-${padLeft(maxNumber + 1, 3)}`;
}

function buildApplicationId() {
  const now = new Date();
  const datePart = `${now.getFullYear()}${padLeft(now.getMonth() + 1, 2)}${padLeft(now.getDate(), 2)}`;
  const prefix = `APP-${datePart}`;
  const sameDayCount =
    state.applications.filter((application) => application.id.indexOf(prefix) === 0).length + 1;
  return `APP-${datePart}-${padLeft(sameDayCount, 3)}`;
}

function buildLogId() {
  const prefix = "LOG-";
  let maxNumber = 0;
  state.auditLogs.forEach((log) => {
    const match = /^LOG-(\d+)$/i.exec(log.id);
    if (match) {
      const current = Number(match[1]);
      if (current > maxNumber) {
        maxNumber = current;
      }
    }
  });
  return `${prefix}${padLeft(maxNumber + 1, 3)}`;
}

function addAuditLog(action, target) {
  const actor = state.currentUser ? state.currentUser.username : "system";
  const log = {
    id: buildLogId(),
    user: actor,
    action,
    target,
    time: formatDateTime(new Date())
  };
  state.auditLogs.unshift(log);

  // 控制日志条数上限，避免本地存储无限增长。
  if (state.auditLogs.length > 500) {
    state.auditLogs = state.auditLogs.slice(0, 500);
  }

  saveLogsToStorage();
}

function formatDateTime(dateObject) {
  const year = dateObject.getFullYear();
  const month = padLeft(dateObject.getMonth() + 1, 2);
  const day = padLeft(dateObject.getDate(), 2);
  const hour = padLeft(dateObject.getHours(), 2);
  const minute = padLeft(dateObject.getMinutes(), 2);
  return `${year}-${month}-${day} ${hour}:${minute}`;
}

function padLeft(value, minLength) {
  // 兼容写法：避免使用 String.padStart。
  let text = String(value);
  while (text.length < minLength) {
    text = `0${text}`;
  }
  return text;
}

function compareByTimeDesc(a, b) {
  return String(b.submittedAt || "").localeCompare(String(a.submittedAt || ""));
}

function uniqueValues(values) {
  const result = [];
  values.forEach((value) => {
    if (result.indexOf(value) === -1) {
      result.push(value);
    }
  });
  return result;
}

function buildSelectOptions(defaultLabel, options, selectedValue) {
  const firstOption = `<option value="">${escapeHtml(defaultLabel)}</option>`;
  const dynamicOptions = options
    .map((optionValue) => {
      const selected = optionValue === selectedValue ? "selected" : "";
      return `<option value="${escapeHtml(optionValue)}" ${selected}>${escapeHtml(optionValue)}</option>`;
    })
    .join("");
  return `${firstOption}${dynamicOptions}`;
}

function renderStatusBadge(status) {
  let className = "badge-muted";
  if (
    status === "上线" ||
    status === "在线" ||
    status === "审核通过" ||
    status === "已通过"
  ) {
    className = "badge-success";
  } else if (
    status === "待审批" ||
    status === "待卖方审批" ||
    status === "待管理员审批" ||
    status === "维护"
  ) {
    className = "badge-warning";
  } else if (
    status === "下线" ||
    status === "离线" ||
    status === "卖方驳回" ||
    status === "管理员驳回" ||
    status === "驳回" ||
    status === "已驳回"
  ) {
    className = "badge-danger";
  }
  return `<span class="badge ${className}">${escapeHtml(status)}</span>`;
}

function escapeHtml(value) {
  // 防止用户输入被当成 HTML 执行，提升页面安全性。
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderNotice() {
  if (!state.notice) {
    return "";
  }
  return `<div class="notice ${state.notice.type}">${escapeHtml(state.notice.message)}</div>`;
}

function showNotice(message, type) {
  state.notice = { message, type };
  if (noticeTimer) {
    window.clearTimeout(noticeTimer);
  }
  noticeTimer = window.setTimeout(() => {
    state.notice = null;
    renderCurrentRoute();
  }, 3200);
}

// ==============================
// 本地存储读写与数据规范化
// ==============================
function normalizeProduct(item, index) {
  const fallbackId = `PRD-${padLeft(index + 1, 3)}`;
  return {
    id: String(item && item.id ? item.id : fallbackId),
    name: String((item && item.name) || "未命名产品"),
    provider: String((item && item.provider) || "未知提供方"),
    category: String((item && item.category) || "未分类"),
    deliveryMethod: String((item && item.deliveryMethod) || "未定义"),
    price: String((item && item.price) || "待定"),
    status: String((item && item.status) || "上线"),
    description: String((item && item.description) || "暂无描述"),
    usageLimit: String((item && item.usageLimit) || "暂无限制说明"),
    imageUrl:
      String((item && item.imageUrl) || "") ||
      "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=1200&q=80"
  };
}

function normalizeApplication(item) {
  const normalized = {
    id: String((item && item.id) || ""),
    productId: String((item && item.productId) || ""),
    purpose: String((item && item.purpose) || ""),
    duration: String((item && item.duration) || ""),
    scope: String((item && item.scope) || ""),
    note: String((item && item.note) || ""),
    submittedBy: String((item && item.submittedBy) || ""),
    submittedAt: String((item && item.submittedAt) || ""),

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
  };

  // 已是新结构时，优先沿用已有字段。
  if (item && (item.providerStatus || item.adminStatus)) {
    normalized.providerStatus = String(item.providerStatus || "待审批");
    normalized.providerComment = String(item.providerComment || "");
    normalized.providerReviewer = String(item.providerReviewer || "");
    normalized.providerReviewedAt = String(item.providerReviewedAt || "");

    normalized.adminStatus = String(item.adminStatus || "未到此环节");
    normalized.adminComment = String(item.adminComment || "");
    normalized.adminReviewer = String(item.adminReviewer || "");
    normalized.adminReviewedAt = String(item.adminReviewedAt || "");

    normalized.status = String(item.status || inferStatusFromStages(normalized));
    normalized.reviewComment = String(item.reviewComment || inferReviewComment(normalized));
    return normalized;
  }

  // 兼容旧结构：把“待审核/驳回/审核通过”映射成新双阶段流程字段。
  const oldStatus = String((item && item.status) || "待审核");
  const oldReviewComment = String((item && item.reviewComment) || "审批中");

  if (oldStatus === "审核通过") {
    normalized.providerStatus = "已通过";
    normalized.adminStatus = "已通过";
    normalized.status = "审核通过";
    normalized.reviewComment = oldReviewComment;
    return normalized;
  }

  if (oldStatus === "驳回") {
    normalized.providerStatus = "已驳回";
    normalized.status = "卖方驳回";
    normalized.reviewComment = oldReviewComment;
    return normalized;
  }

  // 默认视为旧“待审核”，映射到“待卖方审批”。
  normalized.providerStatus = "待审批";
  normalized.adminStatus = "未到此环节";
  normalized.status = "待卖方审批";
  normalized.reviewComment = oldReviewComment || "申请已提交，待卖方审批。";
  return normalized;
}

function inferStatusFromStages(application) {
  if (application.providerStatus === "待审批") {
    return "待卖方审批";
  }
  if (application.providerStatus === "已驳回") {
    return "卖方驳回";
  }
  if (application.adminStatus === "待审批") {
    return "待管理员审批";
  }
  if (application.adminStatus === "已驳回") {
    return "管理员驳回";
  }
  if (application.providerStatus === "已通过" && application.adminStatus === "已通过") {
    return "审核通过";
  }
  return "待卖方审批";
}

function inferReviewComment(application) {
  if (application.status === "待卖方审批") {
    return "申请已提交，待卖方审批。";
  }
  if (application.status === "待管理员审批") {
    return "卖方已通过，待管理员审批。";
  }
  if (application.status === "卖方驳回") {
    return `卖方驳回：${application.providerComment || "未填写意见"}`;
  }
  if (application.status === "管理员驳回") {
    return `管理员驳回：${application.adminComment || "未填写意见"}`;
  }
  if (application.status === "审核通过") {
    return `管理员审批通过：${application.adminComment || "同意"}`;
  }
  return "审批中";
}

function loadSessionFromStorage() {
  const rawValue = window.localStorage.getItem(SESSION_KEY);
  if (!rawValue) {
    state.currentUser = null;
    return;
  }

  try {
    const parsed = JSON.parse(rawValue);
    if (parsed && typeof parsed === "object") {
      state.currentUser = parsed;
    } else {
      state.currentUser = null;
    }
  } catch (error) {
    state.currentUser = null;
  }
}

function saveSessionToStorage() {
  if (!state.currentUser) {
    window.localStorage.removeItem(SESSION_KEY);
    return;
  }
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(state.currentUser));
}

function loadProductsFromStorage() {
  const rawValue = window.localStorage.getItem(PRODUCTS_KEY);
  if (!rawValue) {
    state.products = INITIAL_PRODUCTS.map((item, index) => normalizeProduct(item, index));
    return;
  }

  try {
    const parsed = JSON.parse(rawValue);
    if (Array.isArray(parsed) && parsed.length > 0) {
      state.products = parsed.map((item, index) => normalizeProduct(item, index));
    } else {
      state.products = INITIAL_PRODUCTS.map((item, index) => normalizeProduct(item, index));
    }
  } catch (error) {
    state.products = INITIAL_PRODUCTS.map((item, index) => normalizeProduct(item, index));
  }
}

function saveProductsToStorage() {
  window.localStorage.setItem(PRODUCTS_KEY, JSON.stringify(state.products));
}

function loadApplicationsFromStorage() {
  const rawValue = window.localStorage.getItem(APPLICATIONS_KEY);
  if (!rawValue) {
    state.applications = INITIAL_APPLICATIONS.map((item) => normalizeApplication(item));
    return;
  }

  try {
    const parsed = JSON.parse(rawValue);
    if (Array.isArray(parsed)) {
      state.applications = parsed.map((item) => normalizeApplication(item));
    } else {
      state.applications = INITIAL_APPLICATIONS.map((item) => normalizeApplication(item));
    }
  } catch (error) {
    state.applications = INITIAL_APPLICATIONS.map((item) => normalizeApplication(item));
  }
}

function saveApplicationsToStorage() {
  window.localStorage.setItem(APPLICATIONS_KEY, JSON.stringify(state.applications));
}

function loadLogsFromStorage() {
  const rawValue = window.localStorage.getItem(LOGS_KEY);
  if (!rawValue) {
    state.auditLogs = INITIAL_LOGS.map((item) => ({ ...item }));
    return;
  }

  try {
    const parsed = JSON.parse(rawValue);
    if (Array.isArray(parsed) && parsed.length > 0) {
      state.auditLogs = parsed;
    } else {
      state.auditLogs = INITIAL_LOGS.map((item) => ({ ...item }));
    }
  } catch (error) {
    state.auditLogs = INITIAL_LOGS.map((item) => ({ ...item }));
  }
}

function saveLogsToStorage() {
  window.localStorage.setItem(LOGS_KEY, JSON.stringify(state.auditLogs));
}
