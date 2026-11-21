# ResumePlusFront —— CLAUDE.md

## 项目概述

ResumePlus 的前端界面，基于 Vue 3 (Composition API) + Vite + Element Plus 构建的在线简历编辑器。提供结构化表单编辑、A4 实时预览、多模板一键切换、AI 诊断面板等功能。

## 技术栈

- **框架**: Vue 3 (Composition API)
- **构建**: Vite
- **UI 库**: Element Plus
- **状态管理**: Pinia
- **路由**: Vue Router
- **HTTP**: Axios ✅ 已接入（请求拦截器自动带 JWT，响应拦截器统一处理 401/403/500）
- **富文本**: 自研轻量 `RichTextEditor`（加粗/斜体/下划线/列表/链接，无 Tiptap 依赖）✅ 已用于教育荣誉、自定义模块
- **拖拽**: 编辑器左栏 `ResumeEditor` 可拖拽分隔条（默认约占工作区 40%，范围随窗口调整，持久化 localStorage）；@dnd-kit（未启动，规划中）
- **数据字典**: `useDictStore`（Pinia 缓存 `/common/dicts`），下拉选项统一走后端字典，不在前端写死
- **图表**: ECharts 6（`BaseChart.vue` 封装，ResizeObserver 自适应），用于运营仪表盘
- **管理员职能**: 登录响应 `userInfo.adminType`（0超级/1运营/2审核/3数据分析师）；`AdminNav` 按职能显隐导航；`/admin/admins` 仅超级（路由守卫 `meta.adminOnly`）

## 项目结构

```
ResumePlusFront/
├── public/                       # 静态资源
├── src/
│   ├── assets/main.css           # 全局样式（应用壳）
│   ├── components/               # 公共组件（editor/forms/share/admin/applicant/recruiter）
│   ├── router/index.js           # 路由配置 + 守卫（登录/角色越权拦截）
│   ├── stores/                   # auth.js（登录态）/ editor.js（编辑器）/ resume.js（简历仓库）/ dict.js（数据字典）
│   ├── constants/keywords.js     # 关键词提示词库（前端展示用）
│   ├── views/
│   │   ├── auth/                 # 登录/注册
│   │   ├── applicant/            # 求职者端
│   │   ├── recruiter/            # 招聘者端
│   │   ├── admin/                # 管理端
│   │   └── share/                # 简历分享页
│   ├── App.vue                   # 根组件
│   └── main.js                   # 入口（Vue + Pinia + Router）
├── index.html
├── package.json
└── vite.config.js
```

## 路由规划

| 路径 | 组件 | 状态 |
|------|------|------|
| `/` | 按登录态+角色重定向（未登录→`/auth/login`） | ✅ |
| `/auth/login` | LoginView.vue | ✅ 已实现 |
| `/auth/register` | RegisterView.vue | ✅ 已实现（求职者/招聘者角色选择，注册即登录） |
| `/applicant/resumes` | ResumeListView.vue | ✅ 已实现 |
| `/applicant/resumes/:id` | ResumeEditor.vue | ✅ 已实现（核心） |
| `/applicant/jobs` | JobMarketView.vue | ✅ 已实现（职位广场 + 投递） |
| `/applicant/applications` | ApplicationTrackView.vue | ✅ 已实现（投递追踪 + 面试） |
| `/share/:code` | ShareView.vue | ✅ 已实现（公开，`meta.public` 放行） |
| `/msg/center` | MessageCenterView.vue | ✅ 已实现（会话列表 + 聊天窗 + 发送） |
| `/pay` | PayView.vue | ✅ 已实现（套餐选购 + 模拟支付 + 我的权益 + 订单） |
| `/profile` | ProfileView.vue | ✅ 已实现（个人中心：头像/性别/出生日期/手机号） |
| `/recruiter/company` | CompanyView.vue | ✅ 已实现（企业四态：草稿/认证中/已认证/已驳回） |
| `/recruiter/jobs` | JobListView.vue | ✅ 已实现（职位列表 + 上下架 + 删除） |
| `/recruiter/jobs/new`、`/recruiter/jobs/:id/edit` | JobFormView.vue | ✅ 已实现（发布/编辑） |
| `/recruiter/applications` | RecruiterInboxView.vue | ✅ 已实现（接收箱 + 快照 + 状态操作 + 收藏 + 面试邀约） |
| `/admin/dashboard` | DashboardView.vue | ✅ 已实现（统计卡片） |
| `/admin/users` | UserManageView.vue | ✅ 已实现（冻结/解冻） |
| `/admin/companies` | CompanyReviewView.vue | ✅ 已实现（企业审核） |
| `/admin/jobs` | JobAdminView.vue | ✅ 已实现（全站职位下架） |
| `/admin/templates` | TemplateManageView.vue | ✅ 已实现（模板 CRUD，configJson 原始 JSON 编辑） |
| `/admin/dicts` | DictManageView.vue | ✅ 已实现（数据字典管理，全站下拉选项） |
| `/admin/admins` | AdminManageView.vue | ✅ 已实现（管理员管理，仅超级管理员，按职能分配） |

