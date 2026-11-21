// API 与 Vue 页面使用不同前缀；生产环境仍可通过环境变量指定反向代理地址。
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'
