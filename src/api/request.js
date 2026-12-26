import axios from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import router from '@/router'
import { API_BASE_URL } from './config'

const request = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
})

// 认证专用裸实例：只附加 Authorization 头、无响应拦截器。
// 供 /auth/refresh、/auth/logout 使用，避免这些接口自身 401 时触发递归刷新。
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

/** 登录态失效：登出 + 弹窗提示 + 跳登录页 */
function handleAuthExpired(message) {
  if (authExpiredHandled) return
  authExpiredHandled = true

  const authStore = useAuthStore()
  authStore.logout()
  const expiredSession = sessionId()

  ElMessageBox.alert(message || '登录已过期，请重新登录', '登录状态失效', {
    confirmButtonText: '重新登录',
    type: 'warning',
  })
    .catch(() => {})
    .finally(() => {
      if (sessionId() === expiredSession && !localStorage.getItem('token')) {
        router.push('/auth/login')
      }
      authExpiredHandled = false
    })
}

// ===== Access Token 静默刷新 =====
// 同页共享 Promise；支持 Web Locks 的浏览器还会协调同源标签页。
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

// 登录、验证码等接口直接返回自身错误；修改密码等受保护接口仍可刷新。
function isPublicAuthApi(url) {
  return /\/auth\/(login|register|captcha|refresh|logout)(?:[/?#]|$)/.test(url || '')
}

function requestToken(config) {
  const authorization = config?.headers?.get?.('Authorization') || config?.headers?.Authorization
  return authorization?.replace(/^Bearer /, '') || ''
}

function tryRefresh(failedToken, expectedSession) {
  if (refreshing?.session === expectedSession) return refreshing.promise

  const active = { session: expectedSession }
  const refresh = async () => {
    ensureSession(expectedSession)
    const currentToken = localStorage.getItem('token')
    // 等待锁期间或旧 401 返回前，其他请求可能已完成刷新。
    if (currentToken && currentToken !== failedToken) return currentToken

    const refreshToken = localStorage.getItem('refreshToken')
    if (!refreshToken) throw invalidSession()

    let response
    try {
      response = await authRequest.post('/auth/refresh', { refreshToken })
    } catch (error) {
      ensureSession(expectedSession)
      // 其他标签页已写入新 token 对时，旧刷新请求的失败不能把它清除。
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

async function handle401(config, message) {
  if (!config || isPublicAuthApi(config.url)) {
    throw responseError({ code: 401, message: message || '认证失败' }, config)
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

// 请求拦截器：记录发起请求时的登录会话，避免迟到的响应影响新登录。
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

// 所有业务失败都 reject，避免页面继续走“保存成功”分支。
function responseError(data, config, response) {
  const error = new Error(data?.message || '请求失败，请稍后重试')
  error.code = data?.code
  error.data = data?.data
  if (typeof data?.data?.aiCode === 'string') error.aiCode = data.data.aiCode
  error.status = response?.status
  error.response = response
  error.config = config
  if (config?.errorMode !== 'inline') {
    ElMessage.error({ message: error.message, grouping: true })
    error.handled = true
  }
  return error
}

async function responseData(response) {
  const data = response?.data
  // SSE 在首字节前仍可能收到标准 JSON 鉴权或业务错误。
  if (response?.config?.responseType === 'stream' && data?.getReader) {
    const type = response.headers?.['content-type'] || ''
    if (response.status === 200 && /^text\/event-stream/i.test(type)) return data
    try { return await new Response(data).json() } catch { return null }
  }
  // PDF 接口的失败也是 JSON，但 Axios 按请求配置将其接成 Blob。
  if (typeof Blob !== 'undefined' && data instanceof Blob && /json/i.test(data.type)) {
    try { return JSON.parse(await data.text()) } catch { return null }
  }
  return data
}

// 响应拦截器：统一处理 HTTP 状态与业务码。
request.interceptors.response.use(
  async (response) => {
    const data = await responseData(response)
    // 后端 HTTP 200 但业务 code=401（登录态失效）→ 先尝试静默刷新再重放
    if (data?.code === 401) {
      return handle401(response.config, data?.message)
    }
    if (data && typeof data.code === 'number' && data.code !== 200) {
      throw responseError(data, response.config, response)
    }
    return data
  },
  async (error) => {
    if (error.sessionChanged) throw error
    const status = error.response?.status
    const data = await responseData(error.response)
    const message = data?.message || error.message

    if (data?.code === 401 || (status === 401 && !data?.code)) {
      return handle401(error.config, message)
    }
    throw responseError({ code: data?.code, data: data?.data, message }, error.config, error.response)
  },
)

export default request
