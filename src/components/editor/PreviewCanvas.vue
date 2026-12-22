<template>
  <div class="preview-pane">
    <div ref="viewport" class="preview-viewport">
      <div class="preview-paper">
        <div ref="controls" class="controls" @mousedown.prevent @keydown.esc="menu = false">
          <div class="bar">
            <strong>{{ current ? (history ? (current.original ? '原始简历' : '历史版本') : 'AI 修改预览') + ' · V' + current.no : '正式简历' }}</strong>
            <div class="history">
              <button :disabled="locked || !store.hydrated" :aria-expanded="menu" @click="toggleMenu">历史记录 ▾</button>
              <div v-if="menu" class="choices" aria-label="历史记录">
                <span v-if="!versions.length">{{ hint }}</span>
                <button v-for="row in versions" :key="row.id" :disabled="locked" @click="openHistory(row.id)">
                  <b>V{{ row.versionNo }}</b> <span>{{ row.summary }}</span>
                  <small v-if="statusLabels[row.status]" :class="{ adopted: row.status === 'ADOPTED' }">{{ statusLabels[row.status] }}</small>
                </button>
              </div>
            </div>
          </div>
          <div v-if="loading || error" role="status" class="status">{{ loading ? '正在读取历史版本…' : error }}</div>
          <div v-if="current" class="bar compare">
            <div class="switch" aria-label="显示模式">
              <button :aria-pressed="compare" @click="compare = true">对比</button>
              <button :aria-pressed="!compare" @click="compare = false">预览</button>
            </div>
            <template v-if="compare">
              <span aria-live="polite">{{ locations === null ? '正在对比…' : locations.length ? '与正式版相比 ' + locations.length + ' 处修改' : '可见文字无差异' }}</span>
              <div v-if="locations?.length" class="nav">
                <button aria-label="上一处修改" @click="move(-1)">↑</button>
                {{ index + 1 }}/{{ locations.length }}
                <button aria-label="下一处修改" @click="move(1)">↓</button>
              </div>
            </template>
            <div v-if="history" class="history-actions">
              <button :disabled="locked || loading" @click="closeHistory">
                {{ assistant && candidate ? '返回候选' : '返回正式版' }}
              </button>
              <button class="primary" :disabled="locked || loading" @click="$emit('apply', current)">
                {{ current.original ? '恢复原始简历' : '应用此版本' }}
              </button>
            </div>
          </div>
          <div v-if="current && !current.original" class="legend">
            应用前请核对修改范围、技术名称、职责和量化数据。
          </div>
          <div v-if="compare && locations?.length" class="legend">
            <span class="added">新增</span><span class="removed">删除</span>
            <span>{{ locations[index] }}</span>
          </div>
        </div>
        <ResumePreview :data="current?.data ?? store.previewData"
          :config="current ? current.config : store.currentTemplate?.configJson"
          :compare-with="compare ? current?.official : undefined" @compared="compared" />
      </div>
    </div>
    <div v-if="current && !history" class="bar actions" @mousedown.prevent>
      <button :disabled="locked || loading" @click="$emit('discard')">放弃修改</button>
      <button class="primary" :disabled="locked || loading" @click="$emit('apply', current)">
        应用修改
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useEditorStore } from '@/stores/editor'
import { getVersions, getVersion } from '@/api/ai'
import { getTemplateDetail } from '@/api/template'
import { contentProps } from '@/templates/content'
import ResumePreview from '@/components/resume/ResumePreview.vue'

const props = defineProps({
  candidate: Object, assistant: Boolean, locked: Boolean, generating: Boolean,
  session: [String, Number],
})
defineEmits(['discard', 'apply'])
const store = useEditorStore()
const controls = ref()
const viewport = ref()
const menu = ref(false)
const versions = shallowRef([])
const statusLabels = { ADOPTED: '已采纳', PENDING: '未采纳', LEGACY: '历史保留' }
const scope = computed(() => props.assistant ? props.session : null)
const hint = ref('')
const error = ref('')
const loading = ref(false)
// History lives only in this pane. The sender always uses the active candidate.
const history = shallowRef(null)
const current = computed(() => history.value ?? (props.assistant ? props.candidate : null))
const compare = ref(true)
const locations = shallowRef(null)
const index = ref(0)
let epoch = 0
let frame = 0
let positioned = false

function closeHistory() {
  epoch++
  menu.value = false
  loading.value = false
  error.value = ''
  history.value = null
}

function outside(event) {
  if (!controls.value?.contains(event.target)) menu.value = false
}
onMounted(() => document.addEventListener('pointerdown', outside))
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', outside)
  cancelAnimationFrame(frame)
  epoch++
})

function invalidateList() {
  epoch++
  menu.value = false
  loading.value = false
  error.value = ''
  versions.value = []
}
function conversationDeleted(id) {
  invalidateList()
  if (history.value?.conversationId === id) history.value = null
}
watch([() => store.resumeId, () => props.assistant], closeHistory)
watch(() => props.session, () => {
  invalidateList()
  if (history.value?.conversationId) history.value = null
})
watch(() => props.candidate, candidate => { if (candidate) closeHistory() })
watch(() => props.generating, busy => { if (busy) closeHistory() })
watch(current, () => {
  compare.value = true
  index.value = 0
  locations.value = null
  positioned = false
  if (viewport.value) viewport.value.scrollTop = 0
})
watch(compare, () => { positioned = false })