## 简历编辑器组件规划

```
ResumeEditor.vue                   # 主页面（ToolBar + 左表单 + 右预览）
├── ToolBar.vue                    # 返回 / 标题 / 模板切换 / 保存状态
├── ModulePanel.vue                # 左侧编辑面板（el-tabs 切换 6 模块）
│   ├── BasicInfoForm.vue          # 基本信息（BASIC，含求职意向分组 intent）
│   ├── WorkForm.vue               # 工作经历（WORK — 可多条）
│   ├── EducationForm.vue          # 教育经历（EDU — 专业手动输入 + 学历/学习形式字典 + 单个荣誉奖项富文本）
│   ├── ProjectForm.vue            # 项目经历（PROJECT — 可多条）
│   ├── SkillForm.vue              # 专业技能（SKILL — 可多条）
│   └── CustomForm.vue             # 自定义模块（CUSTOM — 标题+富文本，可加证书/语言/爱好）
├── PreviewCanvas.vue              # 右侧 A4 实时预览（复用 ResumeRender）
├── AIDiagnosisPanel.vue           # AI 诊断浮窗：评分环 + 5 维度条 + 建议列表 + 润色
├── ScoreGauge.vue                 # 分数环（el-progress circle）
├── RichTextEditor.vue             # 自研轻量富文本（contenteditable + execCommand）
├── KeywordInput.vue               # 关键词提示输入框（focus 弹 chips 点击填入，词库 constants/keywords.js）
├── share/ResumeRender.vue         # 纯渲染组件（props: basic/work/edu/project/skill/custom/templateConfig），按 layoutType 渲染 3 种布局
├── share/ResumeSections.vue       # 通用内容区块（ResumeRender 拆出，工作/教育/项目/技能/自定义）
└── stores/editor.js               # 编辑器状态 store（模块数据/脏标记/自动保存/模板）
```

**数据流**：表单直接绑定 `editor` store 的 `modules[moduleType]` → `ResumeEditor.vue` 顶层 `watch(deep)` 捕获变更 → 防抖自动保存（模块走 `updateContent`，元信息走 `updateResume`）。Store **按模块粒度**跟踪修改版本（meta 单独一份），串行提交快照，**只发送有改动的模块**；部分成功只推进成功模块的版本，失败的模块下次单独重发。关闭/刷新标签页时 `beforeunload` 触发 `fetch keepalive` 兜底直发并弹出离开确认。所有最新修改保存成功后才显示成功状态；失败保留未保存状态。

**分享页**：`views/share/ShareView.vue` 调用 `POST /share/query`（密码/过期校验）→ 拿 `{ title, modules, templateConfig }` → 喂给 `ResumeRender` 渲染。导出 PDF：`exportResume(id)` 拿 Blob 触发下载。

**路由守卫**：`meta.public` 放行公开路由（`/share/:code`）；`meta.requiresAuth` 校验登录，未登录访问受保护页 → 弹去 `/auth/login?redirect=...`；`/` 未登录 → 直接 `/auth/login`，已登录按 `userInfo.userType` 角色分流（3→/admin/dashboard、2→/recruiter/jobs、1→/applicant/resumes）；越权访问他角色前缀 → 弹回自己落地页。

