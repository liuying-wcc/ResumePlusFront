# ResumePlusFront —— 前端

> 在线简历编辑与 AI 诊断平台 · 前端界面

---

## 📋 项目简介

ResumePlus 的前端界面，基于 **Vue 3 + Vite + Element Plus** 构建的在线简历编辑器。提供结构化表单编辑、A4 实时预览、多模板一键切换、AI 诊断面板等功能，与后端 Spring Boot API 配合完成简历的增删改查、PDF 导出、AI 评分诊断等全流程操作。

---

## 🧱 技术栈

| 类别 | 技术 | 用途 |
| :--- | :--- | :--- |
| 框架 | Vue 3 (Composition API) | 响应式 UI |
| 构建工具 | Vite | 开发服务器 / 生产构建 |
| UI 组件库 | Element Plus | 表单、按钮、弹窗等基础组件 |
| 状态管理 | Pinia | 全局状态管理（auth / editor / resume / **dict**） |
| 路由管理 | Vue Router | 前端路由（登录 + 角色守卫） |
| HTTP 请求 | Axios ✅ | 与后端 API 通信（JWT 拦截器 + 401 统一处理） |
| 富文本编辑 | 自研轻量 RichTextEditor ✅ | 教育荣誉 / 自定义区块（加粗/斜体/列表/链接） |
| 数据字典 | useDictStore ✅ | 下拉选项统一走后端 `/common/dicts`，不在前端写死 |
| 拖拽排序 | @dnd-kit（未启动，规划中） | 简历模块拖拽排序 |

---

## 📁 项目目录结构

```
ResumePlusFront/
│
├── public/                          # 静态资源
│
├── src/                             # 源码目录
│   ├── assets/main.css              # 全局样式
│   ├── constants/keywords.js        # 关键词提示词库
│   ├── api/                         # Axios 请求封装（request.js + 各业务模块）
│   ├── components/
│   │   ├── editor/                  # 编辑器组件（ModulePanel/PreviewCanvas/ToolBar/AIDiagnosisPanel/RichTextEditor/KeywordInput）
│   │   ├── editor/forms/            # 6 个模块表单（BasicInfo/Work/Education/Project/Skill/Custom）
│   │   ├── share/                   # ResumeRender（3 布局）+ ResumeSections（通用区块）
│   │   └── applicant|recruiter|admin|common/   # 导航/个人中心/引导弹窗等
│   ├── router/index.js              # 路由 + 登录/角色守卫
│   ├── stores/                      # auth / editor / resume / dict（数据字典）
│   ├── utils/                       # sanitize（富文本净化）、websocket 等
│   ├── views/                       # auth / applicant / recruiter / admin / share / common / pay
│   ├── App.vue                      # 根组件（登录态建 WebSocket）
│   └── main.js                      # 入口（Vue + Pinia + Router）
│
├── index.html
├── package.json
└── vite.config.js                   # 开发代理（/auth /common /applicant /recruiter /admin /pay /msg /share /user /uploads /ws）
```

> 完整路由与组件说明见 `ResumePlusFront/CLAUDE.md`。

---

## 🧭 路由设计（已实现）

