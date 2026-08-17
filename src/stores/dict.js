import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getDicts } from '@/api/dict'

/**
 * 数据字典 store：一次拉取全部字典缓存，供所有下拉复用。
 * 组件用 dictOptions('type') 拿选项、dictLabel('type', code) 拿显示文本。
 */
export const useDictStore = defineStore('dict', () => {
  /** { type: [{ code, label }] } */
  const dicts = ref(null)
  let promise = null

  /** 懒加载：首次调用才请求，之后直接返回缓存 */
  async function ensureLoaded() {
    if (dicts.value) return dicts.value
    if (promise) return promise
    promise = getDicts()
      .then((res) => {
        if (res.code === 200) dicts.value = res.data
        return dicts.value
      })
      .finally(() => {
        promise = null
      })
    return promise
  }

  /** 某类型的所有选项（未加载时返回空数组，加载后自动响应式更新） */
  function dictOptions(type) {
    return dicts.value?.[type] || []
  }

  /** 某类型的 code → label */
  function dictLabel(type, code) {
    if (code === undefined || code === null || code === '') return ''
    const item = dictOptions(type).find((d) => d.code === code)
    return item ? item.label : String(code)
  }

  /** 管理后台修改后刷新缓存 */
  async function refresh() {
    dicts.value = null
    return ensureLoaded()
  }

  return { dicts, ensureLoaded, dictOptions, dictLabel, refresh }
})
