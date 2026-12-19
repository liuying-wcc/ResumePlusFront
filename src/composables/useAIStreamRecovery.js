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
      if (
        turn.syncHistory ||
        signal.aborted ||
        e.authInvalid ||
        e.sessionChanged ||
        [401, 403, 404].includes(e.response?.status)
      )
        return
    }
    if (retry >= 5 && navigator.onLine) return
  }
}
