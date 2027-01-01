<template>
  <div class="picker-panel">
    <Transition name="panel-fade" mode="out-in">
      <!-- 视图 B：差异预览 -->
      <div v-if="diffMode" key="diff" class="diff-view">
        <header class="diff-head">
          <div>
            <h3 class="diff-title">预览差异</h3>
            <p class="diff-sub">核对将写入当前正式稿的内容，确认前不会改动正文或基础简历。</p>
          </div>
        </header>

        <div class="diff-cards">
          <article v-for="(entry, orderIdx) in selectedEntries" :key="entry.key" class="diff-card">
            <header class="diff-card-head">
              <div class="diff-card-left">
                <el-checkbox
                  :model-value="true"
                  @change="toggleSelect(entry.item, false)"
                >
                  <span class="diff-order-num">{{ String(orderIdx + 1).padStart(2, '0') }}</span>
                  <strong class="diff-card-title">{{ entry.title }}</strong>
                </el-checkbox>
              </div>
              <button
                type="button"
                class="diff-badge"
                :class="entry.action === 'replace' ? 'is-replace' : 'is-append'"
                title="点击切换追加或替换"
                @click="toggleEntryAction(entry)"
              >
                {{ entry.action === 'replace' ? '替换原文' : '追加' }}
              </button>
            </header>

            <p class="diff-source">来源：基础简历 · {{ entry.categoryLabel }}</p>

            <div class="diff-body">
              <p v-if="entry.action === 'replace'" class="diff-old">
                <span>{{ existingModuleSummary(entry.item.category) }}</span>
              </p>
              <p class="diff-new">{{ buildSelectionSummary(entry) }}</p>
            </div>
          </article>
        </div>

        <footer class="picker-footer">
          <span class="footer-summary">
            已选 <strong>{{ selectedEntries.length }}</strong> 项
            <template v-if="replaceCount"> · 替换 {{ replaceCount }} 项</template>
            <template v-if="appendCount"> · 追加 {{ appendCount }} 项</template>
          </span>
          <div class="footer-actions">
            <el-button @click="exitDiff">返回选材</el-button>
            <el-button
              type="primary"
              :disabled="!selectedEntries.length"
              @click="confirmApply"
            >
              确认写入 {{ selectedEntries.length }} 项
            </el-button>
          </div>
        </footer>
      </div>

      <!-- 视图 A：选材面板（支持经历类按技术栈/描述/单条职责与亮点细粒度勾选） -->
      <div v-else key="pick" class="pick-view">
        <div class="pick-top-bar">
          <span class="bar-label">基础简历</span>
          <el-select v-model="activeCategory" class="cat-select">
            <el-option
              v-for="cat in pickableCategories"
              :key="cat.key"
              :label="`${cat.label}（${countFor(cat.key)}）`"
              :value="cat.key"
            />
          </el-select>

          <el-select v-model="writeMode" class="mode-select">
            <el-option label="追加到末尾（默认）" value="append" />
            <el-option label="替换目标模块原文" value="replace" />
          </el-select>
        </div>

        <div class="pick-body">
          <ListSkeleton v-if="listState.loading.value" :rows="3" label="正在读取基础简历素材…" />

          <StatePanel
            v-else-if="listState.error.value"
            variant="error"
            compact
            title="基础简历读取失败"
            :description="listState.error.value"
            action-text="重新加载"
            @action="reloadMaterials"
          />

          <StatePanel
            v-else-if="!currentCategoryItems.length"
            variant="empty"
            compact
            :title="`基础简历中还没有${currentCatLabel}`"
            description="你可以先去基础简历补充素材，或继续直接在左侧「简历编辑」中手写。"
            action-text="去基础简历补充"
            action-type="default"
            @action="goProfileItems"
          />

          <div v-else class="pick-items">
            <article
              v-for="item in currentCategoryItems"
              :key="item.id"
              class="pick-item-card"
              :class="{ selected: isSelected(item.id) }"
            >
              <div class="pick-card-main" @click="toggleSelect(item, !isSelected(item.id))">
                <el-checkbox
                  :model-value="isSelected(item.id)"
                  @click.stop
                  @change="(checked) => toggleSelect(item, checked)"
                />
                <div class="pick-item-content">
                  <div class="pick-item-head">
                    <strong class="pick-item-title">{{ itemTitle(item) }}</strong>
                    <div v-if="isSelected(item.id)" class="pick-head-tags" @click.stop>
                      <span class="pick-order-badge">#{{ selectionIndexOf(item.id) + 1 }}</span>
                      <button
                        type="button"
                        class="pick-action-toggle"
                        :class="{ 'is-replace': findEntry(item.id)?.action === 'replace' }"
                        title="点击切换追加或替换"
                        @click="toggleEntryAction(findEntry(item.id))"
                      >
                        {{ findEntry(item.id)?.action === 'replace' ? '替换原文' : '追加' }}
                      </button>
                    </div>
                  </div>
                  <p class="pick-item-summary">{{ itemPreview(item) }}</p>
                </div>
              </div>

              <!-- 选项 A 细粒度子项勾选：工作 / 实习 / 项目选中后展开挑技术栈、描述与单条职责/亮点 -->
              <div
                v-if="isSelected(item.id) && hasGranularParts(item)"
                class="sub-picker-box"
                @click.stop
              >
                <div v-if="item.data?.techStack?.length" class="sub-group">
                  <div class="sub-group-head">
                    <span class="sub-group-label">技术栈</span>
                    <button
                      type="button"
                      class="sub-toggle-all"
                      @click="toggleAllTech(findEntry(item.id))"
                    >
                      {{ isAllTechSelected(findEntry(item.id)) ? '取消全选' : '全选' }}
                    </button>
                  </div>
                  <div class="sub-tech-chips">
                    <button
                      v-for="tag in item.data.techStack"
                      :key="tag"
                      type="button"
                      class="sub-tech-chip"
                      :class="{ active: isTechSelected(findEntry(item.id), tag) }"
                      @click="toggleTechTag(findEntry(item.id), tag)"
                    >
                      {{ tag }}
                    </button>
                  </div>
                </div>

                <div
                  v-if="item.category === 'project' && item.data?.description"
                  class="sub-group"
                >
                  <el-checkbox
                    :model-value="findEntry(item.id)?.subSelection?.includeDescription !== false"
                    @change="(val) => setIncludeDescription(findEntry(item.id), Boolean(val))"
                  >
                    <span class="sub-desc-label">带入项目描述：{{ truncateText(stripHtml(item.data.description), 42) }}</span>
                  </el-checkbox>
                </div>

                <div v-if="granularBulletsOf(item).length" class="sub-group">
                  <div class="sub-group-head">
                    <span class="sub-group-label">
                      {{ item.category === 'project' ? '项目亮点' : '职责与成果' }}
                      （已选 {{ selectedBulletCount(findEntry(item.id)) }} / {{ granularBulletsOf(item).length }}）
                    </span>
                    <button
                      type="button"
                      class="sub-toggle-all"
                      @click="toggleAllBullets(findEntry(item.id))"
                    >
                      {{ isAllBulletsSelected(findEntry(item.id)) ? '取消全选' : '全选' }}
                    </button>
                  </div>
                  <div class="sub-bullet-list">
                    <label
                      v-for="(bullet, bIdx) in granularBulletsOf(item)"
                      :key="bulletKeyOf(item, bullet, bIdx)"
                      class="sub-bullet-row"
                    >
                      <el-checkbox
                        :model-value="isBulletSelected(findEntry(item.id), bulletKeyOf(item, bullet, bIdx))"
                        @change="(val) => toggleBullet(findEntry(item.id), bulletKeyOf(item, bullet, bIdx), Boolean(val))"
                      />
                      <span class="sub-bullet-text">
                        {{ stripHtml(bullet?.content) || '（空条目）' }}
                      </span>
                    </label>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </div>

        <footer class="picker-footer">
          <span class="footer-summary">
            已选 <strong>{{ selectedEntries.length }}</strong> 项
            <template v-if="replaceCount"> · 替换 {{ replaceCount }} 项</template>
            <template v-if="appendCount"> · 追加 {{ appendCount }} 项</template>
          </span>
          <div class="footer-actions">
            <el-button @click="handleCancel">取消</el-button>
            <el-button
              v-if="selectedEntries.length && !replaceCount"
              @click="enterDiff"
            >
              预览差异
            </el-button>
            <el-button
              type="primary"
              :disabled="!selectedEntries.length"
              @click="replaceCount ? enterDiff() : confirmApply()"
            >
              {{ replaceCount ? '预览差异' : '确认写入' }}
            </el-button>
          </div>
        </footer>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { listProfileItems } from '@/api/profileItems'
