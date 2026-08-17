import request from './request'

/** 发送站内信 */
export function sendMessage(data) {
  return request.post('/msg/send', data)
}

/** 我的会话列表 */
export function getConversations() {
  return request.get('/msg/conversations')
}

/** 会话内消息 */
export function getMessages(conversationId, params) {
  return request.get(`/msg/conversations/${conversationId}/messages`, { params })
}

/** 会话标记已读 */
export function markRead(conversationId) {
  return request.put(`/msg/conversations/${conversationId}/read`)
}

/** 总未读数 */
export function getUnreadCount() {
  return request.get('/msg/unread')
}
