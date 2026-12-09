<template>
  <AppBox as="fieldset" class="editor-controls" :disabled="!store.hydrated" aria-label="简历模块与排版">
    <el-popover
      v-model:visible="managerOpen"
      trigger="click"
      placement="bottom-start"
      :width="340"
      :popper-style="{ maxWidth: 'calc(100vw - 24px)' }"
    >
      <template #reference>
        <el-button
          class="component-action module-trigger"
          native-type="button"
          :aria-expanded="managerOpen"
          aria-haspopup="dialog"
        >
          <el-icon aria-hidden="true"><Operation /></el-icon>
          模块管理
          <el-icon aria-hidden="true"><ArrowDown /></el-icon>
        </el-button>
      </template>
      <AppBox
        class="module-manager"
        role="dialog"
        aria-label="模块管理"
        @keydown.esc="managerOpen = false"
      >
        <AppBox class="manager-heading"><el-text class="component-text" tag="strong">模块顺序</el-text><el-text class="component-text">即时应用 · 自动保存</el-text></AppBox>
        <el-text tag="p" class="component-text manager-hint">拖动模块，或使用上下按钮调整顺序。</el-text>
        <AppBox class="personal-info">
          <el-icon aria-hidden="true"><User /></el-icon><el-text class="component-text">个人信息</el-text
          ><el-text class="component-text" tag="small">固定于页首或侧栏</el-text>
        </AppBox>
        <AppList as="ol" class="module-order" aria-label="简历内容模块排序">
          <AppListItem
            v-for="(module, index) in orderedModules"
            :key="module.id"
            draggable="true"
            :class="{
              dragging: draggedType === module.id,
              'drop-target': dropTarget === module.id && draggedType !== module.id,
            }"
            @dragstart="startDrag($event, module.id)"
            @dragover.prevent="dropTarget = module.id"
            @drop.prevent="drop(module.id)"
            @dragend="endDrag"
          >
            <el-icon class="drag-handle" aria-hidden="true"><Rank /></el-icon>
            <el-text class="component-text module-name"
              >{{ module.title }}<el-text class="component-text" tag="small" v-if="!module.filled">未填写</el-text></el-text
            >
            <AppBox class="module-actions">
              <el-button class="component-action"
                native-type="button"
                :disabled="index === 0"
                :aria-label="`上移${module.title}`"
                :title="`上移${module.title}`"
                @click="move(module.id, -1)"
              >
                <el-icon aria-hidden="true"><Top /></el-icon>
              </el-button>
              <el-button class="component-action"
                native-type="button"
                :disabled="index === orderedModules.length - 1"
                :aria-label="`下移${module.title}`"
                :title="`下移${module.title}`"
                @click="move(module.id, 1)"
              >
                <el-icon aria-hidden="true"><Bottom /></el-icon>
              </el-button>
              <el-button class="component-action"
                native-type="button"
                :aria-label="`编辑${module.title}`"
                :title="`编辑${module.title}`"
                @click="edit(module.tab)"
              >
                <el-icon aria-hidden="true"><EditPen /></el-icon>
              </el-button>
            </AppBox>
          </AppListItem>
        </AppList>
        <el-text class="component-text" tag="p" v-if="store.saveError" role="alert">
          {{ store.saveError }}
          <el-button class="component-action" native-type="button" @click="store.flushPendingSaves()">重试保存</el-button>
        </el-text>
        <el-text tag="p" class="component-text manager-footnote">
          除个人信息外，所有模块均展示在主内容区；未填写的模块不显示在简历中。
        </el-text>
        <el-button class="component-action reset-order" native-type="button" @click="resetOrder">恢复模板顺序</el-button>
        <el-text class="component-text sr-only" role="status" aria-live="polite" aria-atomic="true">{{
          announcement
        }}</el-text>
      </AppBox>
    </el-popover>

    <el-text class="component-text controls-divider" aria-hidden="true" />
    <AppLabel class="layout-control"
      ><el-text class="component-text">字号</el-text
      ><el-select class="layout-select" :disabled="!store.hydrated"
        :model-value="fontSize"
        aria-label="正文字号"
        @update:model-value="store.setPresentation({ fontSize: `${$event}pt` })"
      >
        <el-option v-for="size in fontSizes" :key="size" :value="size" :label="`${size} pt`" />
      </el-select></AppLabel
    >
    <AppLabel class="layout-control"
      ><el-text class="component-text">行距</el-text
      ><el-select class="layout-select" :disabled="!store.hydrated"
        :model-value="config.font.lineHeight"
        aria-label="正文行距"
        @update:model-value="store.setPresentation({ lineHeight: Number($event) })"
      >
        <el-option v-for="value in lineHeights" :key="value" :value="value" :label="`${value} 倍`" />
      </el-select></AppLabel
    >
    <AppLabel class="layout-control"
      ><el-text class="component-text">模块间距</el-text
      ><el-select class="layout-select" :disabled="!store.hydrated"
        :model-value="config.spacing.sectionGap"
        aria-label="模块间距"
        @update:model-value="store.setPresentation({ sectionGap: $event })"
      >
        <el-option v-for="gap in sectionGaps" :key="gap" :value="gap" :label="gap" />
      </el-select></AppLabel
    >
    <AppLabel class="layout-control"
      ><el-text class="component-text">页边距</el-text
      ><el-select class="layout-select" :disabled="!store.hydrated" :model-value="uniformMargin" aria-label="页边距" @update:model-value="setMargins($event)">
        <el-option v-if="uniformMargin === ''" value="" label="自定义" disabled />
        <el-option v-for="margin in margins" :key="margin" :value="margin" :label="`${margin} mm`" />
      </el-select></AppLabel
    >
    <el-button
      class="component-action reset-typography"
      native-type="button"
      title="恢复当前模板的字号、行距、间距和页边距"
      aria-label="恢复模板排版"
      @click="store.resetTypography()"
    >
      <el-icon aria-hidden="true"><RefreshLeft /></el-icon>
    </el-button>
  </AppBox>