import { useEditorStore } from '@/stores/editor'
import { useEnumsStore } from '@/stores/enums'
import { useAsyncState } from '@/composables/useAsyncState'
import {
  PROFILE_CATEGORIES,
  PROFILE_CATEGORY_MAP,
  stripHtml,
} from '@/constants/profileCategories'
import { getProfileItemPreview, getProfileItemTitle } from '@/models/profileItem'
import {
  MODULE_TYPE,
  PROFILE_CATEGORY_TO_MODULE_TYPE,
  applyProfileSelectionsToContent,
} from '@/models/resume'
import { contentProps } from '@/templates/content'
import { notifySuccess } from '@/utils/feedback'
import ListSkeleton from '@/components/common/ListSkeleton.vue'
import StatePanel from '@/components/common/StatePanel.vue'

const props = defineProps({
  initialCategory: { type: String, default: 'project' },
})

const emit = defineEmits(['preview-diff', 'applied', 'cancel'])

const router = useRouter()
const editorStore = useEditorStore()
const enumsStore = useEnumsStore()

const pickableCategories = computed(() => PROFILE_CATEGORIES.filter((c) => c.key !== 'info'))
const activeCategory = ref(props.initialCategory || 'project')
const writeMode = ref('append')
const diffMode = ref(false)
// 使用有序数组保存选中序列，严格保留用户的点击先后顺序（不因数字 ID 键被 JS 对象自动升序重排）
const selectedEntries = ref([])

