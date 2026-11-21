import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { disconnectWS } from '@/utils/websocket'

export const useAuthStore = defineStore('auth', () => {
  // 从 localStorage 恢复状态
  const token = ref(localStorage.getItem('token') || '')
  const refreshToken = ref(localStorage.getItem('refreshToken') || '')
  const userInfo = ref(JSON.parse(localStorage.getItem('userInfo') || 'null'))

  const isLoggedIn = computed(() => !!token.value)

  function renewSessionId() {
    const id = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`
    localStorage.setItem('authSessionId', id)
  }

  function saveToken(newToken, newRefreshToken) {
    token.value = newToken
    localStorage.setItem('token', newToken)
    // Refresh Token 随轮换更新（登录/刷新时两个 token 一起落库）
    if (newRefreshToken !== undefined) {
      refreshToken.value = newRefreshToken
      localStorage.setItem('refreshToken', newRefreshToken)
    }
  }

  function saveUserInfo(info) {
    userInfo.value = info
    localStorage.setItem('userInfo', JSON.stringify(info))
  }

  function login(loginData) {
    // 刷新 token 不改变会话标识；重新登录/登出使所有在途旧请求失效。
    renewSessionId()
    saveToken(loginData.token, loginData.refreshToken)
    saveUserInfo({
      userId: loginData.userId,
      userName: loginData.userName,
      avatar: loginData.avatar,
      userType: loginData.userType,
      adminType: loginData.adminType,
    })
  }

  function logout() {
    renewSessionId()
    token.value = ''
    refreshToken.value = ''
    userInfo.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('refreshToken')
    localStorage.removeItem('userInfo')
    // 断开 WebSocket（旧 token 已服务端注销，避免残留连接继续收推送）
    disconnectWS()
  }

  // 跨标签页同步：其他标签页登录/静默刷新/登出时，本页自动跟随。
  // 配合前端刷新锁和后端幂等轮换，所有标签页使用同一份 token 对。
  window.addEventListener('storage', (e) => {
    if (e.key === 'token' || e.key === 'refreshToken' || e.key === 'userInfo') {
      token.value = localStorage.getItem('token') || ''
      refreshToken.value = localStorage.getItem('refreshToken') || ''
      userInfo.value = JSON.parse(localStorage.getItem('userInfo') || 'null')
    }
  })

  return {
    token,
    refreshToken,
    userInfo,
    isLoggedIn,
    saveToken,
    saveUserInfo,
    login,
    logout,
  }
})
