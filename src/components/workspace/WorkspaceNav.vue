<template>
  <header class="workspace-header">
    <nav class="workspace-nav-bar" aria-label="主导航">
      <div class="nav-start">
        <RouterLink class="nav-brand" to="/" aria-label="ResumePlus 首页">
          <BrandLogo />
        </RouterLink>
      </div>

      <div ref="navCenterRef" class="nav-center" role="navigation" aria-label="工作区模块">
        <span
          class="nav-active-pill"
          :class="{ 'is-visible': pill.visible, 'is-ready': pill.ready }"
          :style="{
            width: `${pill.width}px`,
            transform: `translate3d(${pill.left}px, 0, 0)`,
          }"
          aria-hidden="true"
        />
        <button
          v-for="(item, index) in navItems"
          :key="item.key"
          :ref="(el) => setTabRef(index, el)"
          type="button"
          class="nav-tab"
          :class="{ active: isTabActive(item) }"
          :aria-current="isTabActive(item) ? 'page' : undefined"
          @click="handleNavClick(item)"
        >
          {{ item.label }}
        </button>
      </div>

      <div class="nav-end">
        <el-dropdown trigger="click" placement="bottom-end" @command="handleAccountCommand">
          <button type="button" class="avatar-trigger" aria-label="账号菜单">
            <el-avatar
              :size="36"
              class="nav-user-avatar"
              :src="authStore.userInfo?.avatar || undefined"
            >
              {{ avatarInitial }}
            </el-avatar>
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="profile">{{ SETTINGS_TERMS.title }}</el-dropdown-item>
              <el-dropdown-item command="password">{{ SETTINGS_TERMS.changePassword }}</el-dropdown-item>
              <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </nav>
  </header>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BrandLogo from '@/components/common/BrandLogo.vue'
import { useAuthStore } from '@/stores/auth'
import { logout as logoutApi } from '@/api/auth'
import { APP_TERMS, SETTINGS_TERMS } from '@/constants/terms'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const navItems = [
  { key: 'profile-items', label: APP_TERMS.profileItems, path: '/profile-items' },
  { key: 'jobs', label: APP_TERMS.jobs, path: '/jobs' },
  { key: 'resumes', label: APP_TERMS.resumes, path: '/resumes' },
]

const navCenterRef = ref(null)
const tabRefs = []
const pill = reactive({ left: 0, width: 0, visible: false, ready: false })
let resizeObserver = null

function setTabRef(index, el) {
  tabRefs[index] = el || null
}

const avatarInitial = computed(() => {
  const name = authStore.userInfo?.userName || authStore.userInfo?.username || 'R'
  return String(name).trim().slice(0, 1).toUpperCase()
})

const activeIndex = computed(() =>
  navItems.findIndex((item) => route.path.startsWith(item.path)),
)

function isTabActive(item) {
  return route.path.startsWith(item.path)
}

function updatePill(enableTransition = true) {
  const idx = activeIndex.value
  const el = idx >= 0 ? tabRefs[idx] : null
  if (!el) {
    pill.visible = false
    return
  }
  pill.left = el.offsetLeft
  pill.width = el.offsetWidth
  pill.visible = true
  if (enableTransition && !pill.ready) {
    requestAnimationFrame(() => {
      pill.ready = true
    })
  }
}

watch(
  activeIndex,
  async () => {
    await nextTick()
    updatePill(true)
  },
  { flush: 'post' },
)

onMounted(async () => {
  await nextTick()
  updatePill(false)
  requestAnimationFrame(() => {
    pill.ready = true
  })
  if (navCenterRef.value) {
    resizeObserver = new ResizeObserver(() => updatePill(false))
    resizeObserver.observe(navCenterRef.value)
  }
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
})

function handleNavClick(item) {
  if (route.path === item.path) return
  router.push(item.path)
}

async function handleAccountCommand(command) {
  if (command === 'profile') {
    router.push('/settings/profile')
    return
  }
  if (command === 'password') {
    router.push('/settings/profile#password')
    return
  }
  if (command === 'logout') {
    const { token, refreshToken } = authStore
    if (token || refreshToken) {
      await logoutApi({ refreshToken }).catch(() => {})
    }
    authStore.logout()
    router.push('/auth/login')
  }
}
</script>

<style scoped>
.workspace-header {
  position: sticky;
  top: 0;
  z-index: var(--z-sticky);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

.workspace-nav-bar {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: var(--space-lg);
  height: var(--nav-height);
  padding: 0 var(--workspace-inline-padding);
}

.nav-start {
  justify-self: start;
  display: flex;
  align-items: center;
  min-width: 0;
}

.nav-brand {
  display: inline-flex;
  align-items: center;
  text-decoration: none;
}

.nav-center {
  position: relative;
  justify-self: center;
  display: flex;
  align-items: center;
  gap: clamp(var(--space-xl), 4vw, calc(var(--space-2xl) + var(--space-xl)));
  height: 100%;
}

.nav-active-pill {
  position: absolute;
  left: 0;
  top: 50%;
  height: 38px;
  margin-top: -19px;
  border-radius: var(--radius-sm);
  background: var(--color-primary-soft);
  opacity: 0;
  pointer-events: none;
  z-index: 0;
}

.nav-active-pill.is-visible {
  opacity: 1;
}

.nav-active-pill.is-ready {
  transition:
    transform 240ms cubic-bezier(0.22, 1, 0.36, 1),
    width 240ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity var(--duration-fast) ease-out;
}

.nav-tab {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 100px;
  height: 38px;
  padding: 0 var(--space-lg);
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-secondary);
  font-size: var(--font-size-body);
  font-weight: 500;
  white-space: nowrap;
  transition:
    color var(--duration-fast),
    background-color var(--duration-fast);
}

.nav-tab:hover:not(.active) {
  color: var(--color-text);
  background: var(--color-row-hover);
}

.nav-tab.active {
  color: var(--color-primary-hover);
  font-weight: 600;
}

.nav-end {
  justify-self: end;
  display: flex;
  align-items: center;
}

.avatar-trigger {
  display: inline-grid;
  place-items: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  transition: background-color var(--duration-fast);
}

.avatar-trigger:hover {
  background: var(--color-row-hover);
}

.nav-user-avatar {
  background: var(--color-primary-soft);
  color: var(--color-primary);
  border: 1px solid var(--color-border);
  font-size: var(--font-size-body);
  font-weight: 600;
}
</style>
