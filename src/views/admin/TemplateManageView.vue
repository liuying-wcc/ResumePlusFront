<template>
  <AppBox class="admin-content">
    <AppBox as="main" class="page-body">
      <AppBox class="page-header">
        <AppBox>
          <AppHeading as="h1">模板管理</AppHeading>
          <el-text class="component-text" tag="p">组合布局、字体与配色，为不同求职方向提供合适的表达。</el-text>
        </AppBox>
        <el-button type="primary" :icon="Plus" @click="openCreate">新增模板</el-button>
      </AppBox>
      <AdminFilterBar
        v-model="filters"
        :fields="filterFields"
        search-label="模板名称"
        placeholder="搜索模板名称或适用方向"
        @reset="resetFilters"
      />
      <el-text tag="p" class="component-text admin-result-count" role="status">共 {{ filteredList.length }} 个模板</el-text>
      <el-table v-loading="loading" :data="filteredList" empty-text="暂无模板">
        <el-table-column prop="name" label="模板名称" min-width="140" />
        <el-table-column prop="category" label="分类" width="100" />
        <el-table-column label="适用方向" min-width="200"
          ><template #default="{ row }">{{
            row.configJson?.audience || '通用求职'
          }}</template></el-table-column
        >
        <el-table-column label="权限" width="90"
          ><template #default="{ row }"
            ><el-tag :type="row.isPremium ? 'warning' : 'info'">{{
              row.isPremium ? 'VIP' : '免费'
            }}</el-tag></template
          ></el-table-column
        >
        <el-table-column label="操作" width="150"
          ><template #default="{ row }"
            ><el-button link type="primary" @click="openEdit(row)">编辑</el-button
            ><el-button link type="danger" @click="handleDelete(row)">删除</el-button></template
          ></el-table-column
        >
      </el-table>
    </AppBox>
    <el-dialog
      v-model="dialogVisible"
      :title="editingId ? '编辑模板' : '新增模板'"
      width="min(1180px,96vw)"
      class="template-editor-dialog"
      align-center
      append-to-body
      destroy-on-close
    >
      <AppBox class="template-workbench">
        <AppBox class="template-settings">
          <el-form label-position="top">
            <el-form-item label="基于预设款式"
              ><el-select v-model="presetKey" @change="applyPreset"
                ><el-option
                  v-for="preset in TEMPLATE_PRESETS"
                  :key="preset.key"
                  :label="preset.name"
                  :value="preset.key" /></el-select
            ></el-form-item>
            <el-form-item label="模板名称" required
              ><el-input v-model="form.name" maxlength="50"
            /></el-form-item>
            <AppBox class="form-row">
              <el-form-item label="分类"><el-input v-model="form.category" /></el-form-item
              ><el-form-item label="付费模板"><el-switch v-model="form.isPremium" /></el-form-item>
            </AppBox>
            <el-form-item label="一句话特点"
              ><el-input
                :model-value="parsed.description"
                @update:model-value="setConfig({ description: $event })"
            /></el-form-item>
            <el-form-item label="适用方向"
              ><el-input
                :model-value="parsed.audience"
                @update:model-value="setConfig({ audience: $event })"
            /></el-form-item>
            <AppBox class="form-row">
              <el-form-item label="布局"
                ><el-select
                  :model-value="parsed.layoutType"
                  @update:model-value="setConfig({ layoutType: $event })"
                  ><el-option
                    v-for="key in TEMPLATE_CAPABILITIES.layouts"
                    :key="key"
                    :value="key"
                    :label="layoutLabels[key] || key" /></el-select
              ></el-form-item>
            </AppBox>
            <AppBox class="form-row">
              <el-form-item label="主色"
                ><el-color-picker
                  :model-value="parsed.colors?.primary"
                  @update:model-value="
                    setConfig({ colors: { primary: $event, sectionTitle: $event } })
                  "
              /></el-form-item>
              <el-form-item label="页眉底色"
                ><el-color-picker
                  :model-value="parsed.colors?.headerBg"
                  @update:model-value="setConfig({ colors: { headerBg: $event } })"
              /></el-form-item>
              <el-form-item label="页眉文字"
                ><el-color-picker
                  :model-value="parsed.colors?.headerText"
                  @update:model-value="setConfig({ colors: { headerText: $event } })"
              /></el-form-item>
            </AppBox>
            <el-alert title="正文排版全模板统一；字号、行距、页边距在简历编辑器中调整。" type="info" :closable="false" />
            <el-form-item label="渲染版本"><el-select :model-value="parsed.options?.renderVersion || 1" @update:model-value="setConfig({ options: { renderVersion: $event, headerVariant: 'wave-portrait', sectionVariant: 'center-rule', entryVariant: 'date-right' } })"><el-option label="经典排版" :value="1"/><el-option label="可组合排版" :value="2"/></el-select></el-form-item>
            <template v-if="parsed.options?.renderVersion === 2">
              <el-form-item v-for="(choices, field) in { headerVariant: RENDER_CONTRACT.headers, sectionVariant: RENDER_CONTRACT.sections }" :key="field" :label="{ headerVariant: '页头结构', sectionVariant: '模块分区' }[field]"><el-select :model-value="parsed.options[field]" @update:model-value="setConfig({ options: { [field]: $event } })"><el-option v-for="choice in choices" :key="choice" :value="choice" :label="RENDER_LABELS[choice] || choice"/></el-select></el-form-item>
              <el-form-item v-for="(rule, key) in RENDER_CONTRACT.tokens" :key="key" :label="{ nameSize: '姓名字号', headerSpace: '页头内边距', photoSize: '照片尺寸', curveDepth: '弧线深度' }[key] + ' px'"><el-input-number :model-value="parsed.options.tokens?.[key] ?? rule.default" :min="rule.min" :max="rule.max" @update:model-value="setConfig({ options: { tokens: { [key]: $event } } })"/></el-form-item>
            </template>
            <el-form-item label="缩略图 URL"
              ><el-input v-model="form.thumbnail" placeholder="更改配置后请更新对应的缩略图"
            /></el-form-item>
            <el-collapse
              ><el-collapse-item title="高级配置 JSON" name="json"
                ><el-input
                  v-model="configJsonText"
                  type="textarea"
                  :rows="15"
                  aria-label="模板配置 JSON" /></el-collapse-item
            ></el-collapse>
            <el-alert v-if="jsonError" :title="jsonError" type="error" :closable="false" />
            <el-alert
              v-for="warning in previewConfig.warnings"
              :key="warning"
              :title="warning"
              type="warning"
              :closable="false"
            />
          </el-form>
        </AppBox>
        <AppBox class="template-preview">
          <el-text class="component-text" tag="p">实时样式预览 · 虚构示例内容</el-text>
          <ResumePreview :data="RESUME_DEMO" :config="parsed" />
        </AppBox>
      </AppBox>
      <template #footer
        ><el-button @click="dialogVisible = false">取消</el-button
        ><el-button
          type="primary"
          :loading="saving"
          :disabled="!!jsonError || !!previewConfig.warnings.length"
          @click="handleSave"
          >保存模板</el-button
        ></template
      >
    </el-dialog>
  </AppBox>
