import { phaseFor, restorePhases, updateTool } from './aiPhases'
import { appendDelta, recoverStream } from './useAIStreamRecovery'
import { useAIConversation } from './useAIConversation'
import { computed, onBeforeUnmount, onMounted, reactive, watch } from 'vue'
import { ElMessage } from 'element-plus'
import {
  applySuggestion,
  getAIModels,
  getResumeLock,
  getSuggestions,
  ignoreSuggestion,
  sendAIMessage,
  stopAIMessage,
} from '@/api/ai'
import { aiMessage } from '@/utils/aiError'

function messageId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function getAiCode(error) {
  return error?.data?.aiCode ?? error?.aiCode ?? ''
}

function pickDefaultModel(models, currentCode) {
  if (currentCode && models.some((m) => m.modelCode === currentCode)) return currentCode
  return (models.find((m) => m.defaultModel) || models[0])?.modelCode || ''
}

export function useAIChat(store, workspace) {
  const chat = reactive({
    models: [],
    modelFailed: false,
    model: '',
    allowReadProfile: false,
    loading: false,
    setupError: '',
    draft: '',
    cid: null,
    sessions: [],
    restored: false,
    restoring: false,
    historyError: '',
    listState: 'idle',
    drawerOpen: false,
    before: null,
    remoteBusy: false,
    counting: false,
    messages: [],
    preparing: false,
    resolving: false,
    resolvingId: null,
    suggestionsLoading: false,
    suggestions: [],
    references: [],
    removeReference(index) {
      chat.references.splice(index, 1)
    },
    busy: false,
    activeCid: null,
    stopping: false,
    notice: '',
    usage: null,
    initialized: computed(() => (store.hydrated || chat.resolving) && !!store.resumeId),
    locked: computed(() => chat.busy || chat.remoteBusy || chat.resolving),
    connectionError: computed(() => chat.setupError || chat.historyError),
    disabledReason: computed(() => {
      if (store.conflictError) return '简历存在跨窗口版本冲突，请先加载最新内容'
      if (chat.resolving) return '正在处理建议…'
      if (chat.preparing) return '正在保存简历…'
      if (!chat.initialized) return '等待简历加载完成'
      if (chat.busy && chat.activeCid && chat.activeCid !== chat.cid)
        return '另一会话正在生成，切回原会话可停止'
      if (chat.connectionError) return chat.connectionError
      if (chat.restoring || chat.counting) return '正在加载会话…'
      if (chat.remoteBusy) return '其他页面正在生成回答'
      if (chat.usage?.allowed === false) return '当前上下文已超过 65%，请新建会话'
      if (chat.loading) return '正在加载模型…'
      if (!chat.model) return '请先在个人设置中启用至少一个 AI 模型'
      return ''
    }),
    selectModel(code) {
      if (
        !sameSession() ||
        chat.loading ||
        chat.connectionError ||
        !chat.models.some((m) => m.modelCode === code)
      )
        return
      chat.model = code
      chat.notice = ''
    },
    reportFailure(error, fallback) {
      if (error?.sessionChanged || error?.authInvalid) {
        chat.setupError = '登录状态已变更，请重新登录。'
        return
      }
      const code = error?.response?.status
      if (
        error?.code === 503 ||
        code >= 500 ||
        error?.message === 'Network Error' ||
        /timeout|超时/i.test(error?.message || '')
      ) {
        chat.setupError = aiMessage(error, 'AI 服务暂时不可用')
      } else if (fallback) chat.historyError = aiMessage(error, fallback)
      else if (getAiCode(error)) chat.notice = aiMessage(error)
    },
    refresh,
    loadSuggestions,
    quote,
    resolveSuggestion,
    checkRemoteLock,
    send,
    stop,
  })

  let current = null
  let generation = 0
  let suggestionSeq = 0
  const sessionId = localStorage.getItem('authSessionId')
  const sameSession = () => localStorage.getItem('authSessionId') === sessionId

  async function loadSuggestions(targetCid = chat.cid) {
    const seq = ++suggestionSeq
    if (!store.resumeId || !targetCid || chat.busy || !sameSession()) {
      if (!targetCid || chat.busy) chat.suggestions = []
      chat.suggestionsLoading = false
      return
    }
    chat.suggestionsLoading = true
    try {
      const list = await getSuggestions(store.resumeId, targetCid)
      if (seq !== suggestionSeq || !sameSession() || chat.cid !== targetCid || chat.busy) return
      chat.suggestions = Array.isArray(list) ? list : []
    } catch {
      if (seq === suggestionSeq && chat.cid === targetCid) {
        chat.suggestions = []
      }
    } finally {
      if (seq === suggestionSeq) chat.suggestionsLoading = false
    }
  }

  function quote(source, item, title) {
    if (!item?.id || chat.locked) return
    const id = String(item.id)
    if (chat.references.some((ref) => ref.source === source && ref.id === id)) return
    const prefix = source === 'RESUME' ? '简历正文' : 'AI 建议'
    chat.references.push({
      source,
      id,
      label: `${prefix} · ${title || '简历模块'}`,
    })
  }

  async function resolveSuggestion(card, apply) {
    if (!card?.id || !chat.cid || !store.resumeId || chat.locked || store.conflictError) return
    if (apply && card.stale) return
    const cid = chat.cid
    const rid = store.resumeId
    chat.resolving = true
    chat.resolvingId = String(card.id)
    try {
      if (apply) {
        const flushed = await store.flushPendingSaves()
        if (!flushed) {
          ElMessage.warning({ message: '请先完成当前保存后再采纳建议', grouping: true })
          return
        }
        const vo = await applySuggestion(rid, cid, card.id)
        store.applySuggestionResult(vo)
        ElMessage.success({ message: '已采纳 AI 修改建议', grouping: true })
      } else {
        await ignoreSuggestion(rid, cid, card.id)
        ElMessage.info({ message: '已忽略该修改建议', grouping: true })
      }
      chat.references = chat.references.filter(
        (ref) => !(ref.source === 'SUGGESTION' && String(ref.id) === String(card.id)),
      )
      await loadSuggestions(cid)
    } catch (error) {
      const is409 =
        error?.code === 409 || error?.status === 409 || error?.response?.status === 409
      if (is409) {
        ElMessage.warning({
          message:
            error?.message || '该模块在生成建议后已被手动修改，已拦截采纳以保护你的内容',
          grouping: true,
        })
        await loadSuggestions(cid)
      } else {
        ElMessage.error({ message: aiMessage(error, '处理建议失败，请重试'), grouping: true })
      }
    } finally {
      chat.resolving = false
      chat.resolvingId = null
    }
  }

  async function checkRemoteLock() {
    if (!store.resumeId || chat.busy || !sameSession()) return
    try {
      const locked = await getResumeLock(store.resumeId)
      if (!chat.busy && sameSession()) chat.remoteBusy = Boolean(locked)
    } catch {
      // 探测失败不阻塞本地编辑
    }
  }

  const history = useAIConversation(
    chat,
    store,
    () => current,
    sameSession,
    resume,
    loadSuggestions,
  )

  async function refresh() {
    if (chat.loading || chat.restoring || !chat.initialized || chat.busy || !sameSession()) return
    const owner = generation
    history.invalidate()
    chat.loading = true
    chat.setupError = ''
    chat.historyError = ''
    chat.notice = ''
    try {
      const models = await getAIModels()
      if (owner !== generation || !sameSession()) return
      if (!Array.isArray(models)) throw new Error('模型列表格式异常')
      chat.modelFailed = false
      chat.models = models
      chat.model = pickDefaultModel(chat.models, chat.model)
      await history.load(chat.restored ? chat.cid : undefined)
    } catch (error) {
      if (owner !== generation || !sameSession()) return
      chat.modelFailed = true
      chat.reportFailure(error)
      if (!chat.setupError) chat.setupError = aiMessage(error, '模型加载失败')
    } finally {
      if (owner === generation) chat.loading = false
    }
  }

  function receive(turn, type, data) {
    if (current !== turn || !sameSession()) return
    const answer = turn.answer
    if (type !== 'start' && (data.messageId || data.assistantMessageId)) {
      const id = data.messageId || data.assistantMessageId
      if (turn.assistantId && turn.assistantId !== id) {
        turn.syncHistory = true
        throw new Error('回答标识不一致，正在同步历史')
      }
      turn.assistantId = id
    }
    answer.recovering = false
    if (type === 'done' || type === 'error') {
      if (data.assistantMessageId) {
        answer.id = data.assistantMessageId
        answer.name = data.modelName || answer.name
        for (const key of [
          'tools',
          'modelCalls',
          'usage',
          'cost',
          'durationMs',
          'thinkingDurationMs',
          'finishReason',
          'provider',
        ]) {
          if (key in data) answer[key] = data[key]
        }
        if (data.modelCalls?.length) answer.phases = restorePhases(answer)
      }
      if (type === 'done' || !['STREAM_INTERRUPTED', 'REFRESH_HISTORY'].includes(data.code))
        answer.thinking = false
    }
    if (type.startsWith('tool_') && data.toolCallId) {
      if (data.callNo) phaseFor(answer, data.callNo)
      answer.tools ??= []
      updateTool(answer.tools, data)
      return
    }
    if (type === 'start') {
      if (data.status) return
      chat.waitStart = false
      turn.requestId = data.requestId
      turn.cid = chat.cid = chat.activeCid = data.conversationId
      void chat.list()
      if (chat.stopping) requestStop(turn)
    } else if (type === 'ready') {
      turn.accepted = true
    } else if (type === 'thinking_start') {
      if (data.callNo || !answer.text) {
        answer.activeCall = data.callNo
        answer.thinking = true
        answer.thinkingSince = Date.now() - (data.elapsedMs ?? 0)
      }
    } else if (type === 'thinking_delta') {
      const delta = appendDelta(turn, data, true)
      if (data.callNo) phaseFor(answer, data.callNo).thinkingContent += delta
    } else if (type === 'thinking_end') {
      answer.thinking = false
      if (data.callNo) phaseFor(answer, data.callNo).duration = data.thinkingDurationMs
      else answer.thinkingDurationMs = data.thinkingDurationMs
    } else if (type === 'text') {
      answer.thinking = false
      const delta = appendDelta(turn, data)
      if (data.callNo) phaseFor(answer, data.callNo).text += delta
      if (chat.cid === turn.cid) chat.notice = ''
    } else if (type === 'done') {
      turn.receivedEnd = true
      if (chat.cid === turn.cid) chat.notice = ''
      answer.status = 'complete'
      if (chat.cid === turn.cid && chat.model === turn.model && data.contextTokens != null)
        chat.usage = {
          model: turn.model,
          tokens: Number(data.contextTokens),
          limit: Number(data.contextLimit),
          estimated: !!data.estimated,
          allowed: Number(data.contextTokens) * 100 <= Number(data.contextLimit) * 65,
        }
    } else if (type === 'error') {
      if (data.code === 'REFRESH_HISTORY') {
        turn.syncHistory = true
        return
      }
      if (data.code === 'STREAM_INTERRUPTED' && turn.requestId) return
      if (!turn.requestId && ['STREAM_INTERRUPTED', 'AI_UNAVAILABLE'].includes(data.code))
        chat.setupError = aiMessage(data, 'AI 服务暂时不可用')
      if (data.code === 'SAVE_FAILED' && turn.accepted && !data.assistantMessageId)
        turn.syncHistory = true
      turn.receivedEnd = true
      if (chat.cid === turn.cid) chat.notice = ''
      answer.status = data.code === 'CANCELLED' ? 'cancelled' : 'failed'
      answer.error = aiMessage(data)
    }
  }

  function resume(row, answer) {
    if (current || !sameSession()) return
    const turn = {
      requestId: row.requestId,
      assistantId: answer.id,
      cid: row.id,
      model: row.modelCode,
      answer,
      messages: chat.messages,
      before: chat.before,
      accepted: true,
      offset: Array.from(answer.text).length,
      thinkingOffset: Array.from(answer.thinkingContent || '').length,
      controller: new AbortController(),
    }
    current = turn
    chat.activeCid = turn.cid
    chat.remoteBusy = false
    chat.busy = true
    chat.suggestions = []
    void follow(turn)
  }

  async function follow(turn) {
    const valid = () => current === turn && sameSession()
    turn.answer.recovering = true
    try {
      await recoverStream(
        turn,
        String(store.resumeId),
        (type, data) => receive(turn, type, data),
        valid,
      )
    } catch (error) {
      if (valid()) {
        turn.receivedEnd = true
        turn.answer.thinking = false
        turn.answer.status = 'failed'
        turn.answer.error = aiMessage(error, '无法继续接收回答，请刷新会话。')
      }
    } finally {
      clearTimeout(turn.stopTimer)
      if (valid()) {
        turn.answer.recovering = false
        current = null
        chat.busy = false
        chat.activeCid = null
        chat.stopping = false
        if (chat.cid === turn.cid) chat.notice = ''
        if (!turn.receivedEnd || turn.syncHistory) await history.load(chat.cid)
        else if (chat.cid === turn.cid) {
          void history.calculate()
          void loadSuggestions(chat.cid)
        }
        void chat.list()
      }
    }
  }

  async function send() {
    const text = chat.draft.trim()
    const model = chat.models.find((m) => m.modelCode === chat.model)
    if (!text || !model || chat.disabledReason || chat.busy || !sameSession()) return
    const draft = chat.draft
    const references = chat.references.slice()
    const allowReadProfile = Boolean(chat.allowReadProfile)
    const owner = generation
    const cid = chat.cid
    const rid = store.resumeId
    chat.preparing = true
    try {
      if (!(await store.flushPendingSaves())) {
        chat.notice = store.conflictError || '简历未保存，请重试保存后再发送。'
        return
      }
    } catch {
      chat.notice = '简历保存失败，问题已保留。'
      return
    } finally {
      chat.preparing = false
    }
    if (
      owner !== generation ||
      !sameSession() ||
      rid !== store.resumeId ||
      cid !== chat.cid ||
      draft !== chat.draft ||
      references.some((item, i) => item !== chat.references[i]) ||
      references.length !== chat.references.length ||
      model.modelCode !== chat.model ||
      chat.busy ||
      chat.disabledReason
    )
      return
    const id = messageId()
    const answer = reactive({
      id,
      role: 'assistant',
      localKey: id,
      started: Date.now(),
      name: model.modelName,
      text: '',
      status: 'pending',
    })
    const turn = {
      offset: 0,
      thinkingOffset: 0,
      cid: chat.cid,
      messages: chat.messages,
      before: chat.before,
      answer,
      model: chat.model,
      controller: new AbortController(),
    }
    current = turn
    chat.waitStart = true
    chat.messages.push(
      { id: id + '-user', role: 'user', text, references: references.map((r) => r.label) },
      answer,
    )
    chat.busy = true
    chat.suggestions = []
    chat.notice = ''
    chat.draft = ''
    chat.references = []
    try {
      await sendAIMessage(
        {
          resumeId: String(store.resumeId),
          conversationId: chat.cid,
          clientMessageId: id,
          references: references.map(({ source, id: refId }) => ({ source, id: refId })),
          allowReadProfile,
          modelCode: turn.model,
          text,
        },
        turn.controller.signal,
        (type, data) => receive(turn, type, data),
      )
    } catch (error) {
      if (current !== turn) return
      if (turn.requestId && !turn.confirmedStop) return
      if (!turn.requestId && !getAiCode(error)) chat.reportFailure(error)
      if (!turn.requestId && !error.response && !error.code?.toString().match(/^4/))
        turn.uncertain = true
      answer.status = turn.confirmedStop ? 'cancelled' : 'failed'
      answer.error = turn.confirmedStop ? '生成已停止' : aiMessage(error)
    } finally {
      clearTimeout(turn.stopTimer)
      if (
        current === turn &&
        turn.requestId &&
        !turn.receivedEnd &&
        !turn.confirmedStop &&
        !turn.syncHistory
      ) {
        void follow(turn)
      } else if (current === turn) {
        current = null
        chat.waitStart = false
        chat.activeCid = null
        chat.busy = false
        chat.stopping = false
        if (
          chat.messages === turn.messages &&
          !turn.accepted &&
          !answer.text &&
          answer.status === 'failed'
        ) {
          if (!chat.draft || chat.setupError) {
            chat.draft = chat.draft ? draft + '\n' + chat.draft : draft
            chat.references = references
            chat.messages.splice(-2)
            chat.notice = answer.error
          }
        }
        if (sameSession() && !chat.setupError) {
          if ((turn.uncertain || turn.syncHistory || turn.confirmedStop) && chat.cid === turn.cid) {
            await history.load(chat.cid ?? undefined)
          } else if (chat.cid === turn.cid) {
            if (answer.status === 'failed' && turn.accepted && !turn.receivedEnd)
              void history.load(chat.cid)
            else {
              void history.calculate()
              void loadSuggestions(chat.cid)
            }
          }
          void chat.list()
        }
      }
    }
  }

  async function requestStop(turn) {
    try {
      const result = await stopAIMessage(turn.requestId)
      if (current !== turn) return
      if (result?.status === 'CANCELLED') {
        turn.stopTimer = setTimeout(() => {
          if (current !== turn) return
          turn.confirmedStop = true
          turn.controller.abort()
        }, 3000)
      }
    } catch (error) {
      if (current !== turn) return
      chat.stopping = false
      chat.notice = '停止请求未确认。' + aiMessage(error)
    }
  }

  function stop() {
    if (!current || chat.stopping) return
    chat.stopping = true
    if (current.requestId) void requestStop(current)
  }

  function leave() {
    history.invalidate()
    generation++
    suggestionSeq++
    chat.loading = false
    const turn = current
    current = null
    if (!turn) return
    clearTimeout(turn.stopTimer)
    turn.controller.abort()
    chat.waitStart = false
    chat.activeCid = null
    chat.busy = false
    chat.stopping = false
  }

  chat.detachDeletedTurn = leave

  function reset() {
    leave()
    Object.assign(chat, {
      allowReadProfile: false,
      references: [],
      suggestions: [],
      suggestionsLoading: false,
      resolving: false,
      resolvingId: null,
      draft: '',
      cid: null,
      sessions: [],
      restored: false,
      restoring: false,
      historyError: '',
      listState: 'idle',
      drawerOpen: false,
      before: null,
      remoteBusy: false,
      counting: false,
      messages: [],
      usage: null,
      notice: '',
      setupError: '',
      models: [],
      modelFailed: false,
      model: '',
    })
  }

  function handleSession(event) {
    if (!event.key || event.key === 'authSessionId') {
      if (!sameSession()) {
        reset()
        chat.setupError = '登录状态已变更，请刷新页面。'
      }
    }
  }

  watch(() => store.resumeId, reset, { flush: 'sync' })
  watch(
    () => workspace.value === 'assistant' && chat.initialized,
    (open) => {
      if (open && !chat.busy) {
        if (!chat.restored) void refresh()
        else void loadSuggestions(chat.cid)
      }
    },
    { immediate: true },
  )
  watch(
    () => store.hydrated && store.resumeId,
    (ready) => {
      if (ready && workspace.value !== 'assistant') void checkRemoteLock()
    },
    { immediate: true },
  )
  function online() {
    if (!current && workspace.value === 'assistant') void refresh()
  }
  function restore(event) {
    if (event.persisted && workspace.value === 'assistant') void refresh()
  }
  onMounted(() => {
    window.addEventListener('online', online)
    window.addEventListener('pageshow', restore)
    window.addEventListener('pagehide', leave)
    window.addEventListener('storage', handleSession)
  })
  onBeforeUnmount(() => {
    window.removeEventListener('online', online)
    window.removeEventListener('pageshow', restore)
    window.removeEventListener('pagehide', leave)
    window.removeEventListener('storage', handleSession)
    leave()
  })
  return chat
}
