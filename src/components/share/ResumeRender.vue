<template>
  <div class="preview-canvas">
    <div class="a4-page" :class="layoutClass" :style="pageStyle">
      <!-- ===== 侧边栏双栏布局 ===== -->
      <template v-if="isSidebar">
        <aside class="rt-sidebar">
          <h1 class="rt-sb-name">{{ basic.name || '你的姓名' }}</h1>
          <div v-if="basic.title" class="rt-sb-sub">{{ basic.title }}</div>
          <div v-if="hasIntent" class="rt-sb-text">{{ intentText }}</div>
          <div v-if="hasContact" class="rt-sb-contact">
            <div v-if="basic.phone">{{ basic.phone }}</div>
            <div v-if="basic.email">{{ basic.email }}</div>
            <div v-if="basic.location">{{ basic.location }}</div>
          </div>
          <p v-if="basic.summary" class="rt-sb-summary">{{ basic.summary }}</p>

          <div v-if="skill.length" class="rt-sb-block">
            <h3 class="rt-sb-head">专业技能</h3>
            <div v-for="(item, i) in skill" :key="i" class="rt-sb-skill">
              <div v-if="item.category" class="rt-sb-cat">{{ item.category }}</div>
              <div v-for="(s, j) in (item.skills || [])" :key="j" v-show="s.name" class="rt-sb-line">
                <span class="rt-sb-skillname">{{ s.name }}</span>
                <div class="rt-sb-bar">
                  <div class="rt-sb-fill" :style="{ width: `${(s.level || 0) * 20}%` }"></div>
                </div>
              </div>
            </div>
          </div>

          <div v-if="custom.length" class="rt-sb-block">
            <h3 class="rt-sb-head">自定义</h3>
            <div v-for="(item, i) in custom" :key="i" v-show="item.title || item.content" class="rt-sb-entry">
              <div v-if="item.title" class="rt-sb-cat">{{ item.title }}</div>
              <div v-if="item.content" class="rt-sb-custom" v-html="sanitizeHtml(item.content)"></div>
            </div>
          </div>
        </aside>

        <main class="rt-main">
          <ResumeSections :work="work" :edu="edu" :project="project" />
        </main>
      </template>

      <!-- ===== 经典单栏 / 顶部横幅 ===== -->
      <template v-else>
        <header :class="['resume-header', isBanner ? 'rt-banner' : '']">
          <h1 class="resume-name">{{ basic.name || '你的姓名' }}</h1>
          <div v-if="basic.title" class="resume-title">{{ basic.title }}</div>
          <div v-if="hasIntent" class="resume-intent">{{ intentText }}</div>
          <div v-if="hasContact" class="resume-contact">
            <span v-if="basic.phone">{{ basic.phone }}</span>
            <span v-if="basic.email">{{ basic.email }}</span>
            <span v-if="basic.location">{{ basic.location }}</span>
          </div>
        </header>

        <ResumeSections
          :summary="basic.summary"
          :work="work"
          :edu="edu"
          :project="project"
          :skill="skill"
          :custom="custom"
        />
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { sanitizeHtml } from '@/utils/sanitize'
import ResumeSections from './ResumeSections.vue'

const props = defineProps({
  basic: { type: Object, default: () => ({}) },
  work: { type: Array, default: () => [] },
  edu: { type: Array, default: () => [] },
  project: { type: Array, default: () => [] },
  skill: { type: Array, default: () => [] },
  custom: { type: Array, default: () => [] },
  /** 模板样式配置（configJson）→ CSS 变量换肤 + 布局 */
  templateConfig: { type: Object, default: null },
})

const layout = computed(() => props.templateConfig?.layoutType || 'classic')
const isSidebar = computed(() => layout.value === 'sidebar')
const isBanner = computed(() => layout.value === 'banner')
const layoutClass = computed(() => 'layout-' + layout.value)

const hasContact = computed(() => props.basic.phone || props.basic.email || props.basic.location)
const hasIntent = computed(() => {
  const it = props.basic.intent || {}
  return it.position || it.salary || it.city || it.status
})
const intentText = computed(() => {
  const it = props.basic.intent || {}
  return [it.position, it.salary, it.city, it.status].filter(Boolean).join(' · ')
})

