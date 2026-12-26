// 偏移仍按整条消息的 Unicode 码点计算。历史只保存每段长度，不重复传输正文。
export function restorePhases(message) {
  const calls = message.modelCalls || []
  if (!calls.length || calls.some((c) => !Number.isInteger(c.thinkingLength))) return []
  const thoughts = Array.from(message.thinkingContent || '')
  const text = Array.from(message.text || '')
  let t = 0
  let b = 0
  const phases = calls.map((call) => {
    const phase = {
      callNo: call.callNo,
      thinkingContent: thoughts.slice(t, t + call.thinkingLength).join(''),
      text: text.slice(b, b + call.textLength).join(''),
      duration: call.thinkingDurationMs,
      interrupted: ['FAILED', 'CANCELLED'].includes(call.status),
    }
    t += call.thinkingLength
    b += call.textLength
    return phase
  })
  return t === thoughts.length && b === text.length ? phases : []
}

export function phaseFor(answer, callNo) {
  answer.phases ??= []
  const phase = answer.phases.find((p) => p.callNo === callNo)
  if (phase) return phase
  answer.phases.push({ callNo, text: '', thinkingContent: '' })
  answer.phases.sort((a, b) => a.callNo - b.callNo)
  return answer.phases.find((p) => p.callNo === callNo)
}

// 续传会重放工具事件。一个 ID 只保留一行，迟到的开始事件不能覆盖终态。
export function updateTool(tools, data) {
  const old = tools.find((row) => row.toolCallId === data.toolCallId)
  if (old) {
    if (old.status === 'RUNNING') Object.assign(old, data)
    return
  }
  tools.push(data)
  tools.sort((a, b) => a.order - b.order)
}
