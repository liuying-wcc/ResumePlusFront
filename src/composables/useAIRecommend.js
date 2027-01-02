import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import { getAIModels, stopAIRecommend, streamAIRecommendStep } from '@/api/ai'
import { getJobDetail } from '@/api/jobs'
import { getProfileItemSummary, listProfileItems } from '@/api/profileItems'
import { MODULE_TYPE, formatSkillEntryHtml, nextBulletId } from '@/models/resume'
import { contentProps } from '@/templates/content'
import { aiMessage } from '@/utils/aiError'

/**
 * 智能生成简历双轨步骤目录：
 * - mode: 'manual'（零 AI 耗时）：求职意向（自动提取岗位字段）、教育经历（最高学历置顶）、
 *   开源贡献、荣誉与证书、个人总结；
 * - mode: 'ai'（AI 按岗位主次定制）：工作经历、实习经历、项目经历、专业技能；
 * - inContext: true 的步骤确认后进入后续 AI 参考上下文（荣誉与证书、个人总结明确不入上下文）。
 */
const STEP_CATALOG = [
  { key: 'BASIC', moduleType: MODULE_TYPE.BASIC, category: null, label: '求职意向', mode: 'manual', always: true, inContext: false },
  { key: 'EDU', moduleType: MODULE_TYPE.EDUCATION, category: 'education', label: '教育经历', mode: 'manual', always: false, inContext: true },
  { key: 'WORK', moduleType: MODULE_TYPE.WORK, category: 'work', label: '工作经历', mode: 'ai', always: false, inContext: true },
  { key: 'INTERN', moduleType: MODULE_TYPE.INTERN, category: 'intern', label: '实习经历', mode: 'ai', always: false, inContext: true },
  { key: 'PROJECT', moduleType: MODULE_TYPE.PROJECT, category: 'project', label: '项目经历', mode: 'ai', always: false, inContext: true },
  { key: 'OPENSOURCE', moduleType: MODULE_TYPE.OPENSOURCE, category: 'opensource', label: '开源贡献', mode: 'manual', always: false, inContext: false },
  { key: 'SKILL', moduleType: MODULE_TYPE.SKILL, category: 'skills', label: '专业技能', mode: 'ai', always: true, inContext: false },
  { key: 'HONORS', moduleType: MODULE_TYPE.HONORS, category: 'honors', label: '荣誉与证书', mode: 'manual', always: false, inContext: false },
  { key: 'SUMMARY', moduleType: MODULE_TYPE.SUMMARY, category: 'summary', label: '个人总结', mode: 'manual', always: false, inContext: false },
]

const DEGREE_RANK = {
  博士: 5,
  博士研究生: 5,
  硕士: 4,
  硕士研究生: 4,
  MBA: 4,
  本科: 3,
  大专: 2,
}

function degreeScore(degree) {
  const key = String(degree || '').trim()
  return DEGREE_RANK[key] || 1
}

function sortEducationsHighestFirst(items) {
  return [...items].sort((a, b) => {
    const da = degreeScore(a.degree)
    const db = degreeScore(b.degree)
    if (db !== da) return db - da
    return String(b.startDate || '').localeCompare(String(a.startDate || ''))
  })
}

