import { useAuthStore } from '@/stores/auth'

export function useAIModelPreference() {
  const auth = useAuthStore()

  function key() {
    const id = auth.userInfo?.userId
    return id == null ? null : `resumeplus:ai:model:${id}`
  }

  function restore(models) {
    const account = key()
    let saved
    try {
      if (account) saved = localStorage.getItem(account)
    } catch {
      // 浏览器限制存储时仍允许使用默认模型。
    }
    const match = models.find((m) => m.modelCode === saved)
    const selected = match || models.find((m) => m.defaultModel) || models[0]
    return {
      code: selected?.modelCode || '',
      fallback: saved && !match && selected ? `上次选择的模型已停用，已切换至 ${selected.modelName}。` : '',
    }
  }

  function save(code) {
    try {
      const account = key()
      if (account) localStorage.setItem(account, code)
      return !!account
    } catch {
      return false
    }
  }

  return { restore, save }
}
