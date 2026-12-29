<template>
  <RouterView />
</template>

<script setup>
import { watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

// 跨标签页登出或本地令牌被清除时，当前标签页立即跳回登录页。
watch(
  () => authStore.isLoggedIn,
  (loggedIn) => {
    if (!loggedIn && !route.meta?.public && route.name !== 'login') {
      router.replace('/auth/login')
    }
  },
)
</script>
