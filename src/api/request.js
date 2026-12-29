import axios from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import router from '@/router'

// API 与 Vue 页面使用不同前缀；生产环境通过环境变量指定反向代理地址。
export const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || '/api'

const request = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
})

// 认证专用裸实例：只附加 Authorization 头、无响应拦截器。
// 供 /auth/refresh、/auth/logout 使用，避免自身 401 时触发递归刷新。
export const authRequest = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
})

authRequest.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

// 登录态失效处理标志：并发多个 401 只弹一次窗、跳一次转
let authExpiredHandled = false
let refreshing = null

const sessionId = () => localStorage.getItem('authSessionId') || ''

function sessionChanged() {
  const error = new Error('登录状态已变更，请重新操作')
  error.sessionChanged = true
  return error
}

function ensureSession(expected) {
  if (sessionId() !== expected) throw sessionChanged()
}

function invalidSession(message) {
  const error = new Error(message || '登录已过期，请重新登录')
  error.authInvalid = true
  return error
}

// 登录、验证码等公开认证接口直接返回自身错误；修改密码等受保护接口仍可刷新。
function isPublicAuthApi(url) {
  return /\/auth\/(login|captcha|refresh|logout)(?:[/?#]|$)/.test(url || '')
}

function requestToken(config) {
  const authorization = config?.headers?.get?.('Authorization') || config?.headers?.Authorization
  return authorization?.replace(/^Bearer /, '') || ''
}

function handleAuthExpired(message) {
  if (authExpiredHandled) return
  authExpiredHandled = true

  useAuthStore().logout()
  const expiredSession = sessionId()

  ElMessageBox.alert(message || '登录已过期，请重新登录', '登录状态失效', {
    confirmButtonText: '重新登录',
    type: 'warning',
  })
    .catch(() => {})
    .finally(() => {
      if (sessionId() === expiredSession && !localStorage.getItem('token')) {
        router.replace('/auth/login')
      }
      authExpiredHandled = false
    })
}

// ===== Access Token 静默刷新轮换（同页共享 Promise，跨标签 Web Locks 协调） =====
function tryRefresh(failedToken, expectedSession) {
  if (refreshing?.session === expectedSession) return refreshing.promise

  const active = { session: expectedSession }
  const refresh = async () => {
    ensureSession(expectedSession)
    const currentToken = localStorage.getItem('token')
    if (currentToken && currentToken !== failedToken) return currentToken

    const refreshToken = localStorage.getItem('refreshToken')
    if (!refreshToken) throw invalidSession()

    let response
    try {
      response = await authRequest.post('/auth/refresh', { refreshToken })
    } catch (error) {
      ensureSession(expectedSession)
      if (localStorage.getItem('refreshToken') !== refreshToken) {
        const latestToken = localStorage.getItem('token')
        if (latestToken) return latestToken
        throw sessionChanged()
      }
      if (error.response?.status === 401 || error.response?.data?.code === 401) {
        throw invalidSession(error.response?.data?.message)
      }
      throw error
    }

    ensureSession(expectedSession)
    if (localStorage.getItem('refreshToken') !== refreshToken) {
      const latestToken = localStorage.getItem('token')
      if (latestToken) return latestToken
      throw sessionChanged()
    }
    const result = response.data
    if (result?.code === 401) throw invalidSession(result.message)
    if (result?.code !== 200 || !result.data?.token || !result.data?.refreshToken) {
      throw new Error(result?.message || '登录状态刷新失败，请稍后重试')
    }
    useAuthStore().saveToken(result.data.token, result.data.refreshToken)
    return result.data.token
  }

  active.promise = (navigator.locks
    ? navigator.locks.request('resumeplus-token-refresh', refresh)
    : refresh()
  ).finally(() => {
    if (refreshing === active) refreshing = null
  })
  refreshing = active
  return active.promise
}

function buildError(payload, config, response) {
  const error = new Error(payload?.message || '请求失败，请稍后重试')
  error.code = payload?.code
  error.data = payload?.data
  error.status = response?.status
  error.response = response
  error.config = config
  if (config?.errorMode !== 'inline') {
    ElMessage.error({ message: error.message, grouping: true })
    error.handled = true
  }
  return error
}

async function handle401(config, message) {
  if (!config || isPublicAuthApi(config.url)) {
    throw buildError({ code: 401, message: message || '认证失败' }, config)
  }
  const expectedSession = config.__authSession
  ensureSession(expectedSession)
  if (config.__retried) {
    throw new Error(message || '认证重试失败，请稍后重试')
  }

  let newToken
  try {
    newToken = await tryRefresh(requestToken(config), expectedSession)
    ensureSession(expectedSession)
  } catch (error) {
    if (error.authInvalid && sessionId() === expectedSession) {
      handleAuthExpired(error.message)
    } else if (!error.sessionChanged) {
      ElMessage.error(error.response?.data?.message || error.message || '登录状态刷新失败，请稍后重试')
    }
    throw error
  }
  config.__retried = true
  config.headers = config.headers || {}
  config.headers.Authorization = `Bearer ${newToken}`
  return request(config)
}

async function extractErrorBody(response) {
  const body = response?.data
  if (!body) return null
  if (typeof Blob !== 'undefined' && body instanceof Blob && /json/i.test(body.type)) {
    try {
      return JSON.parse(await body.text())
    } catch {
      return null
    }
  }
  if (response?.config?.responseType === 'stream' && body?.getReader) {
    try {
      return await new Response(body).json()
    } catch {
      return null
    }
  }
  return body
}

// 请求拦截器：记录当前登录会话并自动注入 Bearer Token
request.interceptors.request.use(
  (config) => {
    if (!Object.hasOwn(config, '__authSession')) config.__authSession = sessionId()
    ensureSession(config.__authSession)
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

// 1) 普通 JSON 响应拦截器（默认通道）：code === 200 自动解包返回 data，非 200 统一抛错
request.interceptors.response.use(
  async (response) => {
    // Blob / SSE 通道标记 rawResponse: true，直接返回原始 response 交由对应通道函数处理
    if (response.config?.rawResponse) return response

    const body = response?.data
    if (body?.code === 401) {
      return handle401(response.config, body.message)
    }
    if (body && typeof body.code === 'number' && body.code !== 200) {
      throw buildError(body, response.config, response)
    }
    return body?.data
  },
  async (error) => {
    if (error.sessionChanged) throw error
    const status = error.response?.status
    const body = await extractErrorBody(error.response)
    const message = body?.message || error.message

    if (body?.code === 401 || (status === 401 && !body?.code)) {
      return handle401(error.config, message)
    }
    throw buildError({ code: body?.code, data: body?.data, message }, error.config, error.response)
  },
)

// 2) 文件下载通道（复用鉴权与 401 刷新，自动识别 JSON 报错 Blob）
export async function requestBlob(config) {
  const response = await request({ ...config, responseType: 'blob', rawResponse: true })
  const blob = response.data
  if (typeof Blob !== 'undefined' && blob instanceof Blob && /json/i.test(blob.type)) {
    const body = JSON.parse(await blob.text())
    if (body?.code === 401) {
      const retried = await handle401(response.config, body.message)
      return retried.data
    }
    throw buildError(body, response.config, response)
  }
  return blob
}

// 3) SSE 流式通道（复用鉴权与 401 首包刷新，自动识别非流 JSON 报错）
export async function requestStream(config) {
  const response = await request({
    ...config,
    adapter: 'fetch',
    responseType: 'stream',
    rawResponse: true,
    headers: { Accept: 'text/event-stream, application/json', ...config.headers },
  })
  const type = response.headers?.['content-type'] || ''
  if (response.status === 200 && /^text\/event-stream/i.test(type)) {
    return response.data
  }
  const body = response.data?.getReader
    ? await new Response(response.data).json().catch(() => null)
    : null
  if (body?.code === 401) {
    const retried = await handle401(response.config, body.message)
    return retried.data
  }
  throw buildError(body || { message: '流式连接建立失败' }, response.config, response)
}

export default request
