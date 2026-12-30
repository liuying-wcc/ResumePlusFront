import { ref } from 'vue'

/**
 * 统一表单提交防重复点击、失败保留输入与重试清除错误逻辑。
 */
export function useFormSubmit() {
  const submitting = ref(false)
  const submitError = ref('')
  let epoch = 0

  async function submit(action) {
    if (submitting.value) return { ok: false, skipped: true }
    const currentEpoch = ++epoch
    submitting.value = true

    try {
      const result = await action()
      if (currentEpoch !== epoch) return { ok: false, stale: true }
      submitting.value = false
      submitError.value = ''
      return { ok: true, data: result }
    } catch (err) {
      if (currentEpoch !== epoch) return { ok: false, stale: true }
      submitting.value = false
      submitError.value = err?.message || '保存失败，请重试'
      return { ok: false, error: submitError.value }
    }
  }

  function clearError() {
    submitError.value = ''
  }

  function reset() {
    epoch += 1
    submitting.value = false
    submitError.value = ''
  }

  return {
    submitting,
    submitError,
    submit,
    clearError,
    reset,
  }
}
