// 一次网络读取可能包含多个事件，也可能在中文字符或 CRLF 中间断开。
export async function readAIEvents(stream, onEvent) {
  if (!stream?.getReader) throw new Error('未收到流式回答，请检查服务连接')
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let type = ''
  let data = []
  try {
    while (true) {
      const part = await reader.read()
      buffer += decoder.decode(part.value, { stream: !part.done })
      let start = 0
      for (let i = 0; i < buffer.length; i++) {
        const c = buffer[i]
        if (c !== '\n' && c !== '\r') continue
        if (c === '\r' && i + 1 === buffer.length && !part.done) break
        const line = buffer.slice(start, i)
        if (c === '\r' && buffer[i + 1] === '\n') i++
        start = i + 1
        if (line.startsWith('event:')) type = line.slice(6).trim()
        else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''))
        else if (!line) {
          if (type && data.length) {
            let payload
            try {
              payload = JSON.parse(data.join('\n'))
            } catch {
              throw new Error('回答格式异常，已停止接收')
            }
            if (type === 'text' || type === 'thinking_delta') {
              if (typeof payload?.delta !== 'string') throw new Error('无效的回答片段')
            }
            onEvent(type, payload)
            if (type === 'done' || type === 'error') return
          }
          type = ''
          data = []
        }
      }
      buffer = buffer.slice(start)
      if (part.done) throw new Error('连接提前结束，回答未完成')
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}
