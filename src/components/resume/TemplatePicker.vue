<template>
  <div class="template-catalog">
    <div class="catalog-top">
      <div class="catalog-filters" role="group" aria-label="模板分类">
        <el-button
          v-for="category in categories"
          :key="category"
          class="component-action"
          size="small"
          native-type="button"
          :aria-pressed="filter === category"
          @click="selectCategory(category)"
        >
          {{ category }}
        </el-button>
      </div>
      <div v-if="totalPages > 1" class="catalog-pager" aria-label="模板分页">
        <el-button
          size="small"
          :disabled="page <= 1"
          aria-label="上一页模板"
          @click="page -= 1"
        >
          上一页
        </el-button>
        <span class="catalog-page-indicator">{{ page }} / {{ totalPages }}</span>
        <el-button
          size="small"
          :disabled="page >= totalPages"
          aria-label="下一页模板"
          @click="page += 1"
        >
          下一页
        </el-button>
      </div>
    </div>

    <Transition name="panel-fade" mode="out-in">
      <div
        :key="`${filter}-${page}`"
        class="template-catalog-grid"
        role="group"
        aria-label="选择简历模板"
      >
        <article
          v-for="item in pagedTemplates"
          :key="item.id ?? item.key"
          class="catalog-card"
          :class="{ selected: modelValue === (item.id ?? item.key) }"
        >
          <el-button
            native-type="button"
            class="component-action catalog-choice"
            :aria-pressed="modelValue === (item.id ?? item.key)"
            @click="$emit('update:modelValue', item.id ?? item.key)"
          >
            <div class="catalog-cover">
              <el-image
                v-if="item.thumbnail && !failedImages.has(item.thumbnail)"
                fit="cover"
                :data-image-source="item.thumbnail"
                :src="item.thumbnail"
                :alt="`${item.name}排版预览`"
                loading="lazy"
                width="280"
                height="396"
                @error="failedImages.add(item.thumbnail)"
              />
              <div v-else class="catalog-live" aria-hidden="true">
                <ResumePreview :data="demoFor(item)" :config="item.configJson" />
              </div>
              <el-text v-if="modelValue === (item.id ?? item.key)" class="component-text catalog-selected">
                已选择
              </el-text>
            </div>
            <el-text class="component-text catalog-name">{{ item.name }}</el-text>
            <el-text class="component-text catalog-audience">
              {{ item.configJson?.audience || item.category || '通用求职' }}
            </el-text>
          </el-button>
          <el-button
            native-type="button"
            class="component-action catalog-preview"
            :aria-label="`预览${item.name}`"
            @click="preview = item"
          >
            查看大图
          </el-button>
        </article>
      </div>
    </Transition>

    <el-empty v-if="!templates.length" description="暂时没有可用模板" :image-size="60" />

    <el-dialog
      :model-value="!!preview"
      :title="preview?.name || '模板预览'"
      width="min(860px, 94vw)"
      align-center
      append-to-body
      destroy-on-close
      @close="preview = null"
    >
      <template v-if="preview">
        <el-text tag="p" class="component-text catalog-description">
          {{ preview.configJson?.description }}
          <el-text v-if="!resumeData" class="component-text"> · 以下内容为虚构示例</el-text>
        </el-text>
        <div class="catalog-large">
          <ResumePreview :data="resumeData || demoFor(preview)" :config="preview.configJson" />
        </div>
      </template>
      <template #footer>
        <el-button @click="preview = null">关闭</el-button>
        <el-button type="primary" @click="selectPreview">使用此模板</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import ResumePreview from './ResumePreview.vue'
import { RESUME_DEMO, RESUME_DEMO_EN } from '@/templates/demo'

const props = defineProps({
  templates: { type: Array, default: () => [] },
  modelValue: [Number, String],
  resumeData: { type: Object, default: null },
  pageSize: { type: Number, default: 4 },
})
const emit = defineEmits(['update:modelValue'])

const demoFor = (item) =>
  item?.configJson?.options?.labelLanguage === 'en' ? RESUME_DEMO_EN : RESUME_DEMO
