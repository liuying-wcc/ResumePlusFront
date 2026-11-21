import { defineStore } from 'pinia'
import { ref, reactive, computed, watch } from 'vue'
import { getResumeDetail, updateContent, updateResume } from '@/api/resume'
import { API_BASE_URL } from '@/api/config'
import { getTemplates, getTemplateDetail } from '@/api/template'
import { getMyPrivilege } from '@/api/pay'

export const MODULE_TYPES = [1, 2, 3, 4, 5, 6]

function emptyModule(type) {
  if (type === 1) return { intent: { status: '', city: '', position: '', salary: '' } }
  if (type === 3) return { items: [], honors: '' }
  return { items: [] }
}

function freshModuleRevisions() {
  return Object.fromEntries(MODULE_TYPES.map(type => [type, 0]))
}

function requireSuccess(result) {
  if (result?.code !== 200) throw new Error(result?.message || '保存失败')
  return result.data
}

export const useEditorStore = defineStore('editor', () => {
  const resumeId = ref(null)
  const meta = reactive({
    title: '', targetJob: '', industry: '', language: 'zh-CN', templateId: null,
  })
  const modules = reactive({})
  const templates = ref([])
  const currentTemplate = ref(null)
  const privilege = ref(null)
  const canUseAllTemplates = computed(() => !!privilege.value?.isVip && privilege.value?.templateAccess === 'all')
  const currentTemplateName = computed(() => currentTemplate.value?.name || '')
  const loading = ref(false)
  const hydrated = ref(false)
  const lastSavedAt = ref(null)
  const state = reactive({
    // 模块粒度的修订计数：哪个模块改了就只重发哪个
    moduleRevisions: freshModuleRevisions(),
    savedModuleRevisions: freshModuleRevisions(),
    metaRevision: 0, savedMetaRevision: 0,
    pending: 0, modulesError: '', metaError: '',
  })
  const modulesDirty = computed(() => MODULE_TYPES.some(type => state.moduleRevisions[type] !== state.savedModuleRevisions[type]))
  const metaDirty = computed(() => state.metaRevision !== state.savedMetaRevision)
  const dirty = computed(() => modulesDirty.value || metaDirty.value)
  const saving = computed(() => state.pending > 0)
  const saveError = computed(() => state.modulesError || state.metaError)
  const titleError = computed(() => {
    if (!hydrated.value) return ''
    if (!meta.title.trim()) return '请输入简历名称'
    if (meta.title.trim().length > 100) return '简历名称不能超过 100 个字符'
    return ''
  })
  let session = 0
  let saveQueue = Promise.resolve()
  const queued = { modules: null, meta: null }

  // 每个模块独立计数，深度监听各自的数据变化
  for (const type of MODULE_TYPES) {
    watch(() => modules[type], () => {
      if (!hydrated.value) return
      state.moduleRevisions[type]++
      state.modulesError = ''
    }, { deep: true, flush: 'sync' })
  }
  watch(meta, () => {
    if (!hydrated.value) return
    state.metaRevision++
    state.metaError = ''
  }, { deep: true, flush: 'sync' })

  async function loadResume(id) {
    const currentSession = ++session
    hydrated.value = false
    loading.value = true
    resumeId.value = id
    lastSavedAt.value = null
    Object.assign(state, {
      moduleRevisions: freshModuleRevisions(),
      savedModuleRevisions: freshModuleRevisions(),
      metaRevision: 0, savedMetaRevision: 0,
      pending: 0, modulesError: '', metaError: '',
    })
    queued.modules = null
    queued.meta = null
    for (const key of Object.keys(modules)) delete modules[key]
    currentTemplate.value = null
    try {
      const result = await getResumeDetail(id)
      if (currentSession !== session) return
      const data = requireSuccess(result)
      Object.assign(meta, {
        title: data.title || '', targetJob: data.targetJob || '',
        industry: data.industry || '', language: data.language || 'zh-CN',
        templateId: data.templateId,
      })
      const map = Object.fromEntries((data.content || []).map(item => [item.moduleType, item.moduleData || {}]))
      for (const type of MODULE_TYPES) modules[type] = { ...emptyModule(type), ...map[type] }
      const savedDate = new Date(data.updateTime || data.lastCompileTime || data.createTime)
      lastSavedAt.value = Number.isNaN(savedDate.getTime()) ? null : savedDate
      await Promise.all([loadTemplates(), applyTemplate(data.templateId, currentSession), loadPrivilege()])
      if (currentSession === session) hydrated.value = true
    } finally {
      if (currentSession === session) loading.value = false
    }
  }

  async function loadTemplates() {
    templates.value = requireSuccess(await getTemplates())
  }

  async function loadPrivilege() {
    try {
      privilege.value = requireSuccess(await getMyPrivilege())
    } catch {
      privilege.value = null
    }
  }

  async function applyTemplate(templateId, currentSession = session) {
    if (!templateId) return
    const template = requireSuccess(await getTemplateDetail(templateId))
    if (currentSession === session) currentTemplate.value = template
  }

  function sameRevision(kind, a, b) {
    if (kind !== 'modules') return a === b
    const keys = Object.keys(a)
    return keys.length === Object.keys(b).length && keys.every(key => a[key] === b[key])
  }

  function enqueueSave(kind, revision, payload, id, currentSession) {
    const previous = queued[kind]
    if (previous?.session === currentSession && sameRevision(kind, previous.revision, revision)) return previous.promise
    const errorKey = kind === 'modules' ? 'modulesError' : 'metaError'
    const task = { session: currentSession, revision, promise: null }
    state.pending++
    task.promise = saveQueue.then(async () => {
      let succeeded = false
      try {
        if (kind === 'modules') {
          const results = await Promise.allSettled(payload.map(item => updateContent(id, item)))
          let firstError = null
          results.forEach((result, index) => {
            const moduleType = payload[index].moduleType
            try {
              if (result.status === 'rejected') throw result.reason
              requireSuccess(result.value)
              // 成功的模块单独推进已保存版本：失败的模块下次只重发自己
              if (session === currentSession) state.savedModuleRevisions[moduleType] = revision[moduleType]
            } catch (error) {
              firstError ??= error
            }
          })
          if (firstError) throw firstError
        } else {
          requireSuccess(await updateResume(id, payload))
        }
        succeeded = true
        if (session === currentSession) {
          if (kind === 'meta') state.savedMetaRevision = revision
          state[errorKey] = ''
        }
      } catch (error) {
        if (session === currentSession) state[errorKey] = error?.message || '保存失败'
      } finally {
        if (queued[kind] === task) queued[kind] = null
        if (session === currentSession) {
          state.pending--
          if (succeeded && !dirty.value && !saving.value && !saveError.value) lastSavedAt.value = new Date()
        }
      }
      return succeeded
    })
    saveQueue = task.promise.then(() => undefined, () => undefined)
    queued[kind] = task
    return task.promise
  }

  function dirtyModuleTypes() {
    return MODULE_TYPES.filter(type => state.moduleRevisions[type] !== state.savedModuleRevisions[type])
  }

  // 只提交有改动的模块：逐模块独立快照，未改的不重发
  function saveDirtyModules() {
    if (!resumeId.value || !hydrated.value) return Promise.resolve(false)
    const types = dirtyModuleTypes()
    if (!types.length) return Promise.resolve(true)
    const payload = types.map(type => ({
      moduleType: type, moduleData: JSON.parse(JSON.stringify(modules[type])),
    }))
    const revision = Object.fromEntries(types.map(type => [type, state.moduleRevisions[type]]))
    return enqueueSave('modules', revision, payload, resumeId.value, session)
  }

  function saveMeta() {
    if (!resumeId.value || !hydrated.value || titleError.value) return Promise.resolve(false)
    if (!metaDirty.value) return Promise.resolve(true)
    const payload = { ...meta, title: meta.title.trim() }
    return enqueueSave('meta', state.metaRevision, payload, resumeId.value, session)
  }

  async function flushPendingSaves() {
    const currentSession = session
    const results = await Promise.all([saveDirtyModules(), saveMeta()])
    return currentSession === session && results.every(Boolean) && !dirty.value && !saveError.value
  }

  // 页面卸载兜底：绕过防抖与保存队列，用 fetch keepalive 直发（浏览器保证卸载后仍完成请求）。
  // 不推进已保存版本——没有响应确认就保持脏状态；用户若选择留下，后续防抖会正常重存。
  function flushOnUnload() {
    if (!resumeId.value || !hydrated.value) return
    const id = resumeId.value
    const baseURL = API_BASE_URL
    const token = localStorage.getItem('token')
    const headers = { 'Content-Type': 'application/json' }
    if (token) headers.Authorization = `Bearer ${token}`
    const send = (path, body) => {
      fetch(baseURL + path, {
        method: 'PUT', headers, keepalive: true, body: JSON.stringify(body),
      }).catch(() => {})
    }
    for (const type of dirtyModuleTypes()) {
      send(`/applicant/resumes/${id}/content`, { moduleType: type, moduleData: modules[type] })
    }
    if (metaDirty.value && !titleError.value) {
      send(`/applicant/resumes/${id}`, { ...meta, title: meta.title.trim() })
    }
  }

  async function switchTemplate(templateId) {
    if (templateId === meta.templateId) return true
    await applyTemplate(templateId)
    meta.templateId = templateId
    return saveMeta()
  }

  return {
    resumeId, meta, modules, templates, currentTemplate, privilege, canUseAllTemplates,
    loading, hydrated, dirty, saving, saveError, titleError, modulesDirty, metaDirty, lastSavedAt,
    currentTemplateName, loadResume, loadTemplates, applyTemplate,
    saveDirtyModules, saveMeta, flushPendingSaves, flushOnUnload, switchTemplate,
  }
})