</template>

<script setup>
import { computed, ref } from 'vue'
import {
  ArrowDown,
  Operation,
  User,
  Rank,
  Top,
  Bottom,
  EditPen,
  RefreshLeft,
} from '@element-plus/icons-vue'
import { useEditorStore } from '@/stores/editor'
import { moduleTitle, moduleTab } from '@/templates/content'
import { hasRichText } from '@/utils/sanitize'
import { normalizeResumeData } from '@/templates/model'
import { MODULE_REGISTRY } from '@/templates/modules'

const store = useEditorStore()
const managerOpen = ref(false)
const draggedType = ref(null)
const dropTarget = ref(null)
const announcement = ref('')
const config = computed(() => store.documentConfig)
const orderedModules = computed(() =>
  store.orderedContent.map((row) => ({
    id: row.id,
    title: moduleTitle(row),
    tab: moduleTab(row),
    filled:
      row.moduleType === 6
        ? hasRichText(row.moduleData.content)
        : Boolean(MODULE_REGISTRY[row.moduleType]?.visible(normalizeResumeData(store.previewData))),
  })),
)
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
function reorder(id, index) {
  const order = store.orderedContent.map((row) => row.id),
    previous = order.indexOf(id)
  if (previous < 0 || index < 0 || index >= order.length || previous === index) return
  order.splice(previous, 1)
  order.splice(index, 0, id)
  store.reorderModules(order)
  announcement.value = `已移至第 ${index + 1} 位`
}
function move(id, delta) {
  reorder(id, store.orderedContent.findIndex((row) => row.id === id) + delta)
}
function startDrag(event, type) {
  if (event.target.closest('button')) {
    event.preventDefault()
    return
  }
  draggedType.value = type
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('text/plain', String(type))
}
function endDrag() {
  draggedType.value = null
  dropTarget.value = null
}
function drop(type) {
  if (draggedType.value != null)
    reorder(
      draggedType.value,
      store.orderedContent.findIndex((row) => row.id === type),
    )
  endDrag()
}
function edit(tab) {
  store.activeModule = tab
  managerOpen.value = false
}
function resetOrder() {
  store.resetOrder()
  announcement.value = '已恢复当前模板的模块顺序'
}
</script>

<style scoped>
.editor-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}
.module-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 36px;
  padding: 0 10px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface, #fff);
  color: var(--color-text);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.module-trigger[aria-expanded='true'],
.module-trigger:hover {
  color: var(--color-primary);
  background: var(--color-primary-soft);
  border-color: var(--color-primary);
}
.controls-divider {
  height: 24px;
  width: 1px;
  background: var(--color-border);
}
.layout-control {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--color-text-secondary);
  font-size: 12px;
  white-space: nowrap;
}
.layout-control .layout-select { width:100px; font-variant-numeric:tabular-nums; }
button:focus-visible,
.layout-select:focus-within {
  outline: 2px solid var(--color-primary);
  outline-offset: 3px;
}
.reset-typography {
  display: grid;
  place-items: center;
  width: 32px;
  height: 36px;
  padding: 0;
  background: transparent;
  border: 0;
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  cursor: pointer;
}
.reset-typography:hover {
  background: var(--color-primary-soft);
  color: var(--color-primary);
}
fieldset:disabled {
  opacity: 0.5;
}
.manager-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  color: var(--color-text);
  font-size: 15px;
}
.manager-heading span {
  color: var(--color-text-secondary);
  font-size: 12px;
}
.manager-hint,
.manager-footnote {
  margin: 8px 0 14px;
  color: var(--color-text-secondary);
  font-size: 12px;
  line-height: 1.7;
}
.personal-info {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 10px;
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text);
  font-size: 13px;
}
.personal-info small {
  margin-left: auto;
  color: var(--color-text-secondary);
  font-size: 12px;
}
.module-order {
  display: grid;
  gap: 8px;
  margin: 12px 0;
  padding: 0;
  list-style: none;
}
.module-order li {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 8px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface-muted);
  cursor: grab;
}
.module-order li.dragging {
  opacity: 0.45;
}
.module-order li.drop-target {
  border-color: var(--color-primary);
  box-shadow: 0 -2px 0 var(--color-primary);
}
.drag-handle {
  color: var(--color-text-secondary);
  flex-shrink: 0;
}
.module-name {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  flex: 1;
  color: var(--color-text);
  font-size: 13px;
}
.module-name small {
  font-size: 11px;
  color: var(--color-text-secondary);
}
.module-actions {
  display: flex;
  gap: 4px;
}
.module-actions button {
  display: grid;
  place-items: center;
  width: 28px;
  height: 30px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--color-text-secondary);
  cursor: pointer;
}
.module-actions button:hover:not(:disabled) {
  background: var(--color-primary-soft);
  color: var(--color-primary);
}
.module-actions button:disabled {
  opacity: 0.3;
  cursor: default;
}
.reset-order {
  width: 100%;
  min-height: 34px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface, #fff);
  color: var(--color-text-secondary);
  cursor: pointer;
}
.reset-order:hover {
  color: var(--color-primary);
  border-color: var(--color-primary);
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
@media (max-width: 600px) {
  .editor-controls {
    gap: 8px;
    width: 100%;
  }
  .controls-divider {
    display: none;
  }
  .layout-control {
    flex: 1 0 auto;
    justify-content: space-between;
  }
  .layout-control .layout-select {
    font-size: 16px;
  }
}
</style>
