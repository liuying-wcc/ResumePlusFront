<template>
  <article v-if="message.role === 'user'" class="question" aria-label="我的问题">
    <span v-if="message.references?.length" class="reference-labels">{{ message.references.join(' · ') }}</span>
    {{ message.text }}
  </article>
  <article v-else class="answer" :aria-label="message.name + ' 的回答'">
    <div class="byline">
      <el-icon><ChatLineRound /></el-icon>{{ message.name }}
      <span v-if="progress" role="status" class="progress" :class="{ 'is-active': active }">
        <span v-if="active" class="status-pulse" aria-hidden="true" />
        {{ progress }}
      </span>
    </div>
    <template v-for="phase in phases" :key="phase.callNo">
      <AIThinkingPanel
        v-if="phase.thinkingContent"
        :active="isThinking(phase)"
        :paused="message.recovering || stopping"
        :interrupted="interrupted(phase)"
        :duration="isThinking(phase) ? thinkingMs : phase.duration"
        :content="phase.thinkingContent"
      />
      <div v-if="html[phase.callNo]" class="markdown" v-html="html[phase.callNo]"></div>
      <AIToolCallList v-if="phase.tools.length" :tools="phase.tools" />
    </template>
    <p v-if="message.error" class="error" role="status">
      {{ message.error }}<span v-if="message.text"> · 回答未完成</span>
    </p>
    <footer v-if="message.status !== 'pending'">
      <el-button
        v-if="message.text"
        text
        circle
        class="copy"
        :aria-label="copied ? '已复制' : '复制回答'"
        :title="copied ? '已复制' : '复制回答'"
        :icon="copied ? Check : CopyDocument"
        @click="copy"
      />
      <AIMessageUsage :message="message" />
    </footer>
  </article>
</template>

<script setup>
import AIToolCallList from './AIToolCallList.vue'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { Check, ChatLineRound, CopyDocument } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import AIMessageUsage from './AIMessageUsage.vue'
import AIThinkingPanel from './AIThinkingPanel.vue'
import { useAIMessageProgress } from '@/composables/useAIMessageProgress'
import { renderAIAnswer } from '@/utils/aiMarkdown'

const props = defineProps({ message: { type: Object, required: true }, stopping: Boolean })
const { progress, thinkingMs, active } = useAIMessageProgress(props)
const phases = computed(() => {
  const m = props.message
  // 部分历史只有合并文本，续接生成的残缺分段不能覆盖已加载内容。
  const complete = m.phases?.length &&
    m.phases.reduce((n, p) => n + p.thinkingContent.length, 0) === (m.thinkingContent || '').length &&
    m.phases.reduce((n, p) => n + p.text.length, 0) === (m.text || '').length
  const steps = complete ? m.phases : [{
    callNo: 1, thinkingContent: m.thinkingContent, text: m.text, duration: m.thinkingDurationMs,
  }]
  return steps.map((step) => ({
    ...step,
    tools: (m.tools || []).filter((tool) => !complete || (tool.callNo || 1) === step.callNo),
  }))
})
function isThinking(phase) {
  const m = props.message
  return m.status === 'pending' && m.thinking && (m.activeCall || 1) === phase.callNo
}
function interrupted(phase) {
  return ['cancelled', 'failed'].includes(props.message.status) && !phase.text &&
    !phase.tools.length && (phase.interrupted || phase.callNo === phases.value.at(-1)?.callNo)
}
const html = ref({})
const copied = ref(false)
let renderTimer
let copyTimer

function render() {
  renderTimer = null
  html.value = Object.fromEntries(phases.value.filter((phase) => phase.text)
    .map((phase) => [phase.callNo, renderAIAnswer(phase.text)]))
}
watch(
  () => [props.message.text, props.message.status, props.message.phases],
  () => {
    if (props.message.role !== 'assistant') return
    if (props.message.status !== 'pending' || !Object.keys(html.value).length) {
      clearTimeout(renderTimer)
      render()
    } else if (!renderTimer) renderTimer = setTimeout(render, 75)
  },
  { immediate: true },
)

async function copy() {
  try {
    await navigator.clipboard.writeText(props.message.text)
    copied.value = true
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copied.value = false
    }, 1800)
  } catch {
    ElMessage.warning('浏览器未允许复制，请选中文字手动复制')
  }
}
onBeforeUnmount(() => {
  clearTimeout(renderTimer)
  clearTimeout(copyTimer)
})
</script>

<style scoped>
.reference-labels { display:block; margin-bottom:4px; font-size:var(--font-size-micro); opacity:.85; }
.question {
  align-self: flex-end;
  max-width: 90%;
  border-radius: var(--radius-md) var(--radius-md) var(--radius-xs) var(--radius-md);
  padding: var(--space-md) var(--space-lg);
  background: var(--color-primary-soft);
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
.answer {
  min-width: 0;
  overflow-wrap: anywhere;
}
.byline {
  flex-wrap: wrap;
  color: var(--color-primary);
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  font-size: var(--font-size-caption);
  font-weight: 600;
}
.byline .el-icon {
  font-size: var(--font-size-card);
}
.progress {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  color: var(--color-text-muted);
  font-weight: normal;
  font-size: var(--font-size-micro);
}
.progress.is-active {
  padding: var(--space-2xs) var(--space-sm);
  border-radius: var(--radius-xs);
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
  font-weight: 500;
}
.status-pulse {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--color-primary);
  animation: ai-dot-pulse 1.2s ease-in-out infinite;
}
@keyframes ai-dot-pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.4;
    transform: scale(0.8);
  }
}
.error {
  margin-top: 8px;
  color: var(--color-warning);
  font-size: var(--font-size-caption);
}
footer {
  display: flex;
  gap: var(--space-2xs);
  align-items: center;
  margin-top: 6px;
}
.copy {
  width: 36px;
  height: 36px;
  font-size: var(--font-size-body);
  color: var(--color-text-muted);
}
.markdown {
  line-height: 1.8;
  margin-top: 8px;
}
.markdown :deep(:is(p, pre, blockquote, ul, ol, table, hr)) {
  margin: 0.6em 0;
}
.markdown :deep(:is(h1, h2, h3, h4, h5, h6)) {
  font-size: 1.08em;
  margin: 1em 0 0.4em;
}
.markdown :deep(:is(h1, h2)) {
  font-size: 1.2em;
}
.markdown :deep(ul),
.markdown :deep(ol) {
  padding-left: 1.5em;
}
.markdown :deep(code) {
  font:
    0.93em/1.65 Consolas,
    monospace;
}
.markdown :deep(:not(pre) > code) {
  padding: var(--space-2xs) var(--space-xs);
  background: var(--color-surface-muted);
  border-radius: var(--radius-xs);
}
.markdown :deep(pre) {
  overflow: auto;
  padding: var(--space-md);
  background: var(--color-background);
  border-radius: var(--radius-sm);
}
.markdown :deep(blockquote) {
  border-left: 3px solid var(--color-border-strong);
  padding-left: var(--space-md);
  color: var(--color-text-secondary);
}
.markdown :deep(hr) {
  border: 0;
  border-top: 1px solid var(--color-border);
}
.markdown :deep(table) {
  display: block;
  overflow: auto;
  border-collapse: collapse;
}
.markdown :deep(:is(td, th)) {
  border: 1px solid var(--color-border);
  min-width: 6em;
  padding: var(--space-xs) var(--space-sm);
}
.markdown :deep(th) {
  background: var(--color-background);
}
</style>
