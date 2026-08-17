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
- **富文本**: Tiptap（未启动，规划中）
- **拖拽**: @dnd-kit（未启动，规划中）

## 项目结构

```
ResumePlusFront/
├── public/                       # 静态资源
├── src/
│   ├── assets/main.css           # 全局样式（应用壳）
│   ├── components/               # 公共组件（editor/forms/share/admin/applicant/recruiter）
│   ├── router/index.js           # 路由配置 + 守卫（登录/角色越权拦截）
│   ├── stores/                   # auth.js（登录态）/ editor.js（编辑器）/ resume.js（简历仓库）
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
| `/recruiter/company` | CompanyView.vue | ✅ 已实现（企业四态：草稿/认证中/已认证/已驳回） |
| `/recruiter/jobs` | JobListView.vue | ✅ 已实现（职位列表 + 上下架 + 删除） |
| `/recruiter/jobs/new`、`/recruiter/jobs/:id/edit` | JobFormView.vue | ✅ 已实现（发布/编辑） |
| `/recruiter/applications` | RecruiterInboxView.vue | ✅ 已实现（接收箱 + 快照 + 状态操作 + 收藏 + 面试邀约） |
| `/admin/dashboard` | DashboardView.vue | ✅ 已实现（统计卡片） |
| `/admin/users` | UserManageView.vue | ✅ 已实现（冻结/解冻） |
| `/admin/companies` | CompanyReviewView.vue | ✅ 已实现（企业审核） |
| `/admin/jobs` | JobAdminView.vue | ✅ 已实现（全站职位下架） |
| `/admin/templates` | TemplateManageView.vue | ✅ 已实现（模板 CRUD） |

## 简历编辑器组件规划

```
ResumeEditor.vue                   # 主页面（ToolBar + 左表单 + 右预览）
├── ToolBar.vue                    # 返回 / 标题 / 模板切换 / 保存状态
├── ModulePanel.vue                # 左侧编辑面板（el-tabs 切换 5 模块）
│   ├── BasicInfoForm.vue          # 基本信息（BASIC）
│   ├── WorkForm.vue               # 工作经历（WORK — 可多条）
│   ├── EducationForm.vue          # 教育经历（EDU — 可多条）
│   ├── ProjectForm.vue            # 项目经历（PROJECT — 可多条）
│   └── SkillForm.vue              # 专业技能（SKILL — 可多条）
├── PreviewCanvas.vue              # 右侧 A4 实时预览（复用 ResumeRender）
├── AIDiagnosisPanel.vue           # AI 诊断浮窗：评分环 + 5 维度条 + 建议列表 + 润色
├── ScoreGauge.vue                 # 分数环（el-progress circle）
├── share/ResumeRender.vue         # 纯渲染组件（props: basic/work/edu/project/skill/templateConfig），编辑器预览 + 分享页共用
└── stores/editor.js               # 编辑器状态 store（模块数据/脏标记/自动保存/模板）
```

**数据流**：表单直接绑定 `editor` store 的 `modules[moduleType]` → `ResumeEditor.vue` 顶层 `watch(deep)` 捕获变更 → 防抖 500ms 自动保存（模块走 `updateContent`，标题走 `updateResume`）。

**分享页**：`views/share/ShareView.vue` 调用 `POST /share/query`（密码/过期校验）→ 拿 `{ title, modules, templateConfig }` → 喂给 `ResumeRender` 渲染。导出 PDF：`exportResume(id)` 拿 Blob 触发下载。

**路由守卫**：`meta.public` 放行公开路由（`/share/:code`）；`meta.requiresAuth` 校验登录，未登录访问受保护页 → 弹去 `/auth/login?redirect=...`；`/` 未登录 → 直接 `/auth/login`，已登录按 `userInfo.userType` 角色分流（3→/admin/dashboard、2→/recruiter/jobs、1→/applicant/resumes）；越权访问他角色前缀 → 弹回自己落地页。

**招聘者端**：`RecruiterNav.vue` 顶部导航（企业信息/职位管理/简历接收箱/退出）；`CompanyView.vue` 四态状态机；`JobFormView.vue` 区分新建(`/new`)与编辑(`/:id/edit`)；`RecruiterInboxView.vue` 详情弹窗用 `ResumeRender` 渲染投递快照。**权益在界面的体现**：无 `canViewPhone` 权益时详情弹窗手机号显示 `138****5678`；每日查看超限/职位数超限时后端返回 4029/4001，弹窗提示原因（`openDetail`/`handleSave` 已处理非 200 错误）。

**求职者端**：`ApplicantNav.vue` 顶部导航（简历仓库/职位广场/投递追踪/退出）；`ResumeListView.vue` 简历仓库（新建弹窗选模板——VIP 模板对未解锁用户禁用 + 置顶标记 + 置顶/取消置顶）；`JobMarketView.vue` 职位广场（搜索 + 投递弹窗选简历）；`ApplicationTrackView.vue` 投递追踪（状态 + 面试安排）。

## 数据流

```
用户编辑 ModulePanel 表单
  → Pinia store (editor.js) 更新
    → PreviewCanvas 实时渲染（复用 share/ResumeRender，A4 窄屏按比例缩放）
      → ResumeRender: store 数据 + 模板 CSS 变量 → 渲染
    → 自动保存（防抖 500ms）→ PUT /applicant/resumes/{id}/content
    → AIDiagnosisPanel → POST /applicant/diagnosis/{id}/score
```

## 模板渲染

基于 CSS 变量注入，不切换 DOM 结构：

```javascript
// 用户选择模板 → 获取 template.configJson
previewRoot.style.setProperty('--font-family', config.font.family)
previewRoot.style.setProperty('--color-primary', config.colors.primary)
previewRoot.style.setProperty('--font-size', config.font.size)
// 切换模板 = 替换 CSS 变量值，DOM 和数据不变
```

## 后端 API 对接（已实现）

`src/api/request.js`：axios 实例（`baseURL = VITE_API_BASE_URL || ''`，dev 走 Vite 代理）。

```javascript
const request = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || '', timeout: 15000 })
// 请求拦截器：自动带 JWT Token（Authorization: Bearer xxx）
// 响应拦截器：
//   - 401（HTTP 或 body code=401）→ 登出 + 弹「登录状态失效」+ 跳 /auth/login（并发去重）
//   - 403 → 权限不足；500 → 服务器异常；其余显示后端 message
```

核心接口文件（`src/api/` 目录）：
- `auth.js` → `/auth/**`（登录/注册/验证码/改密）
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

## 简历模块数据

| 模块 | Code | 类型 | 核心字段 |
|------|------|------|---------|
| BASIC | 1 | 基础信息 | name, title, phone, email, location, summary |
| WORK | 2 | 工作经历 | items[] → company, position, startDate, endDate, description, achievements[] |
| EDU | 3 | 教育经历 | items[] → school, major, degree, startDate, endDate, gpa |
| PROJECT | 4 | 项目经历 | items[] → name, role, techStack[], highlights[], url |
| SKILL | 5 | 专业技能 | items[] → category, skills[{name, level(1-5)}] |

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
| 新增/修改 API 调用 | `ResumePlus API 文档.md` — 对应接口说明 |
| 修改请求/响应处理逻辑 | `ResumePlus API 文档.md` — 响应格式说明 |
