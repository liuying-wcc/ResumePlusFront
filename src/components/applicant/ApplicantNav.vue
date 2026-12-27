<template>
  <AppBox as="nav" class="applicant-nav workspace-nav" aria-label="主导航">
    <AppBox class="nav-left">
      <AppBox class="brand"><BrandLogo /></AppBox>
      <el-button
        text
        :class="{ active: isActive('/applicant/resumes') }"
        :aria-current="isActive('/applicant/resumes') ? 'page' : undefined"
        @click="go('/applicant/resumes')"
      >
        简历库
      </el-button>
      <el-button text :class="{ active: isActive('/settings') }"
        :aria-current="isActive('/settings') ? 'page' : undefined" @click="go('/settings')">
        个人设置
      </el-button>
    </AppBox>
    <AppBox class="nav-right">
      <el-tooltip content="个人中心" placement="bottom">
        <el-button class="component-action avatar-button" aria-label="个人中心" @click="go('/profile')">
          <el-avatar
            :size="32"
            class="nav-avatar"
            :src="authStore.userInfo?.avatar || undefined"
            :icon="UserFilled"
          />
        </el-button>
      </el-tooltip>
      <el-button text :icon="SwitchButton" @click="handleLogout">退出</el-button>
    </AppBox>
  </AppBox>
</template>

<script setup>
import BrandLogo from '@/components/common/BrandLogo.vue'
import { useRoute, useRouter } from 'vue-router'
import { SwitchButton, UserFilled } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import { logout as logoutApi } from '@/api/auth'


const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

function isActive(path) {
  return route.path.startsWith(path)
}

function go(path) {
  router.push(path)
}

async function handleLogout() {
  // 先服务端注销（拉黑 Access Token + 删 Refresh Token 会话），失败不阻断本地登出
  const refreshToken = localStorage.getItem('refreshToken')
  if (localStorage.getItem('token') || refreshToken) {
    await logoutApi({ refreshToken }).catch(() => {})
  }
  authStore.logout()
  router.push('/auth/login')
}
</script>
