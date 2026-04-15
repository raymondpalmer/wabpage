function ownKeys(e, r) { var t = Object.keys(e); if (Object.getOwnPropertySymbols) { var o = Object.getOwnPropertySymbols(e); r && (o = o.filter(function (r) { return Object.getOwnPropertyDescriptor(e, r).enumerable; })), t.push.apply(t, o); } return t; }
function _objectSpread(e) { for (var r = 1; r < arguments.length; r++) { var t = null != arguments[r] ? arguments[r] : {}; r % 2 ? ownKeys(Object(t), !0).forEach(function (r) { _defineProperty(e, r, t[r]); }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function (r) { Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r)); }); } return e; }
function _defineProperty(e, r, t) { return (r = _toPropertyKey(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: !0, configurable: !0, writable: !0 }) : e[r] = t, e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == _typeof(i) ? i : i + ""; }
function _toPrimitive(t, r) { if ("object" != _typeof(t) || !t) return t; var e = t[Symbol.toPrimitive]; if (void 0 !== e) { var i = e.call(t, r || "default"); if ("object" != _typeof(i)) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === r ? String : Number)(t); }
function _typeof(o) { "@babel/helpers - typeof"; return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) { return typeof o; } : function (o) { return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o; }, _typeof(o); }
function _toConsumableArray(r) { return _arrayWithoutHoles(r) || _iterableToArray(r) || _unsupportedIterableToArray(r) || _nonIterableSpread(); }
function _nonIterableSpread() { throw new TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _unsupportedIterableToArray(r, a) { if (r) { if ("string" == typeof r) return _arrayLikeToArray(r, a); var t = {}.toString.call(r).slice(8, -1); return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray(r, a) : void 0; } }
function _iterableToArray(r) { if ("undefined" != typeof Symbol && null != r[Symbol.iterator] || null != r["@@iterator"]) return Array.from(r); }
function _arrayWithoutHoles(r) { if (Array.isArray(r)) return _arrayLikeToArray(r); }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
// 从全局对象中读取数据。这样就算是直接双击 index.html（file://）也能运行。
var globalData = window.BIZ_NODE_DATA || {};
var _globalData$AUDIT_LOG = globalData.AUDIT_LOGS,
  AUDIT_LOGS = _globalData$AUDIT_LOG === void 0 ? [] : _globalData$AUDIT_LOG,
  _globalData$CONNECTOR = globalData.CONNECTORS,
  CONNECTORS = _globalData$CONNECTOR === void 0 ? [] : _globalData$CONNECTOR,
  _globalData$INITIAL_A = globalData.INITIAL_APPLICATIONS,
  INITIAL_APPLICATIONS = _globalData$INITIAL_A === void 0 ? [] : _globalData$INITIAL_A,
  _globalData$PRODUCTS = globalData.PRODUCTS,
  PRODUCTS = _globalData$PRODUCTS === void 0 ? [] : _globalData$PRODUCTS,
  _globalData$ROLE_LABE = globalData.ROLE_LABELS,
  ROLE_LABELS = _globalData$ROLE_LABE === void 0 ? {} : _globalData$ROLE_LABE,
  _globalData$USERS = globalData.USERS,
  USERS = _globalData$USERS === void 0 ? [] : _globalData$USERS;

// ==============================
// 本地存储键名
// 说明：把会话信息和申请数据保存到浏览器，刷新后仍可保留状态。
// ==============================
var SESSION_KEY = "biz-node-session";
var APPLICATIONS_KEY = "biz-node-applications";

// 统一缓存常用 DOM 节点，后续直接复用，避免重复查询。
var dom = {
  topbar: document.querySelector("#topbar"),
  sidebar: document.querySelector("#sidebar"),
  workspace: document.querySelector("#workspace"),
  main: document.querySelector("#main-content"),
  userName: document.querySelector("#topbar-user-name"),
  userRole: document.querySelector("#topbar-user-role"),
  logoutBtn: document.querySelector("#logout-btn")
};

// 全局状态：页面渲染主要依赖这个对象。
var state = {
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
var noticeTimer = null;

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
  dom.main.innerHTML = "\n    <section class=\"page\" style=\"padding-top: 28px;\">\n      <header class=\"page-head\">\n        <h1 class=\"page-title\">\u9875\u9762\u521D\u59CB\u5316\u5931\u8D25</h1>\n        <p class=\"page-desc\">\n          \u672A\u52A0\u8F7D\u5230\u4E1A\u52A1\u6570\u636E\uFF0C\u8BF7\u786E\u8BA4 `data.js` \u662F\u5426\u548C `index.html` \u5728\u540C\u4E00\u76EE\u5F55\uFF0C\u4E14\u6D4F\u89C8\u5668\u672A\u62E6\u622A\u672C\u5730\u811A\u672C\u3002\n        </p>\n      </header>\n    </section>\n  ";
}
function renderFatalError(error) {
  // 为了安全和可读性，这里只展示错误消息，不直接拼接完整堆栈。
  var message = error && error.message ? error.message : "未知错误";
  dom.main.innerHTML = "\n    <section class=\"page\" style=\"padding-top: 28px;\">\n      <header class=\"page-head\">\n        <h1 class=\"page-title\">\u9875\u9762\u8FD0\u884C\u5F02\u5E38</h1>\n        <p class=\"page-desc\">\n          \u7CFB\u7EDF\u8FD0\u884C\u65F6\u51FA\u73B0\u9519\u8BEF\uFF1A".concat(escapeHtml(message), "\u3002\u8BF7\u5237\u65B0\u540E\u91CD\u8BD5\uFF1B\u5982\u679C\u4ECD\u6709\u95EE\u9898\uFF0C\u8054\u7CFB\u6211\u7EE7\u7EED\u4FEE\u590D\u3002\n        </p>\n      </header>\n    </section>\n  ");
}
function bindEvents() {
  // 路由变化时重新渲染对应页面
  window.addEventListener("hashchange", renderCurrentRoute);

  // 左侧导航点击：根据 data-nav 切换页面
  dom.sidebar.addEventListener("click", function (event) {
    var target = event.target.closest("[data-nav]");
    if (!target) {
      return;
    }
    go(target.dataset.nav);
  });

  // 顶部系统名称点击也能回到控制台
  dom.topbar.addEventListener("click", function (event) {
    var target = event.target.closest("[data-nav]");
    if (target) {
      go(target.dataset.nav);
    }
  });

  // 退出登录
  dom.logoutBtn.addEventListener("click", function () {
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
  var actionNode = event.target.closest("[data-action]");
  if (!actionNode) {
    return;
  }
  var action = actionNode.dataset.action;
  var id = actionNode.dataset.id || "";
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
    go("product/".concat(id));
    return;
  }
  if (action === "apply-product") {
    go("apply/".concat(id));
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
  var target = event.target;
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
  var formData = new FormData(form);
  var username = String(formData.get("username") || "").trim();
  var password = String(formData.get("password") || "");
  if (!username || !password) {
    showNotice("请输入账号和密码。", "error");
    renderCurrentRoute();
    return;
  }

  // 为了兼容更多浏览器，这里不用 Array.find，改用普通 for 循环。
  var matchedUser = null;
  for (var i = 0; i < USERS.length; i += 1) {
    var user = USERS[i];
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
  showNotice("\u6B22\u8FCE\u56DE\u6765\uFF0C".concat(matchedUser.displayName, "\u3002"), "success");
  go("dashboard");
}
function handleCreateApplication(form) {
  if (!state.currentUser) {
    showNotice("请先登录后再提交申请。", "error");
    go("login");
    return;
  }
  var productId = form.dataset.productId || "";
  var product = getProductById(productId);
  if (!product) {
    showNotice("未找到对应数据产品，请返回目录重试。", "error");
    go("catalog");
    return;
  }
  var formData = new FormData(form);
  var purpose = String(formData.get("purpose") || "").trim();
  var duration = String(formData.get("duration") || "").trim();
  var scope = String(formData.get("scope") || "").trim();
  var note = String(formData.get("note") || "").trim();
  if (!purpose || !duration || !scope) {
    showNotice("请完整填写申请用途、使用期限和使用范围。", "error");
    renderCurrentRoute();
    return;
  }
  var application = {
    id: buildApplicationId(),
    productId: product.id,
    purpose: purpose,
    duration: duration,
    scope: scope,
    note: note,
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
  var cleanHash = window.location.hash.replace(/^#\/?/, "");
  if (!cleanHash) {
    return {
      view: state.currentUser ? "dashboard" : "login",
      id: ""
    };
  }
  var parts = cleanHash.split("/").filter(Boolean);
  return {
    view: parts[0] || "dashboard",
    id: parts[1] || ""
  };
}
function go(path) {
  window.location.hash = "/".concat(path);
}
function renderCurrentRoute() {
  var route = parseRoute();

  // 登录态保护：未登录只能访问 login，已登录访问 login 会跳回 dashboard
  if (!state.currentUser && route.view !== "login") {
    go("login");
    return;
  }
  if (state.currentUser && route.view === "login") {
    go("dashboard");
    return;
  }
  var isLoginPage = route.view === "login";
  toggleShellByRoute(isLoginPage);
  if (!isLoginPage && state.currentUser) {
    dom.userName.textContent = state.currentUser.displayName;
    dom.userRole.textContent = "".concat(ROLE_LABELS[state.currentUser.role] || "未知角色", " \xB7 ").concat(state.currentUser.org);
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
  var buttons = dom.sidebar.querySelectorAll(".nav-btn");
  buttons.forEach(function (button) {
    button.classList.toggle("active", button.dataset.nav === viewName);
  });
}
function renderLoginPage() {
  dom.main.innerHTML = "\n    <section class=\"login-page\">\n      <div class=\"login-visual\">\n        <img\n          src=\"https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1400&q=80\"\n          alt=\"\u6570\u636E\u5E73\u53F0\u767B\u5F55\u80CC\u666F\u56FE\"\n        />\n      </div>\n      <div class=\"login-panel\">\n        <h1 class=\"login-title\">\u4E1A\u52A1\u8282\u70B9\u524D\u7AEF\u7CFB\u7EDF</h1>\n        <p class=\"login-subtitle\">\n          \u7EDF\u4E00\u627F\u8F7D\u6570\u636E\u4EA7\u54C1\u6D4F\u89C8\u3001\u7533\u8BF7\u6D41\u7A0B\u3001\u72B6\u6001\u8FFD\u8E2A\u548C\u8FD0\u8425\u7BA1\u7406\u3002\u8BF7\u4F7F\u7528\u8D26\u53F7\u5BC6\u7801\u767B\u5F55\u7CFB\u7EDF\u3002\n        </p>\n        ".concat(renderNotice(), "\n        <form id=\"login-form\" class=\"form-grid\">\n          <label class=\"field-label\">\n            \u7528\u6237\u540D / \u8D26\u53F7\n            <input class=\"field-input\" name=\"username\" type=\"text\" placeholder=\"\u8BF7\u8F93\u5165\u8D26\u53F7\" />\n          </label>\n          <label class=\"field-label\">\n            \u5BC6\u7801\n            <input class=\"field-input\" name=\"password\" type=\"password\" placeholder=\"\u8BF7\u8F93\u5165\u5BC6\u7801\" />\n          </label>\n          <button type=\"submit\" class=\"btn btn-primary\">\u767B\u5F55</button>\n        </form>\n\n        <div class=\"demo-hint\">\n          <p>\u6F14\u793A\u8D26\u53F7\uFF08\u53EF\u76F4\u63A5\u590D\u5236\u4F7F\u7528\uFF09\uFF1A</p>\n          <table class=\"demo-table\">\n            <thead>\n              <tr>\n                <th>\u89D2\u8272</th>\n                <th>\u8D26\u53F7</th>\n                <th>\u5BC6\u7801</th>\n              </tr>\n            </thead>\n            <tbody>\n              ").concat(USERS.map(function (user) {
    return "\n                  <tr>\n                    <td>".concat(escapeHtml(ROLE_LABELS[user.role] || user.role), "</td>\n                    <td>").concat(escapeHtml(user.username), "</td>\n                    <td>").concat(escapeHtml(user.password), "</td>\n                  </tr>\n                ");
  }).join(""), "\n            </tbody>\n          </table>\n        </div>\n      </div>\n    </section>\n  ");
}
function renderDashboardPage() {
  var onlineCount = PRODUCTS.filter(function (product) {
    return product.status === "上线";
  }).length;
  var visibleApplications = getVisibleApplications();
  var pendingCount = visibleApplications.filter(function (item) {
    return item.status === "待审核";
  }).length;
  dom.main.innerHTML = "\n    <section class=\"page\">\n      <header class=\"page-head\">\n        <h1 class=\"page-title\">\u9996\u9875 / \u63A7\u5236\u53F0</h1>\n        <p class=\"page-desc\">\n          \u6B22\u8FCE\u4F60\uFF0C".concat(escapeHtml(state.currentUser.displayName), "\u3002\u8FD9\u91CC\u53EF\u4EE5\u5FEB\u901F\u67E5\u770B\u4E1A\u52A1\u8282\u70B9\u6838\u5FC3\u8FD0\u884C\u6982\u51B5\u3002\n        </p>\n      </header>\n      ").concat(renderNotice(), "\n\n      <img\n        class=\"dashboard-cover\"\n        src=\"https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1400&q=80\"\n        alt=\"\u63A7\u5236\u53F0\u6982\u89C8\u914D\u56FE\"\n      />\n\n      <section class=\"stats\">\n        <article class=\"stat-item\">\n          <p class=\"stat-label\">\u6570\u636E\u4EA7\u54C1\u603B\u6570</p>\n          <p class=\"stat-value\">").concat(PRODUCTS.length, "</p>\n        </article>\n        <article class=\"stat-item\">\n          <p class=\"stat-label\">\u4E0A\u7EBF\u4EA7\u54C1\u6570</p>\n          <p class=\"stat-value\">").concat(onlineCount, "</p>\n        </article>\n        <article class=\"stat-item\">\n          <p class=\"stat-label\">\u53EF\u89C1\u7533\u8BF7\u6570</p>\n          <p class=\"stat-value\">").concat(visibleApplications.length, "</p>\n        </article>\n        <article class=\"stat-item\">\n          <p class=\"stat-label\">\u5F85\u5BA1\u6838\u7533\u8BF7</p>\n          <p class=\"stat-value\">").concat(pendingCount, "</p>\n        </article>\n      </section>\n\n      <section class=\"section\">\n        <h2 class=\"section-title\">\u5FEB\u6377\u5165\u53E3</h2>\n        <div class=\"quick-actions\">\n          <button class=\"btn btn-primary\" data-action=\"open-catalog\" type=\"button\">\u53BB\u6570\u636E\u4EA7\u54C1\u76EE\u5F55</button>\n          <button class=\"btn btn-secondary\" data-action=\"open-applications\" type=\"button\">\u53BB\u6211\u7684\u7533\u8BF7</button>\n          <button class=\"btn btn-outline\" data-action=\"open-connectors\" type=\"button\">\u53BB\u8FDE\u63A5\u5668\u72B6\u6001\uFF08\u9884\u7559\uFF09</button>\n          <button class=\"btn btn-outline\" data-action=\"open-logs\" type=\"button\">\u53BB\u65E5\u5FD7\u5BA1\u8BA1\uFF08\u9884\u7559\uFF09</button>\n        </div>\n      </section>\n    </section>\n  ");
}
function renderCatalogPage() {
  var categories = uniqueValues(PRODUCTS.map(function (product) {
    return product.category;
  }));
  var providers = uniqueValues(PRODUCTS.map(function (product) {
    return product.provider;
  }));
  var statuses = uniqueValues(PRODUCTS.map(function (product) {
    return product.status;
  }));
  var filteredProducts = getFilteredProducts();
  dom.main.innerHTML = "\n    <section class=\"page\">\n      <header class=\"page-head\">\n        <h1 class=\"page-title\">\u6570\u636E\u4EA7\u54C1\u76EE\u5F55</h1>\n        <p class=\"page-desc\">\u6D4F\u89C8\u3001\u68C0\u7D22\u5E76\u6309\u5206\u7C7B/\u63D0\u4F9B\u65B9/\u72B6\u6001\u7B5B\u9009\u6570\u636E\u4EA7\u54C1\u3002</p>\n      </header>\n      ".concat(renderNotice(), "\n\n      <section class=\"section\">\n        <h2 class=\"section-title\">\u68C0\u7D22\u4E0E\u7B5B\u9009</h2>\n        <div class=\"filters\">\n          <input\n            class=\"field-input\"\n            data-filter-group=\"catalog\"\n            name=\"keyword\"\n            placeholder=\"\u641C\u7D22\u4EA7\u54C1\u540D\u79F0\u6216\u63CF\u8FF0\"\n            value=\"").concat(escapeHtml(state.catalogFilters.keyword), "\"\n          />\n          <select class=\"field-select\" data-filter-group=\"catalog\" name=\"category\">\n            ").concat(buildSelectOptions("全部分类", categories, state.catalogFilters.category), "\n          </select>\n          <select class=\"field-select\" data-filter-group=\"catalog\" name=\"provider\">\n            ").concat(buildSelectOptions("全部提供方", providers, state.catalogFilters.provider), "\n          </select>\n          <select class=\"field-select\" data-filter-group=\"catalog\" name=\"status\">\n            ").concat(buildSelectOptions("全部状态", statuses, state.catalogFilters.status), "\n          </select>\n        </div>\n\n        ").concat(filteredProducts.length === 0 ? '<p class="empty">没有匹配的数据产品，请调整筛选条件后重试。</p>' : "<div class=\"product-list\">\n                ".concat(filteredProducts.map(function (product) {
    return renderProductItem(product);
  }).join(""), "\n              </div>"), "\n      </section>\n    </section>\n  ");
}
function renderProductItem(product) {
  return "\n    <article class=\"product-item\">\n      <img src=\"".concat(escapeHtml(product.imageUrl), "\" alt=\"").concat(escapeHtml(product.name), "\" />\n      <div>\n        <h3>").concat(escapeHtml(product.name), "</h3>\n        <p>").concat(escapeHtml(product.description), "</p>\n        <p class=\"meta-line\">\n          \u63D0\u4F9B\u65B9\uFF1A").concat(escapeHtml(product.provider), " \uFF5C \u5206\u7C7B\uFF1A").concat(escapeHtml(product.category), " \uFF5C \u4EA4\u4ED8\u65B9\u5F0F\uFF1A").concat(escapeHtml(product.deliveryMethod), "\n        </p>\n        <p class=\"meta-line\">\n          \u4EF7\u683C\uFF1A").concat(escapeHtml(product.price), " \uFF5C \u72B6\u6001\uFF1A").concat(renderStatusBadge(product.status), "\n        </p>\n        <div class=\"actions\">\n          <button class=\"btn btn-outline\" data-action=\"view-product\" data-id=\"").concat(escapeHtml(product.id), "\" type=\"button\">\n            \u67E5\u770B\u8BE6\u60C5\n          </button>\n          <button\n            class=\"btn btn-primary\"\n            data-action=\"apply-product\"\n            data-id=\"").concat(escapeHtml(product.id), "\"\n            type=\"button\"\n            ").concat(product.status === "上线" ? "" : "disabled", "\n          >\n            \u53D1\u8D77\u7533\u8BF7\n          </button>\n        </div>\n      </div>\n    </article>\n  ");
}
function renderProductDetailPage(productId) {
  var product = getProductById(productId);
  if (!product) {
    dom.main.innerHTML = "\n      <section class=\"page\">\n        <header class=\"page-head\">\n          <h1 class=\"page-title\">\u6570\u636E\u4EA7\u54C1\u8BE6\u60C5</h1>\n        </header>\n        <p class=\"empty\">\u672A\u627E\u5230\u8BE5\u4EA7\u54C1\u4FE1\u606F\uFF0C\u8BF7\u8FD4\u56DE\u76EE\u5F55\u91CD\u65B0\u9009\u62E9\u3002</p>\n        <div class=\"actions\">\n          <button class=\"btn btn-outline\" data-action=\"back-catalog\" type=\"button\">\u8FD4\u56DE\u76EE\u5F55</button>\n        </div>\n      </section>\n    ";
    return;
  }
  dom.main.innerHTML = "\n    <section class=\"page\">\n      <header class=\"page-head\">\n        <h1 class=\"page-title\">\u6570\u636E\u4EA7\u54C1\u8BE6\u60C5</h1>\n        <p class=\"page-desc\">\u67E5\u770B\u4EA7\u54C1\u5B8C\u6574\u4FE1\u606F\uFF0C\u5E76\u51B3\u5B9A\u662F\u5426\u53D1\u8D77\u4F7F\u7528\u7533\u8BF7\u3002</p>\n      </header>\n      ".concat(renderNotice(), "\n\n      <section class=\"section\">\n        <div class=\"detail-layout\">\n          <img class=\"detail-image\" src=\"").concat(escapeHtml(product.imageUrl), "\" alt=\"").concat(escapeHtml(product.name), "\" />\n          <div>\n            <h2 class=\"section-title\">").concat(escapeHtml(product.name), "</h2>\n            <dl class=\"detail-grid\">\n              <dt>\u4EA7\u54C1\u7F16\u53F7</dt><dd>").concat(escapeHtml(product.id), "</dd>\n              <dt>\u63D0\u4F9B\u65B9</dt><dd>").concat(escapeHtml(product.provider), "</dd>\n              <dt>\u5206\u7C7B</dt><dd>").concat(escapeHtml(product.category), "</dd>\n              <dt>\u4EA4\u4ED8\u65B9\u5F0F</dt><dd>").concat(escapeHtml(product.deliveryMethod), "</dd>\n              <dt>\u4EF7\u683C</dt><dd>").concat(escapeHtml(product.price), "</dd>\n              <dt>\u72B6\u6001</dt><dd>").concat(renderStatusBadge(product.status), "</dd>\n            </dl>\n            <p class=\"section-text\" style=\"margin-top: 12px;\">").concat(escapeHtml(product.description), "</p>\n            <p class=\"section-text\" style=\"margin-top: 10px;\">\n              \u4F7F\u7528\u9650\u5236\uFF1A").concat(escapeHtml(product.usageLimit), "\n            </p>\n            <div class=\"actions\" style=\"margin-top: 14px;\">\n              <button class=\"btn btn-outline\" data-action=\"back-catalog\" type=\"button\">\u8FD4\u56DE\u76EE\u5F55</button>\n              <button\n                class=\"btn btn-primary\"\n                data-action=\"apply-product\"\n                data-id=\"").concat(escapeHtml(product.id), "\"\n                type=\"button\"\n                ").concat(product.status === "上线" ? "" : "disabled", "\n              >\n                \u53D1\u8D77\u7533\u8BF7\n              </button>\n            </div>\n          </div>\n        </div>\n      </section>\n    </section>\n  ");
}
function renderApplyPage(productId) {
  var product = getProductById(productId);
  if (!product) {
    dom.main.innerHTML = "\n      <section class=\"page\">\n        <header class=\"page-head\">\n          <h1 class=\"page-title\">\u4F7F\u7528\u7533\u8BF7</h1>\n        </header>\n        <p class=\"empty\">\u76EE\u6807\u4EA7\u54C1\u4E0D\u5B58\u5728\uFF0C\u8BF7\u8FD4\u56DE\u4EA7\u54C1\u76EE\u5F55\u91CD\u65B0\u53D1\u8D77\u7533\u8BF7\u3002</p>\n        <div class=\"actions\">\n          <button class=\"btn btn-outline\" data-action=\"back-catalog\" type=\"button\">\u8FD4\u56DE\u76EE\u5F55</button>\n        </div>\n      </section>\n    ";
    return;
  }
  dom.main.innerHTML = "\n    <section class=\"page\">\n      <header class=\"page-head\">\n        <h1 class=\"page-title\">\u4F7F\u7528\u7533\u8BF7</h1>\n        <p class=\"page-desc\">\u8BF7\u586B\u5199\u4F7F\u7528\u76EE\u7684\u3001\u671F\u9650\u4E0E\u8303\u56F4\uFF0C\u63D0\u4EA4\u540E\u53EF\u5728\u201C\u6211\u7684\u7533\u8BF7\u201D\u4E2D\u8FFD\u8E2A\u72B6\u6001\u3002</p>\n      </header>\n      ".concat(renderNotice(), "\n\n      <section class=\"section\">\n        <form id=\"apply-form\" data-product-id=\"").concat(escapeHtml(product.id), "\" class=\"form-grid\">\n          <label class=\"field-label\">\n            \u4EA7\u54C1\u540D\u79F0\n            <input class=\"field-input\" type=\"text\" value=\"").concat(escapeHtml(product.name), "\" readonly />\n          </label>\n          <label class=\"field-label\">\n            \u7533\u8BF7\u7528\u9014\n            <textarea class=\"field-textarea\" name=\"purpose\" placeholder=\"\u4F8B\u5982\uFF1A\u7528\u4E8E\u4F01\u4E1A\u98CE\u63A7\u51C6\u5165\u6821\u9A8C\"></textarea>\n          </label>\n          <label class=\"field-label\">\n            \u4F7F\u7528\u671F\u9650\n            <input class=\"field-input\" name=\"duration\" type=\"text\" placeholder=\"\u4F8B\u5982\uFF1A6 \u4E2A\u6708\" />\n          </label>\n          <label class=\"field-label\">\n            \u4F7F\u7528\u8303\u56F4\n            <input class=\"field-input\" name=\"scope\" type=\"text\" placeholder=\"\u4F8B\u5982\uFF1A\u5185\u90E8\u98CE\u63A7\u7CFB\u7EDF\" />\n          </label>\n          <label class=\"field-label\">\n            \u8865\u5145\u8BF4\u660E\n            <textarea class=\"field-textarea\" name=\"note\" placeholder=\"\u53EF\u9009\uFF1A\u8865\u5145\u6280\u672F\u65B9\u6848\u3001\u4F7F\u7528\u8FB9\u754C\u7B49\"></textarea>\n          </label>\n          <div class=\"actions\">\n            <button class=\"btn btn-outline\" data-action=\"back-catalog\" type=\"button\">\u8FD4\u56DE\u76EE\u5F55</button>\n            <button class=\"btn btn-primary\" type=\"submit\">\u63D0\u4EA4\u7533\u8BF7</button>\n          </div>\n        </form>\n      </section>\n    </section>\n  ");
}
function renderApplicationsPage() {
  var visibleApplications = getVisibleApplications();

  // 如果当前选中的申请不在可见列表中，自动切换到第一条。
  // 兼容写法：避免使用 Array.some。
  var selectedExists = false;
  for (var i = 0; i < visibleApplications.length; i += 1) {
    if (visibleApplications[i].id === state.selectedApplicationId) {
      selectedExists = true;
      break;
    }
  }
  if (!selectedExists) {
    state.selectedApplicationId = visibleApplications[0] ? visibleApplications[0].id : "";
  }

  // 兼容写法：避免使用 Array.find。
  var selectedApplication = null;
  for (var _i = 0; _i < visibleApplications.length; _i += 1) {
    if (visibleApplications[_i].id === state.selectedApplicationId) {
      selectedApplication = visibleApplications[_i];
      break;
    }
  }
  dom.main.innerHTML = "\n    <section class=\"page\">\n      <header class=\"page-head\">\n        <h1 class=\"page-title\">\u6211\u7684\u7533\u8BF7</h1>\n        <p class=\"page-desc\">\u67E5\u770B\u7533\u8BF7\u7F16\u53F7\u3001\u63D0\u4EA4\u65F6\u95F4\u3001\u5F53\u524D\u72B6\u6001\uFF0C\u5E76\u53EF\u67E5\u770B\u6BCF\u6761\u7533\u8BF7\u8BE6\u60C5\u3002</p>\n      </header>\n      ".concat(renderNotice(), "\n\n      <section class=\"section\">\n        <h2 class=\"section-title\">\u7533\u8BF7\u5217\u8868</h2>\n        ").concat(visibleApplications.length === 0 ? '<p class="empty">当前没有可查看的申请记录。</p>' : "<div class=\"data-table-wrap\">\n                <table class=\"data-table\">\n                  <thead>\n                    <tr>\n                      <th>\u7533\u8BF7\u7F16\u53F7</th>\n                      <th>\u4EA7\u54C1\u540D\u79F0</th>\n                      <th>\u63D0\u4EA4\u65F6\u95F4</th>\n                      <th>\u5F53\u524D\u72B6\u6001</th>\n                      <th>\u64CD\u4F5C</th>\n                    </tr>\n                  </thead>\n                  <tbody>\n                    ".concat(visibleApplications.map(function (application) {
    var product = getProductById(application.productId);
    return "\n                          <tr>\n                            <td>".concat(escapeHtml(application.id), "</td>\n                            <td>").concat(escapeHtml(product ? product.name : application.productId), "</td>\n                            <td>").concat(escapeHtml(application.submittedAt), "</td>\n                            <td>").concat(renderStatusBadge(application.status), "</td>\n                            <td>\n                              <button\n                                class=\"btn btn-outline\"\n                                data-action=\"view-application\"\n                                data-id=\"").concat(escapeHtml(application.id), "\"\n                                type=\"button\"\n                              >\n                                \u67E5\u770B\u8BE6\u60C5\n                              </button>\n                            </td>\n                          </tr>\n                        ");
  }).join(""), "\n                  </tbody>\n                </table>\n              </div>"), "\n      </section>\n\n      ").concat(selectedApplication ? renderApplicationDetail(selectedApplication) : '<section class="section"><p class="section-text">请选择一条申请查看详情。</p></section>', "\n    </section>\n  ");
}
function renderApplicationDetail(application) {
  var product = getProductById(application.productId);
  return "\n    <section class=\"section\">\n      <h2 class=\"section-title\">\u7533\u8BF7\u8BE6\u60C5</h2>\n      <dl class=\"detail-grid\">\n        <dt>\u7533\u8BF7\u7F16\u53F7</dt><dd>".concat(escapeHtml(application.id), "</dd>\n        <dt>\u4EA7\u54C1\u4FE1\u606F</dt><dd>").concat(escapeHtml(product ? product.name : application.productId), "</dd>\n        <dt>\u7533\u8BF7\u7528\u9014</dt><dd>").concat(escapeHtml(application.purpose), "</dd>\n        <dt>\u4F7F\u7528\u671F\u9650</dt><dd>").concat(escapeHtml(application.duration), "</dd>\n        <dt>\u4F7F\u7528\u8303\u56F4</dt><dd>").concat(escapeHtml(application.scope), "</dd>\n        <dt>\u8865\u5145\u8BF4\u660E</dt><dd>").concat(escapeHtml(application.note || "无"), "</dd>\n        <dt>\u63D0\u4EA4\u65F6\u95F4</dt><dd>").concat(escapeHtml(application.submittedAt), "</dd>\n        <dt>\u72B6\u6001\u4FE1\u606F</dt><dd>").concat(renderStatusBadge(application.status), "</dd>\n        <dt>\u5BA1\u6279\u610F\u89C1</dt><dd>").concat(escapeHtml(application.reviewComment || "暂无"), "</dd>\n      </dl>\n    </section>\n  ");
}
function renderConnectorsPage() {
  dom.main.innerHTML = "\n    <section class=\"page\">\n      <header class=\"page-head\">\n        <h1 class=\"page-title\">\u8FDE\u63A5\u5668\u72B6\u6001\uFF08\u9884\u7559\uFF09</h1>\n        <p class=\"page-desc\">\u5C55\u793A\u8FDE\u63A5\u5668\u5728\u7EBF\u72B6\u6001\u3001\u8FD0\u884C\u6307\u6807\u548C\u6700\u8FD1\u544A\u8B66\u3002</p>\n      </header>\n      ".concat(renderNotice(), "\n\n      <section class=\"section\">\n        <h2 class=\"section-title\">\u8FDE\u63A5\u5668\u5217\u8868</h2>\n        <div class=\"data-table-wrap\">\n          <table class=\"data-table\">\n            <thead>\n              <tr>\n                <th>\u8FDE\u63A5\u5668\u7F16\u53F7</th>\n                <th>\u8FDE\u63A5\u5668\u540D\u79F0</th>\n                <th>\u5728\u7EBF\u72B6\u6001</th>\n                <th>\u541E\u5410\u91CF</th>\n                <th>\u9519\u8BEF\u7387</th>\n                <th>\u6700\u8FD1\u544A\u8B66</th>\n              </tr>\n            </thead>\n            <tbody>\n              ").concat(CONNECTORS.map(function (connector) {
    return "\n                  <tr>\n                    <td>".concat(escapeHtml(connector.id), "</td>\n                    <td>").concat(escapeHtml(connector.name), "</td>\n                    <td>").concat(renderStatusBadge(connector.status), "</td>\n                    <td>").concat(escapeHtml(connector.throughput), "</td>\n                    <td>").concat(escapeHtml(connector.errorRate), "</td>\n                    <td>").concat(escapeHtml(connector.latestAlert), "</td>\n                  </tr>\n                ");
  }).join(""), "\n            </tbody>\n          </table>\n        </div>\n      </section>\n    </section>\n  ");
}
function renderLogsPage() {
  var actionOptions = uniqueValues(AUDIT_LOGS.map(function (log) {
    return log.action;
  }));
  var filteredLogs = getFilteredLogs();
  dom.main.innerHTML = "\n    <section class=\"page\">\n      <header class=\"page-head\">\n        <h1 class=\"page-title\">\u65E5\u5FD7\u5BA1\u8BA1\uFF08\u9884\u7559\uFF09</h1>\n        <p class=\"page-desc\">\u6309\u5173\u952E\u5B57\u548C\u52A8\u4F5C\u7B5B\u9009\u64CD\u4F5C\u65E5\u5FD7\u3001\u8BBF\u95EE\u65E5\u5FD7\uFF0C\u652F\u6301\u540E\u7EED\u5BA1\u8BA1\u6269\u5C55\u3002</p>\n      </header>\n      ".concat(renderNotice(), "\n\n      <section class=\"section\">\n        <h2 class=\"section-title\">\u65E5\u5FD7\u67E5\u8BE2</h2>\n        <div class=\"filters\" style=\"grid-template-columns: minmax(220px, 2fr) minmax(200px, 1fr);\">\n          <input\n            class=\"field-input\"\n            data-filter-group=\"logs\"\n            name=\"keyword\"\n            placeholder=\"\u641C\u7D22\u7528\u6237\u3001\u5BF9\u8C61\u6216\u7F16\u53F7\"\n            value=\"").concat(escapeHtml(state.logFilters.keyword), "\"\n          />\n          <select class=\"field-select\" data-filter-group=\"logs\" name=\"action\">\n            ").concat(buildSelectOptions("全部动作", actionOptions, state.logFilters.action), "\n          </select>\n        </div>\n\n        ").concat(filteredLogs.length === 0 ? '<p class="empty">没有匹配的日志记录。</p>' : "<div class=\"data-table-wrap\">\n                <table class=\"data-table\">\n                  <thead>\n                    <tr>\n                      <th>\u65E5\u5FD7\u7F16\u53F7</th>\n                      <th>\u7528\u6237</th>\n                      <th>\u52A8\u4F5C</th>\n                      <th>\u5BF9\u8C61</th>\n                      <th>\u65F6\u95F4</th>\n                    </tr>\n                  </thead>\n                  <tbody>\n                    ".concat(filteredLogs.map(function (log) {
    return "\n                          <tr>\n                            <td>".concat(escapeHtml(log.id), "</td>\n                            <td>").concat(escapeHtml(log.user), "</td>\n                            <td>").concat(escapeHtml(log.action), "</td>\n                            <td>").concat(escapeHtml(log.target), "</td>\n                            <td>").concat(escapeHtml(log.time), "</td>\n                          </tr>\n                        ");
  }).join(""), "\n                  </tbody>\n                </table>\n              </div>"), "\n      </section>\n    </section>\n  ");
}
function renderNotFoundPage() {
  dom.main.innerHTML = "\n    <section class=\"page\">\n      <header class=\"page-head\">\n        <h1 class=\"page-title\">\u9875\u9762\u4E0D\u5B58\u5728</h1>\n        <p class=\"page-desc\">\u4F60\u8BBF\u95EE\u7684\u9875\u9762\u8DEF\u5F84\u65E0\u6548\uFF0C\u8BF7\u8FD4\u56DE\u63A7\u5236\u53F0\u7EE7\u7EED\u64CD\u4F5C\u3002</p>\n      </header>\n      <div class=\"actions\">\n        <button class=\"btn btn-primary\" data-action=\"open-dashboard\" type=\"button\">\u8FD4\u56DE\u63A7\u5236\u53F0</button>\n      </div>\n    </section>\n  ";
}

// ==============================
// 数据与业务辅助函数
// ==============================
function getProductById(productId) {
  // 兼容写法：避免使用 Array.find。
  for (var i = 0; i < PRODUCTS.length; i += 1) {
    if (PRODUCTS[i].id === productId) {
      return PRODUCTS[i];
    }
  }
  return null;
}
function getFilteredProducts() {
  var keyword = state.catalogFilters.keyword.toLowerCase();
  var category = state.catalogFilters.category;
  var provider = state.catalogFilters.provider;
  var status = state.catalogFilters.status;
  return PRODUCTS.filter(function (product) {
    var matchesKeyword = !keyword || product.name.toLowerCase().indexOf(keyword) !== -1 || product.description.toLowerCase().indexOf(keyword) !== -1;
    var matchesCategory = !category || product.category === category;
    var matchesProvider = !provider || product.provider === provider;
    var matchesStatus = !status || product.status === status;
    return matchesKeyword && matchesCategory && matchesProvider && matchesStatus;
  });
}
function getVisibleApplications() {
  if (!state.currentUser) {
    return [];
  }

  // 按角色控制可见范围：使用方看自己的，提供方看本机构产品申请，运营方看全部。
  if (state.currentUser.role === "data_user") {
    return state.applications.filter(function (application) {
      return application.submittedBy === state.currentUser.username;
    }).sort(compareByTimeDesc);
  }
  if (state.currentUser.role === "data_provider") {
    // 兼容写法：避免使用 Set。
    var ownProductIdMap = {};
    PRODUCTS.forEach(function (product) {
      if (product.provider === state.currentUser.org) {
        ownProductIdMap[product.id] = true;
      }
    });
    return state.applications.filter(function (application) {
      return ownProductIdMap[application.productId] === true;
    }).sort(compareByTimeDesc);
  }
  return _toConsumableArray(state.applications).sort(compareByTimeDesc);
}
function getFilteredLogs() {
  var keyword = state.logFilters.keyword.toLowerCase();
  var action = state.logFilters.action;
  return AUDIT_LOGS.filter(function (log) {
    var matchesAction = !action || log.action === action;
    var matchesKeyword = !keyword || log.id.toLowerCase().indexOf(keyword) !== -1 || log.user.toLowerCase().indexOf(keyword) !== -1 || log.target.toLowerCase().indexOf(keyword) !== -1;
    return matchesAction && matchesKeyword;
  });
}
function buildApplicationId() {
  var now = new Date();
  var datePart = "".concat(now.getFullYear()).concat(padLeft(now.getMonth() + 1, 2)).concat(padLeft(now.getDate(), 2));
  var prefix = "APP-".concat(datePart);
  var sameDayCount = state.applications.filter(function (application) {
    return application.id.indexOf(prefix) === 0;
  }).length + 1;
  return "APP-".concat(datePart, "-").concat(padLeft(sameDayCount, 3));
}
function formatDateTime(dateObject) {
  var year = dateObject.getFullYear();
  var month = padLeft(dateObject.getMonth() + 1, 2);
  var day = padLeft(dateObject.getDate(), 2);
  var hour = padLeft(dateObject.getHours(), 2);
  var minute = padLeft(dateObject.getMinutes(), 2);
  return "".concat(year, "-").concat(month, "-").concat(day, " ").concat(hour, ":").concat(minute);
}
function padLeft(value, minLength) {
  // 兼容写法：避免使用 String.padStart。
  var text = String(value);
  while (text.length < minLength) {
    text = "0".concat(text);
  }
  return text;
}
function compareByTimeDesc(a, b) {
  return b.submittedAt.localeCompare(a.submittedAt);
}
function uniqueValues(values) {
  // 兼容写法：避免使用 Set。
  var result = [];
  values.forEach(function (value) {
    if (result.indexOf(value) === -1) {
      result.push(value);
    }
  });
  return result;
}
function buildSelectOptions(defaultLabel, options, selectedValue) {
  var firstOption = "<option value=\"\">".concat(escapeHtml(defaultLabel), "</option>");
  var dynamicOptions = options.map(function (optionValue) {
    var selected = optionValue === selectedValue ? "selected" : "";
    return "<option value=\"".concat(escapeHtml(optionValue), "\" ").concat(selected, ">").concat(escapeHtml(optionValue), "</option>");
  }).join("");
  return "".concat(firstOption).concat(dynamicOptions);
}
function renderStatusBadge(status) {
  var className = "badge-muted";
  if (status === "上线" || status === "在线" || status === "审核通过") {
    className = "badge-success";
  } else if (status === "待审核" || status === "维护") {
    className = "badge-warning";
  } else if (status === "下线" || status === "离线" || status === "驳回") {
    className = "badge-danger";
  }
  return "<span class=\"badge ".concat(className, "\">").concat(escapeHtml(status), "</span>");
}
function escapeHtml(value) {
  // 防止用户输入的内容被当成 HTML 执行，提升页面安全性。
  return String(value)
  // 使用 replace + 正则，兼容更多浏览器环境（避免 replaceAll 兼容性问题）。
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function renderNotice() {
  if (!state.notice) {
    return "";
  }
  return "<div class=\"notice ".concat(state.notice.type, "\">").concat(escapeHtml(state.notice.message), "</div>");
}
function showNotice(message, type) {
  state.notice = {
    message: message,
    type: type
  };
  if (noticeTimer) {
    window.clearTimeout(noticeTimer);
  }
  noticeTimer = window.setTimeout(function () {
    state.notice = null;
    renderCurrentRoute();
  }, 3000);
}

// ==============================
// 本地存储辅助函数
// ==============================
function loadSessionFromStorage() {
  var rawValue = window.localStorage.getItem(SESSION_KEY);
  if (!rawValue) {
    state.currentUser = null;
    return;
  }
  try {
    var parsed = JSON.parse(rawValue);
    if (parsed && _typeof(parsed) === "object") {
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
  var rawValue = window.localStorage.getItem(APPLICATIONS_KEY);
  if (!rawValue) {
    // 使用展开语法复制数组，避免直接改动初始常量
    state.applications = INITIAL_APPLICATIONS.map(function (item) {
      return _objectSpread({}, item);
    });
    return;
  }
  try {
    var parsed = JSON.parse(rawValue);
    if (Array.isArray(parsed)) {
      state.applications = parsed;
    } else {
      state.applications = INITIAL_APPLICATIONS.map(function (item) {
        return _objectSpread({}, item);
      });
    }
  } catch (error) {
    state.applications = INITIAL_APPLICATIONS.map(function (item) {
      return _objectSpread({}, item);
    });
  }
}
function saveApplicationsToStorage() {
  window.localStorage.setItem(APPLICATIONS_KEY, JSON.stringify(state.applications));
}
