import { computed, ref } from 'vue'

/**
 * 统一列表/区块的异步加载、刷新、空库/无匹配判定与局部失败恢复状态。
 */
export function useAsyncState(loader, options = {}) {
  const {
    initialData = [],
    isEmpty = (value) => (Array.isArray(value) ? value.length === 0 : !value),
    delayMs = 200,
  } = options

  const data = ref(initialData)
  const loaded = ref(false)
  const loading = ref(false)
  const refreshing = ref(false)
  const error = ref('')
  const refreshError = ref('')
  const hasFilter = ref(false)

  let requestId = 0
  let delayTimer = null
  let lastRunArgs = { params: undefined, opts: {} }

  function clearDelayTimer() {
    if (delayTimer) {
      clearTimeout(delayTimer)
      delayTimer = null
    }
  }

  async function run(params, runOptions = {}) {
    const {
      hasFilter: filtered = false,
      immediate = false,
      preserveData = loaded.value,
    } = runOptions

    lastRunArgs = { params, opts: { hasFilter: filtered, immediate, preserveData } }
    hasFilter.value = filtered
    clearDelayTimer()

    const currentId = ++requestId
    const keepCurrent = preserveData && loaded.value

    if (keepCurrent) {
      refreshError.value = ''
      refreshing.value = true
      loading.value = false
    } else {
      error.value = ''
      refreshError.value = ''
      refreshing.value = false
      if (immediate || delayMs <= 0) {
        loading.value = true
      } else {
        delayTimer = setTimeout(() => {
          if (currentId === requestId) loading.value = true
        }, delayMs)
      }
    }

    try {
      const result = await loader(params)
      if (currentId !== requestId) return { ok: false, stale: true }
      clearDelayTimer()
      data.value = result
      loaded.value = true
      loading.value = false
      refreshing.value = false
      error.value = ''
      refreshError.value = ''
      return { ok: true, data: result }
    } catch (err) {
      if (currentId !== requestId) return { ok: false, stale: true }
      clearDelayTimer()
      const message = err?.message || '加载失败，请重试'
      loading.value = false
      refreshing.value = false
      if (keepCurrent) {
        refreshError.value = message
      } else {
        error.value = message
      }
      return { ok: false, error: message }
    }
  }

  function retry(overrideOptions = {}) {
    return run(lastRunArgs.params, { ...lastRunArgs.opts, ...overrideOptions })
  }

  function cancel() {
    requestId += 1
    clearDelayTimer()
    loading.value = false
    refreshing.value = false
  }

  function reset(nextData = initialData) {
    cancel()
    data.value = nextData
    loaded.value = false
    error.value = ''
    refreshError.value = ''
    hasFilter.value = false
  }

  const isEmptyState = computed(
    () => loaded.value && !loading.value && !error.value && !hasFilter.value && isEmpty(data.value),
  )

  const isUnmatchedState = computed(
    () => loaded.value && !loading.value && !error.value && hasFilter.value && isEmpty(data.value),
  )

  return {
    data,
    loaded,
    loading,
    refreshing,
    error,
    refreshError,
    hasFilter,
    isEmptyState,
    isUnmatchedState,
    run,
    retry,
    cancel,
    reset,
  }
}
