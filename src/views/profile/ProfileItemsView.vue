<template>
  <TwoColumnWorkspaceLayout sidebar-label="基础简历分类">
    <template #sidebar>
      <h1 class="sr-only">基础简历</h1>
      <div class="sidebar-head">
        <span class="sidebar-label">素材分类</span>
        <span class="sidebar-total">共 {{ totalItemCount }} 条</span>
      </div>

      <nav class="category-list" aria-label="素材分类导航">
        <button
          v-for="cat in PROFILE_CATEGORIES"
          :key="cat.key"
          type="button"
          class="category-btn"
          :class="{ active: activeCategory === cat.key }"
          :aria-current="activeCategory === cat.key ? 'page' : undefined"
          @click="switchCategory(cat.key)"
        >
          <span class="cat-name">{{ cat.label }}</span>
          <span class="cat-count">{{ countByCategory(cat.key) }}</span>
        </button>
      </nav>
    </template>

    <section class="profile-content" :aria-label="currentCategoryMeta.label">
        <header class="content-head">
          <h2 class="content-title">{{ currentCategoryMeta.label }}</h2>

          <div class="content-actions">
            <span v-if="showEditingBadge" class="editing-badge">编辑中</span>

            <template v-else-if="!currentCategoryMeta.singleton">
              <el-button
                v-if="currentItems.length > 1"
                :type="sortingMode ? 'primary' : 'default'"
                :plain="sortingMode"
                @click="toggleSortingMode"
              >
                {{ sortingMode ? '完成排序' : '调整顺序' }}
              </el-button>
              <el-button type="primary" :icon="Plus" @click="startCreate">
                {{ currentCategoryMeta.addText }}
              </el-button>
            </template>
          </div>
        </header>

        <FeedbackBanner
          v-if="formSubmit.submitError.value"
          tone="danger"
          compact
          title="保存失败，输入已保留"
          :description="formSubmit.submitError.value"
          dismissible
          @dismiss="formSubmit.clearError()"
        />

        <ListSkeleton
          v-if="listState.loading.value"
          :rows="4"
          label="正在加载基础简历素材…"
        />

        <StatePanel
          v-else-if="listState.error.value"
          variant="error"
          title="基础简历加载失败"
          :description="listState.error.value"
          action-text="重新加载"
          @action="reloadItems"
        />

        <!-- 个人信息（单条查看/编辑状态机） -->
        <Transition v-else name="panel-fade" mode="out-in">
          <ProfileInfoPanel
            v-if="activeCategory === 'info'"
            key="info"
            :item="currentItems[0] || null"
            :saving="formSubmit.submitting.value"
            :save-version="infoSaveVersion"
            @save="handleSaveItem"
            @cancel="handleInfoCancel"
            @dirty-change="hasUnsavedChanges = $event"
            @mode-change="infoMode = $event"
          />

          <!-- 独立表单态（新增或结构化经历编辑） -->
          <div v-else-if="panelFormMode" :key="`form-${activeCategory}-${editingItem?.id || 'new'}`" class="panel-form-shell">
            <div class="form-context-bar">
              <span class="form-context-badge">
                {{ editingItem ? `正在编辑：${summarizeTitle(editingItem)}` : `新增${currentCategoryMeta.label}` }}
              </span>
            </div>
            <ProfileItemForm
              :category="activeCategory"
              :item="editingItem"
              :degree-options="degreeOptions"
              :study-type-options="studyTypeOptions"
              :saving="formSubmit.submitting.value"
              @save="handleSaveItem"
              @cancel="cancelEdit"
              @dirty-change="hasUnsavedChanges = $event"
            />
          </div>

          <!-- 空列表态 -->
          <StatePanel
            v-else-if="!currentItems.length"
            :key="`empty-${activeCategory}`"
            variant="empty"
            :title="`还没有${currentCategoryMeta.label}`"
            :description="`添加${currentCategoryMeta.label}素材，后续可在制作正式简历时按需选取。`"
            :action-text="currentCategoryMeta.addText"
            @action="startCreate"
          />

          <!-- 轻条目列表（个人总结 / 专业技能 / 荣誉与证书）：带序号直接展示，无需展开收起 -->
          <div v-else-if="isDirectCategory" :key="`direct-${activeCategory}`" class="sortable-section">
            <Transition name="panel-fade">
              <div v-if="sortingMode" class="drag-sort-banner" role="status">
                <DragGripIcon />
                <span>按住条目任意位置上下拖动即可调整顺序，也可点击右侧「上移 / 下移」</span>
              </div>
            </Transition>

            <TransitionGroup
              name="list-motion"
              tag="div"
              class="direct-list"
            >
              <article
                v-for="(item, index) in currentItems"
                :key="item.id"
                :data-drag-key="String(item.id)"
                class="direct-card draggable-row"
                :class="[
                  { 'is-editing': inlineEditingId === item.id, 'is-sorting': sortingMode },
                  drag.rowClasses(item.id, sortingMode),
                ]"
                :style="sortingMode ? drag.rowStyle(item.id) : undefined"
                @pointerdown="onItemPointerDown($event, item.id)"
              >
                <Transition name="panel-fade" mode="out-in">
                  <div v-if="inlineEditingId === item.id" key="edit">
                    <div class="direct-edit-head">
                      <span class="item-seq is-active">{{ formatSeq(index) }}</span>
                      <span class="direct-edit-label">正在编辑第 {{ index + 1 }} 条</span>
                    </div>
                    <ProfileItemForm
                      inline
                      :category="activeCategory"
                      :item="item"
                      :saving="formSubmit.submitting.value"
                      @save="handleSaveItem"
                      @cancel="cancelEdit"
                      @dirty-change="hasUnsavedChanges = $event"
                    />
                  </div>

                  <div v-else key="view" class="direct-view-row">
                    <span
                      v-if="sortingMode"
                      class="drag-grip"
                      data-drag-handle
                      aria-hidden="true"
                    >
                      <DragGripIcon />
                    </span>
                    <span class="item-seq">{{ formatSeq(index) }}</span>
                    <div class="direct-body">
                      <strong v-if="activeCategory === 'skills' && item.data.name" class="direct-heading">
                        {{ item.data.name }}
                      </strong>
                      <div
                        class="detail-rich workbench-rich-text"
                        v-html="sanitizeHtml(displayDirectContent(item))"
                      />
                    </div>

                    <div class="direct-ops" data-drag-ignore>
                      <template v-if="sortingMode">
                        <el-button
                          size="small"
                          text
                          :disabled="index === 0"
                          @click="moveItemOrder(index, -1)"
                        >
                          上移
                        </el-button>
                        <el-button
                          size="small"
                          text
                          :disabled="index === currentItems.length - 1"
                          @click="moveItemOrder(index, 1)"
                        >
                          下移
                        </el-button>
                      </template>
                      <template v-else>
                        <el-button size="small" @click="startEdit(item)">编辑</el-button>
                        <el-button
                          text
                          size="small"
                          class="subtle-danger-btn"
                          @click="handleDeleteItem(item)"
                        >
                          删除
                        </el-button>
                      </template>
                    </div>
                  </div>
                </Transition>
              </article>
            </TransitionGroup>
          </div>

          <!-- 结构化经历列表（教育 / 工作 / 实习 / 项目 / 开源）：带平滑展开收起动效 -->
          <div v-else :key="`list-${activeCategory}`" class="sortable-section">
            <Transition name="panel-fade">
              <div v-if="sortingMode" class="drag-sort-banner" role="status">
                <DragGripIcon />
                <span>按住条目任意位置上下拖动即可调整顺序，也可点击右侧「上移 / 下移」</span>
              </div>
            </Transition>

            <TransitionGroup
              name="list-motion"
              tag="div"
              class="item-list"
            >
              <article
                v-for="(item, index) in currentItems"
                :key="item.id"
                :data-drag-key="String(item.id)"
                class="material-row draggable-row"
                :class="[
                  { 'is-expanded': expandedId === item.id && !sortingMode, 'is-sorting': sortingMode },
                  drag.rowClasses(item.id, sortingMode),
                ]"
                :style="sortingMode ? drag.rowStyle(item.id) : undefined"
                @pointerdown="onItemPointerDown($event, item.id)"
              >
                <div
                  class="row-summary"
                  :class="{ 'is-drag-cursor': sortingMode }"
                  role="button"
                  tabindex="0"
                  :aria-expanded="expandedId === item.id && !sortingMode"
                  @click="handleSummaryClick(item.id)"
                  @keydown.enter.prevent="handleSummaryClick(item.id)"
                >
                  <span
                    v-if="sortingMode"
                    class="drag-grip"
                    data-drag-handle
                    aria-hidden="true"
                  >
                    <DragGripIcon />
                  </span>
                  <div class="row-summary-main">
                    <span class="row-title">{{ summarizeTitle(item) }}</span>
                    <span v-if="summarizeSub(item)" class="row-sub">{{ summarizeSub(item) }}</span>
                  </div>

                  <div class="row-summary-ops" data-drag-ignore @click.stop>
                    <template v-if="sortingMode">
                      <el-button
                        size="small"
                        text
                        :disabled="index === 0"
                        @click="moveItemOrder(index, -1)"
                      >
                        上移
                      </el-button>
                      <el-button
                        size="small"
                        text
                        :disabled="index === currentItems.length - 1"
                        @click="moveItemOrder(index, 1)"
                      >
                        下移
                      </el-button>
                    </template>
                    <template v-else>
                      <el-button size="small" @click="startEdit(item)">编辑</el-button>
                      <el-button
                        text
                        size="small"
                        class="subtle-danger-btn"
                        @click="handleDeleteItem(item)"
                      >
                        删除
                      </el-button>
                      <el-icon
                        :size="15"
                        class="expand-chevron"
                        :class="{ 'is-open': expandedId === item.id }"
                        aria-hidden="true"
                      >
                        <ArrowDown />
                      </el-icon>
                    </template>
                  </div>
                </div>

              <div
                class="collapse-panel"
                :class="{ 'is-open': expandedId === item.id && !sortingMode }"
                :aria-hidden="!(expandedId === item.id && !sortingMode)"
              >
                <div class="collapse-panel-inner">
                  <div class="row-detail">
                    <div class="detail-lines">
                      <template v-if="activeCategory === 'education'">
                        <p class="detail-meta">
                          {{ [item.data.degree, item.data.studyType, formatPeriod(item.data)].filter(Boolean).join(' · ') }}
                        </p>
                        <p v-if="item.data.gpa || item.data.rank" class="detail-meta">
                          {{ [item.data.gpa ? `GPA ${item.data.gpa}` : '', item.data.rank ? `排名 ${item.data.rank}` : ''].filter(Boolean).join(' · ') }}
                        </p>
                        <p v-if="item.data.courses" class="detail-text">
                          主修课程：{{ item.data.courses }}
                        </p>
                      </template>

                      <template v-else-if="activeCategory === 'work' || activeCategory === 'intern'">
                        <p v-if="item.data.department || formatPeriod(item.data)" class="detail-meta">
                          {{ [item.data.department, formatPeriod(item.data)].filter(Boolean).join(' · ') }}
                        </p>
                        <div v-if="item.data.techStack?.length" class="detail-tags">
                          <span
                            v-for="tag in item.data.techStack"
                            :key="tag"
                            class="detail-tag"
                          >
                            {{ tag }}
                          </span>
                        </div>
                        <ol v-if="item.data.bullets?.length" class="workbench-bullet-list">
                          <li
                            v-for="(b, idx) in item.data.bullets"
                            :key="b.id || idx"
                            class="workbench-bullet-row"
                          >
                            <span class="detail-bullet-seq">{{ formatSeq(idx) }}</span>
                            <div class="workbench-rich-text detail-bullet-body" v-html="sanitizeHtml(b.content)" />
                          </li>
                        </ol>
                      </template>

                      <template v-else-if="activeCategory === 'project'">
                        <p v-if="item.data.role || formatPeriod(item.data)" class="detail-meta">
                          {{ [item.data.role, formatPeriod(item.data)].filter(Boolean).join(' · ') }}
                        </p>
                        <p v-if="item.data.link" class="detail-link">
                          <a :href="item.data.link" target="_blank" rel="noopener noreferrer">
                            {{ item.data.link }}
                          </a>
                        </p>
                        <div v-if="item.data.techStack?.length" class="detail-tags">
                          <span
                            v-for="tag in item.data.techStack"
                            :key="tag"
                            class="detail-tag"
                          >
                            {{ tag }}
                          </span>
                        </div>
                        <p v-if="item.data.description" class="detail-text">
                          {{ item.data.description }}
                        </p>
                        <ol v-if="item.data.highlights?.length" class="workbench-bullet-list">
                          <li
                            v-for="(h, idx) in item.data.highlights"
                            :key="h.id || idx"
                            class="workbench-bullet-row"
                          >
                            <span class="detail-bullet-seq">{{ formatSeq(idx) }}</span>
                            <div class="workbench-rich-text detail-bullet-body" v-html="sanitizeHtml(h.content)" />
                          </li>
                        </ol>
                      </template>

                      <template v-else-if="activeCategory === 'opensource'">
                        <p v-if="item.data.date" class="detail-meta">{{ item.data.date }}</p>
                        <div v-if="item.data.projectUrl || item.data.contributionUrl" class="detail-links">
                          <a
                            v-if="item.data.projectUrl"
                            :href="item.data.projectUrl"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            项目链接
                          </a>
                          <a
                            v-if="item.data.contributionUrl"
                            :href="item.data.contributionUrl"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            贡献链接
                          </a>
                        </div>
                        <div
                          class="detail-rich workbench-rich-text"
                          v-html="sanitizeHtml(item.data.description)"
                        />
                      </template>
                    </div>
                  </div>
                </div>
              </div>
            </article>
            </TransitionGroup>
          </div>
        </Transition>
    </section>
  </TwoColumnWorkspaceLayout>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ElMessageBox } from 'element-plus'
