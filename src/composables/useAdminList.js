import { ref } from 'vue'
import { ElMessage } from 'element-plus'

/** 服务端筛选后分页，忽略快速切换条件时迟到的旧响应。 */
export function useAdminList(fetcher, defaults) {
  const filters = ref({ ...defaults })
  const list = ref([]),
    total = ref(0),
    page = ref(1),
    pageSize = ref(10),
    loading = ref(false)
  let requestId = 0
  async function load() {
    const currentId = ++requestId
    loading.value = true
    try {
      const params = Object.fromEntries(
        Object.entries(filters.value).map(([key, value]) => [
          key,
          typeof value === 'string' ? value.trim() || undefined : value,
        ]),
      )
      const res = await fetcher({ ...params, page: page.value, size: pageSize.value })
      if (currentId !== requestId) return
      if (res.code !== 200) throw new Error(res.message || '列表加载失败，请重试')
      list.value = res.data.records
      total.value = res.data.total
      const lastPage = Math.max(1, Math.ceil(total.value / pageSize.value))
      if (page.value > lastPage) {
        page.value = lastPage
        return load()
      }
    } catch (error) {
      if (currentId === requestId)
        ElMessage.error(error.response?.data?.message || error.message || '列表加载失败，请重试')
    } finally {
      if (currentId === requestId) loading.value = false
    }
  }
  function search() {
    page.value = 1
    return load()
  }
  function reset() {
    filters.value = { ...defaults }
    return search()
  }
  return { filters, list, total, page, pageSize, loading, load, search, reset }
}
