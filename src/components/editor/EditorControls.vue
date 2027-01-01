<template>
  <fieldset class="editor-controls" :disabled="!store.hydrated" aria-label="简历排版与模块设置">
    <el-popover
      v-model:visible="panelOpen"
      trigger="click"
      placement="bottom-end"
      :width="380"
      :popper-style="{ maxWidth: 'calc(100vw - 24px)' }"
    >
      <template #reference>
        <el-button
          class="component-action layout-trigger"
          native-type="button"
          :aria-expanded="panelOpen"
          aria-haspopup="dialog"
        >
          <el-icon aria-hidden="true"><Operation /></el-icon>
          排版设置
          <el-icon aria-hidden="true"><ArrowDown /></el-icon>
        </el-button>
      </template>

      <div
        class="layout-popover"
        role="dialog"
        aria-label="排版设置"
        @keydown.esc="panelOpen = false"
      >
        <section class="popover-section">
          <div class="section-heading">
            <strong>版式排版</strong>
            <el-button
              text
              size="small"
              type="primary"
              native-type="button"
              @click="store.resetTypography()"
            >
              <el-icon aria-hidden="true"><RefreshLeft /></el-icon>
              恢复模板默认
            </el-button>
          </div>

          <div class="typography-grid">
            <label class="layout-control">
              <span class="control-label">正文字号</span>
              <el-select
                size="small"
                :teleported="false"
                :disabled="!store.hydrated"
                :model-value="fontSize"
                aria-label="正文字号"
                @update:model-value="store.setPresentation({ fontSize: `${$event}pt` })"
              >
                <el-option v-for="size in fontSizes" :key="size" :value="size" :label="`${size} pt`" />
              </el-select>
            </label>

            <label class="layout-control">
              <span class="control-label">正文行距</span>
              <el-select
                size="small"
                :teleported="false"
                :disabled="!store.hydrated"
                :model-value="config.font.lineHeight"
                aria-label="正文行距"
                @update:model-value="store.setPresentation({ lineHeight: Number($event) })"
              >
                <el-option v-for="value in lineHeights" :key="value" :value="value" :label="`${value} 倍`" />
              </el-select>
            </label>

            <label class="layout-control">
              <span class="control-label">模块间距</span>
              <el-select
                size="small"
                :teleported="false"
                :disabled="!store.hydrated"
                :model-value="config.spacing.sectionGap"
                aria-label="模块间距"
                @update:model-value="store.setPresentation({ sectionGap: $event })"
              >
                <el-option v-for="gap in sectionGaps" :key="gap" :value="gap" :label="gap" />
              </el-select>
            </label>

            <label class="layout-control">
              <span class="control-label">页边距</span>
              <el-select
                size="small"
                :teleported="false"
                :disabled="!store.hydrated"
                :model-value="uniformMargin"
                aria-label="页边距"
                @update:model-value="setMargins($event)"
              >
                <el-option v-if="uniformMargin === ''" value="" label="自定义" disabled />
                <el-option v-for="margin in margins" :key="margin" :value="margin" :label="`${margin} mm`" />
              </el-select>
            </label>
          </div>
        </section>

        <div class="popover-divider" />

        <section class="popover-section">
          <div class="section-heading">
            <div class="heading-left">
              <strong>模块顺序</strong>
              <span v-if="canDrag" class="list-drag-hint">可拖动排序</span>
            </div>
            <el-button
              text
              size="small"
              native-type="button"
              :disabled="store.structuralBusy"
              @click="resetOrder"
            >
              恢复模板顺序
            </el-button>
          </div>
          <p class="manager-hint">按住模块行上下拖动或点击上下按钮调整顺序；未填写的模块不会显示。</p>

          <div class="personal-info">
            <el-icon aria-hidden="true"><User /></el-icon>
            <span>个人信息</span>
            <small>固定于页首或侧栏</small>
          </div>

          <TransitionGroup name="list-motion" tag="ol" class="module-order" aria-label="简历内容模块排序">
            <li
              v-for="(module, index) in orderedModules"
              :key="module.id"
              :data-drag-key="String(module.id)"
              class="module-order-item draggable-row"
              :class="drag.rowClasses(module.id, canDrag)"
              :style="canDrag ? drag.rowStyle(module.id) : undefined"
              @pointerdown="onModulePointerDown($event, module.id)"
            >
              <span v-if="canDrag" class="drag-grip" data-drag-handle aria-hidden="true">
                <DragGripIcon />
              </span>
              <span class="module-name">
                {{ module.title }}
                <small v-if="!module.filled">未填写</small>
              </span>
              <div class="module-actions" data-drag-ignore>
                <el-button
                  class="icon-mini-btn"
                  size="small"
                  text
                  native-type="button"
                  :disabled="index === 0 || store.structuralBusy"
                  :aria-label="`上移${module.title}`"
                  :title="`上移${module.title}`"
                  @click="move(module.id, -1)"
                >
                  <el-icon aria-hidden="true"><Top /></el-icon>
                </el-button>
                <el-button
                  class="icon-mini-btn"
                  size="small"
                  text
                  native-type="button"
                  :disabled="index === orderedModules.length - 1 || store.structuralBusy"
                  :aria-label="`下移${module.title}`"
                  :title="`下移${module.title}`"
                  @click="move(module.id, 1)"
                >
                  <el-icon aria-hidden="true"><Bottom /></el-icon>
                </el-button>
                <el-button
                  class="icon-mini-btn"
                  size="small"
                  text
                  native-type="button"
                  :aria-label="`编辑${module.title}`"
                  :title="`编辑${module.title}`"
                  @click="edit(module.tab)"
                >
                  <el-icon aria-hidden="true"><EditPen /></el-icon>
                </el-button>
              </div>
            </li>
          </TransitionGroup>

          <p v-if="store.saveError" class="save-error-row" role="alert">
            {{ store.saveError }}
            <el-button text size="small" type="danger" native-type="button" @click="store.flushPendingSaves()">
              重试保存
            </el-button>
          </p>
          <span class="sr-only" role="status" aria-live="polite" aria-atomic="true">{{ announcement }}</span>
        </section>
      </div>
    </el-popover>
  </fieldset>