import { ArrowDown, Plus } from '@element-plus/icons-vue'
import {
  deleteProfileItem,
  listProfileItems,
  reorderProfileItems,
  saveProfileItem,
} from '@/api/profileItems'
import { useEnumsStore } from '@/stores/enums'
import { useAsyncState } from '@/composables/useAsyncState'
import { useDragReorder } from '@/composables/useDragReorder'
import { useFormSubmit } from '@/composables/useFormSubmit'
import {
  PROFILE_CATEGORIES,
  PROFILE_CATEGORY_MAP,
} from '@/constants/profileCategories'
import {
  formatProfilePeriod as formatPeriod,
  getProfileItemSubtitle as summarizeSub,
  getProfileItemTitle as summarizeTitle,
} from '@/models/profileItem'
import { stripDuplicateSkillPrefix } from '@/models/resume'
import { sanitizeHtml } from '@/utils/sanitize'
import { notifyInfo, notifySuccess } from '@/utils/feedback'
import TwoColumnWorkspaceLayout from '@/components/workspace/TwoColumnWorkspaceLayout.vue'
import DragGripIcon from '@/components/common/DragGripIcon.vue'
import ListSkeleton from '@/components/common/ListSkeleton.vue'
import StatePanel from '@/components/common/StatePanel.vue'
import FeedbackBanner from '@/components/common/FeedbackBanner.vue'
import ProfileInfoPanel from '@/components/profile/ProfileInfoPanel.vue'
import ProfileItemForm from '@/components/profile/ProfileItemForm.vue'

