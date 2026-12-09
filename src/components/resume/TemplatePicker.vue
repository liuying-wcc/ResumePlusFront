<template>
  <AppBox class="template-catalog">
    <AppBox class="catalog-filters" role="group" aria-label="模板分类"><el-button class="component-action" v-for="category in categories" :key="category" native-type="button" :aria-pressed="filter === category" @click="filter = category">{{ category }}</el-button></AppBox>
    <AppBox class="template-catalog-grid" role="group" aria-label="选择简历模板">
      <AppBox as="article" v-for="item in filteredTemplates" :key="item.id ?? item.key" class="catalog-card" :class="{ selected: modelValue === (item.id ?? item.key) }">
        <el-button native-type="button" class="component-action catalog-choice" :disabled="locked(item)" :aria-pressed="modelValue === (item.id ?? item.key)" @click="$emit('update:modelValue', item.id ?? item.key)">
          <AppBox class="catalog-cover">
            <el-image fit="cover" :data-image-source="item.thumbnail" v-if="item.thumbnail && !failedImages.has(item.thumbnail)" :src="item.thumbnail" :alt="`${item.name}排版预览`" loading="lazy" width="280" height="396" @error="failedImages.add(item.thumbnail)" />
            <AppBox v-else class="catalog-live" aria-hidden="true"><ResumePreview :data="demoFor(item)" :config="item.configJson" /></AppBox>
            <el-text v-if="modelValue === (item.id ?? item.key)" class="component-text catalog-selected">已选择</el-text>
            <el-text v-if="item.isPremium" class="component-text catalog-vip">VIP{{ locked(item) ? ' · 待解锁' : '' }}</el-text>
          </AppBox>
          <el-text class="component-text catalog-name">{{ item.name }}</el-text>
          <el-text class="component-text catalog-audience">{{ item.configJson?.audience || item.category || '通用求职' }}</el-text>
        </el-button>
        <el-button native-type="button" class="component-action catalog-preview" :aria-label="`预览${item.name}`" @click="preview = item">查看大图</el-button>
      </AppBox>
    </AppBox>
    <el-empty v-if="!templates.length" description="暂时没有可用模板" :image-size="60" />
    <el-dialog :model-value="!!preview" :title="preview?.name || '模板预览'" width="min(940px, 96vw)" append-to-body destroy-on-close @close="preview = null">
      <template v-if="preview">
        <el-text tag="p" class="component-text catalog-description">{{ preview.configJson?.description }}<el-text class="component-text" v-if="!resumeData"> · 以下内容为虚构示例</el-text></el-text>
        <AppBox class="catalog-large"><ResumePreview :data="resumeData || demoFor(preview)" :config="preview.configJson" /></AppBox>
      </template>
      <template #footer>
        <el-button @click="preview = null">关闭</el-button>
        <el-button type="primary" :disabled="preview && locked(preview)" @click="selectPreview">{{ preview && locked(preview) ? 'VIP 会员专享' : '使用此模板' }}</el-button>
      </template>
    </el-dialog>
  </AppBox>
</template>
<script setup>
import { ref, reactive, computed } from 'vue'
import ResumePreview from './ResumePreview.vue'
import { RESUME_DEMO, RESUME_DEMO_EN } from '@/templates/demo'
const props = defineProps({ templates: { type: Array, default: () => [] }, modelValue: [Number, String], canUseAll: { type: Boolean, default: false }, resumeData: { type: Object, default: null } })
const emit = defineEmits(['update:modelValue'])
const demoFor = item => item?.configJson?.options?.labelLanguage === 'en' ? RESUME_DEMO_EN : RESUME_DEMO
const filter = ref('全部')
const categories = computed(() => ['全部', ...new Set(props.templates.map(t => t.category || '通用'))])
const filteredTemplates = computed(() => props.templates.filter(t => filter.value === '全部' || (t.category || '通用') === filter.value))
const preview = ref(null)
const failedImages = reactive(new Set())
const locked = item => item.isPremium && !props.canUseAll
function selectPreview() {
  if (!preview.value || locked(preview.value)) return
  emit('update:modelValue', preview.value.id ?? preview.value.key)
  preview.value = null
}
</script>
<style scoped>
.catalog-filters { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
.catalog-filters button { padding: 8px 14px; border: 1px solid #ccd6df; border-radius: 18px; background: white; cursor: pointer; }
.catalog-filters button[aria-pressed="true"] { background: #19334d; color: white; }
.template-catalog { width: 100%; min-width: 0; }
.template-catalog-grid { display: grid; grid-template-columns: repeat(4,minmax(0,1fr)); gap: 16px; }
.catalog-card { min-width: 0; border: 1px solid var(--color-border,#d9e0e8); border-radius: 8px; overflow: hidden; background: #fff; transition: border-color .18s, box-shadow .18s; }
.catalog-card.selected { border-color: var(--color-primary,#19334d); box-shadow: 0 0 0 2px var(--color-primary,#19334d); }
.catalog-choice { border: 0; padding: 0 0 10px; display: block; width: 100%; background: transparent; text-align: left; cursor: pointer; color: var(--color-text,#263445); }
.catalog-choice:disabled { cursor: not-allowed; }
.catalog-choice:focus-visible,.catalog-preview:focus-visible { outline: 3px solid #2279ac; outline-offset: -3px; }
.catalog-cover { aspect-ratio: 210 / 297; overflow: hidden; position: relative; background: #edf1f5; border-bottom: 1px solid #e4e9ef; }
.catalog-cover img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: top; }
.catalog-live { position: absolute; inset: 0; pointer-events: none; }
.catalog-selected,.catalog-vip { position: absolute; top: 8px; padding: 3px 7px; border-radius: 3px; font-size: 11px; line-height: 1.5; }
.catalog-selected { left: 8px; background: #19334d; color: #fff; }
.catalog-vip { right: 8px; background: #fff0d0; color: #744a09; }
.catalog-name { display: block; margin: 11px 12px 4px; font-size: 15px; font-weight: 600; }
.catalog-audience { display: block; margin-inline: 12px; font-size: 12px; color: var(--color-text-secondary,#526170); line-height: 1.6; }
.catalog-preview { width: 100%; min-height: 36px; border: 0; border-top: 1px solid #e9edf2; background: #f8fafc; color: #244d70; font-size: 12px; cursor: pointer; }
.catalog-preview:hover { background: #edf3f8; }
.catalog-description { margin: 0 0 16px; color: #526170; line-height: 1.7; }
.catalog-large { max-height: 70vh; overflow: auto; padding: 20px; background: #e9eef3; }
@media(max-width:650px) { .template-catalog-grid { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 12px; } .catalog-large { padding: 6px; } }
@media(prefers-reduced-motion:reduce) { .catalog-card { transition: none; } }
</style>
