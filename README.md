# ResumePlus 前端

本机个人简历工作台前端（Vue / Vite / Element Plus / Pinia），支持私人岗位管理、按岗位关联与复制简历、简历编辑、A4 预览、PDF 导出与可选 AI 助手。

## 快速启动

需要 Node.js `^22.18.0 || >=24.12.0`（完整依赖见 [package.json](package.json)）。开发默认访问 `http://localhost:5173`，需先启动后端（默认 `8080`）。

```bash
npm ci --legacy-peer-deps
npm run dev
```

## 常用指令

```bash
npm run build     # 生产构建，输出 dist/
npm run preview   # 本地预览构建产物
```

## API 与部署速查

| 项目 | 说明 |
| --- | --- |
| API 配置 | [src/api/request.js](src/api/request.js) |
| 开发代理 | `/api` → `http://127.0.0.1:8080`（见 [vite.config.js](vite.config.js)） |
| 生产 API | [.env.production](.env.production) 默认 `/api/v1`（`VITE_API_BASE_URL`） |
| 静态资源 | `/uploads` 代理到后端 |
| 路由与打印 | history 模式需 SPA fallback，含 `/print/resume`（供后端 PDF 导出访问） |

生产反向代理需对 AI 流式接口关闭缓冲与压缩、超时 > 240s、透传 `Authorization`，且不对外暴露 `/internal/ai/`。

## 文档导航

- [前端开发约定](CLAUDE.md)：前端样式设计、页面布局与交互反馈规范。
- [页面与交互](docs/页面与交互.md)：路由索引、操作接口映射、AI 交互与模板分页速查。
- [后端架构](../ResumePlus/docs/后端架构.md)：系统机制与技术问题清单。