const enumsStore = useEnumsStore()
const formSubmit = useFormSubmit()
const drag = useDragReorder()

const activeCategory = ref('info')
const expandedId = ref(null)
const editingItem = ref(null)
const panelFormMode = ref(false)
const inlineEditingId = ref(null)
const sortingMode = ref(false)
const hasUnsavedChanges = ref(false)
const infoMode = ref('viewing')
const infoSaveVersion = ref(0)

const directCategories = new Set(['summary', 'skills', 'honors'])

const listState = useAsyncState(
  async () => {
    const res = await listProfileItems()
    return res?.items || []
  },
  { initialData: [], delayMs: 150 },
)

const degreeOptions = computed(() => enumsStore.optionsOf('degrees'))
const studyTypeOptions = computed(() => enumsStore.optionsOf('study-types'))

watch(
  activeCategory,
  (category) => {
    if (category === 'education') {
      void enumsStore.ensureMany(['degrees', 'study-types'])
    }
  },
  { immediate: true },
)

const currentCategoryMeta = computed(
  () => PROFILE_CATEGORY_MAP[activeCategory.value] || PROFILE_CATEGORIES[0],
)

const isDirectCategory = computed(() => directCategories.has(activeCategory.value))

const allItems = computed(() => listState.data.value || [])

const totalItemCount = computed(() => allItems.value.length)

