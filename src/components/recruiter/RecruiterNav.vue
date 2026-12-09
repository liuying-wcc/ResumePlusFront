<template>
  <AppBox as="nav" class="recruiter-nav workspace-nav" aria-label="主导航">
    <AppBox class="nav-left">
      <RouterLink class="brand" to="/recruiter/jobs" aria-label="ResumePlus 首页"
        ><BrandLogo
      /></RouterLink>
      <el-button
        text
        :class="{ active: isActive('/recruiter/company') }"
        :aria-current="isActive('/recruiter/company') ? 'page' : undefined"
        @click="go('/recruiter/company')"
      >
        企业信息
      </el-button>
      <el-button
        text
        :class="{ active: isActive('/recruiter/jobs') }"
        :aria-current="isActive('/recruiter/jobs') ? 'page' : undefined"
        @click="go('/recruiter/jobs')"
      >
        职位管理
      </el-button>
      <el-button
        text
        :class="{ active: isActive('/recruiter/applications') }"
        :aria-current="isActive('/recruiter/applications') ? 'page' : undefined"
        @click="go('/recruiter/applications')"
      >
        简历接收箱
      </el-button>
    </AppBox>
    <AppBox class="nav-mid">
      <el-button
        text
        :class="{ active: isActive('/pay') }"
        :aria-current="isActive('/pay') ? 'page' : undefined"
        @click="go('/pay')"
        >会员</el-button
      >
    </AppBox>
    <AppBox class="nav-right">
      <el-badge :value="unread" :hidden="unread === 0" :max="99" :offset="[-2, 2]">
        <el-button text :icon="ChatDotRound" @click="go('/msg/center')">消息</el-button>
      </el-badge>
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
      <ProfileGuideDialog />
    </AppBox>
  </AppBox>
</template>

<script setup>
import BrandLogo from '@/components/common/BrandLogo.vue'
import { useRoute, useRouter } from 'vue-router'
import { SwitchButton, ChatDotRound, UserFilled } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import { useMessageBadge } from '@/composables/useMessageBadge'
import { logout as logoutApi } from '@/api/auth'
import ProfileGuideDialog from '@/components/common/ProfileGuideDialog.vue'

const { unread } = useMessageBadge()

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