</template>

<script setup>
import { computed, ref } from 'vue'
import {
  ArrowDown,
  Operation,
  User,
  Top,
  Bottom,
  EditPen,
  RefreshLeft,
} from '@element-plus/icons-vue'
import { useEditorStore } from '@/stores/editor'
import { useDragReorder } from '@/composables/useDragReorder'
import { moduleTitle, moduleTab } from '@/templates/content'
import { hasRichText } from '@/utils/sanitize'
import { normalizeResumeData } from '@/templates/model'
import { MODULE_TYPE } from '@/models/resume'
import { MODULE_REGISTRY } from '@/templates/modules'
import DragGripIcon from '@/components/common/DragGripIcon.vue'

const store = useEditorStore()
const drag = useDragReorder()
const panelOpen = ref(false)
const announcement = ref('')

const config = computed(() => store.documentConfig)
const orderedModules = computed(() =>
  store.orderedContent.map((row) => ({
    id: row.id,
    title: moduleTitle(row),
    tab: moduleTab(row),
    filled:
      row.moduleType === MODULE_TYPE.CUSTOM
        ? hasRichText(row.moduleData.content)
        : Boolean(MODULE_REGISTRY[row.moduleType]?.visible(normalizeResumeData(store.previewData))),
  })),
)
const canDrag = computed(() => orderedModules.value.length > 1 && !store.structuralBusy)

const fontSize = computed(() =>
  Number(
    (
      parseFloat(config.value.font.size) * (config.value.font.size.endsWith('px') ? 0.75 : 1)
    ).toFixed(2),
  ),
)
const choices = (defaults, current) =>
  [...new Set([...defaults, current])].sort((a, b) => parseFloat(a) - parseFloat(b))
