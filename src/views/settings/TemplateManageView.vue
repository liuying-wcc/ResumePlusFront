<template>
  <section class="templates-panel" :aria-label="SETTINGS_TERMS.templates">
    <header class="templates-toolbar">
      <div class="toolbar-title-group">
        <h2>{{ SETTINGS_TERMS.templates }}</h2>
        <span class="toolbar-count">共 {{ filteredList.length }} 个</span>
      </div>

      <div class="toolbar-controls">
        <el-input
          v-model="filters.keyword"
          class="toolbar-search"
          clearable
          :prefix-icon="Search"
          placeholder="搜索模板名称或适用方向"
        />
        <el-select
          v-model="filters.category"
          class="toolbar-category"
          clearable
          placeholder="全部分类"
        >
          <el-option
            v-for="cat in categories"
            :key="cat"
            :label="cat"
            :value="cat"
          />
        </el-select>
        <el-button text @click="resetFilters">重置</el-button>
        <el-button type="primary" :icon="Plus" @click="openCreate">新增模板</el-button>
      </div>
    </header>

    <FeedbackBanner
      v-if="hiddenSavedBanner"
      tone="info"
      :title="hiddenSavedBanner"
      action-label="清除筛选查看"
      dismissible
      @action="revealHiddenSaved"
      @dismiss="hiddenSavedBanner = ''"
    />

    <ListSkeleton v-if="loading && !list.length" :rows="3" />

    <StatePanel
      v-else-if="loadError"
      variant="error"
      title="模板列表加载失败"
      :description="loadError"
      action-text="重新加载"
      @action="load"
    />

    <StatePanel
      v-else-if="!list.length"
      variant="empty"
      title="还没有简历模板"
      description="点击右上角「新增模板」创建属于你的第一套简历版式。"
      action-text="新增模板"
      @action="openCreate"
    />

    <StatePanel
      v-else-if="!filteredList.length"
      variant="unmatched"
      title="没有匹配的模板"
      description="调整关键词或分类筛选后重试。"
      action-text="清除筛选"
      @action="resetFilters"
    />

    <template v-else>
      <Transition name="panel-fade" mode="out-in">
        <div :key="`${filters.category}-${filters.keyword}-${page}`" class="template-grid">
          <article v-for="item in pagedList" :key="item.id" class="template-card">
            <button
              type="button"
              class="card-cover"
              :aria-label="`放大预览 ${item.name}`"
              @click="previewItem = item"
            >
              <el-image
                v-if="item.thumbnail && !failedImages.has(item.thumbnail)"
                :src="item.thumbnail"
                fit="cover"
                loading="lazy"
                :alt="`${item.name} 示意图`"
                @error="failedImages.add(item.thumbnail)"
              />
              <div v-else class="cover-live" aria-hidden="true">
                <ResumePreview :data="RESUME_DEMO" :config="item.configJson" />
              </div>
            </button>

            <div class="card-footer">
              <div class="card-info">
                <strong class="card-name" :title="item.name">{{ item.name }}</strong>
                <p class="card-meta">
                  {{ [item.category || '通用', item.configJson?.audience || '通用求职'].join('  ·  ') }}
                </p>
              </div>
              <div class="card-action-bar">
                <el-button type="primary" plain size="small" @click="openEdit(item)">编辑</el-button>
                <el-button
                  plain
                  size="small"
                  class="subtle-danger-btn"
                  @click="handleDelete(item)"
                >
                  删除
                </el-button>
              </div>
            </div>
          </article>
        </div>
      </Transition>

      <div v-if="totalPages > 1" class="template-pager" aria-label="模板分页">
        <el-button size="small" text :disabled="page <= 1" @click="page -= 1">
          <el-icon><ArrowLeft /></el-icon>
        </el-button>
        <span class="pager-indicator">{{ page }} / {{ totalPages }}</span>
        <el-button size="small" text :disabled="page >= totalPages" @click="page += 1">
          <el-icon><ArrowRight /></el-icon>
        </el-button>
      </div>
    </template>

    <!-- 放大预览弹窗 -->
    <el-dialog
      :model-value="Boolean(previewItem)"
      :title="previewItem?.name || '模板预览'"
      width="min(860px, 94vw)"
      align-center
      append-to-body
      destroy-on-close
      @close="previewItem = null"
    >
      <div v-if="previewItem" class="large-preview-wrap">
        <ResumePreview :data="RESUME_DEMO" :config="previewItem.configJson" />
      </div>
      <template #footer>
        <el-button @click="previewItem = null">关闭</el-button>
        <el-button type="primary" @click="editFromPreview">编辑此模板</el-button>
      </template>
    </el-dialog>

    <!-- 新增 / 编辑模板弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      :title="editingId ? '编辑模板' : '新增模板'"
      width="min(1140px, 96vw)"
      class="template-editor-dialog"
      align-center
      append-to-body
      destroy-on-close
    >
      <div class="template-workbench">
        <div class="template-settings">
          <el-form label-position="top">
            <el-form-item label="基于预设款式">
              <el-select v-model="presetKey" @change="applyPreset">
                <el-option
                  v-for="preset in TEMPLATE_PRESETS"
                  :key="preset.key"
                  :label="preset.name"
                  :value="preset.key"
                />
              </el-select>
            </el-form-item>
            <el-form-item label="模板名称" required>
              <el-input v-model="form.name" maxlength="50" />
            </el-form-item>
            <el-form-item label="分类">
              <el-input v-model="form.category" />
            </el-form-item>
            <el-form-item label="一句话特点">
              <el-input
                :model-value="parsed.description"
                @update:model-value="setConfig({ description: $event })"
              />
            </el-form-item>
            <el-form-item label="适用方向">
              <el-input
                :model-value="parsed.audience"
                @update:model-value="setConfig({ audience: $event })"
              />
            </el-form-item>
            <div class="form-row">
              <el-form-item label="布局">
                <el-select
                  :model-value="parsed.layoutType"
                  @update:model-value="setVisualConfig({ layoutType: $event })"
                >
                  <el-option
                    v-for="key in TEMPLATE_CAPABILITIES.layouts"
                    :key="key"
                    :value="key"
                    :label="layoutLabels[key] || key"
                  />
                </el-select>
              </el-form-item>
              <el-form-item label="主色">
                <el-color-picker
                  :model-value="parsed.colors?.primary"
                  @update:model-value="onPrimaryColorChange"
                />
              </el-form-item>
            </div>
            <div class="form-row">
              <el-form-item label="页眉样式">
                <el-select
                  :model-value="parsed.headerStyle"
                  @update:model-value="setVisualConfig({ headerStyle: $event })"
                >
                  <el-option
                    v-for="key in TEMPLATE_CAPABILITIES.headers"
                    :key="key"
                    :value="key"
                    :label="headerLabels[key] || key"
                  />
                </el-select>
              </el-form-item>
              <el-form-item label="标题样式">
                <el-select
                  :model-value="parsed.sectionStyle"
                  @update:model-value="setVisualConfig({ sectionStyle: $event })"
                >
                  <el-option
                    v-for="key in TEMPLATE_CAPABILITIES.sections"
                    :key="key"
                    :value="key"
                    :label="sectionLabels[key] || key"
                  />
                </el-select>
              </el-form-item>
            </div>
            <el-collapse>
              <el-collapse-item title="高级配置（JSON）" name="json">
                <el-input
                  v-model="configJsonText"
                  type="textarea"
                  :rows="10"
                  resize="none"
                  @input="markVisualCustomized"
                />
                <p v-if="jsonError" class="json-error" role="alert">{{ jsonError }}</p>
              </el-collapse-item>
            </el-collapse>
          </el-form>
        </div>

        <div class="template-preview">
          <p class="preview-caption">实时示例预览（滚轮上下浏览）</p>
          <ResumePreview :data="RESUME_DEMO" :config="previewConfig" />
        </div>
      </div>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="saving"
          :disabled="!canSaveTemplate"
          @click="handleSave"
        >
          保存模板
        </el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight, Plus, Search } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { SETTINGS_TERMS } from '@/constants/terms'
