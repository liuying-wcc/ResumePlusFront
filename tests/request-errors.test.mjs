import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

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
