import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useAuthStore = defineStore('auth', () => {
  // 从 localStorage 恢复状态
  const token = ref(localStorage.getItem('token') || '')
  const userInfo = ref(JSON.parse(localStorage.getItem('userInfo') || 'null'))

  const isLoggedIn = computed(() => !!token.value)

  function saveToken(newToken) {
    token.value = newToken
    localStorage.setItem('token', newToken)
  }

  function saveUserInfo(info) {
    userInfo.value = info
    localStorage.setItem('userInfo', JSON.stringify(info))
  }

  function login(loginData) {
    saveToken(loginData.token)
    saveUserInfo({
      userId: loginData.userId,
      userName: loginData.userName,
      avatar: loginData.avatar,
      userType: loginData.userType,
      adminType: loginData.adminType,
    })
  }

  function logout() {
    token.value = ''
    userInfo.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('userInfo')
  }

  return {
    token,
    userInfo,
    isLoggedIn,
    saveToken,
    saveUserInfo,
    login,
    logout,
  }
})