import { TEMPLATE_CAPABILITIES, TEMPLATE_PRESETS, mergeConfig, normalizeTemplateConfig } from '@/templates/config'
import { RESUME_DEMO } from '@/templates/demo'
import { useFormEditMachine } from '@/composables/useFormEditMachine'
import ResumePreview from '@/components/resume/ResumePreview.vue'
import FeedbackBanner from '@/components/common/FeedbackBanner.vue'
import StatePanel from '@/components/common/StatePanel.vue'
import ListSkeleton from '@/components/common/ListSkeleton.vue'
import {
  getSettingsTemplates,
  getSettingsTemplate,
  createSettingsTemplate,
  updateSettingsTemplate,
  deleteSettingsTemplate,
} from '@/api/template'

const PAGE_SIZE = 4

const list = ref([])
const loading = ref(false)
const loadError = ref('')
const dialogVisible = ref(false)
const saving = ref(false)
const editingId = ref(null)
const previewItem = ref(null)
const failedImages = reactive(new Set())
const page = ref(1)
const hiddenSavedBanner = ref('')
const hiddenSavedId = ref(null)

const filters = reactive({
  keyword: '',
  category: '',
})

const categories = computed(() => [...new Set(list.value.map((item) => item.category).filter(Boolean))])

const filteredList = computed(() =>
  list.value.filter((item) => {
    const keyword = filters.keyword.trim().toLowerCase()
    return (
      (!keyword ||
        [item.name, item.configJson?.audience].some((value) =>
          String(value || '')
            .toLowerCase()
            .includes(keyword),
        )) &&
      (!filters.category || item.category === filters.category)
    )
  }),
)

