<template>
  <div class="resume-sections">

    <!-- 工作经历 -->
    <section v-if="work.length" class="resume-section">
      <h2 class="section-title">工作经历</h2>
      <div v-for="(item, i) in work" :key="i" class="entry">
        <div class="entry-head">
          <span class="entry-name">{{ item.company }}</span>
          <span class="entry-date">{{ item.startDate }} ~ {{ item.endDate }}</span>
        </div>
        <div v-if="item.position" class="entry-sub">{{ item.position }}</div>
        <div v-if="hasRichText(item.description)" class="entry-desc rich-content" v-html="sanitizeHtml(item.description)"></div>
      </div>
    </section>

    <!-- 教育经历 -->
    <section v-if="edu.length || hasRichText(educationHonors)" class="resume-section">
      <h2 class="section-title">教育经历</h2>
      <div v-for="(item, i) in edu" :key="i" class="entry">
        <div class="entry-head">
          <span class="entry-name">{{ item.school }}</span>
          <span class="entry-date">{{ item.startDate }} ~ {{ item.endDate }}</span>
        </div>
        <div v-if="item.major || item.degree || item.studyType" class="entry-sub">
          {{ [item.major, item.degree, item.studyType].filter(Boolean).join(' · ') }}
        </div>
      </div>
      <div v-if="hasRichText(educationHonors)" class="entry-desc rich-content" v-html="sanitizeHtml(educationHonors)"></div>
    </section>

    <!-- 项目经历 -->
    <section v-if="project.length" class="resume-section">
      <h2 class="section-title">项目经历</h2>
      <div v-for="(item, i) in project" :key="i" class="entry">
        <div class="entry-head">
          <span class="entry-name">{{ item.name }}</span>
          <span v-if="item.role" class="entry-sub-inline">{{ item.role }}</span>
        </div>
        <div v-if="item.url" class="entry-url">{{ item.url }}</div>
        <div v-if="hasRichText(item.description)" class="entry-desc rich-content" v-html="sanitizeHtml(item.description)"></div>
        <ul v-if="item.highlights && item.highlights.length" class="entry-list">
          <li v-for="(h, j) in item.highlights" :key="j" v-show="h">{{ h }}</li>
        </ul>
      </div>
    </section>

    <!-- 专业技能 -->
    <section v-if="skill.length" class="resume-section">
      <h2 class="section-title">专业技能</h2>
      <div v-for="(item, i) in skill" :key="i" class="skill-block">
        <div v-if="item.category" class="skill-category">{{ item.category }}</div>
        <div v-for="(s, j) in (item.skills || [])" :key="j" v-show="s.name" class="skill-item">
          <span class="skill-name">{{ s.name }}</span>
          <div class="skill-bar">
            <div class="skill-fill" :style="{ width: `${(s.level || 0) * 20}%` }"></div>
          </div>
        </div>
      </div>
    </section>

    <!-- 自定义模块 -->
    <section v-if="custom.length" class="resume-section">
      <h2 class="section-title">自定义模块</h2>
      <div v-for="(item, i) in custom" :key="i" class="entry" v-show="item.title || item.content">
        <div v-if="item.title" class="entry-name">{{ item.title }}</div>
        <div v-if="hasRichText(item.content)" class="entry-desc rich-content" v-html="sanitizeHtml(item.content)"></div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { sanitizeHtml, hasRichText } from '@/utils/sanitize'
import '@/assets/rich-text.css'

defineProps({
  work: { type: Array, default: () => [] },
  edu: { type: Array, default: () => [] },
  educationHonors: { type: String, default: '' },
  project: { type: Array, default: () => [] },
  skill: { type: Array, default: () => [] },
  custom: { type: Array, default: () => [] },
})
</script>

<style scoped>
.resume-section {
  margin-bottom: 16px;
}

.section-title {
  margin: 0 0 8px;
  font-size: var(--section-title-size);
  font-weight: 600;
  color: var(--color-section-title);
  border-bottom: var(--section-title-border);
  padding-bottom: 4px;
}

.entry {
  margin-bottom: 10px;
}

.entry-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
}

.entry-name {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
  font-weight: 600;
  font-size: 14px;
  color: #333;
}

.entry-date {
  flex-shrink: 0;
  font-size: 12px;
  color: #999;
}

.entry-sub {
  font-size: 13px;
  color: #666;
  margin-top: 2px;
}

.entry-sub-inline {
  font-size: 12px;
  color: #888;
}

.entry-desc {
  margin: 4px 0 0;
  font-size: 13px;
  color: #555;
  white-space: pre-wrap;
  line-height: 1.6;
}

.entry-tech {
  font-size: 12px;
  color: var(--color-section-title);
  margin-top: 3px;
}

.entry-list {
  margin: 4px 0 0;
  padding-left: 18px;
  font-size: 13px;
  color: #555;
}

.entry-list li {
  margin-bottom: 2px;
}

.entry-url {
  font-size: 12px;
  color: var(--color-primary);
  margin-top: 3px;
  word-break: break-all;
}

.skill-block {
  margin-bottom: 8px;
}

.skill-category {
  font-weight: 600;
  font-size: 13px;
  color: #333;
  margin-bottom: 4px;
}

.skill-item {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 4px;
}

.skill-name {
  flex: 0 0 120px;
  font-size: 13px;
  color: #444;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.skill-bar {
  flex: 1;
  height: 6px;
  background: #eee;
  border-radius: 3px;
  overflow: hidden;
}

.skill-fill {
  height: 100%;
  background: var(--color-primary);
  border-radius: 3px;
}
</style>
