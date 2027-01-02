import { resumeAIMessage } from '@/api/ai'

// Python len() counts Unicode code points. JS string.length counts UTF-16 units.
export function appendDelta(turn, data, thinking = false) {
  const cursor = thinking ? 'thinkingOffset' : 'offset'
  const field = thinking ? 'thinkingContent' : 'text'
  const offset = data.offset ?? turn[cursor]
  if (
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    offset > turn[cursor] ||
    typeof data.delta !== 'string'
  )
    throw new Error('流式回答片段缺失')
  const fragment = Array.from(data.delta).slice(turn[cursor] - offset)
  turn.answer[field] = (turn.answer[field] || '') + fragment.join('')
  turn[cursor] += fragment.length
  return fragment.join('')
}

export async function recoverStream(turn, resumeId, receive, valid) {
  const signal = turn.controller.signal
  for (let retry = 0; valid() && !signal.aborted; retry++) {
    if (retry) await new Promise((resolve) => setTimeout(resolve, Math.min(5000, 500 * 2 ** retry)))
    if (!valid() || signal.aborted) return
    turn.answer.recovering = true
    try {
      await resumeAIMessage(
        turn.requestId,
        {
          resumeId,
          conversationId: turn.cid,
          offset: turn.offset,
          thinkingOffset: turn.thinkingOffset,
        },
        signal,
        receive,
      )
      if (turn.syncHistory) {
        await new Promise((resolve) => setTimeout(resolve, 900))
        return
      }
      if (turn.receivedEnd) return
    } catch (e) {
      if (turn.syncHistory || signal.aborted || !valid()) return
      // 只恢复传输中断。已收到业务拒绝时，重新加载 pending 历史会再次触发续传。
      if (e?.data?.aiCode || e?.aiCode || e?.authInvalid || e?.sessionChanged || e?.response || retry >= 5)
        throw e
    }
    if (retry >= 5) throw new Error('连接中断，无法继续接收回答，请刷新会话。')
  }
}
