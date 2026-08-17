import { defineStore } from 'pinia'
import { ref, reactive, computed } from 'vue'
import { getResumeDetail, updateContent, updateResume } from '@/api/resume'
import { getTemplates, getTemplateDetail } from '@/api/template'
import { getMyPrivilege } from '@/api/pay'

/** 6 种模块类型 code（1基础信息 2工作 3教育 4项目 5技能 6自定义区块） */
export const MODULE_TYPES = [1, 2, 3, 4, 5, 6]

/**
 * 简历编辑器 store
 * - 持有当前简历的元信息 + 各模块内容（modules[moduleType]）
 * - 模块表单直接绑定本 store，顶层 watch 触发防抖自动保存
 */
export const useEditorStore = defineStore('editor', () => {
  const resumeId = ref(null)
  const meta = reactive({
    title: '',
    targetJob: '',
    industry: '',
    language: 'zh-CN',
    templateId: null,
  })
  const modules = reactive({})          // { '1': {...}, '2': { items: [] }, ... }
  const templates = ref([])             // 模板列表（切换用）
  const currentTemplate = ref(null)     // 当前模板详情（含 configJson → 换肤）
  const privilege = ref(null)           // 会员权益（决定 VIP 模板可用性）
  const canUseAllTemplates = computed(() => !!privilege.value?.isVip && privilege.value?.templateAccess === 'all')

  const loading = ref(false)
  const hydrated = ref(false)           // 数据加载完成（防自动保存误触）
  const dirty = ref(false)              // 有未保存更改
  const saving = ref(false)
  const lastSavedAt = ref(null)

  const currentTemplateName = computed(() => currentTemplate.value?.name || '')

  /**
   * 加载简历详情，填充元信息 + 5 个模块
   */
  async function loadResume(id) {
    resumeId.value = id
    loading.value = true
    try {
      const res = await getResumeDetail(id)
      if (res.code === 200) {
        const data = res.data
        Object.assign(meta, {
          title: data.title || '',
          targetJob: data.targetJob || '',
          industry: data.industry || '',
          language: data.language || 'zh-CN',
          templateId: data.templateId,
        })
        // 填充模块，保证 5 个都存在
        const map = {}
        ;(data.content || []).forEach((c) => { map[c.moduleType] = c.moduleData || {} })
        for (const t of MODULE_TYPES) {
          if (!map[t]) map[t] = t === 1 ? {} : { items: [] }
        }
        for (const k of Object.keys(map)) modules[k] = map[k]

        hydrated.value = true
        // 并行加载模板列表 + 当前模板样式 + 会员权益
        await Promise.all([loadTemplates(), applyTemplate(data.templateId), loadPrivilege()])
      }
    } finally {
      loading.value = false
    }
  }

  /**
   * 拉取模板列表
   */
  async function loadTemplates() {
    const res = await getTemplates()
    if (res.code === 200) templates.value = res.data
  }

  /**
   * 拉取会员权益（判断能否使用 VIP 模板）
   */
  async function loadPrivilege() {
    try {
      const res = await getMyPrivilege()
      if (res.code === 200) privilege.value = res.data
    } catch {
      /* 拦截器已提示 */
    }
  }

  /**
   * 应用模板（拉取 configJson 用于换肤）
   */
  async function applyTemplate(templateId) {
    if (!templateId) return
    try {
      const res = await getTemplateDetail(templateId)
      if (res.code === 200) {
        currentTemplate.value = res.data
        meta.templateId = templateId
      }
    } catch {
      /* 拦截器已提示 */
    }
  }

  /**
   * 保存全部模块内容（自动保存）
   */
  async function saveAllModules() {
    if (!resumeId.value || !hydrated.value) return
    saving.value = true
    try {
      await Promise.all(
        Object.entries(modules).map(([type, data]) =>
          updateContent(resumeId.value, { moduleType: Number(type), moduleData: data }),
        ),
      )
      dirty.value = false
      lastSavedAt.value = new Date()
    } finally {
      saving.value = false
    }
  }

  /**
   * 保存元信息（标题 / 模板 / 目标职位等）
   */
  async function saveMeta() {
    if (!resumeId.value) return
    saving.value = true
    try {
      await updateResume(resumeId.value, {
        title: meta.title,
        templateId: meta.templateId,
        targetJob: meta.targetJob,
        industry: meta.industry,
        language: meta.language,
      })
      dirty.value = false
      lastSavedAt.value = new Date()
    } finally {
      saving.value = false
    }
  }

  /**
   * 切换模板：立即换肤 + 保存元信息
   */
  async function switchTemplate(templateId) {
    if (templateId === meta.templateId) return
    meta.templateId = templateId
    await applyTemplate(templateId)
    await saveMeta()
  }

  return {
    resumeId, meta, modules, templates, currentTemplate, privilege, canUseAllTemplates,
    loading, hydrated, dirty, saving, lastSavedAt,
    currentTemplateName,
    loadResume, loadTemplates, applyTemplate,
    saveAllModules, saveMeta, switchTemplate,
  }
})
