<template>
  <button
    ref="trigger"
    class="usage-trigger"
    type="button"
    aria-label="查看用量与费用"
    title="用量与费用"
    :aria-expanded="open"
    aria-haspopup="dialog"
    @click="toggle"
  >
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      aria-hidden="true"
    >
      <ellipse cx="12" cy="5" rx="8" ry="3.5" />
      <path d="M4 5v14a8 3.5 0 0 0 16 0V5M4 12a8 3.5 0 0 0 16 0" />
    </svg>
  </button>
  <Teleport v-if="open && layer" :to="layer">
    <section
      ref="panel"
      class="details"
      tabindex="-1"
      role="dialog"
      aria-label="本轮用量与费用"
      :style="position"
    >
      <header>
        <strong>{{ info.label }}</strong
        ><b>{{ info.total }}</b>
        <button type="button" aria-label="关闭明细" @click="close(true)">
          <el-icon><Close /></el-icon>
        </button>
      </header>
      <p>
        {{ message.name }} <span v-if="info.version"> · 价目版本 {{ info.version }}</span>
      </p>
      <p v-if="info.rule">{{ info.rule }}</p>
      <p v-if="info.reason" class="reason">{{ info.reason }}</p>
      <p v-if="info.estimate">分项估算合计 {{ info.estimate }}</p>
      <template v-if="calls.length > 1">
        <p>模型调用 {{ calls.length }} 次 · 工具 {{ message.tools?.length || 0 }} 次</p>
        <details v-for="call in calls" :key="call.no" class="line">
          <summary>第 {{ call.no }} 次 · {{ call.label }} {{ call.total }}</summary>
          <p>{{ call.rule || call.reason }}</p>
          <p>单价单位 {{ call.unit }}</p>
          <dl v-for="row in call.rows" :key="row.label">
            <dt>{{ row.label }}</dt><dd>{{ row.tokens }} Token</dd>
            <dt>单价</dt><dd>{{ row.price }}</dd>
            <dt>金额</dt><dd>{{ row.amount }}</dd>
          </dl>
        </details>
      </template>
      <div v-for="row in calls.length > 1 ? [] : info.rows" :key="row.label" class="line">
        <strong>{{ row.label }}</strong>
        <dl>
          <dt>单价</dt>
          <dd>{{ row.price === '—' ? '—' : row.price + ' ' + info.unit }}</dd>
          <dt>用量</dt>
          <dd>{{ row.tokens === '—' ? '—' : row.tokens + ' Token' }}</dd>
          <dt>估算金额</dt>
          <dd>
            {{
              row.amount === '—'
                ? '—'
                : row.amount + ' ' + (message.cost?.pricingSnapshot?.currency || '')
            }}
          </dd>
        </dl>
      </div>
      <dl class="line">
        <dt>总 Token</dt>
        <dd>{{ count(message.usage?.totalTokens) }}</dd>
        <dt>输入 Token</dt>
        <dd>{{ count(message.usage?.inputTokens) }}</dd>
        <dt>缓存命中率</dt>
        <dd>{{ info.cacheRate }}</dd>
        <template v-if="message.usage?.reasoningTokens != null">
          <dt>推理 Token（含在输出内）</dt>
          <dd>{{ count(message.usage.reasoningTokens) }}</dd>
        </template>
        <dt>思考用时</dt>
        <dd>{{ seconds(message.thinkingDurationMs) }}</dd>
        <dt>总用时</dt>
        <dd>{{ seconds(message.durationMs) }}</dd>
      </dl>
      <p>分项按调用时价格估算，以供应商账单为准。“—”表示暂无数据。</p>
    </section>
  </Teleport>
</template>
<script setup>
import { computed, inject, nextTick, onBeforeUnmount, ref } from 'vue'
import { Close } from '@element-plus/icons-vue'
import { count, seconds, messageUsage } from '@/utils/aiUsage'

const props = defineProps({ message: { type: Object, required: true } })
const layer = inject('usageLayer')
const calls = computed(() => (props.message.modelCalls || []).map(({ callNo, cost, usage }) => ({
  no: callNo,
  ...messageUsage({ cost, usage: {
    inputTokens: usage.input_tokens, outputTokens: usage.output_tokens,
    cacheReadTokens: usage.cache_read_tokens, cacheWriteTokens: usage.cache_write_tokens,
  } }),
})))
const info = computed(() => messageUsage(props.message))
const trigger = ref()
const panel = ref()
const position = ref({})
const open = ref(false)

let observer
function outside(event) {
  if (!panel.value?.contains(event.target) && !trigger.value?.contains(event.target)) close()
}
function key(event) {
  if (event.key === 'Escape') {
    event.preventDefault()
    close(true)
  }
}
function close(restore = false) {
  observer?.disconnect()
  open.value = false
  document.removeEventListener('pointerdown', outside, true)
  document.removeEventListener('focusin', outside, true)
  document.removeEventListener('keydown', key)
  if (restore) trigger.value?.focus({ preventScroll: true })
}
async function toggle() {
  if (open.value) return close(true)
  open.value = true
  await nextTick()
  if (!panel.value) return
  observer = new ResizeObserver(place)
  observer.observe(layer.value)
  place()
  panel.value.focus({ preventScroll: true })
  document.addEventListener('pointerdown', outside, true)
  document.addEventListener('focusin', outside, true)
  document.addEventListener('keydown', key)
}
function place() {
  if (!panel.value || !layer.value) return
  const bounds = layer.value.getBoundingClientRect()
  const anchor = trigger.value.getBoundingClientRect()
  const height = panel.value.offsetHeight
  const top = anchor.top - bounds.top
  position.value = {
    top:
      Math.max(
        0,
        Math.min(bounds.height - height, top - height > 0 ? top - height : top + anchor.height),
      ) + 'px',
    left:
      Math.max(
        0,
        Math.min(bounds.width - panel.value.offsetWidth, anchor.right - bounds.left + 4),
      ) + 'px',
  }
}
onBeforeUnmount(() => close())
</script>
<style scoped>
summary { cursor: pointer; padding: var(--space-xs) 0; }
button {
  display: inline-grid;
  place-items: center;
  min-width: 36px;
  min-height: 36px;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  color: var(--color-text-secondary);
  background: transparent;
}
button:hover,
button[aria-expanded='true'] {
  background: var(--color-primary-soft);
  color: var(--color-primary);
}
.details {
  position: absolute;
  pointer-events: auto;
  width: min(340px, 100%);
  max-height: 100%;
  overflow: auto;
  overscroll-behavior: contain;
  padding: var(--space-md) var(--space-lg) var(--space-lg);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-raised);
  color: var(--color-text);
  font-size: var(--font-size-caption);
  font-variant-numeric: tabular-nums;
  line-height: 1.75;
  overflow-wrap: anywhere;
}
header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-xs);
  font-size: var(--font-size-caption);
}
b {
  color: var(--color-primary);
  margin-left: auto;
}
.line {
  margin: 10px 0;
  border-top: 1px solid var(--color-border);
  padding-top: 10px;
}
dl {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: var(--space-2xs) var(--space-sm);
}
dd {
  text-align: right;
}
p,
dt {
  color: var(--color-text-secondary);
}
.reason {
  color: var(--color-warning);
}
</style>
