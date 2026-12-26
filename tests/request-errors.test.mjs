import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { updateTool } from '../src/composables/aiPhases.js'
import { aiMessage } from '../src/utils/aiError.js'
import { readAIEvents } from '../src/utils/aiStream.js'

function client() {
  const notices = [], instances = []
  const axios = { create() {
    const fn = async (config) => ({ code: 200, config })
    fn.interceptors = { request: { use() {} }, response: { use(ok, fail) { fn.ok = ok; fn.fail = fail } } }
    instances.push(fn)
    return fn
  } }
  const source = readFileSync(new URL('../src/api/request.js', import.meta.url), 'utf8')
    .replace(/^import .*$/gm, '').replace(/export const /g, 'const ').replace('export default request', 'return request')
  const request = new Function('axios', 'ElMessage', 'ElMessageBox', 'useAuthStore', 'router', 'API_BASE_URL', 'localStorage', source)(
    axios, { error: (message) => notices.push(message) }, { alert: async () => {} }, () => ({}), {}, '/api', { getItem: () => null })
  return { request, notices, instances }
}

test('AI HTTP and pre-stream JSON failures preserve both codes and stay inline', async () => {
  const { request, notices } = client()
  const body = { code: 4090, data: { aiCode: 'BUSY' }, message: 'conflict' }
  for (const stream of [false, true]) {
    const config = { errorMode: 'inline', responseType: stream ? 'stream' : 'json' }
    const data = stream ? Response.json(body).body : body
    await assert.rejects(request.fail({ config, response: { status: 409, data, config } }), e => {
      assert.equal(e.code, 4090)
      assert.equal(e.aiCode, 'BUSY')
      assert.equal(e.status, 409)
      assert.match(aiMessage(e), /已有 AI 任务/)
      return true
    })
  }
  assert.equal(notices.length, 0)
})

test('SSE keeps partial text and ends on the same error as ordinary requests', async () => {
  const { request } = client()
  const config = { responseType: 'stream', errorMode: 'inline' }
  const data = new Response('event: text\ndata: {"delta":"内容"}\n\nevent: error\ndata: {"code":"MODEL_TIMEOUT"}\n\nevent: done\ndata: {}\n\n').body
  const stream = await request.ok({ config, status: 200, headers: { 'content-type': 'text/event-stream;charset=utf-8' }, data })
  const events = []
  await readAIEvents(stream, (type, payload) => events.push([type, payload]))
  assert.deepEqual(events.map(([type]) => type), ['text', 'error'])
  assert.equal(events[0][1].delta, '内容')
  assert.equal(aiMessage(events[1][1]), aiMessage({ aiCode: 'MODEL_TIMEOUT', code: 504 }))
  assert.match(aiMessage(events[1][1]), /超时/)
})

test('resume stops on business rejection and retries a broken connection at the saved offset', async () => {
  const source = readFileSync(new URL('../src/composables/useAIStreamRecovery.js', import.meta.url), 'utf8')
    .replace(/^import .*$/gm, '').replace(/export /g, '')
  const recovery = new Function('resumeAIMessage', 'setTimeout', source + '\nreturn recoverStream')
  const turn = { controller: new AbortController(), answer: {}, offset: 8, thinkingOffset: 3 }
  let calls = 0
  const rejected = recovery(async () => {
    calls++
    throw Object.assign(new Error(), { aiCode: 'MODEL_RATE_LIMIT', response: { status: 429 } })
  }, fn => fn())
  await assert.rejects(rejected(turn, '1', null, () => true), { aiCode: 'MODEL_RATE_LIMIT' })
  assert.equal(calls, 1)
  const resumed = recovery(async (_, params) => {
    if (++calls === 2) throw new TypeError('Network Error')
    assert.equal(params.offset, 8)
    assert.equal(params.thinkingOffset, 3)
    turn.receivedEnd = true
  }, fn => fn())
  await resumed(turn, '1', null, () => true)
  assert.equal(calls, 3)
})

test('HTTP 200 business failure rejects and prevents success continuation', async () => {
  const { request, notices } = client()
  let success = false
  await assert.rejects(request.ok({ data: { code: 4001, message: '缺少参数' }, config: {} }).then(() => { success = true }),
    (error) => error.code === 4001 && error.message === '缺少参数' && error.handled)
  assert.equal(success, false)
  assert.equal(notices.length, 1)
})