</template>
<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import AdminFilterBar from '@/components/admin/AdminFilterBar.vue'
import { Plus } from '@element-plus/icons-vue'
import ResumePreview from '@/components/resume/ResumePreview.vue'
import {
  TEMPLATE_PRESETS,
  TEMPLATE_CAPABILITIES,
  mergeConfig,
  normalizeTemplateConfig,
} from '@/templates/config'
import { RENDER_CONTRACT, RENDER_LABELS } from '@/templates/rendering'
import { RESUME_DEMO } from '@/templates/demo'
import {
  getAdminTemplates,
  getAdminTemplate,
  createAdminTemplate,
  updateAdminTemplate,
  deleteAdminTemplate,
} from '@/api/admin'
const list = ref([]),
  loading = ref(false),
  dialogVisible = ref(false),
  saving = ref(false),
  editingId = ref(null)
const filters = ref({ keyword: '', category: '', isPremium: '' })
const filterFields = computed(() => [
  {
    key: 'category',
    label: '模板分类',
    options: [...new Set(list.value.map((item) => item.category).filter(Boolean))].map((value) => ({
      value,
      label: value,
    })),
  },
  {
    key: 'isPremium',
    label: '使用权限',
    options: [
      { value: false, label: '免费' },
      { value: true, label: 'VIP' },
    ],
  },
])
const filteredList = computed(() =>
  list.value.filter((item) => {
    const keyword = filters.value.keyword.trim().toLowerCase()
    return (
      (!keyword ||
        [item.name, item.configJson?.audience].some((value) =>
          String(value || '')
            .toLowerCase()
            .includes(keyword),
        )) &&
      (!filters.value.category || item.category === filters.value.category) &&
      (filters.value.isPremium === '' || !!item.isPremium === filters.value.isPremium)
    )
  }),
)
function resetFilters() {
  filters.value = { keyword: '', category: '', isPremium: '' }
}
const configJsonText = ref('{}'),
  presetKey = ref('classic-pro')
