<template>
  <AuthShell>
    <el-text tag="p" class="component-text auth-heading-kicker">START YOUR STORY</el-text>
    <AppHeading class="auth-title">开启你的下一章</AppHeading>
    <el-text tag="p" class="component-text auth-subtitle">创建一个账号，让每一次职业选择更从容。</el-text>

    <el-radio-group v-model="form.userType" class="role-picker" aria-label="选择注册身份">
      <el-radio-button :value="1">我是求职者</el-radio-button>
      <el-radio-button :value="2">我是招聘者</el-radio-button>
    </el-radio-group>
    <el-text tag="p" class="component-text role-tip">
      {{
        form.userType === 1
          ? '制作简历、获取诊断建议，发现心仪的职位'
          : '展示企业、发布职位，遇见合适的人才'
      }}
    </el-text>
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
        {{ loading ? '注册中…' : '创建账号' }}
        <el-icon v-if="!loading"><Right /></el-icon>
      </el-button>
    </el-form>
    <AppBox class="auth-switch">
      <el-text class="component-text">已经有账号了？</el-text>
      <RouterLink to="/auth/login">前往登录 ↗</RouterLink>
    </AppBox>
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
const captchaLoading = ref(false)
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

// 注册（成功后自动登录）
async function handleRegister() {
  if (loading.value || captchaLoading.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid || loading.value || captchaLoading.value) return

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
