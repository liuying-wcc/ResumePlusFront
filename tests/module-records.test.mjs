import test from 'node:test'
import { Buffer } from 'node:buffer'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createPinia, setActivePinia } from 'pinia'
import { readContent, contentProps, moduleTab, reviewGroups } from '../src/templates/content.js'

const initial = () => [
  { id: 1, moduleType: 1, moduleData: { name: '测试' }, sortOrder: 0 },
  { id: 2, moduleType: 2, moduleData: { items: [] }, sortOrder: 10 },
  {
    id: 3,
    moduleType: 6,
    moduleData: { title: '同名', content: '<p>第一模块</p>' },
    sortOrder: 20,
  },
  { id: 4, moduleType: 4, moduleData: { items: [] }, sortOrder: 30 },
  {
    id: 5,
    moduleType: 6,
    moduleData: { title: '同名', content: '<p>第二模块</p>' },
    sortOrder: 40,
  },
]
let counter = 0
async function harness(overrides = {}) {
  const calls = []
  const api = {
    getResumeDetail: async () => ({
      code: 200,
      data: { id: 99, title: '测试简历', content: initial() },
    }),
    updateContent: async (...args) => {
      calls.push(args)
      return { code: 200 }
    },
    updateResume: async () => ({ code: 200 }),
    createContent: async (_id, title) => ({
      code: 200,
      data: { id: 6, moduleType: 6, moduleData: { title, content: '' }, sortOrder: 50 },
    }),
    deleteContent: async () => ({ code: 200 }),
    reorderContent: async () => ({ code: 200 }),
    ...overrides,
  }
  const key = `__moduleApi${++counter}`
  globalThis[key] = api
  let source = await readFile(new URL('../src/stores/editor.js', import.meta.url), 'utf8')
  source = source
    .replace(/from 'pinia'/g, `from '${import.meta.resolve('pinia')}'`)
    .replace(/from 'vue'/g, `from '${import.meta.resolve('vue')}'`)
  source = source.replace(
    /import\s*\{\s*([^}]+?)\s*\}\s*from '@\/api\/resume'/,
    `const {$1}=globalThis.${key}`,
  )
  source = source.replace(
    /import \{ API_BASE_URL \} from '@\/api\/config'/,
    "const API_BASE_URL='/api'",
  )
  source = source.replace(
    /import \{ getTemplates, getTemplateDetail \} from '@\/api\/template'/,
    'const getTemplates=async()=>({code:200,data:[]}),getTemplateDetail=async()=>({code:200,data:null})',
  )
  for (const name of ['config', 'content'])
    source = source.replace(
      `from '@/templates/${name}'`,
      `from '${new URL(`../src/templates/${name}.js`, import.meta.url).href}'`,
    )
  setActivePinia(createPinia())
  const { useEditorStore } = await import(
    `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`
  )
  const store = useEditorStore()
  await store.loadResume(99)
  return { store, calls }
}
test('same-type records keep independent identity, content and mixed preview order', () => {
  const rows = initial()
  rows[4].sortOrder = 5
  const props = contentProps(rows)
  assert.deepEqual(
    props.content.map((x) => x.id),
    [1, 5, 2, 3, 4],
  )
  assert.equal(props.custom.length, 2)
  assert.notEqual(moduleTab(rows[2]), moduleTab(rows[4]))
})
test('historical snapshots expand custom items at their original display position without mutation', () => {
  const old = {
    1: { presentation: { sectionOrder: [4, 6, 2] } },
    2: { items: [] },
    4: { items: [] },
    6: {
      items: [
        { title: 'A', content: 'a' },
        { title: 'B', content: 'b' },
      ],
    },
  }
  const before = JSON.stringify(old),
    rows = readContent(old)
  assert.deepEqual(
    rows.map((x) => x.moduleType),
    [1, 4, 6, 6, 2],
  )
  assert.equal(JSON.stringify(old), before)
  assert.equal(readContent({ schemaVersion: 2, content: rows }).length, 5)
})
test('editing one custom module saves only its ID and does not dirty another custom module', async () => {
  const { store, calls } = await harness()
  store.content.find((x) => x.id === 3).moduleData.content = '<p>修改第一项</p>'
  assert.equal(store.dirty, true)
  assert.equal(await store.saveDirtyModules(), true)
  assert.deepEqual(
    calls.map((x) => x[1]),
    [3],
  )
  assert.equal(store.content.find((x) => x.id === 5).moduleData.content, '<p>第二模块</p>')
  assert.equal(store.dirty, false)
})
test('rapid reorder requests are serialized and the last order is preserved in preview', async () => {
  const sent = []
  let release
  const first = new Promise((resolve) => {
    release = resolve
  })
  const { store } = await harness({
    reorderContent: async (_id, ids) => {
      sent.push([...ids])
      if (sent.length === 1) await first
      return { code: 200 }
    },
  })
  const a = store.reorderModules([5, 2, 3, 4])
  const b = store.reorderModules([3, 5, 4, 2])
  await new Promise((resolve) => setTimeout(resolve, 0))
  assert.equal(sent.length, 1)
  release()
  await Promise.all([a, b])
  assert.deepEqual(sent, [
    [5, 2, 3, 4],
    [3, 5, 4, 2],
  ])
  assert.deepEqual(
    store.previewData.content.filter((x) => x.moduleType !== 1).map((x) => x.id),
    [3, 5, 4, 2],
  )
  assert.equal(store.dirty, false)
})
test('failed order remains dirty and can be retried through the normal save action', async () => {
  let fail = true
  const { store } = await harness({
    reorderContent: async () => {
      if (fail) throw new Error('断网')
      return { code: 200 }
    },
  })
  assert.equal(await store.reorderModules([5, 4, 3, 2]), false)
  assert.equal(store.dirty, true)
  assert.match(store.saveError, /断网/)
  fail = false
  assert.equal(await store.flushPendingSaves(), true)
  assert.equal(store.dirty, false)
})
test('deletion waits for an in-flight save, then removes only the target module', async () => {
  let release
  const events = []
  const { store } = await harness({
    updateContent: async (_r, id) => {
      events.push(`save:${id}`)
      await new Promise((resolve) => {
        release = resolve
      })
      return { code: 200 }
    },
    deleteContent: async (_r, id) => {
      events.push(`delete:${id}`)
      return { code: 200 }
    },
  })
  store.content.find((x) => x.id === 3).moduleData.content = 'pending'
  const save = store.saveDirtyModules()
  await new Promise((resolve) => setTimeout(resolve, 0))
  const remove = store.removeModule(3)
  assert.deepEqual(events, ['save:3'])
  release()
  await Promise.all([save, remove])
  assert.deepEqual(events, ['save:3', 'delete:3'])
  assert.equal(
    store.content.some((x) => x.id === 3),
    false,
  )
  assert.equal(
    store.content.some((x) => x.id === 5),
    true,
  )
  assert.equal(store.dirty, false)
})
test('creation selects an independent record and resetting typography retains module order', async () => {
  const { store } = await harness()
  await store.addModule('新模块')
  assert.equal(store.activeModule, 'custom:6')
  assert.equal(store.content.find((x) => x.id === 6).moduleData.items, undefined)
  await store.reorderModules([6, 5, 4, 3, 2])
  store.setPresentation({ fontSize: '16pt' })
  store.resetTypography()
  assert.deepEqual(
    store.orderedContent.map((x) => x.id),
    [6, 5, 4, 3, 2],
  )
})