watch(
  () => props.initialCategory,
  (cat) => {
    if (cat && cat !== 'info') activeCategory.value = cat
  },
)

const listState = useAsyncState(
  async () => {
    const res = await listProfileItems()
    return res?.items || []
  },
  { initialData: [], delayMs: 120 },
)

const allMaterials = computed(() => listState.data.value || [])
const currentCatLabel = computed(() => PROFILE_CATEGORY_MAP[activeCategory.value]?.label || '素材')

const currentCategoryItems = computed(() =>
  allMaterials.value
    .filter((item) => item.category === activeCategory.value)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
)

function countFor(catKey) {
  return allMaterials.value.filter((item) => item.category === catKey).length
}

function itemTitle(item) {
  return getProfileItemTitle(item, { separator: ' · ', compactRich: false })
}

function itemPreview(item) {
  return getProfileItemPreview(item)
}

function truncateText(text, maxLen) {
  const s = String(text || '').trim()
  return s.length > maxLen ? `${s.slice(0, maxLen)}…` : s
}

function granularBulletsOf(item) {
  if (item.category === 'work' || item.category === 'intern') {
    return Array.isArray(item.data?.bullets) ? item.data.bullets : []
  }
  if (item.category === 'project') {
    return Array.isArray(item.data?.highlights) ? item.data.highlights : []
  }
  return []
}

function bulletKeyOf(item, bullet, idx) {
  const prefix = item.category === 'project' ? 'highlight' : 'bullet'
  return bullet?.id || `${prefix}-${idx}`
}

function hasGranularParts(item) {
  if (!['work', 'intern', 'project'].includes(item.category)) return false
  return Boolean(
    item.data?.techStack?.length ||
      (item.category === 'project' && item.data?.description) ||
      granularBulletsOf(item).length,
  )
}

function createInitialSubSelection(item) {
  if (!['work', 'intern', 'project'].includes(item.category)) return null
  return {
    techStack: Array.isArray(item.data?.techStack) ? [...item.data.techStack] : [],
    includeDescription: true,
    bulletKeys: granularBulletsOf(item).map((b, idx) => bulletKeyOf(item, b, idx)),
  }
}

