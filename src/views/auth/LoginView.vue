<template>
  <AuthShell>
    <el-text tag="p" class="component-text auth-heading-kicker">WELCOME BACK</el-text>
    <AppHeading class="auth-title">欢迎回来</AppHeading>
    <el-text tag="p" class="component-text auth-subtitle">登录你的工作台，继续书写职业故事。</el-text>

    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      size="large"
      @submit.prevent="handleLogin"
    >
      <el-form-item label="用户名 / 手机号" prop="username">
        <el-input
          v-model="form.username"
          placeholder="请输入用户名或手机号"
          :prefix-icon="User"
          autocomplete="username"
        />
      </el-form-item>
      <el-form-item label="密码" prop="password">
        <el-input
          v-model="form.password"
          type="password"
          placeholder="请输入密码"
          :prefix-icon="Lock"
          autocomplete="current-password"
          show-password
        />
      </el-form-item>
      <el-form-item label="图形验证码" prop="captchaCode">
        <AppBox class="captcha-row">
          <el-input
            v-model="form.captchaCode"
            placeholder="请输入验证码"
            maxlength="4"
            autocomplete="off"
          />
          <el-button
            v-if="captchaImage"
            class="component-action captcha-refresh"
            native-type="button"
            aria-label="刷新图形验证码"
            :disabled="captchaLoading || loading"
            :aria-busy="captchaLoading"
            :title="captchaLoading ? '验证码加载中…' : '点击刷新验证码'"
            @click="loadCaptcha"
          >
            <el-image fit="cover" :data-image-source="captchaImage" :src="captchaImage" class="captcha-img" alt="图形验证码" />
          </el-button>
          <el-button v-else plain :loading="captchaLoading" :disabled="loading" @click="loadCaptcha">
            获取验证码
          </el-button>
        </AppBox>
      </el-form-item>
      <el-button class="auth-submit" type="primary" native-type="submit" :loading="loading" :disabled="captchaLoading">
        {{ loading ? '登录中…' : '登录工作台' }}
        <el-icon v-if="!loading"><Right /></el-icon>
      </el-button>
    </el-form>
    <AppBox class="auth-switch">
      <el-text class="component-text">还没有账号？</el-text>
      <RouterLink to="/auth/register">免费创建账号 ↗</RouterLink>
    </AppBox>
  </AuthShell>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { User, Lock, Right } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { getCaptcha, login } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'

import AuthShell from '@/components/common/AuthShell.vue'

const router = useRouter()
const authStore = useAuthStore()
const formRef = ref(null)
const loading = ref(false)
const captchaLoading = ref(false)
const captchaKey = ref('')
const captchaImage = ref('')

const form = reactive({
  username: '',
  password: '',
  captchaCode: '',
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  captchaCode: [{ required: true, message: '请输入验证码', trigger: 'blur' }],
}

// 加载验证码
async function loadCaptcha() {
  if (captchaLoading.value) return
  captchaLoading.value = true
  try {
    const res = await getCaptcha(captchaKey.value)
    if (res.code === 200) {
      captchaKey.value = res.data.captchaKey
      captchaImage.value = res.data.captchaImage
      form.captchaCode = ''
      formRef.value?.clearValidate('captchaCode')
    }
  } catch {
    ElMessage.error('验证码加载失败，请点击重试')
  } finally {
    captchaLoading.value = false
  }
}

// 登录
async function handleLogin() {
  if (loading.value || captchaLoading.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid || loading.value || captchaLoading.value) return

  loading.value = true
  try {
    const res = await login({
      username: form.username,
      password: form.password,
      captchaKey: captchaKey.value,
      captchaCode: form.captchaCode,
    })

    if (res.code === 200) {
      authStore.login(res.data)
      ElMessage.success('登录成功')
      router.push('/')
    } else {
      ElMessage.error(res.message)
      await loadCaptcha() // 刷新验证码
    }
  } catch {
    await loadCaptcha()
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadCaptcha()
})
</script>
