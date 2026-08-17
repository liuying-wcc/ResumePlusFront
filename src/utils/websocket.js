/**
 * WebSocket 客户端（消息实时推送）
 * - 连接：ws://host/ws/message?token=<JWT>
 * - 断线自动重连（5s）
 * - 单例连接，多订阅者
 */

let socket = null
let handlers = []
let retryTimer = null

export function connectWS() {
  const token = localStorage.getItem('token')
  if (!token || socket) return

  const proto = location.protocol === 'https:' ? 'wss' : 'ws'
  socket = new WebSocket(`${proto}://${location.host}/ws/message?token=${token}`)

  socket.onmessage = (evt) => {
    try {
      const data = JSON.parse(evt.data)
      handlers.forEach((h) => h(data))
    } catch {
      /* 忽略非 JSON */
    }
  }

  socket.onclose = () => {
    socket = null
    clearTimeout(retryTimer)
    if (localStorage.getItem('token')) {
      retryTimer = setTimeout(connectWS, 5000)
    }
  }

  socket.onerror = () => {
    if (socket) socket.close()
  }
}

/** 订阅服务端推送，返回取消订阅函数 */
export function onWSMessage(handler) {
  handlers.push(handler)
  return () => {
    handlers = handlers.filter((h) => h !== handler)
  }
}

export function disconnectWS() {
  clearTimeout(retryTimer)
  if (socket) {
    socket.close()
    socket = null
  }
}
