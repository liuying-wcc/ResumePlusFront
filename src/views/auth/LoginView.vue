<template>
  <AuthShell>
    <p class="auth-heading-kicker">WELCOME BACK</p>
    <h2 class="auth-title">欢迎回来</h2>
    <p class="auth-subtitle">登录你的工作台，继续书写职业故事。</p>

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
        <div class="captcha-row">
          <el-input
            v-model="form.captchaCode"
            placeholder="请输入验证码"
            maxlength="4"
            autocomplete="off"
          />
          <button
            v-if="captchaImage"
            class="captcha-refresh"
            type="button"
            aria-label="刷新图形验证码"
            title="点击刷新验证码"
            @click="loadCaptcha"
          >
            <img :src="captchaImage" class="captcha-img" alt="图形验证码" />
          </button>
          <el-button v-else plain @click="loadCaptcha">获取验证码</el-button>
        </div>
      </el-form-item>
      <el-button class="auth-submit" type="primary" native-type="submit" :loading="loading">
        {{ loading ? '登录中…' : '登录工作台' }}
        <el-icon v-if="!loading"><Right /></el-icon>
      </el-button>
    </el-form>
    <div class="auth-switch">
      <span>还没有账号？</span>
      <RouterLink to="/auth/register">免费创建账号 ↗</RouterLink>
    </div>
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
  try {
    const res = await getCaptcha()
    if (res.code === 200) {
      captchaKey.value = res.data.captchaKey
      captchaImage.value = res.data.captchaImage
    }
  } catch {
    ElMessage.error('验证码加载失败')
  }
}

// 登录
async function handleLogin() {
  if (loading.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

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
      loadCaptcha() // 刷新验证码
    }
  } catch {
    loadCaptcha()
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  loadCaptcha()
})
</script>