test('HTTP errors preserve business code, field data and backend message', async () => {
  const { request, notices } = client()
  await assert.rejects(request.fail({ response: { status: 403, data: { code: 403, message: '企业未认证', data: { field: 'company' } } }, config: {} }),
    (error) => error.code === 403 && error.data.field === 'company' && error.message === '企业未认证')
  assert.equal(notices[0].message, '企业未认证')
})

test('share password errors remain inline and never trigger session refresh', async () => {
  const { request, notices, instances } = client()
  await assert.rejects(request.fail({ response: { status: 403, data: { code: 4010, message: '访问密码错误' } }, config: { errorMode: 'inline', url: '/share/query' } }),
    (error) => error.code === 4010)
  assert.equal(notices.length, 0)
  assert.equal(instances.length, 2)
})

test('wrong login credentials reject with 4101 without silent refresh', async () => {
  const { request, notices } = client()
  await assert.rejects(request.fail({ response: { status: 401, data: { code: 4101, message: '用户名或密码错误' } }, config: { url: '/auth/login' } }),
    (error) => error.code === 4101)
  assert.equal(notices.length, 1)
})

test('JSON error blobs are parsed on both successful and failing HTTP responses', async () => {
  const { request } = client()
  const data = new Blob([JSON.stringify({ code: 503, message: '导出服务不可用' })], { type: 'application/json' })
  await assert.rejects(request.ok({ data, config: {} }), (error) => error.code === 503)
  await assert.rejects(request.fail({ response: { status: 503, data }, config: {} }), (error) => error.code === 503)
})

test('successful JSON and PDF responses preserve their data', async () => {
  const { request } = client()
  const json = { code: 200, data: { id: 1 } }, pdf = new Blob(['pdf'], { type: 'application/pdf' })
  assert.equal(await request.ok({ data: json }), json)
  assert.equal(await request.ok({ data: pdf }), pdf)
})

test('applicant and recruiter detail wrappers use their respective endpoints', async () => {
  const calls = []
  const source = readFileSync(new URL('../src/api/application.js', import.meta.url), 'utf8')
    .replace(/^import .*$/gm, '').replace(/export function/g, 'function')
  const api = new Function('request', `${source}; return { getApplicationDetail, getRecruiterApplicationDetail }`)(
    { get: (url) => calls.push(url) })
  api.getApplicationDetail(42)
  api.getRecruiterApplicationDetail(42)
  assert.deepEqual(calls, ['/applicant/applications/42', '/recruiter/applications/42'])
})

test('tool replay preserves request order and terminal state across reconnect', () => {
  const tools = []
  const a = { toolCallId: 'a', order: 1, status: 'RUNNING' }
  const b = { toolCallId: 'b', order: 2, status: 'RUNNING' }
  updateTool(tools, { ...b, status: 'FAILED', reason: 'DUPLICATE_REQUEST' })
  updateTool(tools, { ...a })
  updateTool(tools, { ...a, status: 'SUCCEEDED' })
  updateTool(tools, b)
  updateTool(tools, a)
  assert.deepEqual(tools.map(t => [t.toolCallId, t.status, t.reason]), [
    ['a', 'SUCCEEDED', undefined], ['b', 'FAILED', 'DUPLICATE_REQUEST'],
  ])
})

test('普通请求和流式错误使用相同的任务提示', () => {
  for (const code of ['BUSY', 'SERVICE_INTERRUPTED', 'TOOL_LIMIT', 'INVALID_OUTPUT', 'SAVE_FAILED']) {
    const hint = aiMessage({ aiCode: code, message: 'internal' })
    assert.notEqual(hint, 'internal')
    assert.equal(hint, aiMessage({ code }))
  }
})

test('重连时跳过的工具不会重新显示为运行中', () => {
  const rows = []
  for (const status of ['RUNNING', 'SKIPPED', 'RUNNING']) {
    updateTool(rows, { toolCallId: 'a', order: 1, status })
  }
  assert.deepEqual(rows, [{ toolCallId: 'a', order: 1, status: 'SKIPPED' }])
})
