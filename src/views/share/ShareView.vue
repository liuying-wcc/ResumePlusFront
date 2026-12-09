<template>
  <AppBox class="share-page">
    <!-- 加载中 -->
    <AppBox v-if="loading" class="state-box">
      <el-skeleton :rows="8" animated />
    </AppBox>

    <!-- 需要密码 -->
    <AppBox v-else-if="needPassword" class="state-box">
      <el-card class="password-card">
        <AppHeading as="h3" class="pwd-title">🔒 该简历已设置访问密码</AppHeading>
        <el-text tag="p" class="component-text pwd-desc">请输入访问密码查看这份简历</el-text>
        <el-input
          v-model="password"
          type="password"
          placeholder="访问密码"
          show-password
          @keyup.enter="loadData"
        />
        <el-button type="primary" class="pwd-btn" :loading="loading" @click="loadData">
          查看简历
        </el-button>
        <el-text tag="p" v-if="passwordError" class="component-text pwd-error">{{ passwordError }}</el-text>
      </el-card>
    </AppBox>

    <!-- 错误 / 过期 / 不存在 -->
    <AppBox v-else-if="errorMsg" class="state-box">
      <el-result icon="warning" title="无法访问" :sub-title="errorMsg" />
    </AppBox>

    <!-- 渲染简历 -->
    <ResumePreview
      v-else-if="data"
      :data="previewData"
      :config="data.templateConfig"
      class="share-render"
    />
  </AppBox>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { queryShare } from '@/api/share'
import { readContent, contentProps } from '@/templates/content'
import ResumePreview from '@/components/resume/ResumePreview.vue'

const route = useRoute()

const loading = ref(true)
const needPassword = ref(false)
const password = ref('')
const passwordError = ref('')
const errorMsg = ref('')
const data = ref(null)
const previewData = computed(() =>
  contentProps(readContent(data.value?.modules || {}, data.value?.templateConfig?.sectionOrder)),
)

onMounted(loadData)

async function loadData() {
  loading.value = true
  errorMsg.value = ''
  passwordError.value = ''
  const hasPassword = !!password.value

  try {
    const res = await queryShare({
      code: route.params.code,
      password: password.value || undefined,
    })

    if (res.code === 200) {
      data.value = res.data
      needPassword.value = false
    } else if (res.code === 4010) {
      // 需要密码（首次）或密码错误（重试）
      needPassword.value = true
      passwordError.value = hasPassword ? '访问密码错误，请重试' : ''
    } else {
      needPassword.value = false
      errorMsg.value = res.message || '加载失败'
    }
  } catch (error) {
    needPassword.value = error.code === 4010
    if (needPassword.value) {
      passwordError.value = hasPassword ? error.message || '访问密码错误，请重试' : ''
    } else {
      errorMsg.value = error.message || '加载失败，请稍后重试'
    }
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.share-page {
  min-height: 100vh;
  background: #e8eaed;
  padding: 32px 24px;
  box-sizing: border-box;
}

.state-box {
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding-top: 80px;
}

.password-card {
  width: 360px;
  text-align: center;
}

.pwd-title {
  margin: 0 0 4px;
  font-size: 18px;
  color: #303133;
}

.pwd-desc {
  margin: 0 0 16px;
  font-size: 13px;
  color: #909399;
}

.pwd-btn {
  width: 100%;
  margin-top: 16px;
}

.pwd-error {
  margin-top: 12px;
  font-size: 13px;
  color: #f56c6c;
}

.share-render {
  max-width: 794px;
  margin: 0 auto;
}
</style>
