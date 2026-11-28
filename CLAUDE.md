# 前端开发约定

Vue、Vite、Element Plus、Pinia、Vue Router 与 Axios；Node 版本以 package.json engines 为准。

## 按需入口

- [README](README.md)：安装、构建、API 代理及部署。
- [页面与交互](docs/页面与交互.md)：页面索引、操作映射、前端结构和视觉。
- 组合工作区 [API](../ResumePlus/docs/API.md) 与 [架构](../ResumePlus/docs/后端架构.md)：合同与唯一问题清单。

## 变更约定

- 新增页面或操作只补页面文档对应表格；请求/响应合同改变才改 API。
- 本地交互、网络请求、模拟实现和未接入功能明确区分。
- 同时检查 HTTP 状态与 JSON 业务 code；不要假设所有业务错误都由拦截器提示。
- 请求前缀和代理以 src/api/config.js、vite.config.js 及环境配置为准，不在说明文件复制第二套配置。
- 简历内容合同改变需检查编辑、渲染、分享、快照、打印和诊断；保存行为看 editor store。
- 样式使用现有语义 token，规范直接更新页面文档末尾；旧 UI 改版记录 `docs/参考/` 不同步。
- 不为每个组件、新功能或阶段另建技术文档；本文只保留约定和导航。
- 构建、认证回归、静态检查与真实浏览器联调分别报告。
