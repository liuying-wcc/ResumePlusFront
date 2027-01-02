import { computed, ref, watch } from 'vue'

export function waitingLabel(seconds) {
  if (seconds < 4) return '正在读取上下文并分析请求…'
  if (seconds < 20) return `正在思考并准备回答 · ${seconds}s`
  if (seconds < 60) return `模型思考较久 · 已等待 ${seconds}s`
  return `仍在处理中 · 已等待 ${seconds}s，可随时停止`
}

export function useAIMessageProgress(props) {
  const now = ref(Date.now())
  const active = computed(
    () => props.message.role === 'assistant' && props.message.status === 'pending',
  )
  watch(
    () => active.value,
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
    if (props.stopping) return '正在停止生成…'
    if (m.recovering) return '正在恢复生成进度…'
    const runningTool = m.tools?.find((tool) => tool.status === 'RUNNING')
    if (runningTool) return `${runningTool.title || '正在执行简历工具'}…`
    if (m.thinking) return '正在深度分析…'
    if (m.text) return '正在输出回答…'
    return waitingLabel(Math.floor((now.value - (m.started || now.value)) / 1000))
  })
  const thinkingMs = computed(() => {
    const m = props.message
    return active.value && m.thinking
      ? Math.max(0, now.value - m.thinkingSince)
      : m.thinkingDurationMs
  })
  return { progress, thinkingMs, active }
}
