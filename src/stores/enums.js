import { defineStore } from 'pinia'
import { reactive } from 'vue'
import { getEnumByType } from '@/api/enums'
import { hydrateProfileCategories } from '@/constants/profileCategories'

/**
 * 工作区按需枚举 Store：
 * 仅在具体页面或模块需要时按 type 请求 GET /common/enums/{type}，
 * 同一会话内按 type 分别缓存与并发去重，不一次性预拉全部枚举。
 */
export const useEnumsStore = defineStore('enums', () => {
  const itemsByType = reactive({})
  const loadedTypes = reactive({})
  const inflight = new Map()

  async function ensure(type) {
    if (!type) return []
    if (loadedTypes[type]) return itemsByType[type] || []
    if (inflight.has(type)) return inflight.get(type)

    const task = getEnumByType(type)
      .then((list) => {
        const safeList = Array.isArray(list) ? list : []
        itemsByType[type] = safeList
        loadedTypes[type] = true
        if (type === 'profile-categories') hydrateProfileCategories(safeList)
        return safeList
      })
      .catch(() => itemsByType[type] || [])
      .finally(() => {
        inflight.delete(type)
      })

    inflight.set(type, task)
    return task
  }

  async function ensureMany(types) {
    return Promise.all((types || []).map((type) => ensure(type)))
  }

  function optionsOf(type) {
    return itemsByType[type] || []
  }

  return {
    itemsByType,
    ensure,
    ensureMany,
    optionsOf,
  }
})
