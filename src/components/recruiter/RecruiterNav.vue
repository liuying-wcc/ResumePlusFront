<template>
  <div class="recruiter-nav">
    <div class="nav-left">
      <span class="brand">ResumePlus</span>
      <el-button text :class="{ active: isActive('/recruiter/company') }" @click="go('/recruiter/company')">
        企业信息
      </el-button>
      <el-button text :class="{ active: isActive('/recruiter/jobs') }" @click="go('/recruiter/jobs')">
        职位管理
      </el-button>
      <el-button text :class="{ active: isActive('/recruiter/applications') }" @click="go('/recruiter/applications')">
        简历接收箱
      </el-button>
    </div>
    <div class="nav-mid">
      <el-button text :class="{ active: isActive('/pay') }" @click="go('/pay')">会员</el-button>
    </div>
    <div class="nav-right">
      <el-badge :value="unread" :hidden="unread === 0" :max="99" :offset="[-2, 2]">
        <el-button text :icon="ChatDotRound" @click="go('/msg/center')">消息</el-button>
      </el-badge>
      <el-tooltip content="个人中心" placement="bottom">
        <el-avatar
          :size="32"
          class="nav-avatar"
          :src="authStore.userInfo?.avatar || undefined"
          :icon="UserFilled"
          @click="go('/profile')"
        />
      </el-tooltip>
      <el-button text :icon="SwitchButton" @click="handleLogout">退出</el-button>
      <ProfileGuideDialog />
    </div>
  </div>
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router'
import { SwitchButton, ChatDotRound, UserFilled } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import { useMessageBadge } from '@/composables/useMessageBadge'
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

function handleLogout() {
  authStore.logout()
  router.push('/auth/login')
}
</script>

<style scoped>
.recruiter-nav {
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

.nav-mid {
  display: flex;
  align-items: center;
}

.nav-right {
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

.nav-avatar {
  cursor: pointer;
  flex-shrink: 0;
}
</style>
