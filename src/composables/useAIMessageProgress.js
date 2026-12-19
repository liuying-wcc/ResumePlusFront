import { computed, ref, watch } from 'vue'

export function waitingLabel(seconds) {
  if (seconds < 5) return '正在准备回答…'
  if (seconds < 30) return '正在等待模型响应 · ' + seconds + ' 秒'
  if (seconds < 60) return '模型响应较慢 · 已等待 ' + seconds + ' 秒'
  return '仍在等待模型响应 · ' + seconds + ' 秒，可停止生成'
}

export function useAIMessageProgress(props) {
  const now = ref(Date.now())
  const active = computed(
    () => props.message.role === 'assistant' && props.message.status === 'pending',
  )
  watch(
    () => active.value && (!props.message.text || props.message.thinking),
    (waiting, _, cleanup) => {
      if (!waiting) return
      now.value = Date.now()
      const timer = setInterval(() => {
        now.value = Date.now()
      }, 500)
      cleanup(() => clearInterval(timer))
    },
    { immediate: true },
  )
  const progress = computed(() => {
    const m = props.message
    if (!active.value) return ''
    if (props.stopping) return '正在停止…'
    if (m.recovering) return '正在恢复回答…'
    if (m.thinking || m.tools?.some((tool) => tool.status === 'RUNNING')) return ''
    if (m.text) return '正在生成…'
    if (m.thinking && m.thinkingContent) return ''
    return waitingLabel(Math.floor((now.value - (m.started || now.value)) / 1000))
  })
  const thinkingMs = computed(() => {
    const m = props.message
    return active.value && m.thinking
      ? Math.max(0, now.value - m.thinkingSince)
      : m.thinkingDurationMs
  })
  return { progress, thinkingMs }
}
