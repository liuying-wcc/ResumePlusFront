import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { SourceTextModule, SyntheticModule, createContext } from 'node:vm'
import axios from 'axios'

const source = await readFile(new URL('../src/api/request.js', import.meta.url), 'utf8')
const deferred = () => {
  let resolve
  const promise = new Promise((done) => { resolve = done })
  return { promise, resolve }
}
const response = (config, data) => ({ status: 200, statusText: 'OK', headers: {}, config, data })
const unauthorized = (config) => {
  throw new axios.AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, null,
    { ...response(config, { code: 401, message: '未登录' }), status: 401 })
}

async function client() {
  const storage = new Map([['token', 'old-access'], ['refreshToken', 'old-refresh'], ['authSessionId', 'session-1']])
  const localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: (key) => storage.delete(key),
  }
  let logouts = 0
  const context = createContext({ localStorage, navigator: {} })
  const store = {
    saveToken: (access, refresh) => {
      localStorage.setItem('token', access)
      localStorage.setItem('refreshToken', refresh)
    },
    logout: () => {
      logouts++
      localStorage.setItem('authSessionId', 'logged-out')
      localStorage.removeItem('token')
      localStorage.removeItem('refreshToken')
    },
  }
  const imports = {
    axios: { default: axios },
    'element-plus': { ElMessage: { error() {} }, ElMessageBox: { alert: () => Promise.resolve() } },
    '@/stores/auth': { useAuthStore: () => store },
    '@/router': { default: { push() {} } },
    './config': { API_BASE_URL: '/api' },
  }
  const module = new SourceTextModule(source, { context })
  await module.link((name) => new SyntheticModule(Object.keys(imports[name]), function () {
    for (const [key, value] of Object.entries(imports[name])) this.setExport(key, value)
  }, { context }))
  await module.evaluate()
  const request = module.namespace.default
  request.defaults.adapter = (config) => config.headers.Authorization === 'Bearer old-access'
    ? unauthorized(config)
    : Promise.resolve(response(config, { code: 200 }))
  return { request, auth: module.namespace.authRequest, localStorage, logouts: () => logouts }
}

test('刷新超时保留登录状态', async () => {
  const c = await client()
  c.auth.defaults.adapter = async () => { throw new axios.AxiosError('timeout', 'ECONNABORTED') }
  await assert.rejects(c.request.get('/applicant/resumes'), /timeout/)
  assert.equal(c.localStorage.getItem('refreshToken'), 'old-refresh')
  assert.equal(c.logouts(), 0)
})

test('刷新被限流保留登录状态', async () => {
  const c = await client()
  c.auth.defaults.adapter = async (config) => response(config, { code: 4029, message: '请求过于频繁' })
  await assert.rejects(c.request.get('/applicant/resumes'), /请求过于频繁/)
  assert.equal(c.localStorage.getItem('token'), 'old-access')
  assert.equal(c.logouts(), 0)
})

test('刷新凭证明确无效时退出登录', async () => {
  const c = await client()
  c.auth.defaults.adapter = unauthorized
  await assert.rejects(c.request.get('/applicant/resumes'))
  assert.equal(c.localStorage.getItem('token'), null)
  assert.equal(c.logouts(), 1)
})

test('并发及迟到的旧 401 只刷新一次', async () => {
  const c = await client()
  let refreshes = 0
  const late = deferred()
  c.auth.defaults.adapter = async (config) => {
    refreshes++
    return response(config, { code: 200, data: { token: 'new-access', refreshToken: 'new-refresh' } })
  }
  const adapter = async (config) => {
    if (config.headers.Authorization === 'Bearer old-access') {
      if (config.url === '/slow') await late.promise
      return unauthorized(config)
    }
    return response(config, { code: 200 })
  }
  const slow = c.request.get('/slow', { adapter })
  await Promise.all([c.request.get('/fast', { adapter }), c.request.get('/another', { adapter })])
  late.resolve()
  await slow
  assert.equal(refreshes, 1)
  assert.equal(c.logouts(), 0)
})

test('登录接口自身 401 不触发刷新或清理其他会话', async () => {
  const c = await client()
  c.auth.defaults.adapter = async () => assert.fail('不应刷新')
  await assert.rejects(c.request.post('/auth/login', {}, { adapter: unauthorized }))
  assert.equal(c.logouts(), 0)
})

test('刷新响应迟于登出时不能恢复登录', async () => {
  const c = await client()
  const started = deferred()
  const finish = deferred()
  c.auth.defaults.adapter = async (config) => {
    started.resolve()
    await finish.promise
    return response(config, { code: 200, data: { token: 'new-access', refreshToken: 'new-refresh' } })
  }
  const pending = c.request.get('/applicant/resumes')
  const rejected = assert.rejects(pending, /登录状态已变更/)
  await started.promise
  c.localStorage.setItem('authSessionId', 'logged-out')
  c.localStorage.removeItem('token')
  c.localStorage.removeItem('refreshToken')
  finish.resolve()
  await rejected
  assert.equal(c.localStorage.getItem('token'), null)
})

test('修改密码接口的过期 Access Token 可以刷新后重试', async () => {
  const c = await client()
  c.auth.defaults.adapter = async (config) => response(config,
    { code: 200, data: { token: 'new-access', refreshToken: 'new-refresh' } })
  assert.equal((await c.request.post('/auth/password/change', {})).code, 200)
  assert.equal(c.logouts(), 0)
})
