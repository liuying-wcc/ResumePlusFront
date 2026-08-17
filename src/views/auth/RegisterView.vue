<template>
  <div class="register-container">
    <div class="register-card">
      <h2 class="register-title">ResumePlus</h2>
      <p class="register-subtitle">创建账号 · 在线简历编辑与诊断平台</p>

      <!-- 角色选择 -->
      <el-radio-group v-model="form.userType" class="role-picker">
        <el-radio-button :value="1">求职者</el-radio-button>
        <el-radio-button :value="2">招聘者</el-radio-button>
      </el-radio-group>
      <p class="role-tip">{{ form.userType === 1 ? '在线制作简历、获取 AI 诊断、投递职位' : '维护企业信息、发布职位、接收简历' }}</p>

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="0"
        size="large"
        @keyup.enter="handleRegister"
      >
        <el-form-item prop="username">
          <el-input
            v-model="form.username"
            placeholder="用户名 / 手机号"
            :prefix-icon="User"
            maxlength="20"
          />
        </el-form-item>

        <el-form-item prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="设置密码（6-20 位）"
            :prefix-icon="Lock"
            show-password
          />
        </el-form-item>

        <el-form-item prop="confirmPassword">
          <el-input
            v-model="form.confirmPassword"
            type="password"
            placeholder="确认密码"
            :prefix-icon="Lock"
            show-password
          />
        </el-form-item>

        <el-form-item prop="captchaCode">
          <div class="captcha-row">
            <el-input
              v-model="form.captchaCode"
              placeholder="验证码"
              maxlength="4"
              style="width: 160px"
            />
            <img
              v-if="captchaImage"
              :src="captchaImage"
              class="captcha-img"
              alt="验证码"
              title="点击刷新"
              @click="loadCaptcha"
            />
            <el-button v-else text @click="loadCaptcha">
              获取验证码
            </el-button>
          </div>
        </el-form-item>

        <el-form-item>
          <el-button
            type="primary"
            :loading="loading"
            style="width: 100%"
            @click="handleRegister"
          >
            {{ loading ? '注册中...' : '注 册' }}
          </el-button>
        </el-form-item>
      </el-form>

      <div class="register-footer">
        <span>已有账号？</span>
        <el-link type="primary" :underline="false" @click="$router.push('/auth/login')">
          去登录
        </el-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { User, Lock } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { getCaptcha, register } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'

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

<style scoped>
.register-container {
  display: flex;
  justify-content: center;
  align-items: safe center;
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.register-card {
  width: 400px;
  padding: 40px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
}

.register-title {
  text-align: center;
  margin: 0 0 4px;
  font-size: 28px;
  color: #303133;
}

.register-subtitle {
  text-align: center;
  margin: 0 0 24px;
  font-size: 14px;
  color: #909399;
}

.role-picker {
  display: flex;
  width: 100%;
  margin-bottom: 8px;
}

.role-picker :deep(.el-radio-button) {
  flex: 1;
}

.role-picker :deep(.el-radio-button__inner) {
  width: 100%;
}

.role-tip {
  margin: 0 0 16px;
  font-size: 12px;
  color: #909399;
  text-align: center;
}

.captcha-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.captcha-img {
  height: 40px;
  border-radius: 4px;
  cursor: pointer;
  border: 1px solid #dcdfe6;
}

.register-footer {
  text-align: center;
  margin-top: 16px;
  font-size: 14px;
  color: #909399;
}
</style>