function normalizeDraft(stepKey, rawData, { defaultCheckedFn } = {}) {
  if (stepKey === 'BASIC') {
    const intent = rawData?.intent || {}
    return {
      intent: {
        position: String(intent.position || ''),
        city: String(intent.city || ''),
        salary: String(intent.salary || ''),
        status: String(intent.status || ''),
      },
    }
  }
  const items = Array.isArray(rawData?.items) ? rawData.items : []
  return {
    items: items.map((item, idx) => {
      const checked = defaultCheckedFn ? Boolean(defaultCheckedFn(item, idx)) : true
      const base = {
        ...JSON.parse(JSON.stringify(item)),
        _uid: `${stepKey}-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        _checked: checked,
        _expanded: false,
        _showAllTags: false,
      }
      if (stepKey === 'WORK' || stepKey === 'INTERN') {
        base.techStack = Array.isArray(base.techStack) ? base.techStack : []
        base.bullets = (Array.isArray(base.bullets) ? base.bullets : []).map((b) => ({
          id: b?.id || nextBulletId('b'),
          content: typeof b === 'string' ? b : b?.content || '',
          selected: b?.selected !== false,
        }))
      } else if (stepKey === 'PROJECT') {
        base.techStack = Array.isArray(base.techStack) ? base.techStack : []
        base.highlights = (Array.isArray(base.highlights) ? base.highlights : []).map((h) => ({
          id: h?.id || nextBulletId('h'),
          content: typeof h === 'string' ? h : h?.content || '',
          selected: h?.selected !== false,
        }))
      } else if (stepKey === 'SUMMARY' || stepKey === 'SKILL' || stepKey === 'HONORS') {
        base.id = base.id || nextBulletId('item')
        base.content = String(base.content || '')
      }
      return base
    }),
  }
}

/** 剥离 UI 临时勾选/理由/主次字段，产出严格对齐路线 B ModuleDocuments.validate 的干净模块正文 */
export function buildCleanModuleData(stepKey, draft, existingBasic = {}) {
  if (stepKey === 'BASIC') {
    const intent = draft?.intent || {}
    return {
      ...JSON.parse(JSON.stringify(existingBasic || {})),
      intent: {
        position: String(intent.position || '').trim(),
        city: String(intent.city || '').trim(),
        salary: String(intent.salary || '').trim(),
        status: String(intent.status || '').trim(),
      },
    }
  }
  const selectedItems = (draft?.items || []).filter((item) => item._checked !== false)
  if (stepKey === 'SUMMARY' || stepKey === 'HONORS') {
    return {
      items: selectedItems
        .filter((item) => String(item.content || '').trim())
        .map((item) => ({
          id: item.id || nextBulletId('item'),
          content: String(item.content || ''),
        })),
    }
  }
  if (stepKey === 'SKILL') {
    return {
      items: selectedItems
        .filter((item) => String(item.content || '').trim())
        .map((item) => ({
          id: item.id || nextBulletId('item'),
          content: formatSkillEntryHtml(item.name, item.content),
        })),
    }
  }
  if (stepKey === 'EDU') {
    return {
      items: selectedItems.map((d) => ({
        school: String(d.school || '').trim(),
        major: String(d.major || '').trim(),
        degree: String(d.degree || '').trim(),
        studyType: String(d.studyType || '').trim(),
        startDate: String(d.startDate || '').trim(),
        endDate: String(d.endDate || '').trim(),
        expectedGraduation: Boolean(d.expectedGraduation),
        gpa: String(d.gpa || '').trim(),
        rank: String(d.rank || '').trim(),
        courses: String(d.courses || '').trim(),
      })),
    }
  }
  if (stepKey === 'WORK' || stepKey === 'INTERN') {
    return {
      items: selectedItems.map((d) => ({
        company: String(d.company || '').trim(),
        role: String(d.role || '').trim(),
        department: String(d.department || '').trim(),
        startDate: String(d.startDate || '').trim(),
        endDate: d.isCurrent ? '' : String(d.endDate || '').trim(),
        isCurrent: Boolean(d.isCurrent),
        techStack: (Array.isArray(d.techStack) ? d.techStack : [])
          .map((t) => String(t).trim())
          .filter(Boolean)
          .slice(0, 30),
        bullets: (Array.isArray(d.bullets) ? d.bullets : [])
          .filter((b) => b.selected !== false && String(b.content || '').trim())
          .map((b) => ({
            id: b.id || nextBulletId('b'),
            content: String(b.content || ''),
          })),
      })),
    }
  }
  if (stepKey === 'PROJECT') {
    return {
      items: selectedItems.map((d) => ({
        name: String(d.name || '').trim(),
        role: String(d.role || '').trim(),
        startDate: String(d.startDate || '').trim(),
        endDate: d.isCurrent ? '' : String(d.endDate || '').trim(),
        isCurrent: Boolean(d.isCurrent),
        link: String(d.link || '').trim(),
        techStack: (Array.isArray(d.techStack) ? d.techStack : [])
          .map((t) => String(t).trim())
          .filter(Boolean)
          .slice(0, 30),
        description: String(d.description || '').trim(),
        highlights: (Array.isArray(d.highlights) ? d.highlights : [])
          .filter((h) => h.selected !== false && String(h.content || '').trim())
          .map((h) => ({
            id: h.id || nextBulletId('h'),
            content: String(h.content || ''),
          })),
      })),
    }
  }
  if (stepKey === 'OPENSOURCE') {
    return {
      items: selectedItems.map((d) => ({
        projectName: String(d.projectName || '').trim(),
        date: String(d.date || '').trim(),
        projectUrl: String(d.projectUrl || '').trim(),
        contributionUrl: String(d.contributionUrl || '').trim(),
        description: String(d.description || ''),
      })),
    }
  }
  return { items: [] }
}

/** 仅向后续 AI 步骤传递精简且必要的背景数据（荣誉、个人总结等绝不入上下文） */
function buildContextSnapshot(stepKey, cleanData) {
  if (stepKey === 'EDU') {
    return {
      items: (cleanData?.items || []).map((e) => ({
        school: e.school,
        major: e.major,
        degree: e.degree,
        startDate: e.startDate,
        endDate: e.endDate,
        expectedGraduation: e.expectedGraduation,
      })),
    }
  }
  return cleanData
}

export function useAIRecommend(store) {
  const initializing = ref(false)
  const initError = ref('')
  const job = ref(null)
  const models = ref([])
  const modelCode = ref('')
  const steps = ref([])
  const currentIndex = ref(0)
  const savingStep = ref(false)
  const rawSkillItems = ref([])
  const stepStates = reactive({})
  const confirmedMap = reactive({})

  let activeController = null
  let activeRequestId = null
  let elapsedTimer = null

  const currentStep = computed(() => steps.value[currentIndex.value] || null)
  const currentState = computed(() => {
    const key = currentStep.value?.key
    return key ? stepStates[key] : null
  })
  const isRunning = computed(() => currentState.value?.status === 'running')
  const isLastStep = computed(
    () => steps.value.length > 0 && currentIndex.value === steps.value.length - 1,
  )

  const confirmedModulesList = computed(() => {
    const list = []
    for (let i = 0; i < currentIndex.value; i++) {
      const step = steps.value[i]
      if (step && step.inContext && confirmedMap[step.key]) {
        list.push({ moduleType: step.key, data: confirmedMap[step.key] })
      }
    }
    return list
  })

  /** 将当前步骤正在勾选/编辑的草稿叠加到正式简历数据副本上，驱动弹窗右侧实时 A4 预览 */
  const livePreviewData = computed(() => {
    const cloned = JSON.parse(JSON.stringify(store.content || []))
    const step = currentStep.value
    const st = currentState.value
    if (step && st?.status === 'ready' && st.draft) {
      const targetRow = cloned.find((row) => row.moduleType === step.moduleType)
      if (targetRow) {
        targetRow.moduleData = buildCleanModuleData(
          step.key,
          st.draft,
          step.key === 'BASIC' ? targetRow.moduleData : {},
        )
      }
    }
    const packed = contentProps(cloned)
    packed.basic = { ...packed.basic, language: store.meta.language }
    packed.content = packed.content.map((row) =>
      row.moduleType === MODULE_TYPE.BASIC ? { ...row, moduleData: packed.basic } : row,
    )
    return packed
  })

  function ensureStepState(key) {
    if (!stepStates[key]) {
      stepStates[key] = {
        status: 'idle', // idle | running | ready | error | cancelled
        stage: '',
        stageLabel: '',
        elapsedSec: 0,
        rationale: '',
        missingSkills: [],
        empty: false,
        draft: null,
        error: '',
        confirmed: false,
        stopping: false,
      }
    }
    return stepStates[key]
  }

  function clearTimer() {
    if (elapsedTimer) {
      clearInterval(elapsedTimer)
      elapsedTimer = null
    }
  }

  function buildManualDraft(step, jobDetail, profileMap) {
    if (step.key === 'BASIC') {
      const existingBasic =
        store.content.find((row) => row.moduleType === MODULE_TYPE.BASIC)?.moduleData || {}
      return normalizeDraft('BASIC', {
        intent: {
          position: jobDetail?.title || existingBasic.intent?.position || '',
          city: jobDetail?.city || existingBasic.intent?.city || '',
          salary: jobDetail?.salary || existingBasic.intent?.salary || '',
          status: existingBasic.intent?.status || '',
        },
      })
    }

    const rawList = (profileMap[step.category] || []).map((entry) => ({
      ...entry.data,
      sourceId: String(entry.id),
    }))

    if (step.key === 'EDU') {
      const sorted = sortEducationsHighestFirst(rawList).map((item, idx) => ({
        ...item,
        _highest: idx === 0,
      }))
      return normalizeDraft('EDU', { items: sorted }, { defaultCheckedFn: (_it, idx) => idx === 0 })
    }

    if (step.key === 'SUMMARY') {
      return normalizeDraft('SUMMARY', { items: rawList }, { defaultCheckedFn: (_it, idx) => idx === 0 })
    }

    // OPENSOURCE / HONORS 默认全选，用户按需取消或编辑
    return normalizeDraft(step.key, { items: rawList })
  }

  async function init() {
    stopActiveStream(false)
    initializing.value = true
    initError.value = ''
    currentIndex.value = 0
    rawSkillItems.value = []
    Object.keys(stepStates).forEach((k) => delete stepStates[k])
    Object.keys(confirmedMap).forEach((k) => delete confirmedMap[k])
    try {
      const [summary, profileRes, modelList, jobDetail] = await Promise.all([
        getProfileItemSummary(),
        listProfileItems(),
        getAIModels(),
        store.jobId ? getJobDetail(store.jobId) : Promise.resolve(null),
      ])
      if (!jobDetail || jobDetail.archived) {
        throw new Error('请先为简历关联一个在用目标岗位后再使用智能生成。')
      }
      job.value = jobDetail
      models.value = Array.isArray(modelList) ? modelList : []
      const defaultModel = models.value.find((m) => m.defaultModel) || models.value[0]
      if (!defaultModel) {
        throw new Error('当前暂无可用模型，请先前往「个人设置 → AI 模型配置」启用至少一个模型。')
      }
      modelCode.value = defaultModel.modelCode

      const profileMap = {}
      for (const item of profileRes?.items || []) {
        if (!profileMap[item.category]) profileMap[item.category] = []
        profileMap[item.category].push(item)
      }
      rawSkillItems.value = profileMap.skills || []

      const counts = summary?.counts || {}
      steps.value = STEP_CATALOG.filter(
        (item) => item.always || Number(counts[item.category] || 0) > 0,
      )

      for (const step of steps.value) {
        const st = ensureStepState(step.key)
        if (step.mode === 'manual') {
          st.draft = buildManualDraft(step, jobDetail, profileMap)
          st.status = 'ready'
          st.empty =
            step.key !== 'BASIC' && (!st.draft?.items || st.draft.items.length === 0)
        }
      }
    } catch (error) {
      initError.value = aiMessage(error, error?.message || '初始化智能生成失败')
      return false
    } finally {
      initializing.value = false
    }

    if (steps.value[0]?.mode === 'ai') {
      void runStep(0, { force: true })
    }
    return true
  }

  async function runStep(index = currentIndex.value, { force = false } = {}) {
    const step = steps.value[index]
    if (!step || step.mode !== 'ai') return
    const st = ensureStepState(step.key)
    if (!force && (st.status === 'ready' || st.status === 'running')) return

    await stopActiveStream(false)
    const controller = new AbortController()
    activeController = controller
    activeRequestId = null

    Object.assign(st, {
      status: 'running',
      stage: 'analyzing',
      stageLabel: '读取岗位要求',
      elapsedSec: 0,
      rationale: '',
      missingSkills: [],
      empty: false,
      error: '',
      stopping: false,
    })

    const startedAt = Date.now()
    clearTimer()
    elapsedTimer = setInterval(() => {
      st.elapsedSec = Math.max(0, Math.floor((Date.now() - startedAt) / 1000))
    }, 500)

    let receivedResult = false
    try {
      await streamAIRecommendStep(
        {
          resumeId: Number(store.resumeId),
          moduleType: step.key,
          modelCode: modelCode.value,
          confirmedModules: confirmedModulesList.value,
        },
        controller.signal,
        (type, data) => {
          if (activeController !== controller) return
          if (type === 'start' && data?.requestId) {
            activeRequestId = data.requestId
          } else if (type === 'stage') {
            st.stage = data?.stage || st.stage
            st.stageLabel = data?.label || st.stageLabel
          } else if (type === 'result') {
            receivedResult = true
            st.draft = normalizeDraft(step.key, data?.data)
            st.rationale = data?.rationale || ''
            st.missingSkills = Array.isArray(data?.missingSkills) ? data.missingSkills : []
            st.empty = Boolean(data?.empty)
          } else if (type === 'done') {
            st.status = receivedResult ? 'ready' : 'error'
            if (!receivedResult) st.error = '未收到有效结果，请点击「重新生成」重试。'
          } else if (type === 'error') {
            st.status = data?.code === 'CANCELLED' ? 'cancelled' : 'error'
            st.error = aiMessage(data, '本步骤生成未完成，请重试')
          }
        },
      )
      if (activeController === controller && st.status === 'running') {
        st.status = receivedResult ? 'ready' : 'error'
        if (!receivedResult) st.error = '连接意外中断，请点击「重新生成」重试。'
      }
    } catch (error) {
      if (activeController !== controller) return
      if (controller.signal.aborted || st.stopping) {
        st.status = 'cancelled'
        st.error = '已停止生成'
      } else {
        st.status = 'error'
        st.error = aiMessage(error, '当前步骤生成失败，请重试')
      }
    } finally {
      if (activeController === controller) {
        clearTimer()
        activeController = null
        activeRequestId = null
        st.stopping = false
      }
    }
  }

  function addBlankSkill() {
    const st = stepStates.SKILL
    if (!st?.draft) return
    if (!Array.isArray(st.draft.items)) st.draft.items = []
    st.draft.items.push({
      id: nextBulletId('skill'),
      name: '',
      priority: 'primary',
      content: '',
      _uid: `SKILL-new-${Date.now()}`,
      _checked: true,
      _expanded: true,
    })
  }

  function appendRawSkill(rawEntry) {
    const st = stepStates.SKILL
    if (!st?.draft || !rawEntry?.data) return
    if (!Array.isArray(st.draft.items)) st.draft.items = []
    st.draft.items.push({
      id: nextBulletId('skill'),
      sourceId: String(rawEntry.id),
      name: rawEntry.data.name || '',
      priority: 'secondary',
      content: rawEntry.data.content || '',
      _uid: `SKILL-raw-${rawEntry.id}-${Date.now()}`,
      _checked: true,
      _expanded: false,
    })
  }

  async function stopActiveStream(notifyBackend = true) {
    const step = currentStep.value
    const st = step ? stepStates[step.key] : null
    if (st && st.status === 'running') st.stopping = true
    const reqId = activeRequestId
    if (notifyBackend && reqId) {
      try {
        await stopAIRecommend(reqId)
      } catch {
        // 停止接口失败仍继续中止本地流
      }
    }
    if (activeController) {
      activeController.abort()
      activeController = null
    }
    activeRequestId = null
    clearTimer()
    if (st && st.status === 'running') {
      st.status = 'cancelled'
      st.error = '已停止生成'
      st.stopping = false
    }
  }

  async function goToStep(index) {
    if (index < 0 || index >= steps.value.length || isRunning.value || savingStep.value) return
    currentIndex.value = index
    const step = steps.value[index]
    const st = ensureStepState(step.key)
    if (step.mode === 'ai' && st.status === 'idle') {
      void runStep(index)
    }
  }

  async function confirmCurrentAndNext({ skip = false } = {}) {
    const step = currentStep.value
    const st = currentState.value
    if (!step || !st || isRunning.value || savingStep.value) return { done: false }

    if (!skip && st.status === 'ready' && st.draft) {
      savingStep.value = true
      try {
        const targetRow = store.content.find((row) => row.moduleType === step.moduleType)
        if (targetRow) {
          const cleanData = buildCleanModuleData(
            step.key,
            st.draft,
            step.key === 'BASIC' ? targetRow.moduleData : {},
          )
          store.updateModule(targetRow.id, cleanData)
          const ok = await store.saveDirtyModules()
          if (!ok) {
            st.error = store.conflictError || store.saveError || '写入正式简历失败，请重试'
            return { done: false }
          }
          if (step.inContext) {
            confirmedMap[step.key] = buildContextSnapshot(step.key, cleanData)
          }
          st.confirmed = true
        }
      } finally {
        savingStep.value = false
      }
    } else if (skip) {
      delete confirmedMap[step.key]
      st.confirmed = false
    }

    if (isLastStep.value) {
      return { done: true }
    }
    const nextIdx = currentIndex.value + 1
    currentIndex.value = nextIdx
    const nextStep = steps.value[nextIdx]
    const nextState = ensureStepState(nextStep.key)
    if (nextStep.mode === 'ai' && nextState.status === 'idle') {
      void runStep(nextIdx)
    }
    return { done: false }
  }

  onBeforeUnmount(() => {
    void stopActiveStream(true)
  })

  return {
    initializing,
    initError,
    job,
    models,
    modelCode,
    steps,
    currentIndex,
    currentStep,
    currentState,
    stepStates,
    rawSkillItems,
    isRunning,
    isLastStep,
    savingStep,
    livePreviewData,
    init,
    runStep,
    addBlankSkill,
    appendRawSkill,
    stopActiveStream,
    goToStep,
    confirmCurrentAndNext,
  }
}
