import request, { requestStream } from './request'
import { readAIEvents } from '@/utils/aiStream'

const root = '/applicant/ai'
const suggestions = (id) => `${root}/resumes/${id}/suggestions`

export function getSuggestions(id, conversationId) {
  return request.get(suggestions(id), { params: { conversationId }, errorMode: 'inline' })
}

export function applySuggestion(id, conversationId, key) {
  return request.post(
    `${suggestions(id)}/${key}/apply`,
    { conversationId },
    { errorMode: 'inline' },
  )
}

export function ignoreSuggestion(id, conversationId, key) {
  return request.delete(`${suggestions(id)}/${key}`, {
    params: { conversationId },
    errorMode: 'inline',
  })
}

export function getResumeLock(resumeId) {
  return request.get(`${root}/resume-lock`, {
    params: { resumeId },
    errorMode: 'inline',
    timeout: 5000,
  })
}

export function getAIModels() {
  return request.get(`${root}/models`, { errorMode: 'inline' })
}

export async function sendAIMessage(payload, signal, onEvent) {
  // 走流式通道，首包前 401 自动刷新后带原 clientMessageId 重放。
  // 比 Java 的 240 秒 SSE 限制多留 15 秒，防止网络黑洞导致输入区一直锁住。
  const stream = await requestStream({
    url: `${root}/chat/stream`,
    method: 'post',
    data: payload,
    signal,
    timeout: 255000,
    errorMode: 'inline',
  })
  return readAIEvents(stream, onEvent)
}

export function stopAIMessage(requestId) {
  return request.post(`${root}/chat/stop`, { requestId }, { errorMode: 'inline', timeout: 30000 })
}

export async function resumeAIMessage(requestId, params, signal, onEvent) {
  const stream = await requestStream({
    url: `${root}/chat/${requestId}/stream`,
    method: 'get',
    params: { thinkingOffset: 0, ...params },
    signal,
    timeout: 255000,
    errorMode: 'inline',
  })
  return readAIEvents(stream, onEvent)
}

export function conversationRequest(resumeId, path = '', params = {}, method = 'get', data) {
  return request({
    url: `${root}/conversations${path}`,
    method,
    params: { resumeId, ...params },
    data,
    errorMode: 'inline',
  })
}

/**
 * 新建简历「AI 分步推荐」单步流式生成（SSE：start/ready/stage/thinking/result/done/error）
 */
export async function streamAIRecommendStep(payload, signal, onEvent) {
  const stream = await requestStream({
    url: `${root}/recommend/step`,
    method: 'post',
    data: payload,
    signal,
    timeout: 255000,
    errorMode: 'inline',
  })
  return readAIEvents(stream, onEvent)
}

/**
 * 停止正在执行的分步推荐单步生成任务
 */
export function stopAIRecommend(requestId) {
  return request.post(
    `${root}/recommend/stop`,
    { requestId },
    { errorMode: 'inline', timeout: 30000 },
  )
}
