import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { getResumes, createResume, deleteResume, duplicateResume, setTopResume } from '@/api/resume'

/**
 * 简历仓库 store
 */
export const useResumeStore = defineStore('resume', () => {
  const list = ref([])
  const total = ref(0)
  const page = ref(1)
  const pageSize = ref(9)
  const loading = ref(false)

  const hasData = computed(() => list.value.length > 0)

  /** 拉取简历列表 */
  async function fetchResumes(p = page.value, s = pageSize.value) {
    loading.value = true
    try {
      const res = await getResumes({ page: p, size: s })
      if (res.code === 200) {
        list.value = res.data.records
        total.value = res.data.total
        page.value = res.data.page
        pageSize.value = res.data.pageSize
      }
    } finally {
      loading.value = false
    }
  }

  /** 新建简历，成功返回 ID */
  async function addResume(data) {
    const res = await createResume(data)
    return res.code === 200 ? res.data : null
  }

  /** 删除简历 */
  async function removeResume(id) {
    await deleteResume(id)
  }

  /** 复制简历，成功返回新 ID */
  async function copyResume(id) {
    const res = await duplicateResume(id)
    return res.code === 200 ? res.data : null
  }

  /** 置顶/取消置顶简历 */
  async function topResume(id, isTop) {
    await setTopResume(id, isTop)
  }

  return {
    list, total, page, pageSize, loading, hasData,
    fetchResumes, addResume, removeResume, copyResume, topResume,
  }
})