function selectionIndexOf(id) {
  return selectedEntries.value.findIndex((entry) => entry.item.id === id)
}

function findEntry(id) {
  return selectedEntries.value.find((entry) => entry.item.id === id) || null
}

function isSelected(id) {
  return selectionIndexOf(id) >= 0
}

function toggleSelect(item, checked) {
  const idx = selectionIndexOf(item.id)
  if (checked && idx < 0) {
    selectedEntries.value.push({
      key: `${item.category}-${item.id}`,
      item,
      action: writeMode.value,
      title: itemTitle(item),
      categoryLabel: PROFILE_CATEGORY_MAP[item.category]?.label || item.category,
      previewText: itemPreview(item),
      subSelection: createInitialSubSelection(item),
    })
  } else if (!checked && idx >= 0) {
    selectedEntries.value.splice(idx, 1)
    if (diffMode.value && !selectedEntries.value.length) {
      exitDiff()
    } else if (diffMode.value) {
      emit('preview-diff', buildSimulatedPreview())
    }
  }
}

function toggleEntryAction(entry) {
  if (!entry) return
  entry.action = entry.action === 'replace' ? 'append' : 'replace'
  if (diffMode.value) {
    emit('preview-diff', buildSimulatedPreview())
  }
}

function isTechSelected(entry, tag) {
  return Boolean(entry?.subSelection?.techStack?.includes(tag))
}

function toggleTechTag(entry, tag) {
  if (!entry?.subSelection) return
  const list = entry.subSelection.techStack
  const idx = list.indexOf(tag)
  if (idx >= 0) list.splice(idx, 1)
  else list.push(tag)
}

function isAllTechSelected(entry) {
  const all = entry?.item?.data?.techStack || []
  return all.length > 0 && all.every((t) => entry?.subSelection?.techStack?.includes(t))
}

function toggleAllTech(entry) {
  if (!entry?.subSelection) return
  const all = entry.item.data?.techStack || []
  entry.subSelection.techStack = isAllTechSelected(entry) ? [] : [...all]
}

function setIncludeDescription(entry, val) {
  if (!entry?.subSelection) return
  entry.subSelection.includeDescription = val
}

function isBulletSelected(entry, key) {
  return Boolean(entry?.subSelection?.bulletKeys?.includes(key))
}

function selectedBulletCount(entry) {
  return entry?.subSelection?.bulletKeys?.length || 0
}

function isAllBulletsSelected(entry) {
  const all = granularBulletsOf(entry?.item || {})
  return all.length > 0 && selectedBulletCount(entry) === all.length
}

function toggleBullet(entry, key, checked) {
  if (!entry?.subSelection) return
  const list = entry.subSelection.bulletKeys
  const idx = list.indexOf(key)
  if (checked && idx < 0) list.push(key)
  else if (!checked && idx >= 0) list.splice(idx, 1)
}

function toggleAllBullets(entry) {
  if (!entry?.subSelection) return
  const all = granularBulletsOf(entry.item)
  entry.subSelection.bulletKeys = isAllBulletsSelected(entry)
    ? []
    : all.map((b, idx) => bulletKeyOf(entry.item, b, idx))
}

function buildSelectionSummary(entry) {
  if (!entry.subSelection) return entry.previewText
  const parts = []
  const tech = entry.subSelection.techStack || []
  if (tech.length) parts.push(`技术栈：${tech.join(' / ')}`)
  if (entry.item.category === 'project' && entry.item.data?.description) {
    parts.push(entry.subSelection.includeDescription ? '含项目描述' : '不含项目描述')
  }
  const totalBullets = granularBulletsOf(entry.item).length
  if (totalBullets > 0) {
    const label = entry.item.category === 'project' ? '亮点' : '职责成果'
    parts.push(`已选 ${entry.subSelection.bulletKeys.length}/${totalBullets} 条${label}`)
  }
  return parts.length ? parts.join(' · ') : entry.previewText
}

