<template>
  <AppBox class="admin-workspace">
    <el-link :underline="false" class="admin-skip" href="#admin-main">跳至主要内容</el-link>
    <AppBox as="header" class="admin-header">
      <RouterLink class="admin-brand" to="/admin/dashboard" aria-label="ResumePlus 首页"
        ><BrandLogo
      /></RouterLink>
      <AppBox class="admin-header-actions">
        <RouterLink
          class="admin-account"
          to="/admin/profile"
          :aria-current="route.path === '/admin/profile' ? 'page' : undefined"
        >
          <el-avatar
            :size="36"
            :src="authStore.userInfo?.avatar || undefined"
            :icon="UserFilled"
            aria-hidden="true"
          />
          <el-text class="component-text admin-account-copy"
            ><el-text class="component-text" tag="strong">{{ authStore.userInfo?.userName || '管理员' }}</el-text
            ><el-text class="component-text" tag="small">{{ roleName }}</el-text></el-text
          >
          <el-text class="component-text admin-profile-label">个人信息</el-text>
          <el-icon aria-hidden="true"><ArrowRight /></el-icon>
        </RouterLink>
        <el-button text :icon="SwitchButton" :loading="loggingOut" @click="handleLogout"
          >退出</el-button
        >
      </AppBox>
    </AppBox>
    <AppBox as="aside" class="admin-sidebar">
      <AppBox class="admin-menu-heading">工作空间</AppBox>
      <AppBox as="nav" aria-label="后台功能菜单">
        <RouterLink
          v-for="item in visibleMenus"
          :key="item.path"
          :to="item.path"
          class="admin-menu-link"
          :class="{ active: route.path === item.path }"
          :aria-current="route.path === item.path ? 'page' : undefined"
        >
          <el-icon aria-hidden="true"><component :is="item.icon" /></el-icon
          ><el-text class="component-text">{{ item.label }}</el-text>
          <el-text v-if="route.path === item.path" class="component-text admin-menu-indicator" aria-hidden="true" />
        </RouterLink>
      </AppBox>
      <AppBox class="admin-sidebar-account">
        <el-icon aria-hidden="true"><Lock /></el-icon><el-text class="component-text">{{ roleName }}</el-text>
      </AppBox>
    </AppBox>
    <AppBox as="main" id="admin-main" ref="mainRef" class="admin-main" tabindex="-1"><RouterView /></AppBox>
  </AppBox>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ArrowRight,
  SwitchButton,
  UserFilled,
  Odometer,
  User,
  OfficeBuilding,
  Suitcase,
  Document,
  Collection,
  Avatar,
  Lock,
} from '@element-plus/icons-vue'
import BrandLogo from '@/components/common/BrandLogo.vue'
import { useAuthStore } from '@/stores/auth'
import { logout as logoutApi } from '@/api/auth'
import '@/assets/admin.css'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const mainRef = ref(null)
const loggingOut = ref(false)
const roleName = computed(
  () =>
    ({ 0: '超级管理员', 1: '内容运营', 2: '审核专员', 3: '数据分析师' })[
      authStore.userInfo?.adminType
    ] || '管理员',
)
const menus = [
  { path: '/admin/dashboard', label: '仪表盘', icon: Odometer, roles: [0, 1, 2, 3] },
  { path: '/admin/users', label: '用户管理', icon: User, roles: [0, 1] },
  { path: '/admin/companies', label: '企业审核', icon: OfficeBuilding, roles: [0, 2] },
  { path: '/admin/jobs', label: '职位管理', icon: Suitcase, roles: [0, 2] },
  { path: '/admin/templates', label: '模板管理', icon: Document, roles: [0, 1] },
  { path: '/admin/dicts', label: '字典管理', icon: Collection, roles: [0, 1] },
  { path: '/admin/admins', label: '管理员管理', icon: Avatar, roles: [0] },
]
const visibleMenus = computed(() =>
  menus.filter((item) => item.roles.includes(Number(authStore.userInfo?.adminType))),
)
watch(
  () => route.path,
  async () => {
    await nextTick()
    mainRef.value?.focus({ preventScroll: true })
  },
)

async function handleLogout() {
  if (loggingOut.value) return
  loggingOut.value = true
  try {
    const refreshToken = localStorage.getItem('refreshToken')
    if (localStorage.getItem('token') || refreshToken)
      await logoutApi({ refreshToken }).catch(() => {})
    authStore.logout()
    router.push('/auth/login')
  } finally {
    loggingOut.value = false
  }
}
</script>
