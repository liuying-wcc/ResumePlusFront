<template>
  <main class="not-found">
    <p class="brand">ResumePlus</p>
    <p class="code">404</p>
    <h1>找不到这个页面</h1>
    <p class="hint">请检查网址是否正确，或返回首页继续使用。</p>
    <div>
      <el-button v-if="canGoBack" size="large" @click="router.back()">返回上一页</el-button>
      <el-button type="primary" size="large" @click="router.replace('/')">返回首页</el-button>
    </div>
  </main>
</template>

<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()
const canGoBack = Boolean(window.history.state?.back)
</script>

<style scoped>
.not-found {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px;
  text-align: center;
  background: var(--color-background);
}
.brand {
  font: bold 22px var(--font-display);
  color: var(--color-primary);
}
.code {
  margin: 24px 0;
  font: bold clamp(96px, 18vw, 168px) / 1 var(--font-display);
  color: var(--color-primary);
}
h1 {
  font-size: clamp(24px, 5vw, 32px);
}
.hint {
  margin: 12px 0 32px;
  color: var(--color-text-secondary);
}
</style>
