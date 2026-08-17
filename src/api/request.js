import axios from 'axios'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import router from '@/router'

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout: 15000,
})

// 登录态失效处理标志：并发多个 401 只弹一次窗、跳一次转
let authExpiredHandled = false

/** 登录态失效：登出 + 弹窗提示 + 跳登录页 */
function handleAuthExpired(message) {
  if (authExpiredHandled) return
  authExpiredHandled = true

  const authStore = useAuthStore()
  authStore.logout()

  ElMessageBox.alert(message || '登录已过期，请重新登录', '登录状态失效', {
    confirmButtonText: '重新登录',
    type: 'warning',
  })
    .finally(() => {
      router.push('/auth/login')
      authExpiredHandled = false
    })
}

// 请求拦截器：自动携带 JWT Token
request.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

// 响应拦截器：统一处理错误
request.interceptors.response.use(
  (response) => {
    // 后端 HTTP 200 但业务 code=401（登录态失效）→ 同样按过期处理
    if (response.data?.code === 401) {
      handleAuthExpired(response.data?.message)
      return Promise.reject(new Error(response.data?.message || '登录已过期'))
    }
    return response.data
  },
  (error) => {
    const status = error.response?.status
    const data = error.response?.data
    const message = data?.message || error.message

    if (status === 401 || data?.code === 401) {
      handleAuthExpired(message)
    } else if (status === 403) {
      ElMessage.error('权限不足')
    } else if (status === 500) {
      ElMessage.error('服务器异常，请稍后重试')
    } else if (message) {
      ElMessage.error(message)
    }

    return Promise.reject(error)
  },
)

export default request