const currentItems = computed(() =>
  allItems.value
    .filter((item) => item.category === activeCategory.value)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
)

const showEditingBadge = computed(() => {
  if (activeCategory.value === 'info') {
    return infoMode.value === 'editing' || infoMode.value === 'creating'
  }
  return panelFormMode.value || inlineEditingId.value != null
})

function formatSeq(index) {
  return String(index + 1).padStart(2, '0')
}

function displayDirectContent(item) {
  if (activeCategory.value === 'skills' && item?.data?.name) {
    return stripDuplicateSkillPrefix(item.data.name, item.data.content)
  }
  return item?.data?.content || ''
}

function countByCategory(key) {
  return allItems.value.filter((item) => item.category === key).length
}

async function confirmDiscardIfDirty() {
  if (!hasUnsavedChanges.value) return true
  const confirmed = await ElMessageBox.confirm(
    '当前有尚未保存的修改，切换后将放弃这些修改。是否继续？',
    '放弃未保存修改',
    {
      confirmButtonText: '放弃修改',
      cancelButtonText: '继续编辑',
      type: 'warning',
    },
  ).catch(() => false)
  if (confirmed) hasUnsavedChanges.value = false
  return confirmed
}

async function switchCategory(key) {
  if (key === activeCategory.value) return
  if (!(await confirmDiscardIfDirty())) return

  activeCategory.value = key
  panelFormMode.value = false
  editingItem.value = null
  inlineEditingId.value = null
  sortingMode.value = false
  formSubmit.clearError()

  if (directCategories.has(key)) {
    expandedId.value = null
  } else {
    const list = allItems.value.filter((item) => item.category === key)
    expandedId.value = list[0]?.id ?? null
  }
}