| 路径 | 组件 | 说明 |
| :--- | :--- | :--- |
| `/` | 重定向 | 按登录态+角色分流（未登录→/auth/login） |
| `/auth/login`、`/auth/register` | LoginView / RegisterView | 登录 / 注册 |
| `/applicant/resumes`、`/:id` | ResumeList / ResumeEditor | 简历仓库 + 编辑器 |
| `/applicant/jobs`、`/applicant/applications` | JobMarket / ApplicationTrack | 职位广场 / 投递追踪 |
| `/recruiter/company`、`/jobs*`、`/applications` | Company / JobList/Form / Inbox | 企业 / 职位 / 接收箱 |
| `/admin/*` | Dashboard/Users/Companies/Jobs/Templates/**Dicts** | 管理后台（含字典管理） |
| `/profile` | ProfileView | 个人中心（头像/性别/出生日期/手机号） |
| `/msg/center`、`/pay`、`/share/:code` | MessageCenter / Pay / Share | 消息 / 会员 / 分享 |

> 守卫：`meta.requiresAuth` 校验登录；按路径前缀（/admin→3、/recruiter→2、/applicant→1）拦越权。

---

## 🧩 简历编辑器架构（核心功能）

编辑器采用**数据驱动渲染**设计，编辑面板只操作数据层，预览画布和 PDF 导出共用同一份数据源。

```
┌─────────────────────────────────────────────────────────┐
│  ToolBar.vue                                            │
│  [模板切换 ▾] [撤销] [重做] [保存中...] [导出 PDF] [AI诊断] │
└───────────────────────┬─────────────────────────────────┘
                        │
┌───────────────────────┼─────────────────────────────────┐
│  ModulePanel.vue      │  PreviewCanvas.vue               │
│  (左侧编辑面板)        │  (右侧 A4 实时预览)               │
│                       │                                  │
│  ┌─────────────────┐  │  ┌────────────────────────────┐  │
│  │ BasicInfoForm   │  │  │  ┌── A4 210mm × 297mm ──┐ │  │
│  │ 姓名 电话 邮箱   │  │  │  │ 张三                    │ │  │
│  │ 头像 所在地 摘要 │  │  │  │ 高级 Java 工程师       │ │  │
│  └─────────────────┘  │  │  │ 电话: 138xxxx8000       │ │  │
│  ┌─────────────────┐  │  │  │ 邮箱: zhangsan@xxx      │ │  │
│  │ WorkForm        │  │  │  │ ─── 工作经历 ───        │ │  │
│  │ 公司 职位 时间   │  │  │  │ 字节跳动 · 高级后端    │ │  │
│  │ 描述 + 业绩列表  │  │  │  │ 2020-03 - 至今         │ │  │
│  └─────────────────┘  │  │  │ 主导订单中心重构...      │ │  │
│  ┌─────────────────┐  │  │  │ ─── 教育经历 ───        │ │  │
│  │ EducationForm   │  │  │  │ 北京大学 本科 计算机    │ │  │
│  └─────────────────┘  │  │  └────────────────────────┘ │  │
│  ┌─────────────────┐  │  │  📄 第 1/1 页              │  │
│  │ ProjectForm     │  │  └────────────────────────────┘  │
│  └─────────────────┘  │                                  │
│  ┌─────────────────┐  │                                  │
│  │ SkillForm       │  │                                  │
│  └─────────────────┘  │                                  │
└───────────────────────┴──────────────────────────────────┘
```

### 数据流

```
用户在 ModulePanel 编辑表单
        │
        ▼
Pinia store (resume.js) 更新
        │
        ├──▶ PreviewCanvas 实时渲染（防抖 300ms）
        │       │
        │       └── TemplateRenderer: 读取 store 数据
        │           + 当前模板配置 → 注入 CSS 变量 → 渲染
        │
        ├──▶ 自动保存（防抖 500ms）
        │       PUT /applicant/resumes/{id}/content
        │
        └──▶ AIDiagnosisPanel 读取 store
                POST /applicant/diagnosis/{id}/score
```

---

## 🎨 模板渲染原理

模板渲染 = **布局（layoutType）× 配色（CSS 变量）× 字体 × 页边距**：

```javascript
// 1. 用户选择模板 → 获取 template.configJson
const config = {
  layoutType: "sidebar",              // classic 单栏 / banner 横幅 / sidebar 侧栏
  font: { family: "'Source Han Serif', serif", size: "14px" },
  colors: { primary: "#1a73e8", text: "#333", headerBg: "#1a73e8" },
  layout: { marginTop: "20mm" }
}

// 2. 配色 → 注入 CSS 变量；布局 → ResumeRender 按 layoutType 分支渲染 DOM
previewRoot.style.setProperty('--color-primary', config.colors.primary)
previewRoot.style.setProperty('--color-header-bg', config.colors.headerBg) // banner/sidebar 用

// 3. 切换模板 = 换布局分支 + 换 CSS 变量值
```

- `ResumeRender.vue`：classic/banner 头部（姓名/求职意向/联系方式）+ 内容单栏；sidebar 左侧深色栏（技能/自定义）+ 右侧主内容
- 渲染器拆出 `ResumeSections.vue`（工作/教育/项目/技能/自定义通用区块）
- PDF 导出（后端 Playwright）同步支持三种布局

---

## 🔗 与后端 API 对接

### Axios 实例（已实现）

```javascript
// src/api/request.js
import axios from 'axios'

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api', // dev 走 Vite /api 代理
  timeout: 15000,
})

// 请求拦截器：自动携带 JWT Token
request.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// HTTP 401 / body code=401 → 静默刷新并重试一次；仅刷新凭证失效时退出登录。
```

开发环境中，页面 `/applicant/...`、`/auth/login` 等由 Vue Router 处理，API 请求统一以 `/api` 开头。Vite 转发到 8080 时去除 `/api`，避免刷新页面后直接收到后端 401 JSON。编辑器卸载保存也使用同一 API 前缀；`/uploads` 和 `/ws` 保留专用代理。生产环境继续使用 `.env.production` 的 `/api/v1`，反向代理需去除该前缀。

刷新超时、断网、服务异常或限流时保留 token；只有 Refresh Token 明确失效或缺失才清理登录。单页共享刷新 Promise，支持 Web Locks 的浏览器还会协调同源标签页；迟到的旧 401 优先使用已刷新的 token。重新登录和登出会更新会话标识，防止旧刷新响应覆盖新会话或恢复已登出的登录状态。

认证回归检查：`npm run test:auth`，无需安装额外测试依赖。

### 核心接口

```javascript
// src/api/resume.js
import request from './request'

// 获取简历列表
export function getResumeList() {
  return request.get('/applicant/resumes')
}

// 获取简历详情（含所有模块）
export function getResumeDetail(id) {
  return request.get(`/applicant/resumes/${id}`)
}

// 更新简历内容
export function updateResumeContent(id, modules) {
  return request.put(`/applicant/resumes/${id}/content`, { modules })
}

// 导出 PDF
export function exportPdf(id) {
  return request.post(`/applicant/resumes/${id}/export`)
}

// AI 评分
export function getScore(resumeId) {
  return request.post(`/applicant/diagnosis/${resumeId}/score`)
}

// AI 润色
export function polishText(resumeId, text) {
  return request.post(`/applicant/diagnosis/${resumeId}/polish`, { text })
}
```

---

## 📄 PDF 导出（用户视角）

```
点击工具栏「导出 PDF」
  → 前端校验简历完整度
  → 显示加载中
  → POST /applicant/resumes/{id}/export
  → 后端 Playwright 渲染（约 2-5 秒）
  → 返回 PDF 下载链接
  → 触发浏览器下载
```

---

## 🚀 开发指南

### 环境要求

- Node.js 18+
- npm（或 pnpm）

### 快速启动

```bash
# 1. 安装依赖
npm install

# 2. 启动开发服务器（默认 http://localhost:5173）
npm run dev

# 3. 构建生产版本
npm run build

# 4. 预览构建结果
npm run preview
```

### Vite 开发代理配置

```javascript
// vite.config.js
export default defineConfig({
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
      '/user':        { target: 'http://localhost:8080', changeOrigin: true },
      '/uploads':     { target: 'http://localhost:8080', changeOrigin: true }, // 头像等上传文件
      '/ws':          { target: 'ws://localhost:8080', ws: true },             // WebSocket
    },
  },
})
```

### 与后端联调

```bash
# 终端 1：启动后端（端口 8080）
cd ../ResumePlus
mvn spring-boot:run

# 终端 2：启动前端（端口 5173，自动代理到 8080）
cd ResumePlusFront
npm run dev

# API 文档
# http://localhost:8080/doc.html
```

---

## 📖 简历模块数据说明

前端编辑器中每个模块对应后端 `ModuleTypeEnum`：

| 模块 | Code | 核心字段 |
| :--- | :--- | :--- |
| **BASIC** | 1 | name, title, phone, email, location, summary, **intent{status, city, position, salary}（求职意向）** |
| **WORK** | 2 | company, position, startDate, endDate, description, achievements[] |
| **EDU** | 3 | school, major（下拉走字典）, degree（下拉走字典）, startDate, endDate, **gpa（富文本 HTML）** |
| **PROJECT** | 4 | name, role, techStack[], highlights[], url |
| **SKILL** | 5 | category, skills[{name, level}] |
| **CUSTOM** | 6 | **title, content（富文本 HTML）**（证书/语言/爱好等任意区块） |

- 富文本渲染用 `utils/sanitize.js` 净化后 `v-html`
- 关键词提示覆盖：期望职位、技能、工作描述、项目亮点、自我评价（`constants/keywords.js` 词库）
- 完整 JSON 结构见后端 README。

---

## 📚 参考项目

| 项目 | Stars | 借鉴点 |
| :--- | :--- | :--- |
| [Reactive Resume](https://github.com/AmruthPillai/Reactive-Resume) | 37K+ | CSS 变量驱动的模板系统，数据与展示分离 |
| [best-resume-ever](https://github.com/salomonelli/best-resume-ever) | 16K+ | Vue + LESS 模板，YAML 单一数据源理念 |

---

## 📄 License

MIT
