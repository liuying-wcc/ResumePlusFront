import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { getResumes, createResume, deleteResume, duplicateResume, setTopResume } from '@/api/resume'

/**
 * 简历仓库 store
 */
export const useResumeStore = defineStore('resume', () => {
  const pendingWrites = new Map()
  const jobId = ref()
  const list = ref([])
  const total = ref(0)
  const page = ref(1)
  const pageSize = ref(9)
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref('')

  const hasData = computed(() => list.value.length > 0)

  /** 拉取简历列表 */
  async function fetchResumes(p = page.value, s = pageSize.value) {
    loading.value = true
    error.value = ''
    try {
      const data = await getResumes({ page: p, size: s, jobId: jobId.value })
      if (data) {
        list.value = data.records || []
        total.value = data.total ?? 0
        page.value = data.page ?? p
        pageSize.value = data.pageSize ?? s
        loaded.value = true
      }
      return true
    } catch (err) {
      error.value = err?.message || '简历列表加载失败，请重试'
      return false
    } finally {
      loading.value = false
    }
  }

  /** 新建简历，成功返回 ID */
  async function addResume(data) {
    // 失败后相同输入复用请求标识；成功后下一次操作才生成新标识。
    const fingerprint = JSON.stringify(['create', data])
    if (!pendingWrites.has(fingerprint)) pendingWrites.set(fingerprint, crypto.randomUUID())
    const id = await createResume(data, pendingWrites.get(fingerprint))
    pendingWrites.delete(fingerprint)
    return id ?? null
  }

  /** 删除简历 */
  async function removeResume(id) {
    await deleteResume(id)
  }

  /** 复制简历，成功返回新 ID（简历库复制生成未关联副本） */
  async function copyResume(id) {
    const fingerprint = JSON.stringify(['copy', id])
    if (!pendingWrites.has(fingerprint)) pendingWrites.set(fingerprint, crypto.randomUUID())
    const newId = await duplicateResume(id, pendingWrites.get(fingerprint))
    pendingWrites.delete(fingerprint)
    return newId ?? null
  }

  /** 置顶/取消置顶简历（仅更新排序权重，不刷新更新时间） */
  async function topResume(id, isTop) {
    await setTopResume(id, isTop)
  }

  return {
    jobId,
    list,
    total,
    page,
    pageSize,
    loading,
    loaded,
    error,
    hasData,
    fetchResumes,
    addResume,
    removeResume,
    copyResume,
    topResume,
  }
})
