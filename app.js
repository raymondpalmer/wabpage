// 从全局对象中读取数据。这样就算是直接双击 index.html（file://）也能运行。
const globalData = window.BIZ_NODE_DATA || {};
const {
  AUDIT_LOGS = [],
  CONNECTORS = [],
  INITIAL_APPLICATIONS = [],
  PRODUCTS = [],
  ROLE_LABELS = {},
  USERS = []
} = globalData;

// ==============================
// 本地存储键名
// 说明：把会话信息和申请数据保存到浏览器，刷新后仍可保留状态。
// ==============================
const SESSION_KEY = "biz-node-session";
const APPLICATIONS_KEY = "biz-node-applications";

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
  applications: [],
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
  notice: null
};

let noticeTimer = null;

// ==============================
// 启动入口
// ==============================
try {
  init();
} catch (error) {
  // 启动阶段兜底：任何未预期异常都显示在页面上，避免用户看到白屏。
  renderFatalError(error);
  // 同时输出到控制台，方便后续继续定位问题。
  // eslint-disable-next-line no-console
  console.error("应用启动失败：", error);
}

function init() {
  // 如果数据脚本未正确加载，给出可见错误提示，避免页面白屏。
  if (!USERS.length || !PRODUCTS.length) {
    renderBootError();
    return;
  }

  loadSessionFromStorage();
  loadApplicationsFromStorage();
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
          未加载到业务数据，请确认 \`data.js\` 是否和 \`index.html\` 在同一目录，且浏览器未拦截本地脚本。
        </p>
      </header>
    </section>
  `;
}

function renderFatalError(error) {
  // 为了安全和可读性，这里只展示错误消息，不直接拼接完整堆栈。
  const message = error && error.message ? error.message : "未知错误";
  dom.main.innerHTML = `
    <section class="page" style="padding-top: 28px;">
      <header class="page-head">
        <h1 class="page-title">页面运行异常</h1>
        <p class="page-desc">
          系统运行时出现错误：${escapeHtml(message)}。请刷新后重试；如果仍有问题，联系我继续修复。
        </p>
      </header>
    </section>
  `;
}

function bindEvents() {
  // 路由变化时重新渲染对应页面
  window.addEventListener("hashchange", renderCurrentRoute);

  // 左侧导航点击：根据 data-nav 切换页面
  dom.sidebar.addEventListener("click", (event) => {
    const target = event.target.closest("[data-nav]");
    if (!target) {
      return;
    }
    go(target.dataset.nav);
  });

  // 顶部系统名称点击也能回到控制台
  dom.topbar.addEventListener("click", (event) => {
    const target = event.target.closest("[data-nav]");
    if (target) {
      go(target.dataset.nav);
    }
  });

  // 退出登录
  dom.logoutBtn.addEventListener("click", () => {
    state.currentUser = null;
    saveSessionToStorage();
    state.selectedApplicationId = "";
    showNotice("已退出登录。", "success");
    go("login");
  });

  // 主内容区域使用事件委托，统一处理按钮点击
  dom.main.addEventListener("click", handleMainClick);
  dom.main.addEventListener("submit", handleMainSubmit);
  dom.main.addEventListener("input", handleMainFilterInput);
  dom.main.addEventListener("change", handleMainFilterInput);
}

function ensureInitialRoute() {
  // 首次进入且地址栏没有 hash 时，按登录状态跳到默认页面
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
}

function handleMainFilterInput(event) {
  const target = event.target;
  if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) {
    return;
  }

  // 目录筛选：输入变化后实时刷新列表
  if (target.dataset.filterGroup === "catalog") {
    state.catalogFilters[target.name] = target.value.trim();
    renderCurrentRoute();
    return;
  }

  // 日志筛选：输入变化后实时刷新日志表格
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

  // 为了兼容更多浏览器，这里不用 Array.find，改用普通 for 循环。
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

  // 登录后只保存前端需要的用户信息，不保存密码
  state.currentUser = {
    username: matchedUser.username,
    displayName: matchedUser.displayName,
    role: matchedUser.role,
    org: matchedUser.org
  };
  saveSessionToStorage();

  showNotice(`欢迎回来，${matchedUser.displayName}。`, "success");
  go("dashboard");
}