const pageStyle = computed(() => {
  const c = props.templateConfig || {}
  const font = c.font || {}
  const colors = c.colors || {}
  const layoutCfg = c.layout || {}
  const section = c.section || {}

  return {
    fontFamily: font.family || `'PingFang SC', 'Microsoft YaHei', sans-serif`,
    fontSize: font.size || '14px',
    lineHeight: font.lineHeight || 1.6,
    color: colors.text || '#333333',
    background: colors.background || '#ffffff',
    padding: `${layoutCfg.marginTop || '20mm'} ${layoutCfg.marginRight || '20mm'} ${layoutCfg.marginBottom || '15mm'} ${layoutCfg.marginLeft || '20mm'}`,
    '--color-primary': colors.primary || '#1f4e79',
    '--color-section-title': colors.sectionTitle || colors.primary || '#1f4e79',
    '--section-title-size': section.titleFontSize || '16px',
    '--section-title-border': section.titleBorderBottom || `2px solid ${colors.primary || '#1f4e79'}`,
    // 侧栏/横幅背景（默认取主色）
    '--color-header-bg': colors.headerBg || colors.primary || '#1f4e79',
  }
})
</script>

<style scoped>
.preview-canvas {
  width: 100%;
  max-width: 794px;
}

.a4-page {
  width: 210mm;
  min-height: 297mm;
  background: #fff;
  box-shadow: 0 2px 16px rgba(0, 0, 0, 0.1);
  box-sizing: border-box;
  margin: 0 auto;
}

/* ---------- 头部（经典 / 横幅） ---------- */
.resume-header {
  margin-bottom: 12px;
}

.rt-banner {
  background: var(--color-header-bg);
  color: #fff;
  padding: 20px 24px;
  margin: -4mm -4mm 14mm;
  border-radius: 6px;
}

.rt-banner .resume-name {
  color: #fff;
}

.rt-banner .resume-title {
  color: rgba(255, 255, 255, 0.92);
}

.rt-banner .resume-intent,
.rt-banner .resume-contact {
  color: rgba(255, 255, 255, 0.85);
}

.resume-name {
  margin: 0 0 4px;
  font-size: 24px;
  font-weight: 700;
  color: var(--color-primary);
}

.resume-title {
  font-size: 15px;
  color: #666;
  margin-bottom: 6px;
}

.resume-intent {
  font-size: 13px;
  color: #555;
  margin-bottom: 6px;
}

.resume-contact {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 12px;
  color: #888;
}

/* ---------- 侧边栏双栏布局 ---------- */
.a4-page.layout-sidebar {
  display: flex;
  padding: 0 !important;
}

.rt-sidebar {
  width: 220px;
  flex-shrink: 0;
  background: var(--color-header-bg);
  color: rgba(255, 255, 255, 0.92);
  padding: 22px 18px;
  box-sizing: border-box;
}

.rt-sb-name {
  margin: 0 0 6px;
  font-size: 22px;
  color: #fff;
}

.rt-sb-sub {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.92);
  margin-bottom: 8px;
}

.rt-sb-text {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.85);
  margin-bottom: 6px;
}

.rt-sb-contact {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.85);
  margin-bottom: 8px;
  word-break: break-all;
}

.rt-sb-summary {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.9);
  line-height: 1.6;
  margin: 10px 0;
  white-space: pre-wrap;
}

.rt-sb-block {
  margin-top: 14px;
}

.rt-sb-head {
  margin: 0 0 8px;
  font-size: 14px;
  color: #fff;
  border-bottom: 1px solid rgba(255, 255, 255, 0.35);
  padding-bottom: 4px;
}

.rt-sb-skill {
  margin-bottom: 6px;
}

.rt-sb-cat {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.95);
  font-weight: 600;
  margin-bottom: 3px;
}

.rt-sb-line {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}

.rt-sb-skillname {
  flex: 0 0 64px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.9);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.rt-sb-bar {
  flex: 1;
  height: 5px;
  background: rgba(255, 255, 255, 0.3);
  border-radius: 3px;
  overflow: hidden;
}

.rt-sb-fill {
  height: 100%;
  background: #fff;
  border-radius: 3px;
}

.rt-sb-entry {
  margin-bottom: 6px;
}

.rt-sb-custom {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.9);
  line-height: 1.6;
}

.rt-main {
  flex: 1;
  min-width: 0;
  padding: 22px 26px;
  box-sizing: border-box;
}
</style>