function summarizeExistingItem(category, item) {
  if (!item) return ''
  if (category === 'education') return [item.school, item.major].filter(Boolean).join(' · ')
  if (category === 'work' || category === 'intern') return [item.company, item.role].filter(Boolean).join(' · ')
  if (category === 'project') return item.name || ''
  if (category === 'opensource') return item.projectName || ''
  return truncateText(stripHtml(item.content), 28)
}

function existingModuleSummary(category) {
  const targetType = PROFILE_CATEGORY_TO_MODULE_TYPE[category]
  const row = editorStore.content.find((c) => c.moduleType === targetType)
  const items = Array.isArray(row?.moduleData?.items) ? row.moduleData.items : []
  if (!items.length) return '当前正式稿该模块为空，将直接写入所选内容'
  const head = items
    .slice(0, 2)
    .map((it) => summarizeExistingItem(category, it))
    .filter(Boolean)
    .join('、')
  const suffix = items.length > 2 ? ' 等' : ''
  return `将替换当前正式稿已有 ${items.length} 条（${head || '已有内容'}${suffix}）`
}

const replaceCount = computed(
  () => selectedEntries.value.filter((e) => e.action === 'replace').length,
)
const appendCount = computed(
  () => selectedEntries.value.filter((e) => e.action === 'append').length,
)

function buildSimulatedPreview() {
  const updated = applyProfileSelectionsToContent(editorStore.content, selectedEntries.value)
  const preview = contentProps(updated)
  preview.basic = { ...preview.basic, language: editorStore.meta.language }
  preview.content = preview.content.map((row) =>
    row.moduleType === MODULE_TYPE.BASIC ? { ...row, moduleData: preview.basic } : row,
  )
  return preview
}

function enterDiff() {
  if (!selectedEntries.value.length) return
  diffMode.value = true
  emit('preview-diff', buildSimulatedPreview())
}

function exitDiff() {
  diffMode.value = false
  emit('preview-diff', null)
}

function clearSelection() {
  selectedEntries.value = []
  diffMode.value = false
  emit('preview-diff', null)
}

function handleCancel() {
  clearSelection()
  emit('cancel')
}

function confirmApply() {
  if (!selectedEntries.value.length) return
  const updated = applyProfileSelectionsToContent(editorStore.content, selectedEntries.value)
  for (const row of updated) {
    const existing = editorStore.content.find((c) => c.id === row.id)
    if (existing && JSON.stringify(existing.moduleData) !== JSON.stringify(row.moduleData)) {
      editorStore.updateModule(row.id, row.moduleData)
    }
  }
  const count = selectedEntries.value.length
  clearSelection()
  notifySuccess(`已将 ${count} 项素材写入当前正式稿`)
  emit('applied')
}

function reloadMaterials() {
  listState.run(undefined, { immediate: true, preserveData: false })
}

function goProfileItems() {
  router.push('/profile-items')
}

onMounted(() => {
  void enumsStore.ensure('profile-categories')
  listState.run(undefined, { preserveData: false })
})

onBeforeUnmount(() => {
  listState.cancel()
  emit('preview-diff', null)
})
</script>

<style scoped>
.picker-panel {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.pick-view,
.diff-view {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  min-height: 0;
}

.pick-top-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-sm);
}

.bar-label {
  font-size: var(--font-size-body);
  font-weight: 600;
  color: var(--color-text);
  white-space: nowrap;
}

.cat-select {
  width: 180px;
}

.mode-select {
  width: 190px;
}

.pick-body,
.diff-cards {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding-right: 4px;
}

.pick-items {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.pick-item-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-md) var(--space-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  background: var(--color-surface);
  transition:
    border-color var(--duration-fast),
    background-color var(--duration-fast);
}

.pick-item-card:hover {
  border-color: var(--color-primary);
}

.pick-item-card.selected {
  background: var(--color-primary-soft);
  border-color: var(--color-primary);
}

.pick-card-main {
  display: flex;
  align-items: flex-start;
  gap: var(--space-md);
  cursor: pointer;
}

.pick-item-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.pick-item-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
}

.pick-item-title {
  font-size: var(--font-size-body);
  font-weight: 600;
  color: var(--color-text);
}

