import { restorePhases } from './aiPhases'
import { conversationRequest } from '@/api/ai'
import { aiMessage } from '@/utils/aiError'

export function historyItems(items) {
  return items.map((item) => {
    if (item.role !== 'assistant') return item
    const phases = restorePhases(item)
    if (item.status !== 'pending') return { ...item, phases }
    const last = phases.at(-1)
    const thinking = last
      ? !!last.thinkingContent && !last.text && item.modelCalls.at(-1).status === 'RUNNING'
      : !!item.thinkingContent && !item.text
    return {
      ...item,
      phases,
      activeCall: last?.callNo,
      thinking,
      started: Date.now() - (item.elapsedMs ?? 0),
      thinkingSince: Date.now() - (last?.duration ?? item.thinkingDurationMs ?? 0),
    }
  })
}

export function useAIHistory(chat, store) {
  async function older() {
    const { cid, before, messages } = chat
    if (!before || chat.paging) return
    chat.paging = true
    try {
      const page = await conversationRequest(store.resumeId, '/' + cid + '/messages', { before })
      if (messages !== chat.messages) return
      const seen = new Set(messages.map((m) => m.id))
      messages.unshift(...historyItems(page.items).filter((m) => !seen.has(m.id)))
      chat.before = page.before
      chat.notice = ''
    } catch (error) {
      if (messages === chat.messages)
        chat.notice = aiMessage(error, '历史加载失败，请重新加载更早消息')
    } finally {
      chat.paging = false
    }
  }
  return { older }
}