async function toggleMenu() {
  menu.value = !menu.value
  if (!menu.value) return
  const token = ++epoch
  loading.value = false
  versions.value = []
  hint.value = '正在读取…'
  try {
    const { data } = await getVersions(store.resumeId, scope.value)
    if (token !== epoch) return
    versions.value = data
    hint.value = '暂无修改记录'
  } catch {
    if (token === epoch) hint.value = '读取失败，请重试'
  }
}

function renderData(doc) {
  const data = contentProps(doc.content)
  data.basic.language = doc.language || 'zh-CN'
  return data
}

async function loadVersion(id, historical) {
  const conversationId = historical ? scope.value : props.session
  const { data } = await getVersion(store.resumeId, id, conversationId)
  const doc = data.document
  const template = String(doc.templateId) === String(store.meta.templateId)
    ? store.currentTemplate
    : doc.templateId ? (await getTemplateDetail(doc.templateId)).data : null
  return {
    conversationId: data.status === 'PENDING' ? conversationId : null,
    id, no: data.versionNo, original: data.original === true, data: renderData(doc), config: template?.configJson,
    official: renderData(data.official), currentHash: data.currentHash,
    baseHash: historical ? data.currentHash : data.baseHash,
  }
}

async function openHistory(id) {
  if (props.locked) return
  menu.value = false
  loading.value = true
  error.value = ''
  const token = ++epoch
  try {
    const result = await loadVersion(id, true)
    if (token === epoch) history.value = result
  } catch {
    if (token === epoch) error.value = '历史版本加载失败，请重试'
  } finally {
    if (token === epoch) loading.value = false
  }
}

function compared({ source, labels }) {
  if (!compare.value || !current.value || source !== current.value.official) return
  locations.value = labels
  if (index.value >= labels.length) index.value = 0
  if (!history.value) current.value.report?.(labels)
  if (labels.length) move(0)
}

function move(step) {
  const count = locations.value.length
  index.value = (index.value + step + count) % count
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    const box = viewport.value
    if (!box || !compare.value || !current.value) return
    const marks = [...box.querySelectorAll('.resume-pages [data-change]')]
    const active = marks.filter(mark => Number(mark.dataset.change) === index.value)
    for (const mark of marks) mark.classList.toggle('is-current', mark === active[0])
    if (!active.length || (!step && positioned)) return
    const delta = active[0].getBoundingClientRect().top - box.getBoundingClientRect().top
    box.scrollTop += delta - box.clientHeight * 0.32
    positioned = true
  })
}
defineExpose({ closeHistory, loadVersion, conversationDeleted })
</script>

<style scoped>
.preview-pane { display:flex; flex-direction:column; min-width:0; height:100%; min-height:0; }
.preview-viewport { flex:1; min-height:0; min-width:0; padding:0 8px 8px; overflow:auto; scrollbar-gutter:stable; overscroll-behavior:contain; overflow-anchor:none; }
.preview-paper { width:100%; max-width:210mm; margin-inline:auto; }
.controls, .actions { background:var(--el-bg-color); padding:10px 14px; font-size:13px; }
.controls { position:sticky; top:0; z-index:2; margin-top:8px; border-bottom:1px solid var(--el-border-color-lighter); }
.bar, .legend, .nav, .switch { display:flex; align-items:center; gap:8px; }
.bar { justify-content:space-between; flex-wrap:wrap; }
.bar strong { font-size:14px; }
.history-actions { display:flex; align-items:center; gap:8px; margin-left:auto; }
.compare, .legend, .status { margin-top:8px; color:var(--el-text-color-regular); }
.legend { font-size:12px; flex-wrap:wrap; }
.legend span { padding:2px 5px; border-radius:4px; }
.legend span:last-child { overflow-wrap:anywhere; }
.actions { justify-content:flex-end; border-top:1px solid var(--el-border-color-lighter); }
button { font:inherit; border:1px solid var(--el-border-color); border-radius:6px; padding:6px 11px; color:var(--el-text-color-primary); background:var(--el-bg-color); cursor:pointer; }
button:hover:not(:disabled), .switch [aria-pressed=true] { color:var(--el-color-primary); background:var(--el-color-primary-light-9); }
button:disabled { opacity:.5; cursor:default; }
.switch { gap:2px; padding:2px; background:var(--el-fill-color-light); border-radius:7px; }
.switch button { border:0; background:transparent; }
.nav { font-variant-numeric:tabular-nums; }
.nav button { padding:4px 8px; }
button.primary { color:white; background:var(--el-color-primary); border-color:var(--el-color-primary); }
button.primary:hover:not(:disabled) { background:var(--el-color-primary-dark-2); color:white; }
.choices { position:absolute; right:10px; top:44px; z-index:3; width:min(320px,95%); max-height: min(320px,45vh); overflow:auto; overscroll-behavior:contain; padding:5px; background:var(--el-bg-color); box-shadow:var(--el-box-shadow-light); border:1px solid var(--el-border-color); border-radius:8px; }
.choices span, .choices button { display:block; text-align:left; width:100%; padding:10px; border:none; overflow-wrap:anywhere; }
.added, :deep(.diff-add) { background:#dcf7e7; color:#096339; text-decoration:none; }
.removed, :deep(.diff-remove) { background:#ffe5e5; color:#9b3030; text-decoration:line-through; }
:deep(.is-current[data-change]) { outline:2px solid #4774c6; outline-offset:2px; border-radius:2px; }
.choices button { display:flex; align-items:center; gap:8px; }
.choices button span { flex:1; min-width:0; width:auto; padding:0; }
.choices small { flex:none; color:var(--el-text-color-secondary); }
.choices small.adopted { color:var(--el-color-success-dark-2); }
</style>