.pick-head-tags {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  flex-shrink: 0;
}

.pick-order-badge {
  padding: var(--space-2xs) var(--space-xs);
  border-radius: var(--radius-xs);
  background: var(--color-surface);
  color: var(--color-primary);
  font-size: var(--font-size-micro);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.pick-action-toggle {
  padding: var(--space-2xs) var(--space-sm);
  border: 1px solid color-mix(in srgb, var(--color-primary), white 65%);
  border-radius: var(--radius-xs);
  background: var(--color-surface);
  color: var(--color-primary);
  font-size: var(--font-size-micro);
  font-weight: 600;
  white-space: nowrap;
}

.pick-action-toggle.is-replace {
  border-color: color-mix(in srgb, var(--color-warning), white 55%);
  background: var(--color-accent-soft);
  color: var(--color-warning);
}

.pick-item-summary {
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
  line-height: var(--line-height-body);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.sub-picker-box {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-md);
  border-radius: var(--radius-sm);
  border: 1px solid color-mix(in srgb, var(--color-primary), white 74%);
  background: var(--color-surface);
}

.sub-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.sub-group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
}

.sub-group-label {
  font-size: var(--font-size-caption);
  font-weight: 600;
  color: var(--color-text-secondary);
}

.sub-toggle-all {
  padding: 0;
  border: 0;
  background: transparent;
  font-size: var(--font-size-micro);
  color: var(--color-primary);
}

.sub-toggle-all:hover {
  text-decoration: underline;
}

.sub-tech-chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
}

.sub-tech-chip {
  padding: var(--space-xs) var(--space-sm);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xs);
  background: var(--color-background);
  color: var(--color-text-secondary);
  font-size: var(--font-size-caption);
  transition:
    background-color var(--duration-fast),
    border-color var(--duration-fast),
    color var(--duration-fast);
}

.sub-tech-chip.active {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
  font-weight: 600;
}

.sub-desc-label {
  font-size: var(--font-size-caption);
  color: var(--color-text);
  white-space: normal;
}

.sub-bullet-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.sub-bullet-row {
  display: flex;
  align-items: flex-start;
  gap: var(--space-sm);
  padding: var(--space-xs) var(--space-sm);
  border-radius: var(--radius-sm);
  background: var(--color-background);
  cursor: pointer;
}

.sub-bullet-text {
  font-size: var(--font-size-caption);
  color: var(--color-text);
  line-height: 1.5;
  word-break: break-word;
}

.diff-head {
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
}

.diff-title {
  font-size: var(--font-size-section);
  font-weight: 600;
}

.diff-sub {
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
}

.diff-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  padding: var(--space-md) var(--space-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  background: var(--color-background);
}

.diff-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
}

.diff-card-left {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  min-width: 0;
}

.diff-order-num {
  margin-right: var(--space-xs);
  font-size: var(--font-size-micro);
  font-weight: 600;
  color: var(--color-primary);
  font-variant-numeric: tabular-nums;
}

.diff-card-title {
  font-size: var(--font-size-body);
  font-weight: 600;
  color: var(--color-text);
}

.diff-badge {
  padding: var(--space-2xs) var(--space-sm);
  border: 0;
  border-radius: var(--radius-xs);
  font-size: var(--font-size-caption);
  font-weight: 600;
}

.diff-badge.is-append {
  background: var(--color-primary-soft);
  color: var(--color-primary);
}

.diff-badge.is-replace {
  background: var(--color-accent-soft);
  color: var(--color-warning);
}

.diff-source {
  font-size: var(--font-size-caption);
  color: var(--color-text-muted);
}

.diff-old {
  font-size: var(--font-size-caption);
  color: var(--color-warning);
}

.diff-new {
  font-size: var(--font-size-description);
  color: var(--color-text);
  line-height: var(--line-height-body);
}

.picker-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  flex-wrap: wrap;
  padding-top: var(--space-md);
  border-top: 1px solid var(--color-border);
}

.footer-summary {
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
}

.footer-summary strong {
  color: var(--color-text);
}

.footer-actions {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.footer-actions .el-button {
  margin-left: 0;
}
</style>