test('large historical custom groups remain contiguous ahead of the following builtin', () => {
  const old = {
    1: { presentation: { sectionOrder: [6, 2] } },
    2: { items: [] },
    6: { items: Array.from({ length: 150 }, (_, i) => ({ title: `模块${i}`, content: '内容' })) },
  }
  const props = contentProps(readContent(old))
  assert.equal(props.content.at(-1).moduleType, 2)
  assert.equal(props.custom.length, 150)
})

test('native modules can be removed and re-added with a new identity', async () => {
  const { store } = await harness({
    createContent: async (_id, _title, moduleType) => ({
      code: 200,
      data: { id: 8, moduleType, moduleData: { items: [] }, sortOrder: 50 },
    }),
  })
  store.activeModule = 'project'
  await store.removeModule(4)
  assert.equal(store.modules[4], undefined)
  assert.notEqual(store.activeModule, 'project')
  await store.addModule('', 4)
  assert.equal(store.activeModule, 'project')
  assert.equal(store.orderedContent.at(-1).id, 8)
  assert.deepEqual(store.previewData.project, [])
})

test('removed honors are not restored from the legacy education field', () => {
  const content = [
    { moduleType: 1, moduleData: { contentSchemaVersion: 2, headerHidden: true } },
    { moduleType: 3, moduleData: { honors: '旧荣誉' } },
  ]
  assert.equal(contentProps(content).honors, '')
  assert.equal(contentProps(content).basic.headerHidden, true)
})

test('引用按独立模块 ID 配对，同名标题、空模块和新增建议不改写正式内容', () => {
  const content = initial()
  const before = structuredClone(content)
  const changes = [
    {
      id: '41',
      operation: 'UPDATE',
      contentId: '5',
      moduleType: 6,
      moduleData: { title: '另一份' },
    },
    { id: '42', operation: 'ADD', moduleType: 8, position: 0, moduleData: { content: '新奖项' } },
    { id: '43', operation: 'DELETE', contentId: '2', moduleType: 2 },
    { id: '44', operation: 'REORDER', order: ['5', '3'] },
    { id: '45', operation: 'UPDATE', contentId: '99', moduleType: 4 },
  ]
  const rows = reviewGroups(content, changes)
  assert.equal(rows[0].original.moduleType, 1)
  assert.equal(rows[1].card.id, '42')
  assert.equal(rows.find((r) => r.original?.id === 3).card, undefined)
  assert.equal(rows.find((r) => r.original?.id === 5).card.id, '41')
  assert.equal(rows.find((r) => r.original?.id === 2).card.operation, 'DELETE')
  assert.equal(rows.at(-2).title, '模块顺序')
  assert.equal(rows.at(-1).original, undefined)
  assert.equal(rows.at(-1).stale, true)
  assert.equal(rows.at(-2).stale, false)
  assert.equal(reviewGroups([], [changes[3]])[0].stale, true)
  assert.deepEqual(content, before)
  assert.deepEqual(reviewGroups([], []), [])
})
