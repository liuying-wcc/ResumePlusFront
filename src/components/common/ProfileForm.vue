<template>
  <div v-loading="loading" class="profile-summary-row">
    <div class="profile-identity">
      <el-avatar :size="72" :src="form.avatar || undefined" class="profile-avatar">
        {{ avatarLetter }}
      </el-avatar>
      <div class="identity-meta">
        <span class="identity-label">{{ SETTINGS_TERMS.username }}</span>
        <strong class="identity-name">{{ form.userName || '-' }}</strong>
        <span class="identity-hint">头像同步显示于顶部导航，与正式简历照片相互独立。</span>
      </div>
    </div>

    <el-upload
      :show-file-list="false"
      :before-upload="handleAvatarUpload"
      accept="image/*"
    >
      <el-button :loading="uploading">{{ SETTINGS_TERMS.changeAvatar }}</el-button>
    </el-upload>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { getProfile, uploadAvatar } from '@/api/user'
import { useAuthStore } from '@/stores/auth'
import { SETTINGS_TERMS } from '@/constants/terms'

const authStore = useAuthStore()
const loading = ref(false)
const uploading = ref(false)

const form = reactive({
  userName: authStore.userInfo?.userName || '',
  avatar: authStore.userInfo?.avatar || '',
})

const avatarLetter = computed(() => (form.userName || 'U').trim().slice(0, 1).toUpperCase())

function syncAuthUserInfo(patch) {
  const next = { ...authStore.userInfo, ...patch }
  if (typeof authStore.saveUserInfo === 'function') {
    authStore.saveUserInfo(next)
  } else {
    authStore.userInfo = next
  }
}

onMounted(async () => {
  loading.value = true
  try {
    const data = await getProfile()
    if (data) {
      form.userName = data.userName || form.userName
      form.avatar = data.avatar || ''
      syncAuthUserInfo({
        userId: data.userId ?? authStore.userInfo?.userId,
        userName: form.userName,
        avatar: form.avatar,
      })
    }
  } finally {
    loading.value = false
  }
})

async function handleAvatarUpload(file) {
  if (!file.type.startsWith('image/')) {
    ElMessage.warning('请选择图片文件')
    return false
  }
  if (file.size > 2 * 1024 * 1024) {
    ElMessage.warning('头像图片不能超过 2MB')
    return false
  }
  uploading.value = true
  try {
    const data = await uploadAvatar(file)
    if (data?.url) {
      form.avatar = data.url
      syncAuthUserInfo({ avatar: data.url })
      ElMessage.success('头像已更新')
    }
  } finally {
    uploading.value = false
  }
  return false
}
</script>

<style scoped>
.profile-summary-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-lg);
}

.profile-identity {
  display: flex;
  align-items: center;
  gap: var(--space-lg);
}

.profile-avatar {
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
  font-size: var(--font-size-page);
  font-weight: 700;
  flex-shrink: 0;
}

.identity-meta {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.identity-label {
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
}

.identity-name {
  font-size: var(--font-size-section);
  font-weight: 700;
  color: var(--color-text);
  line-height: var(--line-height-heading);
}

.identity-hint {
  font-size: var(--font-size-caption);
  color: var(--color-text-muted);
}
</style>
