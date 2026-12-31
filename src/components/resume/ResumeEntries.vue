<template>
  <div>
    <article
      v-for="(item, index) in items"
      :key="index"
      class="resume-entry"
      data-resume-block="entry"
      :class="[{ 'has-date': entryDate(item) }, `entry-${kind}`]"
    >
      <div class="entry-content">
        <div v-if="entryTitle(item) || entryDate(item)" class="entry-heading">
          <h3 v-if="entryTitle(item)" class="entry-name">{{ entryTitle(item) }}</h3>
          <el-text tag="p" v-if="entryDate(item)" class="component-text entry-date">
            {{ entryDate(item) }}
          </el-text>
        </div>

        <el-text tag="p" v-if="entrySubtitle(item)" class="component-text entry-sub">
          {{ entrySubtitle(item) }}
        </el-text>

        <el-text tag="p" v-if="entryLinks(item)" class="component-text entry-url">
          {{ entryLinks(item) }}
        </el-text>

        <!-- 教育经历选填详情：GPA / 专业排名 / 主修课程 -->
        <template v-if="kind === 'edu'">
          <el-text tag="p" v-if="eduMetrics(item)" class="component-text entry-desc">
            {{ eduMetrics(item) }}
          </el-text>
          <el-text tag="p" v-if="item.courses?.trim()" class="component-text entry-desc">
            {{ language === 'en' ? 'Courses: ' : '主修课程：' }}{{ item.courses.trim() }}
          </el-text>
        </template>

        <!-- 工作 / 实习 / 项目技术栈 -->
        <el-text
          tag="p"
          v-if="(kind === 'work' || kind === 'intern' || kind === 'project') && item.techStack?.length"
          class="component-text entry-sub"
        >
          {{ language === 'en' ? 'Tech Stack: ' : '技术栈：' }}{{ item.techStack.join(' / ') }}
        </el-text>

        <!-- 项目描述 / 开源贡献描述 -->
        <div
          v-if="(kind === 'project' || kind === 'opensource') && hasRichText(item.description)"
          class="entry-desc rich-content"
          v-html="sanitizeHtml(item.description, true)"
        />

        <!-- 工作 / 实习职责与成果 或 项目亮点（统一富文本列表） -->
        <ul v-if="entryList(item).length" class="entry-highlights">
          <li
            v-for="(html, i) in entryList(item)"
            :key="i"
            class="rich-content"
            v-html="sanitizeHtml(html, true)"
          />
        </ul>
      </div>
    </article>
  </div>
</template>

<script setup>
import { sanitizeHtml, hasRichText } from '@/utils/sanitize'
import { dateRange } from '@/templates/model'

const props = defineProps({
  items: { type: Array, default: () => [] },
  kind: String,
  language: String,
})

function entryDate(item) {
  if (props.kind === 'opensource') return (item.date || '').replace(/-/g, '.')
  return dateRange(item.startDate, item.endDate, props.language, {
    isCurrent: !!item.isCurrent,
    expectedGraduation: !!item.expectedGraduation,
  })
}

function entryTitle(item) {
  if (props.kind === 'work' || props.kind === 'intern') return item.company
  if (props.kind === 'edu') return item.school
  if (props.kind === 'opensource') return item.projectName
  return item.name
}

function entrySubtitle(item) {
  if (props.kind === 'work' || props.kind === 'intern') {
    return [item.role, item.department].filter(Boolean).join(' · ')
  }
  if (props.kind === 'edu') {
    return [item.major, item.degree, item.studyType].filter(Boolean).join(' · ')
  }
  if (props.kind === 'project') {
    return item.role || ''
  }
  return ''
}

function entryLinks(item) {
  if (props.kind === 'project') return item.link || ''
  if (props.kind === 'opensource') {
    return [item.projectUrl, item.contributionUrl].filter(Boolean).join('  |  ')
  }
  return ''
}

function eduMetrics(item) {
  const parts = []
  if (item.gpa?.trim()) parts.push(`GPA ${item.gpa.trim()}`)
  if (item.rank?.trim()) {
    parts.push(`${props.language === 'en' ? 'Rank' : '专业排名'} ${item.rank.trim()}`)
  }
  return parts.join(' · ')
}

function entryList(item) {
  if (props.kind === 'work' || props.kind === 'intern') return item.bullets || []
  if (props.kind === 'project') return item.highlights || []
  return []
}
</script>