function toggleExpand(id) {
  expandedId.value = expandedId.value === id ? null : id
}

function handleSummaryClick(id) {
  if (sortingMode.value || drag.wasRecentlyDragging()) return
  toggleExpand(id)
}

async function startCreate() {
  if (!(await confirmDiscardIfDirty())) return
  sortingMode.value = false
  inlineEditingId.value = null
  editingItem.value = null
  panelFormMode.value = true
  formSubmit.clearError()
}

async function startEdit(item) {
  if (!(await confirmDiscardIfDirty())) return
  sortingMode.value = false
  formSubmit.clearError()
  if (directCategories.has(item.category)) {
    inlineEditingId.value = item.id
    panelFormMode.value = false
  } else {
    editingItem.value = item
    panelFormMode.value = true
  }
}

function cancelEdit() {
  panelFormMode.value = false
  editingItem.value = null
  inlineEditingId.value = null
  hasUnsavedChanges.value = false
  formSubmit.clearError()
}

function handleInfoCancel() {
  hasUnsavedChanges.value = false
  notifyInfo('已还原为上次保存的个人信息')
}

async function handleSaveItem(payload) {
  const res = await formSubmit.submit(async () => {
    const saved = await saveProfileItem(payload, { errorMode: 'inline' })
    await listState.run(undefined, { preserveData: true })
    if (payload.category === 'info') {
      infoSaveVersion.value += 1
    }
    return saved
  })
  if (!res.ok) return
  hasUnsavedChanges.value = false
  panelFormMode.value = false
  editingItem.value = null
  inlineEditingId.value = null

  if (res.data?.id && payload.category !== 'info' && !directCategories.has(payload.category)) {
    expandedId.value = res.data.id
  }
  notifySuccess('素材已保存')
}

async function handleDeleteItem(item) {
  const confirmed = await ElMessageBox.confirm(
    `确认删除「${summarizeTitle(item)}」？删除后不会影响已生成的正式简历。`,
    '确认删除素材',
    {
      confirmButtonText: '删除素材',
      cancelButtonText: '取消',
      type: 'warning',
      confirmButtonClass: 'el-button--danger',
    },
  ).catch(() => false)
  if (!confirmed) return

  await deleteProfileItem(item.id)
  if (expandedId.value === item.id) expandedId.value = null
  await listState.run(undefined, { preserveData: true })
  notifyInfo('已删除该条素材')
}

