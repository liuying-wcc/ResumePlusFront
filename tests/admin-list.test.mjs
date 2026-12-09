import test from 'node:test'
import assert from 'node:assert/strict'
import { useAdminList } from '../src/composables/useAdminList.js'

const response = (records, total = records.length) => ({ code: 200, data: { records, total } })

test('search combines all filters, preserves zero, trims keywords and returns to page one', async () => {
  let received
  const state = useAdminList(
    async (params) => {
      received = params
      return response([])
    },
    { keyword: '', userType: '', status: '' },
  )
  state.page.value = 4
  state.filters.value = { keyword: '  alice  ', userType: 2, status: 0 }
  await state.search()
  assert.deepEqual(received, { keyword: 'alice', userType: 2, status: 0, page: 1, size: 10 })
  await state.reset()
  assert.deepEqual(received, {
    keyword: undefined,
    userType: undefined,
    status: undefined,
    page: 1,
    size: 10,
  })
})

test('reset restores the company review default and clears other conditions', async () => {
  let received
  const state = useAdminList(
    async (params) => {
      received = params
      return response([])
    },
    { keyword: '', status: 1, industry: '', companyScale: '' },
  )
  state.filters.value = { keyword: 'test', status: 3, industry: 'it', companyScale: 'large' }
  await state.reset()
  assert.equal(received.status, 1)
  assert.equal(received.industry, undefined)
  assert.equal(received.companyScale, undefined)
  assert.equal(received.keyword, undefined)
})

test('late responses cannot overwrite the latest search or its loading state', async () => {
  const pending = []
  const state = useAdminList(() => new Promise((resolve) => pending.push(resolve)), { keyword: '' })
  const first = state.load()
  state.filters.value.keyword = 'latest'
  const second = state.search()
  pending[0](response([{ id: 'old' }]))
  await first
  assert.equal(state.loading.value, true)
  assert.deepEqual(state.list.value, [])
  pending[1](response([{ id: 'new' }]))
  await second
  assert.deepEqual(state.list.value, [{ id: 'new' }])
  assert.equal(state.loading.value, false)
})

test('when the last row leaves a filtered page, the list loads the remaining last page', async () => {
  const pages = []
  const state = useAdminList(
    async (params) => {
      pages.push(params.page)
      return response(params.page === 1 ? [{ id: 1 }] : [], 10)
    },
    { status: 1 },
  )
  state.page.value = 2
  await state.load()
  assert.deepEqual(pages, [2, 1])
  assert.equal(state.page.value, 1)
  assert.equal(state.list.value[0].id, 1)
  assert.equal(state.loading.value, false)
})