const totalPages = computed(() => Math.max(1, Math.ceil(filteredList.value.length / PAGE_SIZE)))
const pagedList = computed(() => {
  const start = (page.value - 1) * PAGE_SIZE
  return filteredList.value.slice(start, start + PAGE_SIZE)
})

watch(
  () => [filters.keyword, filters.category],
  () => {
    page.value = 1
  },
)
watch(totalPages, (max) => {
  if (page.value > max) page.value = max
})

function resetFilters() {
  filters.keyword = ''
  filters.category = ''
  page.value = 1
  hiddenSavedBanner.value = ''
  hiddenSavedId.value = null
}

function locateTemplatePage(targetId) {
  if (!targetId) return false
  const idx = filteredList.value.findIndex((item) => Number(item.id) === Number(targetId))
  if (idx < 0) return false
  page.value = Math.floor(idx / PAGE_SIZE) + 1
  return true
}

function revealHiddenSaved() {
  const targetId = hiddenSavedId.value
  resetFilters()
  locateTemplatePage(targetId)
}

const configJsonText = ref('{}')
const presetKey = ref('classic-pro')
const form = reactive({ name: '', category: '', thumbnail: '' })

const layoutLabels = {
  single: '标准单栏',
  sidebar: '精致双栏',
  editorial: '侧边标题',
  timeline: '时间轴',
}

const headerLabels = {
  split: '左右分栏',
  soft: '柔色底纹',
  banner: '深色横幅',
  centered: '居中古典',
  compact: '紧凑侧栏',
  wave: '波纹装饰',
  gradient: '渐变顶栏',
  topline: '顶部彩线',
}

const sectionLabels = {
  rule: '底线分隔',
  accent: '左侧强调线',
  soft: '浅色胶囊',
  band: '浅底通栏',
  plain: '极简无修饰',
  card: '卡片包裹',
}