function handleCreateApplication(form) {
  if (!state.currentUser) {
    showNotice("请先登录后再提交申请。", "error");
    go("login");
    return;
  }

  const productId = form.dataset.productId || "";
  const product = getProductById(productId);
  if (!product) {
    showNotice("未找到对应数据产品，请返回目录重试。", "error");
    go("catalog");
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
    status: "待审核",
    submittedBy: state.currentUser.username,
    submittedAt: formatDateTime(new Date()),
    reviewComment: "审批中"
  };

  // 新申请放在数组开头，方便用户第一时间看到刚提交的数据
  state.applications.unshift(application);
  state.selectedApplicationId = application.id;
  saveApplicationsToStorage();

  showNotice("申请已提交，已跳转到“我的申请”。", "success");
  go("applications");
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

  // 登录态保护：未登录只能访问 login，已登录访问 login 会跳回 dashboard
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

function updateActiveNav(viewName) {
  const buttons = dom.sidebar.querySelectorAll(".nav-btn");
  buttons.forEach((button) => {
    button.classList.toggle("active", button.dataset.nav === viewName);
  });
}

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
          统一承载数据产品浏览、申请流程、状态追踪和运营管理。请使用账号密码登录系统。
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
  const onlineCount = PRODUCTS.filter((product) => product.status === "上线").length;
  const visibleApplications = getVisibleApplications();
  const pendingCount = visibleApplications.filter((item) => item.status === "待审核").length;

  dom.main.innerHTML = `
    <section class="page">
      <header class="page-head">
        <h1 class="page-title">首页 / 控制台</h1>
        <p class="page-desc">
          欢迎你，${escapeHtml(state.currentUser.displayName)}。这里可以快速查看业务节点核心运行概况。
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
          <p class="stat-value">${PRODUCTS.length}</p>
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
          <p class="stat-label">待审核申请</p>
          <p class="stat-value">${pendingCount}</p>
        </article>
      </section>

      <section class="section">
        <h2 class="section-title">快捷入口</h2>
        <div class="quick-actions">
          <button class="btn btn-primary" data-action="open-catalog" type="button">去数据产品目录</button>
          <button class="btn btn-secondary" data-action="open-applications" type="button">去我的申请</button>
          <button class="btn btn-outline" data-action="open-connectors" type="button">去连接器状态（预留）</button>
          <button class="btn btn-outline" data-action="open-logs" type="button">去日志审计（预留）</button>
        </div>
      </section>
    </section>
  `;
}

function renderCatalogPage() {
  const categories = uniqueValues(PRODUCTS.map((product) => product.category));
  const providers = uniqueValues(PRODUCTS.map((product) => product.provider));
  const statuses = uniqueValues(PRODUCTS.map((product) => product.status));
  const filteredProducts = getFilteredProducts();

  dom.main.innerHTML = `
    <section class="page">
      <header class="page-head">
        <h1 class="page-title">数据产品目录</h1>
        <p class="page-desc">浏览、检索并按分类/提供方/状态筛选数据产品。</p>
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
            : `<div class="product-list">
                ${filteredProducts.map((product) => renderProductItem(product)).join("")}
              </div>`
        }
      </section>
    </section>
  `;
}

function renderProductItem(product) {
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
            ${product.status === "上线" ? "" : "disabled"}
          >
            发起申请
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
                ${product.status === "上线" ? "" : "disabled"}
              >
                发起申请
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

  dom.main.innerHTML = `
    <section class="page">
      <header class="page-head">
        <h1 class="page-title">使用申请</h1>
        <p class="page-desc">请填写使用目的、期限与范围，提交后可在“我的申请”中追踪状态。</p>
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
            <button class="btn btn-primary" type="submit">提交申请</button>
          </div>
        </form>
      </section>
    </section>
  `;
}