function toggleSortingMode() {
  sortingMode.value = !sortingMode.value
  drag.reset()
  if (sortingMode.value) {
    inlineEditingId.value = null
    expandedId.value = null
  }
}

function applyLocalSortOrder(ordered) {
  ordered.forEach((item, idx) => {
    item.sortOrder = (idx + 1) * 10
  })
}

async function persistReorderedList(ordered, rollbackOrder) {
  const orderedIds = ordered.map((item) => item.id)
  try {
    await reorderProfileItems(activeCategory.value, orderedIds)
  } catch {
    if (Array.isArray(rollbackOrder)) {
      applyLocalSortOrder(rollbackOrder)
    } else {
      await listState.run(undefined, { preserveData: true })
    }
  }
}

async function moveItemOrder(index, delta) {
  const before = [...currentItems.value]
  const list = [...before]
  const target = index + delta
  if (target < 0 || target >= list.length) return
  ;[list[index], list[target]] = [list[target], list[index]]
  applyLocalSortOrder(list)
  await persistReorderedList(list, before)
}

function onItemPointerDown(event, itemId) {
  if (!sortingMode.value) return
  drag.onPointerDown(event, itemId, {
    enabled: sortingMode.value,
    getItems: () => currentItems.value,
    getKey: (item) => item.id,
    onPreviewOrder: (nextOrder) => {
      applyLocalSortOrder(nextOrder)
    },
    onCommit: (finalOrder, initialOrder) => {
      void persistReorderedList(finalOrder, initialOrder)
    },
    onCancel: (initialOrder) => {
      applyLocalSortOrder(initialOrder)
    },
  })
}

function reloadItems() {
  listState.run(undefined, { immediate: true, preserveData: false })
}

onMounted(async () => {
  void enumsStore.ensure('profile-categories')
  await listState.run(undefined, { preserveData: false })
})

onBeforeUnmount(() => {
  listState.cancel()
  formSubmit.reset()
})
</script>

<style scoped>
.sidebar-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  padding-bottom: var(--space-md);
  margin-bottom: var(--space-md);
  border-bottom: 1px solid var(--color-border);
}

.sidebar-label {
  font-size: var(--font-size-description);
  font-weight: 600;
  color: var(--color-text-secondary);
}

.sidebar-total {
  font-size: var(--font-size-caption);
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}

.category-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.category-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
  width: 100%;
  min-height: 42px;
  padding: 0 var(--space-md);
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-secondary);
  font-size: var(--font-size-body);
  font-weight: 500;
  text-align: left;
  transition:
    background-color var(--duration-fast),
    color var(--duration-fast);
}

.category-btn:hover {
  background: var(--color-row-hover);
  color: var(--color-text);
}

.category-btn.active {
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
  font-weight: 600;
}

.cat-count {
  font-size: var(--font-size-caption);
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}

.category-btn.active .cat-count {
  color: var(--color-primary);
}

.profile-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  padding: var(--space-xl);
  box-shadow: var(--shadow-card);
}

.content-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  flex-wrap: wrap;
  padding-bottom: var(--space-lg);
  border-bottom: 1px solid var(--color-border);
}

.content-title {
  font-size: var(--font-size-page);
  font-weight: 600;
  line-height: var(--line-height-heading);
}

.content-actions {
  display: flex;
  align-items: center;
  gap: var(--space-md);
}

.content-actions .el-button {
  margin-left: 0;
}

.editing-badge {
  font-size: var(--font-size-description);
  font-weight: 600;
  color: var(--color-accent);
}

.sortable-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

