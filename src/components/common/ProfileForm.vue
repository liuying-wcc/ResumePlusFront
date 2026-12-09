<template>
  <el-form
    ref="formRef"
    v-loading="loading"
    :model="form"
    :rules="rules"
    label-width="90px"
    class="profile-form"
  >
    <el-form-item label="头像">
      <AppBox class="avatar-row">
        <el-avatar :size="72" :src="form.avatar || undefined" :icon="UserFilled" />
        <el-upload
          :show-file-list="false"
          :before-upload="handleAvatarUpload"
          accept="image/*"
        >
          <el-button size="small" :loading="uploading">更换头像</el-button>
        </el-upload>
      </AppBox>
    </el-form-item>

    <el-form-item label="用户名">
      <el-text class="component-text user-name">{{ form.userName || '-' }}</el-text>
    </el-form-item>

    <el-form-item label="性别" prop="gender">
      <el-radio-group v-model="form.gender">
        <el-radio :value="1">男</el-radio>
        <el-radio :value="2">女</el-radio>
        <el-radio :value="0">保密</el-radio>
      </el-radio-group>
    </el-form-item>

    <el-form-item label="出生日期" prop="birthDate">
      <AppBox class="birth-row">
        <el-date-picker
          v-model="form.birthDate"
          type="date"
          placeholder="选择出生日期"
          value-format="YYYY-MM-DD"
          format="YYYY-MM-DD"
          :clearable="true"
          style="width: 180px"
        />
        <el-text v-if="age" class="component-text age-tip">{{ age }} 岁</el-text>
      </AppBox>
    </el-form-item>

    <el-form-item label="手机号" prop="phone">
      <el-input
        v-model="form.phone"
        maxlength="11"
        placeholder="请输入手机号"
        style="width: 240px"
      />
    </el-form-item>

    <el-form-item>
      <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
    </el-form-item>
  </el-form>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { UserFilled } from '@element-plus/icons-vue'
import { getProfile, updateProfile, uploadAvatar } from '@/api/user'
import { useAuthStore } from '@/stores/auth'

const emit = defineEmits(['saved'])
const authStore = useAuthStore()

const formRef = ref(null)
const loading = ref(false)
const uploading = ref(false)
const saving = ref(false)

const form = reactive({
  userName: '',
  avatar: '',
  gender: 0,
  birthDate: null,
  phone: '',
})

/** 由出生日期计算年龄 */
const age = computed(() => {
  if (!form.birthDate) return ''
  const b = new Date(form.birthDate)
  if (Number.isNaN(b.getTime())) return ''
  let a = new Date().getFullYear() - b.getFullYear()
  const m = new Date().getMonth() - b.getMonth()
  if (m < 0 || (m === 0 && new Date().getDate() < b.getDate())) a--
  return a >= 0 && a < 130 ? a : ''
})

const validatePhone = (rule, value, callback) => {
  if (value && !/^1\d{10}$/.test(value)) {
    callback(new Error('请输入 11 位手机号'))
  } else {
    callback()
  }
}

const rules = {
  phone: [{ validator: validatePhone, trigger: 'blur' }],
}

async function loadProfile() {
  loading.value = true
  try {
    const res = await getProfile()
    if (res.code === 200) {
      form.userName = res.data.userName
      form.avatar = res.data.avatar || ''
      form.gender = res.data.gender ?? 0
      form.birthDate = res.data.birthDate || null
      form.phone = res.data.phone || ''
    }
  } finally {
    loading.value = false
  }
}

async function handleAvatarUpload(file) {
  uploading.value = true
  try {
    const res = await uploadAvatar(file)
    if (res.code === 200) {
      form.avatar = res.data.url
      // 同步导航栏头像
      authStore.saveUserInfo({ ...authStore.userInfo, avatar: res.data.url })
      ElMessage.success('头像上传成功')
    }
  } finally {
    uploading.value = false
  }
  return false // 阻止 el-upload 默认上传
}

async function handleSave() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    const res = await updateProfile({
      gender: form.gender,
      birthDate: form.birthDate || null,
      phone: form.phone || null,
    })
    if (res.code === 200) {
      ElMessage.success('保存成功')
      emit('saved')
    }
  } finally {
    saving.value = false
  }
}

onMounted(loadProfile)
</script>

<style scoped>
.avatar-row {
  display: flex;
  align-items: center;
  gap: 16px;
}

.user-name {
  color: var(--color-text);
}

.birth-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.age-tip {
  font-size: 13px;
  color: var(--color-text-muted);
}
</style>