const filter = ref('全部')
const page = ref(1)
const preview = ref(null)
const failedImages = reactive(new Set())

const categories = computed(() => ['全部', ...new Set(props.templates.map((t) => t.category || '通用'))])
const filteredTemplates = computed(() =>
  props.templates.filter((t) => filter.value === '全部' || (t.category || '通用') === filter.value),
)
const totalPages = computed(() => Math.max(1, Math.ceil(filteredTemplates.value.length / props.pageSize)))
const pagedTemplates = computed(() => {
  const start = (page.value - 1) * props.pageSize
  return filteredTemplates.value.slice(start, start + props.pageSize)
})

watch(totalPages, (max) => {
  if (page.value > max) page.value = max
})

function selectCategory(category) {
  filter.value = category
  page.value = 1
}

function selectPreview() {
  if (!preview.value) return
  emit('update:modelValue', preview.value.id ?? preview.value.key)
  preview.value = null
}
</script>

<style scoped>
.catalog-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-sm) var(--space-md);
  margin-bottom: var(--space-md);
}
.catalog-filters {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm);
}
.catalog-filters button[aria-pressed='true'] {
  background: var(--color-primary-soft);
  border-color: var(--color-primary);
  color: var(--color-primary-hover);
  font-weight: 600;
}
.catalog-pager {
  display: inline-flex;
  align-items: center;
  gap: var(--space-sm);
}
.catalog-page-indicator {
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
  min-width: 38px;
  text-align: center;
}
.template-catalog {
  width: 100%;
  min-width: 0;
}
.template-catalog-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-md);
}
.catalog-card {
  min-width: 0;
  border: 1px solid var(--card-border);
  border-radius: var(--card-radius);
  overflow: hidden;
  background: var(--card-bg);
  transition: border-color var(--duration-fast), box-shadow var(--duration-fast);
}
.catalog-card.selected {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 2px var(--color-primary);
}
.catalog-choice {
  border: 0;
  padding: 0 0 var(--space-sm);
  display: block;
  width: 100%;
  height: auto;
  background: transparent;
  text-align: left;
  cursor: pointer;
  color: var(--color-text);
}
.catalog-choice:disabled {
  cursor: not-allowed;
}
.catalog-choice:focus-visible,
.catalog-preview:focus-visible {
  outline: 3px solid var(--color-primary);
  outline-offset: -3px;
}
.catalog-cover {
  aspect-ratio: 210 / 297;
  overflow: hidden;
  position: relative;
  background: var(--color-surface-muted);
  border-bottom: 1px solid var(--card-border);
}
.catalog-cover img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top;
}
.catalog-live {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.catalog-selected {
  position: absolute;
  top: 8px;
  left: 8px;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: var(--font-size-caption);
  line-height: 1.4;
  background: var(--color-primary);
  color: var(--color-surface);
}
.catalog-name {
  display: block;
  margin: var(--space-sm) var(--space-md) 2px;
  font-size: var(--font-size-body);
  font-weight: 600;
}
.catalog-audience {
  display: block;
  margin-inline: var(--space-md);
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
  line-height: 1.5;
}
.catalog-preview {
  width: 100%;
  border: 0;
  border-top: 1px solid var(--color-border);
  border-radius: 0;
  background: var(--color-background);
  color: var(--color-primary);
  font-size: var(--font-size-caption);
  cursor: pointer;
}
.catalog-preview:hover {
  background: var(--color-primary-soft);
}
.catalog-description {
  margin: 0 0 var(--space-md);
  color: var(--color-text-secondary);
  line-height: 1.6;
}
.catalog-large {
  height: 72vh;
  padding: var(--space-md);
  background: var(--color-surface-muted);
  border-radius: var(--radius-sm);
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: none;
}
.catalog-large::-webkit-scrollbar {
  display: none;
}
@media (max-width: 650px) {
  .template-catalog-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-md);
  }
  .catalog-large {
    padding: 6px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .catalog-card {
    transition: none;
  }
}
</style>