/* 轻条目直接展示列表（个人总结 / 专业技能 / 荣誉与证书） */
.direct-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.direct-card {
  padding: var(--space-md) var(--space-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  background: var(--color-surface);
  transition:
    border-color var(--duration-fast),
    background-color var(--duration-fast),
    box-shadow var(--duration-fast);
}

.direct-card:hover:not(.is-drag-enabled):not(.is-editing) {
  border-color: var(--color-border-strong);
  background: var(--color-row-hover);
}

.direct-card.is-sorting {
  background: var(--color-surface);
}

.direct-card.is-editing {
  background: var(--color-surface);
  border-color: var(--color-primary);
  box-shadow: var(--shadow-card);
}

.direct-edit-head {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  margin-bottom: var(--space-md);
}

.direct-edit-label {
  font-size: var(--font-size-description);
  font-weight: 600;
  color: var(--color-primary);
}

.direct-view-row {
  display: flex;
  align-items: flex-start;
  gap: var(--space-md);
}

.item-seq {
  display: inline-grid;
  place-items: center;
  min-width: 32px;
  height: 28px;
  padding: 0 var(--space-xs);
  border-radius: var(--radius-sm);
  background: var(--color-primary-soft);
  color: var(--color-primary);
  font-size: var(--font-size-caption);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
}

.direct-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.direct-heading {
  font-size: var(--font-size-body);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
}

.direct-ops {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.direct-ops .el-button {
  margin-left: 0;
}

/* 结构化经历单开手风琴卡片列表（全行悬停高亮 + 展开主色高亮 + 单行动作条） */
.item-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.material-row {
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  background: var(--color-surface);
  overflow: hidden;
  transition:
    border-color var(--duration-fast),
    background-color var(--duration-fast),
    box-shadow var(--duration-fast);
}

.material-row:hover:not(.is-expanded):not(.is-drag-enabled) {
  border-color: var(--color-border-strong);
}

.material-row.is-expanded {
  border-color: var(--color-primary);
  box-shadow: var(--shadow-card);
}

.material-row.is-sorting {
  background: var(--color-surface);
}

.row-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-md);
  padding: var(--space-md) var(--space-lg);
  cursor: pointer;
  transition: background-color var(--duration-fast);
}

.row-summary.is-drag-cursor {
  cursor: inherit;
}

.material-row:not(.is-expanded):not(.is-drag-enabled) .row-summary:hover {
  background: var(--color-row-hover);
}

.material-row.is-expanded .row-summary {
  background: var(--color-primary-soft);
}

.row-summary-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
}

.row-title {
  font-size: var(--font-size-body);
  font-weight: 600;
  line-height: var(--line-height-heading);
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.material-row.is-expanded .row-title {
  color: var(--color-primary-hover);
}

.row-sub {
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
}

.row-summary-ops {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.row-summary-ops .el-button {
  margin-left: 0;
}

.panel-form-shell {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.form-context-bar {
  display: flex;
  align-items: center;
}

.form-context-badge {
  display: inline-flex;
  align-items: center;
  padding: var(--space-xs) var(--space-md);
  border-radius: var(--radius-sm);
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
  font-size: var(--font-size-description);
  font-weight: 600;
}

.item-seq.is-active {
  background: var(--color-primary);
  color: var(--color-surface);
}

.expand-chevron {
  margin-left: var(--space-xs);
  color: var(--color-text-muted);
  transition:
    transform var(--duration-fast) ease-out,
    color var(--duration-fast);
}

.expand-chevron.is-open {
  transform: rotate(180deg);
  color: var(--color-primary);
}

.row-detail {
  padding: var(--space-md) var(--space-lg) var(--space-lg);
  border-top: 1px solid var(--color-border);
  background: var(--color-surface);
}

.detail-lines {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.detail-meta {
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
}

.detail-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
}

.detail-tag {
  padding: var(--space-2xs) var(--space-sm);
  border-radius: var(--radius-xs);
  background: var(--color-surface-muted);
  color: var(--color-text-secondary);
  font-size: var(--font-size-micro);
}

.detail-text {
  font-size: var(--font-size-caption);
  color: var(--color-text);
  line-height: 1.65;
}

.detail-link,
.detail-links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-md);
  font-size: var(--font-size-caption);
}

.detail-link a,
.detail-links a {
  overflow-wrap: anywhere;
}

.detail-bullet-seq {
  display: inline-grid;
  place-items: center;
  min-width: 24px;
  height: 22px;
  padding: 0 var(--space-xs);
  border-radius: var(--radius-xs);
  background: var(--color-primary-soft);
  color: var(--color-primary);
  font-size: var(--font-size-micro);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  flex-shrink: 0;
  margin-top: var(--space-2xs);
}

.detail-bullet-body {
  flex: 1;
  min-width: 0;
}
</style>
