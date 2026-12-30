<template>
  <AuthShell>
    <h2 class="auth-title">欢迎回来</h2>

    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      size="large"
      class="auth-form"
      @submit.prevent="handleLogin"
    >
      <el-form-item label="用户名" prop="username">
        <el-input
          v-model="form.username"
          placeholder="请输入用户名"
          autocomplete="username"
        />
      </el-form-item>

      <el-form-item label="密码" prop="password">
        <el-input
          v-model="form.password"
          type="password"
          placeholder="请输入密码"
          autocomplete="current-password"
          show-password
        />
      </el-form-item>

      <el-form-item label="图形验证码" prop="captchaCode">
        <div class="captcha-row">
          <el-input
            v-model="form.captchaCode"
            placeholder="输入验证码"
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
            <el-image
              fit="cover"
              :data-image-source="captchaImage"
              :src="captchaImage"
              class="captcha-img"
              alt="图形验证码"
            />
          </el-button>
          <el-button
            v-else
            plain
            class="captcha-fallback-btn"
            :loading="captchaLoading"
            :disabled="loading"
            @click="loadCaptcha"
          >
            获取验证码
          </el-button>
        </div>
      </el-form-item>

      <el-button
        class="auth-submit"
        type="primary"
        native-type="submit"
        :loading="loading"
        :disabled="captchaLoading"
      >
        {{ loading ? '登录中…' : '登录工作台' }}
        <el-icon v-if="!loading"><Right /></el-icon>
      </el-button>
    </el-form>

    <p class="auth-captcha-tip">点击图形验证码可换一张</p>
  </AuthShell>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { Right } from '@element-plus/icons-vue'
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
    const data = await getCaptcha(captchaKey.value)
    if (data) {
      captchaKey.value = data.captchaKey
      captchaImage.value = data.captchaImage
      form.captchaCode = ''
      formRef.value?.clearValidate('captchaCode')
    }
  } catch (err) {
    if (!err?.handled) ElMessage.error('验证码加载失败，请点击重试')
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
    const data = await login({
      username: form.username,
      password: form.password,
      captchaKey: captchaKey.value,
      captchaCode: form.captchaCode,
    })
    authStore.login(data)
    ElMessage.success('登录成功')
    router.push('/')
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
