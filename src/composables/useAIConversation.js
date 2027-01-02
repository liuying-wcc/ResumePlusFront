import { watch } from 'vue'
import { aiMessage } from '@/utils/aiError'
import { conversationRequest } from '@/api/ai'
import { historyItems, useAIHistory } from './useAIHistory'

export function useAIConversation(chat, store, active, sameSession, resume, onSuggestions) {
  let version = 0,
    estimate = 0,
    listVersion = 0,
    timer
  function invalidate() {
    version++
    listVersion++
    estimate++
    clearTimeout(timer)
    if (chat.listState === 'loading') chat.listState = 'idle'
    chat.restoring = false
    chat.counting = false
  }
  const api = (...args) => conversationRequest(store.resumeId, ...args)
  async function calculate() {
    const n = ++estimate
    chat.usage = null
    chat.counting = false
    if (!chat.model) return
    if (!chat.cid) {
      const model = chat.models.find((item) => item.modelCode === chat.model)
      if (model)
        chat.usage = {
          model: chat.model,
          limit: model.contextLimit,
          tokens: model.initialTokens ?? 0,
          estimated: true,
          allowed: (model.initialTokens ?? 0) * 100 <= model.contextLimit * 65,
        }
      return
    }
    chat.counting = true
    try {
      const data = await api('/' + chat.cid, { modelCode: chat.model })
      if (n === estimate && sameSession()) chat.usage = data.usage
    } catch (error) {
      if (n === estimate && sameSession()) {
        chat.reportFailure(error)
        if (!chat.connectionError && !chat.notice)
          chat.notice = '上下文用量暂不可用，发送前将重新检查'
      }
    } finally {
      if (n === estimate) chat.counting = false
    }
  }
  watch(
    () => chat.model,
    () => {
      if (!chat.restoring && !chat.loading) void calculate()
    },
  )
  async function load(id = undefined, select = false) {
    invalidate()
    const n = version
    const valid = () => n === version && sameSession()
    chat.restoring = true
    chat.listState = 'loading'
    if (active() && chat.messages === active().messages) active().before = chat.before
    chat.historyError = ''
    try {
      if (select && id) await api('/' + id + '/touch', {}, 'post')
      const data = await api()
      if (!valid()) return
      if (!Array.isArray(data?.items)) throw new Error('会话列表格式异常')
      chat.sessions = data.items
      chat.listState = 'ready'
      chat.remoteBusy = data.busy && !active()
      const row = id === undefined ? data.items[0] : data.items.find((x) => x.id === id)
      const cid = row?.id ?? null
      const turn = active()
      const live = turn && turn.cid === cid
      const page = live
        ? { items: turn.messages, before: turn.before }
        : cid
          ? await api('/' + cid + '/messages')
          : { items: [], before: null }
      if (!valid()) return
      if (!Array.isArray(page?.items)) throw new Error('消息列表格式异常')
      if ((chat.cid !== cid && !chat.loading) || (select && !id)) chat.draft = ''
      if (chat.cid !== cid || (select && !id)) chat.references = []
      chat.cid = cid
      chat.restored = true
      chat.messages = live ? turn.messages : historyItems(page.items)
      chat.before = page.before
      chat.notice = ''
      const pending = chat.messages.findLast(
        (m) => m.role === 'assistant' && m.status === 'pending',
      )
      if (!active() && row?.requestId && pending?.requestId === row.requestId) resume(row, pending)
      await calculate()
      if (valid() && !active() && !chat.busy) {
        if (cid) void onSuggestions?.(cid)
        else chat.suggestions = []
      }
      // 续传可能在用量请求返回前已结束，不能再按旧分页快照触发轮询。
      if (!valid() || chat.connectionError || active() || (pending && pending.status !== 'pending'))
        return
      if (!data.busy && pending) {
        chat.remoteBusy = true
        timer = setTimeout(() => {
          if (valid() && !active() && !chat.connectionError) void load(cid)
        }, 500)
        return
      }
      if (data.busy) {
        timer = setTimeout(() => {
          if (valid() && !active() && !chat.connectionError) void load(cid)
        }, 1800)
      }
    } catch (error) {
      if (valid()) {
        if (chat.listState === 'loading') chat.listState = 'failed'
        chat.reportFailure(error, '历史消息加载失败')
      }
    } finally {
      if (valid()) chat.restoring = false
    }
  }
  async function change(id, title) {
    const n = version
    try {
      await api('/' + id, {}, title ? 'patch' : 'delete', title ? { title } : undefined)
      if (n !== version || !sameSession()) return
      if (!title) {
        if (active()?.cid === id) chat.detachDeletedTurn?.()
        if (id === chat.cid) {
          await load()
          return
        }
      }
      // A list-only update must not replace messages, the draft or the scroll anchor.
      await list()
    } catch (error) {
      if (n === version && sameSession()) {
        chat.reportFailure(error)
        chat.notice = aiMessage(error, '会话操作失败，请重试')
      }
    }
  }
  async function list() {
    if (chat.loading || chat.restoring || chat.connectionError) return
    const n = ++listVersion
    chat.listState = 'loading'
    try {
      const data = await api()
      if (n !== listVersion || !sameSession()) return
      if (!Array.isArray(data?.items)) throw new Error('会话列表格式异常')
      chat.sessions = data.items
      chat.listState = 'ready'
    } catch (error) {
      if (n !== listVersion || !sameSession()) return
      chat.listState = 'failed'
      chat.reportFailure(error)
    }
  }
  Object.assign(chat, {
    ...useAIHistory(chat, store),
    select: (id) => load(id, true),
    change,
    list,
  })
  return { load, invalidate, calculate }
}