const jsonError = computed(() => {
  try {
    const value = JSON.parse(configJsonText.value)
    return value && typeof value === 'object' && !Array.isArray(value) ? '' : '配置必须为 JSON 对象'
  } catch {
    return 'JSON 格式不正确，请检查高级配置'
  }
})
const parsed = computed(() => (jsonError.value ? {} : JSON.parse(configJsonText.value)))
const previewConfig = computed(() => normalizeTemplateConfig(parsed.value))

const templateMachine = useFormEditMachine({
  getSnapshot: () => ({
    name: form.name.trim(),
    category: form.category.trim(),
    thumbnail: form.thumbnail,
    configJson: jsonError.value ? configJsonText.value : parsed.value,
  }),
  requireEditToggle: false,
  allowSaveCleanOnCreate: true,
})

const canSaveTemplate = computed(
  () =>
    !saving.value &&
    Boolean(form.name.trim()) &&
    !jsonError.value &&
    !previewConfig.value.warnings.length &&
    templateMachine.canSave.value,
)

onMounted(load)

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    list.value = (await getSettingsTemplates()) || []
  } catch (error) {
    loadError.value = error.message || '加载模板列表失败，请重试。'
  } finally {
    loading.value = false
  }
}

function setConfig(patch) {
  configJsonText.value = JSON.stringify(mergeConfig(parsed.value, patch), null, 2)
}

function markVisualCustomized() {
  // 偏离静态预设样式后清空 .webp 封面，让卡片直接实时渲染修改后的 A4 效果
  form.thumbnail = ''
}

function setVisualConfig(patch) {
  setConfig(patch)
  markVisualCustomized()
}

function onPrimaryColorChange(color) {
  if (!color) return
  setVisualConfig({ colors: { primary: color, sectionTitle: color } })
}

function applyPreset(key) {
  const preset = TEMPLATE_PRESETS.find((p) => p.key === key) || TEMPLATE_PRESETS[0]
  presetKey.value = preset.key
  configJsonText.value = JSON.stringify(preset.configJson, null, 2)
  form.thumbnail = preset.thumbnail
  if (!editingId.value) {
    Object.assign(form, { name: preset.name, category: preset.category })
  }
}

function openCreate() {
  editingId.value = null
  applyPreset('classic-pro')
  templateMachine.syncBaseline({ hasContent: false })
  dialogVisible.value = true
}

async function openEdit(row) {
  try {
    const data = await getSettingsTemplate(row.id)
    editingId.value = row.id
    Object.assign(form, {
      name: row.name,
      category: row.category || '',
      thumbnail: row.thumbnail || '',
    })
    configJsonText.value = JSON.stringify(data?.configJson || {}, null, 2)
    presetKey.value = data?.configJson?.templateKey || 'classic-pro'
    templateMachine.syncBaseline({ hasContent: true })
    dialogVisible.value = true
  } catch (error) {
    if (!error?.handled) ElMessage.error(error.message || '模板加载失败')
  }
}

function editFromPreview() {
  const target = previewItem.value
  previewItem.value = null
  if (target) void openEdit(target)
}

async function handleSave() {
  if (!canSaveTemplate.value) return
  saving.value = true
  try {
    const body = { ...form, name: form.name.trim(), configJson: parsed.value }
    let targetId = editingId.value
    if (editingId.value) {
      await updateSettingsTemplate(editingId.value, body)
    } else {
      targetId = await createSettingsTemplate(body)
    }
    ElMessage.success('模板已保存')
    dialogVisible.value = false
    hiddenSavedBanner.value = ''
    hiddenSavedId.value = null
    await load()
    const visible = locateTemplatePage(targetId)
    if (!visible && targetId) {
      hiddenSavedId.value = targetId
      hiddenSavedBanner.value = `模板「${body.name}」已保存，但被当前搜索或分类筛选隐藏。`
    }
  } catch (error) {
    if (!error?.handled) ElMessage.error(error.message || '保存失败')
  } finally {
    saving.value = false
  }
}

