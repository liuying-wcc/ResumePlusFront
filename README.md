# ResumePlus 前端

Vue + Vite + Element Plus 本机个人简历工作台。首页进入简历列表，支持编辑、独立复制、A4 预览、PDF 和可选 AI 助手。唯一所有者在设置中维护个人资料、密码、模板、字典和只读 CLI 凭证。

简历文件导出仅支持 PDF，不支持 Word 或其他文件格式，也不将其他格式导出列为待开发功能。

## 开发与构建

Node.js 要求 **`^22.18.0 || >=24.12.0`**，以 [package.json](package.json) 的 engines 和依赖为准；当前不是 Node 18 项目。仓库使用 npm 锁文件。

```bash
npm ci --legacy-peer-deps
npm run dev
```

默认页面为 `http://localhost:5173`；后端默认 8080，需先准备后端的 MySQL/Redis。仅前端可展示页面，但验证码、登录及业务数据依赖后端，不使用内置 Mock 保证业务可用。

```bash
npm run build
npm run preview
```

## API 与部署

开发与生产使用不同的 API 前缀，文件保留专用路径。

| 项目 | 当前值 |
| --- | --- |
| API 配置入口 | [src/api/config.js](src/api/config.js) |
| 开发 API | 默认 `/api`；Vite 剥离后代理到 `http://127.0.0.1:8080` |
| 生产 API | [.env.production](.env.production) 默认 `/api/v1`；构建时读取 VITE_API_BASE_URL |
| 文件 | `/uploads` 为静态文件代理 |
| 页面路由 | history 模式；生产需 SPA fallback，含 `/print/resume` |

不要把 `/auth`、`/applicant` 等页面前缀整体转给后端，否则浏览器刷新可能收到 401 JSON。后端文档中的 API 路径不含上述浏览器前缀。开发代理以 [vite.config.js](vite.config.js) 为准，不再在 README 复制一份配置代码。

生产将 `dist/` 放到静态服务器，配置 `/api/v1` 前缀剥离、`/uploads`。PDF 还要求后端可访问前端 `/print/resume`，配置方法见后端 README。

AI 流式发送和重连接口需关闭反向代理缓冲与压缩，读取超时应超过 240 秒，并传递 Authorization。不要自动重试流式 POST 请求，也不要向浏览器开放 Python 或 /internal/ai/ 路径。
