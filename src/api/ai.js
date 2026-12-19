import request from './request'
import { readAIEvents } from '@/utils/aiStream'

const root = '/applicant/ai'

const historyPath = (id) => root + '/resumes/' + id + '/versions'
export const getVersions = (id, conversationId) =>
  request.get(historyPath(id), { params: { conversationId }, errorMode: 'inline' })
export const getVersion = (id, version, conversationId) =>
  request.get(historyPath(id) + '/' + version, { params: { conversationId }, errorMode: 'inline' })
export const applyVersion = (id, version, baseHash, conversationId) =>
  request.post(historyPath(id) + '/' + version + '/apply', { baseHash, conversationId })

export function getResumeLock(resumeId) {
  return request.get(root + '/resume-lock', { params: { resumeId }, errorMode: 'inline', timeout: 5000 })
}

export function getAIModels() {
  return request.get(root + '/models', { errorMode: 'inline' })
}

export async function sendAIMessage(payload, signal, onEvent) {
  // 走同一个认证拦截器，只有收流前的 401 可以带原 clientMessageId 重放。
  const stream = await request.post(root + '/chat/stream', payload, {
    adapter: 'fetch',
    responseType: 'stream',
    headers: { Accept: 'text/event-stream, application/json' },
    signal,
    // 比 Java 的 240 秒 SSE 限制多留 15 秒，防止网络黑洞导致输入区一直锁住。
    timeout: 255000,
    errorMode: 'inline',
  })
  return readAIEvents(stream, onEvent)
}

export function stopAIMessage(requestId) {
  return request.post(root + '/chat/stop', { requestId }, { errorMode: 'inline', timeout: 30000 })
}

export async function resumeAIMessage(requestId, params, signal, onEvent) {
  const stream = await request.get(root + '/chat/' + requestId + '/stream', {
    params: { thinkingOffset: 0, ...params },
    signal,
    adapter: 'fetch',
    responseType: 'stream',
    headers: { Accept: 'text/event-stream, application/json' },
    timeout: 255000,
    errorMode: 'inline',
  })
  return readAIEvents(stream, onEvent)
}

export function conversationRequest(resumeId, path = '', params = {}, method = 'get', data) {
  return request({
    url: root + '/conversations' + path,
    method,
    params: { resumeId, ...params },
    data,
    errorMode: 'inline',
  }).then((result) => result.data)
}