async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定删除模板「${row.name}」吗？`, '删除确认', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
  } catch {
    return
  }
  try {
    await deleteSettingsTemplate(row.id)
    ElMessage.success('已删除模板')
    await load()
  } catch (error) {
    if (!error?.handled) ElMessage.error(error.message || '删除失败')
  }
}
</script>

<style scoped>
.templates-panel {
  flex: 1;
  background: var(--card-bg);
  border: 1px solid var(--card-border);
  border-radius: var(--card-radius);
  padding: var(--space-xl);
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.templates-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-md);
  padding-bottom: var(--space-md);
  border-bottom: 1px solid var(--color-border);
}

.toolbar-title-group {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-md);
}

.toolbar-title-group h2 {
  margin: 0;
  font-size: var(--font-size-section);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
}

.toolbar-count {
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
}

.toolbar-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-sm);
}

.toolbar-search {
  width: 240px;
}

.toolbar-category {
  width: 140px;
}

.template-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-md);
}

.template-card {
  border: 1px solid var(--card-border);
  border-radius: var(--card-radius);
  background: var(--card-bg);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition:
    border-color var(--duration-fast),
    box-shadow var(--duration-fast);
}

.template-card:hover {
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-card);
}

.card-cover {
  border: 0;
  padding: var(--space-sm);
  background: var(--color-surface-muted);
  aspect-ratio: 210 / 268;
  overflow: hidden;
  position: relative;
  display: block;
  width: 100%;
  cursor: pointer;
}

.card-cover :deep(.el-image) {
  width: 100%;
  height: 100%;
  border-radius: var(--radius-xs);
  overflow: hidden;
  box-shadow: var(--shadow-card);
}

.cover-live {
  position: absolute;
  inset: var(--space-sm);
  overflow: hidden;
  border-radius: var(--radius-xs);
  background: var(--color-surface);
  pointer-events: none;
}

.card-footer {
  padding: var(--space-md);
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.card-info {
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
  min-width: 0;
}

.card-name {
  display: block;
  font-size: var(--font-size-body);
  font-weight: 600;
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-action-bar {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-sm);
  padding-top: var(--space-sm);
  border-top: 1px solid var(--color-border);
}

.card-action-bar .el-button {
  margin-left: 0;
  width: 100%;
}

.card-meta {
  margin: 0;
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.template-pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-md);
  margin-top: auto;
  padding-top: var(--space-sm);
}

.pager-indicator {
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
  font-variant-numeric: tabular-nums;
}

.large-preview-wrap {
  height: 72vh;
  padding: var(--space-md);
  background: var(--color-surface-muted);
  border-radius: var(--radius-sm);
  overflow-x: hidden;
  overflow-y: auto;
  scrollbar-width: none;
}
.large-preview-wrap::-webkit-scrollbar {
  display: none;
}

.template-workbench {
  display: grid;
  grid-template-columns: 330px minmax(0, 1fr);
  gap: var(--space-xl);
  align-items: start;
}

.template-settings {
  max-height: 70vh;
  overflow-y: auto;
  padding-right: var(--space-sm);
}

.form-row {
  display: flex;
  gap: var(--space-md);
}

.form-row > * {
  flex: 1;
  min-width: 0;
}

.template-preview {
  background: var(--color-surface-muted);
  padding: var(--space-md);
  border-radius: var(--radius-sm);
  max-height: 70vh;
  overflow-x: hidden;
  overflow-y: auto;
  scrollbar-width: none;
}
.template-preview::-webkit-scrollbar {
  display: none;
}

.preview-caption {
  margin: 0 0 var(--space-sm);
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
}

.json-error {
  margin: var(--space-xs) 0 0;
  font-size: var(--font-size-caption);
  color: var(--color-danger);
}

@media (max-width: 1200px) {
  .template-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 960px) {
  .template-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .template-grid,
  .template-workbench {
    grid-template-columns: 1fr;
  }
}
</style>
