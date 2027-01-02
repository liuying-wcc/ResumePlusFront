import { defineStore } from 'pinia'
import { ref, reactive, computed, watch } from 'vue'
import {
  getResumeDetail,
  updateContent,
  updateResume,
  createContent,
  deleteContent,
  reorderContent,
  flushResumeOnUnload,
} from '@/api/resume'
import { getTemplates, getTemplateDetail } from '@/api/template'
import { resolveResumeConfig, normalizeTemplateConfig } from '@/templates/config'
import { moduleTab, contentProps, validateContent } from '@/templates/content'
import { MODULE_TYPE } from '@/models/resume'

function isConflictError(error) {
  return (
    error?.code === 409 ||
    error?.status === 409 ||
    error?.response?.status === 409 ||
    error?.code === 4090
  )
}

export const useEditorStore = defineStore('editor', () => {
  const resumeId = ref(null)
  const jobId = ref(null)
  const resumeVersion = ref(null)
  const conflictError = ref('')
  const meta = reactive({
    title: '',
    targetJob: '',
    industry: '',
    language: 'zh-CN',
    templateId: null,
  })
  const content = ref([])
  const modules = computed(() =>
    Object.fromEntries(
      content.value
        .filter((row) => row.moduleType !== MODULE_TYPE.CUSTOM)
        .map((row) => [row.moduleType, row.moduleData]),
    ),
  )
  const orderedContent = computed(() =>
    [...content.value]
      .filter((row) => row.moduleType !== MODULE_TYPE.BASIC)
      .sort((a, b) => a.sortOrder - b.sortOrder),
  )
  const previewData = computed(() => {
    const value = contentProps(content.value)
    value.basic = { ...value.basic, language: meta.language }
    value.content = value.content.map((row) =>
      row.moduleType === MODULE_TYPE.BASIC ? { ...row, moduleData: value.basic } : row,
    )
    return value
  })
  const structuralBusy = ref(false)
  const orderError = ref('')
  const orderRevision = ref(0)
  const savedOrderRevision = ref(0)
  let orderQueue = Promise.resolve(true)
  const savedBodies = new Map()
  const deleting = new Set()
  const templates = ref([])
  const currentTemplate = ref(null)
  const activeModule = ref('basic')
  const documentConfig = computed(() =>
    resolveResumeConfig(currentTemplate.value?.configJson, modules.value[1]?.presentation),
  )
  const currentTemplateName = computed(() => currentTemplate.value?.name || '')
  const loading = ref(false)
  const loadError = ref('')
  const hydrated = ref(false)
  const lastSavedAt = ref(null)
  const state = reactive({
    // 模块粒度的修订计数：哪个模块改了就只重发哪个
    moduleRevisions: {},
    savedModuleRevisions: {},
    metaRevision: 0,
    savedMetaRevision: 0,
    pending: 0,
    modulesError: '',
    metaError: '',
  })
  const modulesDirty = computed(
    () =>
      content.value.some(
        (row) => state.moduleRevisions[row.id] !== state.savedModuleRevisions[row.id],
      ) || orderRevision.value !== savedOrderRevision.value,
  )
  const metaDirty = computed(() => state.metaRevision !== state.savedMetaRevision)
  const dirty = computed(() => modulesDirty.value || metaDirty.value)
  const saving = computed(() => state.pending > 0 || structuralBusy.value)
  const saveError = computed(() =>
    conflictError.value ? '' : state.modulesError || state.metaError || orderError.value,
  )
  const titleError = computed(() => {
    if (!hydrated.value) return ''
    if (!meta.title.trim()) return '请输入简历名称'
    if (meta.title.trim().length > 100) return '简历名称不能超过 100 个字符'
    return ''
  })
  let session = 0
  let saveQueue = Promise.resolve()
  const queued = { modules: null, meta: null }

  function markConflict(error) {
    conflictError.value =
      error?.message || '当前简历已在其他窗口更新，为防止覆盖已暂停自动保存，请加载最新内容。'
    state.modulesError = ''
    state.metaError = ''
    orderError.value = ''
  }

  watch(
    content,
    () => {
      if (!hydrated.value) return
      for (const row of content.value) {
        const body = JSON.stringify(row.moduleData)
        if (savedBodies.get(row.id) !== body) {
          savedBodies.set(row.id, body)
          state.moduleRevisions[row.id] = (state.moduleRevisions[row.id] || 0) + 1
          state.modulesError = ''
        }
      }
    },
    { deep: true, flush: 'sync' },
  )
  watch(
    meta,
    () => {
      if (!hydrated.value) return
      state.metaRevision++
      state.metaError = ''
    },
    { deep: true, flush: 'sync' },
  )

  async function loadResume(id) {
    const currentSession = ++session
    hydrated.value = false
    loading.value = true
    loadError.value = ''
    conflictError.value = ''
    jobId.value = null
    resumeId.value = id
    resumeVersion.value = null
    lastSavedAt.value = null
    Object.assign(state, {
      moduleRevisions: {},
      savedModuleRevisions: {},
      metaRevision: 0,
      savedMetaRevision: 0,
      pending: 0,
      modulesError: '',
      metaError: '',
    })
    orderQueue = Promise.resolve(true)
    deleting.clear()
    structuralBusy.value = false
    queued.modules = null
    queued.meta = null
    content.value = []
    savedBodies.clear()
    orderError.value = ''
    orderRevision.value = 0
    savedOrderRevision.value = 0
    currentTemplate.value = null
    activeModule.value = 'basic'
    try {
      const data = await getResumeDetail(id)
      if (currentSession !== session) return
      const rows = validateContent(data?.content)
      jobId.value = data.jobId ?? null
      resumeVersion.value = data.version ?? null
      Object.assign(meta, {
        title: data.title || '',
        targetJob: data.targetJob || '',
        industry: data.industry || '',
        language: data.language || 'zh-CN',
        templateId: data.templateId,
      })
      content.value = rows
      for (const row of content.value) {
        savedBodies.set(row.id, JSON.stringify(row.moduleData))
        state.moduleRevisions[row.id] = 0
        state.savedModuleRevisions[row.id] = 0
      }
      const savedDate = new Date(data.updateTime || data.lastCompileTime || data.createTime)
      lastSavedAt.value = Number.isNaN(savedDate.getTime()) ? null : savedDate
      await Promise.all([loadTemplates(), applyTemplate(data.templateId, currentSession)])
      if (currentSession === session) hydrated.value = true
    } catch (err) {
      if (currentSession === session) {
        loadError.value = err?.message || '简历加载失败，请重试'
      }
      throw err
    } finally {
      if (currentSession === session) loading.value = false
    }
  }

  async function reloadLatest() {
    if (!resumeId.value) return
    await loadResume(resumeId.value)
  }

  function setJobId(nextJobId) {
    jobId.value = nextJobId ?? null
  }

  async function loadTemplates() {
    templates.value = (await getTemplates()) || []
  }

  async function applyTemplate(templateId, currentSession = session) {
    if (!templateId) return
    const template = await getTemplateDetail(templateId)
    if (currentSession === session) currentTemplate.value = template
  }

  function sameRevision(kind, a, b) {
    if (kind !== 'modules') return a === b
    const keys = Object.keys(a)
    return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key])
  }

  function enqueueSave(kind, revision, payload, id, currentSession) {
    if (conflictError.value) return Promise.resolve(false)
    const previous = queued[kind]
    if (previous?.session === currentSession && sameRevision(kind, previous.revision, revision))
      return previous.promise
    const errorKey = kind === 'modules' ? 'modulesError' : 'metaError'
    const task = { session: currentSession, revision, promise: null }
    state.pending++
    task.promise = saveQueue.then(async () => {
      let succeeded = false
      try {
        if (session !== currentSession || conflictError.value) return false
        if (kind === 'modules') {
          const results = await Promise.allSettled(
            payload.map((item) => {
              const liveRow = content.value.find((row) => row.id === item.id)
              if (deleting.has(item.id) || !liveRow) return Promise.resolve(null)
              return updateContent(id, item.id, item.moduleData, liveRow.version)
            }),
          )
          let firstError = null
          results.forEach((result, index) => {
            const contentId = payload[index].id
            try {
              if (result.status === 'rejected') throw result.reason
              if (session === currentSession) {
                const vo = result.value
                const liveRow = content.value.find((row) => row.id === contentId)
                if (liveRow && vo?.contentVersion != null) liveRow.version = vo.contentVersion
                if (vo?.resumeVersion != null) resumeVersion.value = vo.resumeVersion
                state.savedModuleRevisions[contentId] = revision[contentId]
              }
            } catch (error) {
              if (isConflictError(error)) markConflict(error)
              firstError ??= error
            }
          })
          if (firstError) throw firstError
        } else {
          const vo = await updateResume(id, { ...payload, version: resumeVersion.value })
          if (session === currentSession && vo?.resumeVersion != null) {
            resumeVersion.value = vo.resumeVersion
          }
        }
        succeeded = true
        if (session === currentSession) {
          if (kind === 'meta') state.savedMetaRevision = revision
          if (kind !== 'modules' || orderRevision.value === savedOrderRevision.value)
            state[errorKey] = ''
        }
      } catch (error) {
        if (session === currentSession) {
          if (isConflictError(error)) markConflict(error)
          else state[errorKey] = error?.message || '保存失败'
        }
      } finally {
        if (queued[kind] === task) queued[kind] = null
        if (session === currentSession) {
          state.pending--
          if (succeeded && !dirty.value && !saving.value && !saveError.value && !conflictError.value)
            lastSavedAt.value = new Date()
        }
      }
      return succeeded
    })
    saveQueue = task.promise.then(
      () => undefined,
      () => undefined,
    )
    queued[kind] = task
    return task.promise
  }

  function dirtyRows() {
    return content.value.filter(
      (row) =>
        !deleting.has(row.id) &&
        state.moduleRevisions[row.id] !== state.savedModuleRevisions[row.id],
    )
  }

  function saveDirtyModules() {
    if (!resumeId.value || !hydrated.value || conflictError.value) return Promise.resolve(false)
    const rows = dirtyRows()
    if (!rows.length) return orderQueue.then(() => orderRevision.value === savedOrderRevision.value)
    const payload = rows.map((row) => ({
      id: row.id,
      moduleData: JSON.parse(JSON.stringify(row.moduleData)),
    }))
    const revision = Object.fromEntries(rows.map((row) => [row.id, state.moduleRevisions[row.id]]))
    return enqueueSave('modules', revision, payload, resumeId.value, session)
  }

  function reorderModules(ids) {
    if (structuralBusy.value || conflictError.value) return Promise.resolve(false)
    const all = orderedContent.value
    if (
      ids.length !== all.length ||
      new Set(ids).size !== all.length ||
      ids.some((id) => !all.some((row) => row.id === id))
    )
      return Promise.resolve(false)
    ids.forEach((id, index) => {
      content.value.find((row) => row.id === id).sortOrder = (index + 1) * 10
    })
    const revision = ++orderRevision.value
    const currentSession = session,
      id = resumeId.value
    state.pending++
    orderQueue = orderQueue
      .catch(() => {})
      .then(async () => {
        try {
          if (session !== currentSession || conflictError.value) return false
          const vo = await reorderContent(id, ids, resumeVersion.value)
          if (session === currentSession) {
            if (vo?.resumeVersion != null) resumeVersion.value = vo.resumeVersion
            savedOrderRevision.value = revision
            orderError.value = ''
          }
          return true
        } catch (error) {
          if (session === currentSession) {
            if (isConflictError(error)) markConflict(error)
            else orderError.value = error?.message || '排序保存失败，请重试'
          }
          return false
        } finally {
          if (session === currentSession) state.pending--
        }
      })
    return orderQueue
  }

  async function addModule(title, type = 6) {
    if (structuralBusy.value || conflictError.value) return
    structuralBusy.value = true
    const currentSession = session,
      owner = resumeId.value
    try {
      if ((await orderQueue) === false || orderRevision.value !== savedOrderRevision.value)
        throw new Error('请先重试保存模块顺序')
      const res = await createContent(owner, title.trim(), type, resumeVersion.value)
      if (session !== currentSession) return
      const row = res?.content || res
      if (res?.resumeVersion != null) resumeVersion.value = res.resumeVersion
      savedBodies.set(row.id, JSON.stringify(row.moduleData))
      state.moduleRevisions[row.id] = 0
      state.savedModuleRevisions[row.id] = 0
      content.value.push(row)
      activeModule.value = moduleTab(row)
    } catch (error) {
      if (session === currentSession && isConflictError(error)) markConflict(error)
      throw error
    } finally {
      if (session === currentSession) structuralBusy.value = false
    }
  }

  async function removeModule(id) {
    if (structuralBusy.value || conflictError.value) return
    structuralBusy.value = true
    deleting.add(id)
    const currentSession = session,
      owner = resumeId.value
    try {
      await Promise.all([saveQueue, orderQueue])
      if (conflictError.value) return
      const vo = await deleteContent(owner, id, resumeVersion.value)
      if (session !== currentSession) return
      if (vo?.resumeVersion != null) resumeVersion.value = vo.resumeVersion
      const index = orderedContent.value.findIndex((row) => row.id === id)
      const removedTab = moduleTab(orderedContent.value[index])
      content.value = content.value.filter((row) => row.id !== id)
      delete state.moduleRevisions[id]
      delete state.savedModuleRevisions[id]
      savedBodies.delete(id)
      if (activeModule.value === removedTab)
        activeModule.value = moduleTab(
          orderedContent.value[Math.min(index, orderedContent.value.length - 1)] || {
            moduleType: 1,
          },
        )
    } catch (error) {
      if (session === currentSession && isConflictError(error)) markConflict(error)
      throw error
    } finally {
      if (session === currentSession) {
        deleting.delete(id)
        structuralBusy.value = false
      }
    }
  }

  /**
   * 接管采纳单条 AI 修改建议后的增量同步响应（SuggestionApplyVO），同步正文与双层版本号且不触发二次自动保存。
   */
  function applySuggestionResult(vo) {
    if (!vo) return
    if (vo.resumeVersion != null) resumeVersion.value = vo.resumeVersion

    if (vo.operation === 'UPDATE' && vo.content) {
      const target = content.value.find((row) => String(row.id) === String(vo.content.id))
      if (target) {
        const nextData = JSON.parse(JSON.stringify(vo.content.moduleData))
        savedBodies.set(target.id, JSON.stringify(nextData))
        target.moduleData = nextData
        if (vo.content.version != null) target.version = vo.content.version
        else if (vo.contentVersion != null) target.version = vo.contentVersion
        state.savedModuleRevisions[target.id] = state.moduleRevisions[target.id] || 0
      }
    } else if (vo.operation === 'ADD' && vo.content) {
      const row = {
        ...vo.content,
        moduleType: Number(vo.content.moduleType),
        moduleData: JSON.parse(JSON.stringify(vo.content.moduleData)),
      }
      savedBodies.set(row.id, JSON.stringify(row.moduleData))
      state.moduleRevisions[row.id] = 0
      state.savedModuleRevisions[row.id] = 0
      content.value.push(row)
      content.value.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    } else if (vo.operation === 'DELETE' && vo.contentId != null) {
      const deletedId = vo.contentId
      const target = content.value.find((row) => String(row.id) === String(deletedId))
      const removedTab = target ? moduleTab(target) : null
      content.value = content.value.filter((row) => String(row.id) !== String(deletedId))
      if (target) {
        delete state.moduleRevisions[target.id]
        delete state.savedModuleRevisions[target.id]
        savedBodies.delete(target.id)
      }
      if (removedTab && activeModule.value === removedTab) {
        activeModule.value = 'basic'
      }
    } else if (vo.operation === 'REORDER' && Array.isArray(vo.order)) {
      vo.order.forEach((id, index) => {
        const target = content.value.find((row) => String(row.id) === String(id))
        if (target) target.sortOrder = (index + 1) * 10
      })
      savedOrderRevision.value = orderRevision.value
    }

    lastSavedAt.value = new Date()
  }

  function resetOrder() {
    const types = normalizeTemplateConfig(currentTemplate.value?.configJson).sectionOrder
    const rows = orderedContent.value
    return reorderModules(
      types.flatMap((type) => rows.filter((row) => row.moduleType === type).map((row) => row.id)),
    )
  }

  function retryOrder() {
    return reorderModules(orderedContent.value.map((row) => row.id))
  }

  function saveMeta() {
    if (!resumeId.value || !hydrated.value || titleError.value || conflictError.value)
      return Promise.resolve(false)
    if (!metaDirty.value) return Promise.resolve(true)
    const payload = { ...meta, title: meta.title.trim() }
    return enqueueSave('meta', state.metaRevision, payload, resumeId.value, session)
  }

  async function flushPendingSaves() {
    const currentSession = session
    if (structuralBusy.value || conflictError.value) return false
    if (orderRevision.value !== savedOrderRevision.value) await retryOrder()
    const results = await Promise.all([saveDirtyModules(), saveMeta(), orderQueue])
    return (
      currentSession === session &&
      !conflictError.value &&
      results.every(Boolean) &&
      !dirty.value &&
      !saveError.value
    )
  }

  // 页面卸载兜底：遇跨窗口 409 冲突立即放弃 keepalive，绝不静默覆盖另一窗口的新版本。
  function flushOnUnload() {
    if (!resumeId.value || !hydrated.value || conflictError.value) return
    const id = resumeId.value
    for (const row of dirtyRows()) {
      flushResumeOnUnload(`/applicant/resumes/${id}/content/${row.id}`, {
        moduleData: row.moduleData,
        version: row.version,
      })
    }
    if (orderRevision.value !== savedOrderRevision.value) {
      flushResumeOnUnload(`/applicant/resumes/${id}/content/order`, {
        ids: orderedContent.value.map((row) => row.id),
        version: resumeVersion.value,
      })
    }
    if (metaDirty.value && !titleError.value) {
      flushResumeOnUnload(`/applicant/resumes/${id}`, {
        ...meta,
        title: meta.title.trim(),
        version: resumeVersion.value,
      })
    }
  }

  async function switchTemplate(templateId) {
    if (templateId === meta.templateId) return true
    if (conflictError.value) return false
    await applyTemplate(templateId)
    meta.templateId = templateId
    return saveMeta()
  }

  function updateModule(id, moduleData) {
    if (!hydrated.value || conflictError.value) return
    const target = content.value.find((row) => row.id === id)
    if (!target) return
    target.moduleData = moduleData
  }

  function setPresentation(patch) {
    if (!hydrated.value || conflictError.value) return
    const basic = modules.value[MODULE_TYPE.BASIC]
    if (!basic) return
    basic.presentation = {
      ...basic.presentation,
      ...patch,
    }
  }

  function resetTypography() {
    if (!hydrated.value || conflictError.value) return
    const basic = modules.value[MODULE_TYPE.BASIC]
    if (!basic) return
    basic.presentation = {}
  }

  return {
    content,
    orderedContent,
    previewData,
    structuralBusy,
    addModule,
    removeModule,
    updateModule,
    reorderModules,
    resetOrder,
    retryOrder,
    resumeId,
    jobId,
    resumeVersion,
    conflictError,
    setJobId,
    reloadLatest,
    applySuggestionResult,
    meta,
    modules,
    templates,
    currentTemplate,
    activeModule,
    documentConfig,
    setPresentation,
    resetTypography,
    loading,
    loadError,
    hydrated,
    dirty,
    saving,
    saveError,
    titleError,
    modulesDirty,
    metaDirty,
    lastSavedAt,
    currentTemplateName,
    loadResume,
    loadTemplates,
    applyTemplate,
    saveDirtyModules,
    saveMeta,
    flushPendingSaves,
    flushOnUnload,
    switchTemplate,
  }
})
