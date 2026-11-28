# ResumePlus 前端

Vue + Vite + Element Plus 的在线简历、招聘与管理界面。包括简历编辑和 A4 预览、PDF、分享、职位投递、企业认证、面试、消息、模拟会员购买和管理后台。诊断由后端离线规则实现，支付为模拟流程。

## 开发与构建

Node.js 要求 **`^22.18.0 || >=24.12.0`**，以 [package.json](package.json) 的 engines 和依赖为准；当前不是 Node 18 项目。仓库使用 npm 锁文件。

```bash
npm ci
npm run dev
```

默认页面为 `http://localhost:5173`；后端默认 8080，需先准备后端的 MySQL/Redis。仅前端可展示页面，但验证码、登录及业务数据依赖后端，不使用内置 Mock 保证业务可用。

```bash
npm run build
npm run preview
npm run test:auth
```

build 验证构建；test:auth 是请求刷新逻辑回归，不能代替真实接口和浏览器验收。预览构建结果不等于已经配置生产反向代理。只读 lint 可用 `npx eslint src` 与 `npx oxlint src`；`npm run lint` 带自动修复，可能修改代码。

## API 与部署

开发与生产使用不同的 API 前缀，文件和 WebSocket 保留专用路径。

| 项目 | 当前值 |
| --- | --- |
| API 配置入口 | [src/api/config.js](src/api/config.js) |
| 开发 API | 默认 `/api`；Vite 剥离后代理到 `http://localhost:8080` |
| 生产 API | [.env.production](.env.production) 默认 `/api/v1`；构建时读取 VITE_API_BASE_URL |
| 文件与实时消息 | `/uploads` 为静态文件代理，`/ws` 为 WebSocket 代理 |
| 页面路由 | history 模式；生产需 SPA fallback，含 `/print/resume` |

不要把 `/auth`、`/applicant` 等页面前缀整体转给后端，否则浏览器刷新可能收到 401 JSON。后端文档中的 API 路径不含上述浏览器前缀。开发代理以 [vite.config.js](vite.config.js) 为准，不再在 README 复制一份配置代码。

生产将 `dist/` 放到静态服务器，配置 `/api/v1` 前缀剥离、`/uploads`、WS Upgrade；HTTPS 下使用 WSS。PDF 还要求后端可访问前端 `/print/resume`，配置方法见后端 README。

## 相关文档

页面操作、接口合同和系统机制分别在以下文档中展开。

| 文档 | 职责 |
| --- | --- |
| 本 README | 安装、构建、联调与前端部署 |
| [页面与交互](docs/页面与交互.md) | 全量页面、操作→接口、前端结构和必要视觉规范 |
| [后端 README](../ResumePlus/README.md) | 系统入口、后端启动和部署 |
| [后端架构](../ResumePlus/docs/后端架构.md) | 机制、数据关系、运行限制和唯一技术问题清单 |
| [API](../ResumePlus/docs/API.md) | 请求、响应、权限及错误合同 |

跨仓库链接按两仓库并排的组合工作区布局书写；单独浏览时另行打开配套仓库。`docs/参考/` 保存旧 README 和 UI 改版记录，其阅读基准以各文件为准。

本轮文档基于 2026-11-24 静态代码；已识别的招聘者详情路径、业务错误反馈等缺口见后端架构，不能将页面存在等同于链路已验收。当前仓库未发现 LICENSE 文件，暂不声明 MIT 授权。