function renderApplicationsPage() {
  const visibleApplications = getVisibleApplications();

  // 如果当前选中的申请不在可见列表中，自动切换到第一条。
  // 兼容写法：避免使用 Array.some。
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

  // 兼容写法：避免使用 Array.find。
  let selectedApplication = null;
  for (let i = 0; i < visibleApplications.length; i += 1) {
    if (visibleApplications[i].id === state.selectedApplicationId) {
      selectedApplication = visibleApplications[i];
      break;
    }
  }

  dom.main.innerHTML = `
    <section class="page">
      <header class="page-head">
        <h1 class="page-title">我的申请</h1>
        <p class="page-desc">查看申请编号、提交时间、当前状态，并可查看每条申请详情。</p>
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
                      <th>提交时间</th>
                      <th>当前状态</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${visibleApplications
                      .map((application) => {
                        const product = getProductById(application.productId);
                        return `
                          <tr>
                            <td>${escapeHtml(application.id)}</td>
                            <td>${escapeHtml(product ? product.name : application.productId)}</td>
                            <td>${escapeHtml(application.submittedAt)}</td>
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

  return `
    <section class="section">
      <h2 class="section-title">申请详情</h2>
      <dl class="detail-grid">
        <dt>申请编号</dt><dd>${escapeHtml(application.id)}</dd>
        <dt>产品信息</dt><dd>${escapeHtml(product ? product.name : application.productId)}</dd>
        <dt>申请用途</dt><dd>${escapeHtml(application.purpose)}</dd>
        <dt>使用期限</dt><dd>${escapeHtml(application.duration)}</dd>
        <dt>使用范围</dt><dd>${escapeHtml(application.scope)}</dd>
        <dt>补充说明</dt><dd>${escapeHtml(application.note || "无")}</dd>
        <dt>提交时间</dt><dd>${escapeHtml(application.submittedAt)}</dd>
        <dt>状态信息</dt><dd>${renderStatusBadge(application.status)}</dd>
        <dt>审批意见</dt><dd>${escapeHtml(application.reviewComment || "暂无")}</dd>
      </dl>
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
  const actionOptions = uniqueValues(AUDIT_LOGS.map((log) => log.action));
  const filteredLogs = getFilteredLogs();

  dom.main.innerHTML = `
    <section class="page">
      <header class="page-head">
        <h1 class="page-title">日志审计（预留）</h1>
        <p class="page-desc">按关键字和动作筛选操作日志、访问日志，支持后续审计扩展。</p>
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
// 数据与业务辅助函数
// ==============================
function getProductById(productId) {
  // 兼容写法：避免使用 Array.find。
  for (let i = 0; i < PRODUCTS.length; i += 1) {
    if (PRODUCTS[i].id === productId) {
      return PRODUCTS[i];
    }
  }
  return null;
}

function getFilteredProducts() {
  const keyword = state.catalogFilters.keyword.toLowerCase();
  const category = state.catalogFilters.category;
  const provider = state.catalogFilters.provider;
  const status = state.catalogFilters.status;

  return PRODUCTS.filter((product) => {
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

  // 按角色控制可见范围：使用方看自己的，提供方看本机构产品申请，运营方看全部。
  if (state.currentUser.role === "data_user") {
    return state.applications
      .filter((application) => application.submittedBy === state.currentUser.username)
      .sort(compareByTimeDesc);
  }

  if (state.currentUser.role === "data_provider") {
    // 兼容写法：避免使用 Set。
    const ownProductIdMap = {};
    PRODUCTS.forEach((product) => {
      if (product.provider === state.currentUser.org) {
        ownProductIdMap[product.id] = true;
      }
    });
    return state.applications
      .filter((application) => ownProductIdMap[application.productId] === true)
      .sort(compareByTimeDesc);
  }

  return [...state.applications].sort(compareByTimeDesc);
}

function getFilteredLogs() {
  const keyword = state.logFilters.keyword.toLowerCase();
  const action = state.logFilters.action;

  return AUDIT_LOGS.filter((log) => {
    const matchesAction = !action || log.action === action;
    const matchesKeyword =
      !keyword ||
      log.id.toLowerCase().indexOf(keyword) !== -1 ||
      log.user.toLowerCase().indexOf(keyword) !== -1 ||
      log.target.toLowerCase().indexOf(keyword) !== -1;
    return matchesAction && matchesKeyword;
  });
}

function buildApplicationId() {
  const now = new Date();
  const datePart = `${now.getFullYear()}${padLeft(now.getMonth() + 1, 2)}${padLeft(now.getDate(), 2)}`;
  const prefix = `APP-${datePart}`;
  const sameDayCount =
    state.applications.filter((application) => application.id.indexOf(prefix) === 0).length + 1;
  return `APP-${datePart}-${padLeft(sameDayCount, 3)}`;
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
  return b.submittedAt.localeCompare(a.submittedAt);
}

function uniqueValues(values) {
  // 兼容写法：避免使用 Set。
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
  if (status === "上线" || status === "在线" || status === "审核通过") {
    className = "badge-success";
  } else if (status === "待审核" || status === "维护") {
    className = "badge-warning";
  } else if (status === "下线" || status === "离线" || status === "驳回") {
    className = "badge-danger";
  }
  return `<span class="badge ${className}">${escapeHtml(status)}</span>`;
}

function escapeHtml(value) {
  // 防止用户输入的内容被当成 HTML 执行，提升页面安全性。
  return String(value)
    // 使用 replace + 正则，兼容更多浏览器环境（避免 replaceAll 兼容性问题）。
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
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
  }, 3000);
}

// ==============================
// 本地存储辅助函数
// ==============================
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

function loadApplicationsFromStorage() {
  const rawValue = window.localStorage.getItem(APPLICATIONS_KEY);
  if (!rawValue) {
    // 使用展开语法复制数组，避免直接改动初始常量
    state.applications = INITIAL_APPLICATIONS.map((item) => ({ ...item }));
    return;
  }

  try {
    const parsed = JSON.parse(rawValue);
    if (Array.isArray(parsed)) {
      state.applications = parsed;
    } else {
      state.applications = INITIAL_APPLICATIONS.map((item) => ({ ...item }));
    }
  } catch (error) {
    state.applications = INITIAL_APPLICATIONS.map((item) => ({ ...item }));
  }
}

function saveApplicationsToStorage() {
  window.localStorage.setItem(APPLICATIONS_KEY, JSON.stringify(state.applications));
}