const form = reactive({ name: '', category: '', thumbnail: '', isPremium: false })
const layoutLabels = {
  single: '标准单栏',
  sidebar: '精致双栏',
  editorial: '侧边标题',
  timeline: '时间轴',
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
onMounted(load)
async function load() {
  loading.value = true
  try {
    const res = await getAdminTemplates()
    if (res.code !== 200) throw new Error(res.message)
    list.value = res.data
  } catch (error) {
    ElMessage.error(error.message || '加载失败')
  } finally {
    loading.value = false
  }
}
function setConfig(patch) {
  configJsonText.value = JSON.stringify(mergeConfig(parsed.value, patch), null, 2)
}
function setMargins(value) {
  const size = `${value}mm`
  setConfig({
    layout: { marginTop: size, marginBottom: size, marginLeft: size, marginRight: size },
  })
}
function applyPreset(key) {
  const preset = TEMPLATE_PRESETS.find((p) => p.key === key) || TEMPLATE_PRESETS[0]
  presetKey.value = preset.key
  configJsonText.value = JSON.stringify(preset.configJson, null, 2)
  form.thumbnail = preset.thumbnail
  if (!editingId.value)
    Object.assign(form, {
      name: preset.name,
      category: preset.category,
      isPremium: preset.isPremium,
    })
}
function openCreate() {
  editingId.value = null
  applyPreset('classic-pro')
  dialogVisible.value = true
}
async function openEdit(row) {
  try {
    const res = await getAdminTemplate(row.id)
    if (res.code !== 200) throw new Error(res.message)
    editingId.value = row.id
    Object.assign(form, {
      name: row.name,
      category: row.category || '',
      thumbnail: row.thumbnail || '',
      isPremium: !!row.isPremium,
    })
    configJsonText.value = JSON.stringify(res.data.configJson || {}, null, 2)
    presetKey.value = res.data.configJson?.templateKey || 'classic-pro'
    dialogVisible.value = true
  } catch (error) {
    ElMessage.error(error.message || '模板加载失败')
  }
}
async function handleSave() {
  if (!form.name.trim()) return ElMessage.warning('请输入模板名称')
  if (jsonError.value || previewConfig.value.warnings.length) return
  saving.value = true
  try {
    const body = { ...form, name: form.name.trim(), configJson: parsed.value }
    const res = editingId.value
      ? await updateAdminTemplate(editingId.value, body)
      : await createAdminTemplate(body)
    if (res.code !== 200) throw new Error(res.message || '保存失败')
    ElMessage.success('模板已保存')
    dialogVisible.value = false
    await load()
  } catch (error) {
    ElMessage.error(error.response?.data?.message || error.message || '保存失败')
  } finally {
    saving.value = false
  }
}
async function handleDelete(row) {
  try {
    await ElMessageBox.confirm(`确定删除模板「${row.name}」吗？`, '删除确认', { type: 'warning' })
  } catch {
    return
  }
  try {
    const res = await deleteAdminTemplate(row.id)
    if (res.code !== 200) throw new Error(res.message)
    ElMessage.success('已删除')
    await load()
  } catch (error) {
    ElMessage.error(error.message || '删除失败')
  }
}
</script>
<style scoped>
:global(.template-editor-dialog) {
  display: flex;
  flex-direction: column;
  max-height: calc(100dvh - 32px);
}
:global(.template-editor-dialog .el-dialog__body) {
  min-height: 0;
  overflow: auto;
}
.page-header h1 {
  font-size: 25px;
  margin: 0 0 8px;
}
.page-header p {
  color: var(--color-text-secondary, #526170);
  margin: 0;
  font-size: 14px;
}
.template-workbench {
  display: grid;
  grid-template-columns: 330px minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}
.template-settings {
  max-height: 72vh;
  overflow: auto;
  padding-right: 8px;
}
.form-row {
  display: flex;
  gap: 12px;
}
.form-row > * {
  flex: 1;
  min-width: 0;
}
.template-preview {
  background: #e9eef3;
  padding: 16px;
  max-height: 72vh;
  overflow: auto;
}
.template-preview > p {
  color: #526170;
  font-size: 12px;
  margin: 0 0 12px;
}
@media (max-width: 800px) {
  .template-workbench {
    grid-template-columns: 1fr;
  }
  .template-settings {
    max-height: none;
  }
}
</style>
