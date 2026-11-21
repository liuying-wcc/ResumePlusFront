<template>
  <nav class="admin-nav workspace-nav" aria-label="主导航">
    <div class="nav-left">
      <RouterLink class="brand" to="/admin/dashboard" aria-label="ResumePlus 首页"
        ><BrandLogo /><span class="admin-label">管理后台</span></RouterLink
      >
      <el-button
        text
        :class="{ active: isActive('/admin/dashboard') }"
        :aria-current="isActive('/admin/dashboard') ? 'page' : undefined"
        @click="go('/admin/dashboard')"
        >仪表盘</el-button
      >
      <el-button
        v-if="can([0, 1])"
        text
        :class="{ active: isActive('/admin/users') }"
        :aria-current="isActive('/admin/users') ? 'page' : undefined"
        @click="go('/admin/users')"
        >用户管理</el-button
      >
      <el-button
        v-if="can([0, 2])"
        text
        :class="{ active: isActive('/admin/companies') }"
        :aria-current="isActive('/admin/companies') ? 'page' : undefined"
        @click="go('/admin/companies')"
        >企业审核</el-button
      >
      <el-button
        v-if="can([0, 2])"
        text
        :class="{ active: isActive('/admin/jobs') }"
        :aria-current="isActive('/admin/jobs') ? 'page' : undefined"
        @click="go('/admin/jobs')"
        >职位管理</el-button
      >
      <el-button
        v-if="can([0, 1])"
        text
        :class="{ active: isActive('/admin/templates') }"
        :aria-current="isActive('/admin/templates') ? 'page' : undefined"
        @click="go('/admin/templates')"
        >模板管理</el-button
      >
      <el-button
        v-if="can([0, 1])"
        text
        :class="{ active: isActive('/admin/dicts') }"
        :aria-current="isActive('/admin/dicts') ? 'page' : undefined"
        @click="go('/admin/dicts')"
        >字典管理</el-button
      >
      <el-button
        v-if="can([0])"
        text
        :class="{ active: isActive('/admin/admins') }"
        :aria-current="isActive('/admin/admins') ? 'page' : undefined"
        @click="go('/admin/admins')"
        >管理员管理</el-button
      >
    </div>
    <div class="nav-right">
      <el-button text :icon="SwitchButton" @click="handleLogout">退出</el-button>
    </div>
  </nav>
</template>

<script setup>
import BrandLogo from '@/components/common/BrandLogo.vue'
import { useRoute, useRouter } from 'vue-router'
import { SwitchButton } from '@element-plus/icons-vue'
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

/** 当前管理员职能是否在允许列表内（0=超级恒放行） */
function can(roles) {
  const type = authStore.userInfo?.adminType
  if (type === 0) return true
  return roles.includes(type)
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
