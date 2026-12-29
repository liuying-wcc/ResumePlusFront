<template>
  <main class="not-found">
    <p class="brand">ResumePlus</p>
    <p class="code">404</p>
    <h1>找不到这个页面</h1>
    <p class="hint">请检查网址是否正确，或返回首页继续使用。</p>
    <div class="actions">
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
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: var(--space-xl);
  text-align: center;
  background: var(--color-background);
}

.brand {
  font: 700 var(--font-size-section) var(--font-display);
  color: var(--color-primary);
}

.code {
  margin: var(--space-xl) 0;
  font: 700 clamp(96px, 16vw, 152px) / 1 var(--font-display);
  color: var(--color-primary);
}

h1 {
  font-size: var(--font-size-page);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
}

.hint {
  margin: var(--space-md) 0 var(--space-2xl);
  font-size: var(--font-size-body);
  color: var(--color-text-secondary);
}

.actions {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-md);
}

.actions .el-button {
  margin-left: 0;
}
</style>
