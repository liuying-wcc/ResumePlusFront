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
| 状态管理 | Pinia | 全局状态管理 |
| 路由管理 | Vue Router | 前端路由 |
| HTTP 请求 | Axios（规划中） | 与后端 API 通信 |
| 富文本编辑 | Tiptap（规划中） | 简历描述/项目经历富文本编辑 |
| 拖拽排序 | @dnd-kit（规划中） | 简历模块拖拽排序 |

---

## 📁 项目目录结构

```
ResumePlusFront/
│
├── public/                          # 静态资源（favicon 等）
│
├── src/                             # 源码目录
│   ├── assets/                      # 样式/图片/字体
│   │   └── main.css                 # 全局样式
│   │
│   ├── components/                  # 公共组件
│   │   ├── icons/                   # SVG 图标组件
│   │   │   ├── IconCommunity.vue
│   │   │   ├── IconDocumentation.vue
│   │   │   ├── IconEcosystem.vue
│   │   │   ├── IconSupport.vue
│   │   │   └── IconTooling.vue
│   │   ├── HelloWorld.vue           # 示例组件（待清理）
│   │   ├── TheWelcome.vue           # 示例组件（待清理）
│   │   └── WelcomeItem.vue          # 示例组件（待清理）
│   │
│   ├── router/                      # 路由配置
│   │   └── index.js                 # Vue Router 路由表
│   │
│   ├── stores/                      # Pinia 状态管理
│   │   └── counter.js               # 示例 store（待扩展）
│   │
│   ├── views/                       # 页面级组件
│   │   ├── HomeView.vue             # 首页
│   │   └── AboutView.vue            # 关于
│   │
│   ├── App.vue                      # 根组件
│   └── main.js                      # 入口文件（Vue + Pinia + Router）
│
├── index.html                       # HTML 模板
├── package.json                     # 依赖管理
├── vite.config.js                   # Vite 配置
└── README.md                        # 本文件
```

### 规划中的完整目录结构

```
src/
├── api/                             # API 请求封装
│   ├── request.js                   # Axios 实例 + 拦截器
│   ├── auth.js                      # 认证接口
│   ├── resume.js                    # 简历接口
│   ├── template.js                  # 模板接口
│   └── diagnosis.js                 # AI 诊断接口
│
├── views/                           # 页面
│   ├── auth/                        # 认证
│   │   ├── LoginView.vue            # 登录
│   │   └── RegisterView.vue         # 注册
│   ├── applicant/                   # 求职者端
│   │   ├── DashboardView.vue        # 个人主页
│   │   └── ResumeListView.vue       # 简历仓库
│   ├── editor/                      # 简历编辑器（核心）
│   │   └── ResumeEditor.vue         # 编辑器主页面
│   ├── recruiter/                   # 招聘者端
│   └── admin/                       # 管理后台
│
├── components/                      # 按业务分包
│   ├── editor/                      # 编辑器组件
│   │   ├── ModulePanel.vue          # 编辑面板容器
│   │   ├── PreviewCanvas.vue        # 预览画布
│   │   ├── ToolBar.vue              # 工具栏
│   │   └── AIDiagnosisPanel.vue     # AI 诊断浮窗
│   ├── resume/                      # 简历模块表单
│   │   ├── BasicInfoForm.vue        # 基本信息表单
│   │   ├── EducationForm.vue        # 教育经历表单
│   │   ├── WorkForm.vue             # 工作经历表单
│   │   ├── ProjectForm.vue          # 项目经历表单
│   │   └── SkillForm.vue            # 技能表单
│   └── common/                      # 通用组件
│       ├── A4Preview.vue            # A4 尺寸模拟容器
│       └── TemplateRenderer.vue     # 模板渲染器（CSS 变量注入）
│
├── stores/                          # Pinia 状态
│   ├── auth.js                      # 认证状态
│   ├── resume.js                    # 简历编辑状态
│   └── app.js                       # 全局状态
│
└── utils/                           # 工具函数
    ├── debounce.js                  # 防抖（自动保存用）
    └── validate.js                  # 表单校验
```

---

## 🧭 路由设计

### 当前已有

| 路径 | 组件 | 说明 |
| :--- | :--- | :--- |
| `/` | `HomeView.vue` | 首页 |
| `/about` | `AboutView.vue` | 关于 |

### 规划中

```
/auth/login               # 登录
/auth/register            # 注册
/auth/forgot              # 忘记密码

/applicant/dashboard      # 求职者个人主页
/applicant/resumes        # 简历仓库列表

/editor/:id               # 简历编辑器（核心）
/editor/:id/preview       # 简历分享预览

/recruiter/dashboard      # 招聘者首页
/recruiter/jobs           # 职位管理
/recruiter/inbox          # 简历接收箱

/admin/dashboard          # 管理后台仪表盘
/admin/users              # 用户管理
/admin/companies          # 企业审核
/admin/templates          # 模板管理
```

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

模板渲染基于 **CSS 变量注入**，不切换 DOM 结构：

```javascript
// 1. 用户选择模板 → 获取 template.configJson
const config = {
  font: { family: "'Source Han Serif', serif", size: "14px" },
  colors: { primary: "#1a73e8", text: "#333" },
  layout: { marginTop: "20mm" }
}

// 2. 注入到预览容器根元素
previewRoot.style.setProperty('--font-family', config.font.family)
previewRoot.style.setProperty('--color-primary', config.colors.primary)
previewRoot.style.setProperty('--font-size', config.font.size)

// 3. 所有渲染内容继承这些变量
// 切换模板 = 替换 CSS 变量值，DOM 和数据不变
```

---

## 🔗 与后端 API 对接

### Axios 实例（规划）

```javascript
// src/api/request.js
import axios from 'axios'

const request = axios.create({
  baseURL: '/api/v1',
  timeout: 15000,
})

// 请求拦截器：自动携带 JWT Token
request.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// 响应拦截器：统一处理错误
request.interceptors.response.use(
  res => res.data,
  error => {
    if (error.response?.status === 401) {
      // Token 过期 → 跳转登录页
    }
    return Promise.reject(error)
  }
)
```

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
      '/applicant':   { target: 'http://localhost:8080', changeOrigin: true },
      '/recruiter':   { target: 'http://localhost:8080', changeOrigin: true },
      '/admin':       { target: 'http://localhost:8080', changeOrigin: true },
      '/common':      { target: 'http://localhost:8080', changeOrigin: true },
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
| **BASIC** | 1 | name, phone, email, avatar, location, title, summary |
| **WORK** | 2 | company, position, department, startDate, endDate, current, description, achievements[] |
| **EDU** | 3 | school, major, degree, startDate, endDate, gpa, description |
| **PROJECT** | 4 | name, role, startDate, endDate, techStack[], description, highlights[], url |
| **SKILL** | 5 | category, skills[{name, level}] |

完整 JSON 结构见后端 README。

---

## 📚 参考项目

| 项目 | Stars | 借鉴点 |
| :--- | :--- | :--- |
| [Reactive Resume](https://github.com/AmruthPillai/Reactive-Resume) | 37K+ | CSS 变量驱动的模板系统，数据与展示分离 |
| [best-resume-ever](https://github.com/salomonelli/best-resume-ever) | 16K+ | Vue + LESS 模板，YAML 单一数据源理念 |

---

## 📄 License

MIT