const fontSizes = computed(() => choices([10, 11, 12, 13, 14, 15, 16, 17, 18], fontSize.value))
const lineHeights = computed(() =>
  choices([1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 2, 2.2], config.value.font.lineHeight),
)
const sectionGaps = computed(() =>
  choices(
    ['8px', '12px', '16px', '20px', '24px', '28px', '32px', '36px', '40px'],
    config.value.spacing.sectionGap,
  ),
)
const uniformMargin = computed(() => {
  const values = Object.values(config.value.layout)
  return values.every((value) => value === values[0]) ? parseFloat(values[0]) : ''
})
const margins = computed(() =>
  choices([0, 5, 10, 15, 20, 25, 28], uniformMargin.value).filter((value) => value !== ''),
)

function setMargins(value) {
  store.setPresentation({
    pageMargins: Object.fromEntries(
      ['Top', 'Bottom', 'Left', 'Right'].map((side) => [side, Number(value)]),
    ),
  })
}

function applyLocalModuleOrder(nextItems) {
  const byId = new Map(store.content.map((row) => [row.id, row]))
  nextItems.forEach((mod, idx) => {
    const row = byId.get(mod.id)
    if (row) row.sortOrder = (idx + 1) * 10
  })
}

function reorder(id, index) {
  if (store.structuralBusy) return
  const order = store.orderedContent.map((row) => row.id)
  const previous = order.indexOf(id)
  if (previous < 0 || index < 0 || index >= order.length || previous === index) return
  order.splice(previous, 1)
  order.splice(index, 0, id)
  store.reorderModules(order)
  announcement.value = `已移至第 ${index + 1} 位`
}

function move(id, delta) {
  reorder(id, store.orderedContent.findIndex((row) => row.id === id) + delta)
}

function onModulePointerDown(event, moduleId) {
  if (!canDrag.value) return
  drag.onPointerDown(event, moduleId, {
    enabled: canDrag.value,
    getItems: () => orderedModules.value,
    getKey: (item) => item.id,
    onPreviewOrder: (nextItems) => {
      applyLocalModuleOrder(nextItems)
    },
    onCommit: (finalItems) => {
      store.reorderModules(finalItems.map((item) => item.id))
      announcement.value = '模块顺序已更新'
    },
    onCancel: (initialItems) => {
      applyLocalModuleOrder(initialItems)
    },
  })
}

function edit(tab) {
  store.activeModule = tab
  panelOpen.value = false
}

function resetOrder() {
  if (store.structuralBusy) return
  store.resetOrder()
  announcement.value = '已恢复当前模板的模块顺序'
}
</script>

<style scoped>
.editor-controls {
  display: inline-flex;
  align-items: center;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.layout-trigger {
  gap: var(--space-xs);
}

.layout-popover {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.popover-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-sm);
}

.heading-left {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-sm);
}

.section-heading strong {
  font-size: var(--font-size-body);
  font-weight: 600;
  color: var(--color-text);
}

.typography-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-sm) var(--space-md);
}

.layout-control {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.control-label {
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
}

.popover-divider {
  height: 1px;
  background: var(--color-border);
}

.manager-hint {
  margin: 0;
  font-size: var(--font-size-caption);
  color: var(--color-text-muted);
  line-height: 1.5;
}

.personal-info {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-xs) var(--space-sm);
  border-radius: var(--radius-sm);
  background: var(--color-surface-muted);
  font-size: var(--font-size-description);
  color: var(--color-text-secondary);
}

.personal-info small {
  margin-left: auto;
  font-size: var(--font-size-micro);
  color: var(--color-text-muted);
}

.module-order {
  list-style: none;
  margin: 0;
  padding: var(--space-2xs);
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  max-height: 230px;
  overflow-y: auto;
}

.module-order-item {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  padding: var(--space-xs) var(--space-sm) var(--space-xs) var(--space-xs);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.module-name {
  flex: 1;
  min-width: 0;
  font-size: var(--font-size-description);
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.module-name small {
  margin-left: 6px;
  font-size: var(--font-size-micro);
  color: var(--color-text-muted);
}

.module-actions {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2xs);
}

.icon-mini-btn {
  padding: var(--space-xs);
  height: 28px;
  min-width: 28px;
}

.save-error-row {
  margin: 0;
  font-size: var(--font-size-caption);
  color: var(--color-danger);
}
</style>