**招聘者端**：`RecruiterNav.vue` 顶部导航（企业信息/职位管理/简历接收箱/退出）；`CompanyView.vue` 四态状态机（行业/规模/性质为**字典下拉**，存 code）；`JobListView.vue` 查企业认证状态——未认证/审核中/被驳回时显示引导 banner + 禁用「发布职位」；`JobFormView.vue` 进入时校验认证，未通过跳企业页；`RecruiterInboxView.vue` 详情弹窗用 `ResumeRender` 渲染投递快照（支持 CUSTOM 模块）。**权益在界面的体现**：无 `canViewPhone` 权益时详情弹窗手机号显示 `138****5678`；每日查看超限/职位数超限时后端返回 4029/4001，弹窗提示原因（`openDetail`/`handleSave` 已处理非 200 错误）。

**求职者端**：`ApplicantNav.vue` 顶部导航（简历仓库/职位广场/投递追踪/退出）；`ResumeListView.vue` 简历仓库（新建弹窗选模板——VIP 模板对未解锁用户禁用 + 置顶标记 + 置顶/取消置顶）；`JobMarketView.vue` 职位广场（搜索 + 投递弹窗选简历）；`ApplicationTrackView.vue` 投递追踪（状态 + 面试安排）。

## 数据流

```
用户编辑 ModulePanel 表单
  → Pinia store (editor.js) 更新
    → PreviewCanvas 实时渲染（复用 share/ResumeRender，A4 原始尺寸，空间不足时滚动）
      → ResumeRender: store 数据 + 模板 CSS 变量 → 渲染
    → 自动保存（防抖 500ms）→ PUT /applicant/resumes/{id}/content
    → AIDiagnosisPanel → POST /applicant/diagnosis/{id}/score
```

## 模板渲染

模板 = **布局（layoutType）× 配色（colors）× 字体（font）× 页边距（layout）**，`configJson` 驱动：

- **布局**：`layoutType` = `classic`（经典单栏）/ `banner`（顶部横幅）/ `sidebar`（侧边栏双栏）；`ResumeRender.vue` 按布局分支渲染不同 DOM + CSS
  - classic / banner：头部（姓名/求职意向/联系方式）+ `ResumeSections` 单栏内容
  - sidebar：左侧深色栏（`--color-header-bg`，放姓名/联系方式/技能/自定义）+ 右侧主栏（工作/教育/项目）
- **配色**：`colors.primary/text/background/sectionTitle/headerBg`（`headerBg` 仅横幅/侧栏用，默认取 primary）→ CSS 变量注入
- 切换模板 = 替换布局分支 + CSS 变量值

```javascript
previewRoot.style.setProperty('--color-primary', config.colors.primary)
// banner/sidebar 布局：previewRoot.style.setProperty('--color-header-bg', config.colors.headerBg)
// 布局由 config.layoutType 决定，切换模板时 ResumeRender 重渲染
```

## 后端 API 对接（已实现）

`src/api/request.js`：axios 实例（`baseURL = VITE_API_BASE_URL || ''`，dev 走 Vite 代理）+ 认证专用裸实例 `authRequest`（仅附加 Authorization 头、无响应拦截器，供 refresh/logout 用，避免拦截器递归）。

```javascript
const request = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || '', timeout: 15000 })
// 请求拦截器：自动带 JWT Token（Authorization: Bearer xxx）
// 响应拦截器：
//   - 401（HTTP 或 body code=401）→ 先静默刷新：tryRefresh()（Promise 单例，并发只发一次）
//     POST /auth/refresh { refreshToken } → 成功则 saveToken 双写 localStorage → 重放原请求（__retried 标记防死循环）
//     失败（或 /auth/* 接口自身的 401）→ 登出 + 弹「登录状态失效」+ 跳 /auth/login（并发去重）
//   - 403 → 权限不足；500 → 服务器异常；其余显示后端 message
```

