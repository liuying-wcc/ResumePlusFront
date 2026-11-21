<template>
  <AuthShell>
    <p class="auth-heading-kicker">START YOUR STORY</p>
    <h2 class="auth-title">开启你的下一章</h2>
    <p class="auth-subtitle">创建一个账号，让每一次职业选择更从容。</p>

    <el-radio-group v-model="form.userType" class="role-picker" aria-label="选择注册身份">
      <el-radio-button :value="1">我是求职者</el-radio-button>
      <el-radio-button :value="2">我是招聘者</el-radio-button>
    </el-radio-group>
    <p class="role-tip">
      {{
        form.userType === 1
          ? '制作简历、获取诊断建议，发现心仪的职位'
          : '展示企业、发布职位，遇见合适的人才'
      }}
    </p>
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      size="large"
      @submit.prevent="handleRegister"
    >
      <el-form-item label="用户名 / 手机号" prop="username">
        <el-input
          v-model="form.username"
          placeholder="请输入用户名或手机号"
          :prefix-icon="User"
          autocomplete="username"
          maxlength="20"
        />
      </el-form-item>
      <el-form-item label="设置密码" prop="password">
        <el-input
          v-model="form.password"
          type="password"
          placeholder="设置 6–20 位密码"
          :prefix-icon="Lock"
          autocomplete="new-password"
          show-password
        />
      </el-form-item>
      <el-form-item label="确认密码" prop="confirmPassword">
        <el-input
          v-model="form.confirmPassword"
          type="password"
          placeholder="再次输入密码"
          :prefix-icon="Lock"
          autocomplete="new-password"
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
        {{ loading ? '注册中…' : '创建账号' }}
        <el-icon v-if="!loading"><Right /></el-icon>
      </el-button>
    </el-form>
    <div class="auth-switch">
      <span>已经有账号了？</span>
      <RouterLink to="/auth/login">前往登录 ↗</RouterLink>
    </div>
  </AuthShell>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { User, Lock, Right } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { getCaptcha, register } from '@/api/auth'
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
  confirmPassword: '',
  captchaCode: '',
  userType: 1, // 1=求职者, 2=招聘者
})

const validateConfirm = (rule, value, callback) => {
  if (value !== form.password) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度为 6-20 位', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入密码', trigger: 'blur' },
    { validator: validateConfirm, trigger: 'blur' },
  ],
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

// 注册（成功后自动登录）
async function handleRegister() {
  if (loading.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    const res = await register({
      username: form.username,
      password: form.password,
      confirmPassword: form.confirmPassword,
      captchaKey: captchaKey.value,
      captchaCode: form.captchaCode,
      userType: form.userType,
    })

    if (res.code === 200) {
      authStore.login(res.data)
      // 首次登录进入落地页后弹「完善资料」引导（可跳过）
      localStorage.setItem('profileGuidePending', '1')
      ElMessage.success('注册成功，欢迎加入')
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
