<template>
  <div class="admin-nav">
    <div class="nav-left">
      <span class="brand">ResumePlus · 管理后台</span>
      <el-button text :class="{ active: isActive('/admin/dashboard') }" @click="go('/admin/dashboard')">仪表盘</el-button>
      <el-button v-if="can([0, 1])" text :class="{ active: isActive('/admin/users') }" @click="go('/admin/users')">用户管理</el-button>
      <el-button v-if="can([0, 2])" text :class="{ active: isActive('/admin/companies') }" @click="go('/admin/companies')">企业审核</el-button>
      <el-button v-if="can([0, 2])" text :class="{ active: isActive('/admin/jobs') }" @click="go('/admin/jobs')">职位管理</el-button>
      <el-button v-if="can([0, 1])" text :class="{ active: isActive('/admin/templates') }" @click="go('/admin/templates')">模板管理</el-button>
      <el-button v-if="can([0, 1])" text :class="{ active: isActive('/admin/dicts') }" @click="go('/admin/dicts')">字典管理</el-button>
      <el-button v-if="can([0])" text :class="{ active: isActive('/admin/admins') }" @click="go('/admin/admins')">管理员管理</el-button>
    </div>
    <div class="nav-right">
      <el-button text :icon="SwitchButton" @click="handleLogout">退出</el-button>
    </div>
  </div>
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router'
import { SwitchButton } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'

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

function handleLogout() {
  authStore.logout()
  router.push('/auth/login')
}
</script>

<style scoped>
.admin-nav {
  height: 56px;
  background: #fff;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 24px;
}

.nav-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.brand {
  font-weight: 600;
  font-size: 16px;
  color: #303133;
  margin-right: 24px;
}

.active {
  color: #409eff;
  font-weight: 600;
  background: #ecf5ff;
  border-radius: 6px;
}
</style>