核心接口文件（`src/api/` 目录）：
- `auth.js` → `/auth/**`（登录/注册/验证码/改密/刷新/登出，后两者走 `authRequest`）
- `resume.js` → `/applicant/resumes/**`（CRUD + 置顶 + 导出 PDF + 分享）
- `template.js` → `/common/templates`
- `diagnosis.js` → `/applicant/diagnosis/**`（评分/润色）
- `job.js` → `/recruiter/**` + `/common/jobs`
- `application.js` → `/applicant/applications` + `/recruiter/applications`
- `company.js` → `/recruiter/company`
- `share.js` → `/share/**`
- `message.js` → `/msg/**`
- `admin.js` → `/admin/**`
- `pay.js` → `/pay/**`（套餐/下单/模拟支付/我的订单/会员权益）
- `dict.js` → `/common/dicts` + `/admin/dicts`（数据字典）
- `user.js` → `/user/profile` + `/user/avatar`（个人中心）

## 简历模块数据

| 模块 | Code | 类型 | 核心字段 |
|------|------|------|---------|
| BASIC | 1 | 基础信息 | name, phone, email, location, **intent{status, city, position, salary}（求职意向）** |
| WORK | 2 | 工作经历 | items[] → company, position, startDate, endDate, description（富文本HTML） |
| EDU | 3 | 教育经历 | items[] → school, major（手动输入）, degree, studyType（学历和学习形式走字典）, startDate, endDate；模块根级 **honors（全部教育记录下方共用的一个富文本框）** |
| PROJECT | 4 | 项目经历 | items[] → name, role, url, description（富文本HTML）, highlights[] |
| SKILL | 5 | 专业技能 | items[] → category, skills[{name, level(1-5)}] |
| CUSTOM | 6 | 自定义模块 | items[] → **title, content（富文本HTML）**（证书/语言/爱好等任意区块） |

> 富文本字段（`description` / `honors` / `content`）为 HTML，渲染用 `utils/sanitize.js` 净化后 `v-html`。
> 期望岗位与意向城市仅手动输入；当前状态使用标签单选。富文本工具栏支持撤销、重做、加粗、斜体、下划线、对齐、列表、缩进、链接和清除格式。教育经历不设置学校标签，荣誉奖项在教育经历标签页底部共用一个编辑框，数据存于模块根级 honors，每条教育记录内没有荣誉字段，不再提供独立模块。名称输入框随文字实际宽度收缩，并保留左右内边距；编辑图标紧随其后。名称后保留保存状态。编辑器固定按 A4 原始尺寸展示，不提供缩放控件；空间不足时滚动查看。工作、教育、项目和技能分类卡片标题仅在对应名称非空时显示，并随名称实时更新。“求职意向”分界线文字居中。AI 诊断本轮未调整。

## 开发命令

```bash
npm install            # 安装依赖
npm run dev            # 启动开发服务器（端口 5173）
npm run build          # 生产构建
npm run preview        # 预览构建结果
```

## Vite 代理配置（与后端联调）

```javascript
server: {
  proxy: {
    '/auth':        { target: 'http://localhost:8080', changeOrigin: true },
    '/common':      { target: 'http://localhost:8080', changeOrigin: true },
    '/applicant':   { target: 'http://localhost:8080', changeOrigin: true },
    '/recruiter':   { target: 'http://localhost:8080', changeOrigin: true },
    '/admin':       { target: 'http://localhost:8080', changeOrigin: true },
    '/pay':         { target: 'http://localhost:8080', changeOrigin: true },
    '/msg':         { target: 'http://localhost:8080', changeOrigin: true },
    '/share':       { target: 'http://localhost:8080', changeOrigin: true },
    '/ws':          { target: 'ws://localhost:8080', ws: true },  // WebSocket 实时推送
  }
}
```

## 📌 开发守则

### 文档同步（务必遵守）

前端 API 对接相关变更需同步更新后端文档：

| 变更类型 | 需同步的文档 |
|:---|:---|
| 新增/修改 API 调用 | `../docs/设计/API 文档.md` — 对应接口说明 |
| 修改请求/响应处理逻辑 | `../docs/设计/API 文档.md` — 响应格式说明 |
