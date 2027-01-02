<template>
  <div class="step-editor">
    <!-- 1. BASIC 求职意向（自动提取岗位信息，零 AI） -->
    <div v-if="stepKey === 'BASIC'" class="basic-intent-grid">
      <div class="field-item">
        <label class="field-label">期望职位</label>
        <el-input v-model="draft.intent.position" placeholder="如：后端开发工程师" maxlength="80" />
      </div>
      <div class="field-item">
        <label class="field-label">期望城市</label>
        <el-input v-model="draft.intent.city" placeholder="如：上海" maxlength="40" />
      </div>
      <div class="field-item">
        <label class="field-label">期望薪资</label>
        <el-input v-model="draft.intent.salary" placeholder="如：400元/天 或面议" maxlength="40" />
      </div>
      <div class="field-item">
        <label class="field-label">求职状态</label>
        <el-input v-model="draft.intent.status" placeholder="如：随时到岗 / 每周到岗4天" maxlength="40" />
      </div>
    </div>

    <!-- 2. SKILL 岗位缺口提醒 + 分组编辑 + 手动/基础库追加 -->
    <template v-else-if="stepKey === 'SKILL'">
      <FeedbackBanner
        v-if="missingSkills.length"
        tone="warning"
        compact
        title="岗位要求提醒（未写入简历）"
        :description="`岗位要求提及 ${missingSkills.join('、')}，当前素材中暂未体现，如有掌握可在下方手动补充。`"
      />

      <StatePanel
        v-if="!draft?.items?.length"
        variant="empty"
        title="暂无专业技能条目"
        description="你可以手动新增一条技能，或直接从基础简历技能库追加。"
      />

      <div v-else class="draft-cards">
        <article
          v-for="(item, idx) in draft.items"
          :key="item._uid"
          class="draft-card"
          :class="{
            'is-featured': item.priority === 'primary' && item._checked,
            'is-unchecked': !item._checked,
          }"
        >
          <header class="draft-card-head">
            <div class="card-head-left">
              <el-checkbox v-model="item._checked" />
              <div class="card-title-block">
                <div class="card-title-row">
                  <span class="card-title">{{ item.name || `技能方向 ${idx + 1}` }}</span>
                  <span v-if="item.priority === 'primary'" class="tier-badge is-primary">核心要求</span>
                  <span v-else-if="item.priority === 'secondary'" class="tier-badge is-secondary">加分补充</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              class="card-edit-btn"
              :class="{ 'is-active': item._expanded }"
              @click="item._expanded = !item._expanded"
            >
              <el-icon :size="13"><Check v-if="item._expanded" /><EditPen v-else /></el-icon>
              <span>{{ item._expanded ? '完成编辑' : '编辑' }}</span>
            </button>
          </header>

          <div
            v-if="!item._expanded"
            class="skill-body rich-preview workbench-rich-text"
            v-html="safeHtml(stripDuplicateSkillPrefix(item.name, item.content))"
          />
          <div v-else class="edit-stack">
            <el-input
              v-model="item.name"
              size="small"
              placeholder="分组名称（选填，写入简历时会自动加粗前置，正文无需重复）"
              maxlength="60"
            />
            <CompactRichInput
              v-model="item.content"
              placeholder="输入该方向掌握的技能与熟练程度…"
              removable
              @remove="removeDraftItem(idx)"
            />
          </div>
        </article>
      </div>

      <div class="skill-actions">
        <el-button size="small" @click="emit('add-skill')">+ 新增一条技能</el-button>
        <el-dropdown v-if="rawSkillItems.length" trigger="click" @command="handleAppendRawSkill">
          <el-button text size="small">从基础简历追加</el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item
                v-for="entry in rawSkillItems"
                :key="entry.id"
                :command="entry"
              >
                {{ skillOptionLabel(entry) }}
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </template>

    <!-- 3. 其余模块空列表兜底 -->
    <StatePanel
      v-else-if="!draft?.items?.length"
      variant="empty"
      :title="`暂无可写入的${stepLabel}内容`"
      description="当前模块暂无匹配的素材，你可以跳过此步，稍后在编辑器中手动补充。"
    />

    <!-- 4. SUMMARY / HONORS 零 AI 快选列表 -->
    <div v-else-if="stepKey === 'SUMMARY' || stepKey === 'HONORS'" class="draft-cards">
      <article
        v-for="(item, idx) in draft.items"
        :key="item._uid"
        class="draft-card"
        :class="{ 'is-unchecked': !item._checked }"
      >
        <header class="draft-card-head">
          <div class="card-head-left">
            <el-checkbox v-model="item._checked" />
            <div class="card-title-block">
              <div class="card-title-row">
                <span class="card-title">{{ `${stepLabel} ${idx + 1}` }}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            class="card-edit-btn"
            :class="{ 'is-active': item._expanded }"
            @click="item._expanded = !item._expanded"
          >
            <el-icon :size="13"><Check v-if="item._expanded" /><EditPen v-else /></el-icon>
            <span>{{ item._expanded ? '完成编辑' : '编辑' }}</span>
          </button>
        </header>

        <div v-if="!item._expanded" class="skill-body rich-preview workbench-rich-text" v-html="safeHtml(item.content)" />
        <div v-else class="edit-stack">
          <el-input
            v-if="stepKey === 'HONORS'"
            :model-value="honorPlainText(item)"
            type="textarea"
            :autosize="{ minRows: 1, maxRows: 2 }"
            resize="none"
            maxlength="200"
            placeholder="例如：全国大学生数学建模竞赛二等奖（2024.11）"
            @update:model-value="(val) => updateHonorPlain(item, val)"
          />
          <CompactRichInput v-else v-model="item.content" :placeholder="`编辑${stepLabel}内容…`" />
        </div>
      </article>
    </div>

    <!-- 5. 教育经历 EDU（零 AI 快选，最高学历默认置顶） -->
    <div v-else-if="stepKey === 'EDU'" class="draft-cards">
      <article
        v-for="item in draft.items"
        :key="item._uid"
        class="draft-card"
        :class="{
          'is-featured': item._highest && item._checked,
          'is-unchecked': !item._checked,
        }"
      >
        <header class="draft-card-head">
          <div class="card-head-left">
            <el-checkbox v-model="item._checked" />
            <div class="card-title-block">
              <div class="card-title-row">
                <span class="card-title">{{ item.school || '未填院校' }}</span>
                <span v-if="item._highest" class="tier-badge is-primary">最高学历</span>
              </div>
              <p class="card-meta">
                {{ [item.major, item.degree, item.studyType, formatPeriod(item.startDate, item.endDate, item.expectedGraduation)].filter(Boolean).join(' · ') }}
              </p>
            </div>
          </div>
          <button
            type="button"
            class="card-edit-btn"
            :class="{ 'is-active': item._expanded }"
            @click="item._expanded = !item._expanded"
          >
            <el-icon :size="13"><Check v-if="item._expanded" /><EditPen v-else /></el-icon>
            <span>{{ item._expanded ? '完成编辑' : '编辑' }}</span>
          </button>
        </header>

        <div v-if="item._expanded" class="edit-grid">
          <el-input v-model="item.school" placeholder="学校" />
          <el-input v-model="item.major" placeholder="专业" />
          <el-input v-model="item.degree" placeholder="学历" />
          <el-input v-model="item.studyType" placeholder="学习形式" />
          <el-input v-model="item.gpa" placeholder="GPA（选填）" />
          <el-input v-model="item.rank" placeholder="专业排名（选填）" />
          <el-input
            v-model="item.courses"
            class="span-full"
            type="textarea"
            :autosize="{ minRows: 2, maxRows: 4 }"
            resize="none"
            placeholder="核心主修课程（选填）"
          />
        </div>
      </article>
    </div>

    <!-- 6. 工作 / 实习经历（只展示入选经历 + 主次分档 + 紧凑编辑） -->
    <div v-else-if="stepKey === 'WORK' || stepKey === 'INTERN'" class="draft-cards">
      <article
        v-for="item in draft.items"
        :key="item._uid"
        class="draft-card"
        :class="{
          'is-featured': item.priority === 'primary' && item._checked,
          'is-unchecked': !item._checked,
        }"
      >
        <header class="draft-card-head">
          <div class="card-head-left">
            <el-checkbox v-model="item._checked" />
            <div class="card-title-block">
              <div class="card-title-row">
                <span class="card-title">
                  {{ [item.company, item.role].filter(Boolean).join(' · ') || '未命名经历' }}
                </span>
                <span v-if="item.priority === 'primary'" class="tier-badge is-primary">重点匹配</span>
                <span v-else-if="item.priority === 'secondary'" class="tier-badge is-secondary">辅助加分</span>
              </div>
              <p class="card-meta">
                {{ [item.department, formatPeriod(item.startDate, item.isCurrent ? '至今' : item.endDate)].filter(Boolean).join(' · ') }}
              </p>
            </div>
          </div>
          <button
            type="button"
            class="card-edit-btn"
            :class="{ 'is-active': item._expanded }"
            @click="item._expanded = !item._expanded"
          >
            <el-icon :size="13"><Check v-if="item._expanded" /><EditPen v-else /></el-icon>
            <span>{{ item._expanded ? '完成编辑' : '编辑' }}</span>
          </button>
        </header>

        <p v-if="item.reason" class="reason-micro">{{ item.reason }}</p>

        <div v-if="item.techStack?.length" class="tech-tags">
          <span
            v-for="tag in visibleTags(item)"
            :key="tag"
            class="tech-chip"
          >
            {{ tag }}
          </span>
          <button
            v-if="item.techStack.length > MAX_VISIBLE_TAGS"
            type="button"
            class="tech-more-btn"
            @click="item._showAllTags = !item._showAllTags"
          >
            {{ item._showAllTags ? '收起' : `+${item.techStack.length - MAX_VISIBLE_TAGS}` }}
          </button>
        </div>

        <div v-if="item._expanded" class="edit-grid">
          <el-input v-model="item.company" placeholder="公司名称" />
          <el-input v-model="item.role" placeholder="担任职位" />
          <el-input v-model="item.department" placeholder="所在部门（选填）" />
          <el-input v-model="item.startDate" placeholder="开始时间 YYYY.MM" />
        </div>

        <ul v-if="item.bullets?.length" class="bullet-checklist">
          <li
            v-for="(bullet, bIdx) in item.bullets"
            :key="bullet.id"
            class="bullet-row"
            :class="{ 'is-muted': !bullet.selected, 'is-editing': item._expanded }"
          >
            <el-checkbox v-model="bullet.selected" :disabled="!item._checked" />
            <div class="bullet-body">
              <div
                v-if="!item._expanded"
                class="rich-preview workbench-rich-text"
                v-html="safeHtml(bullet.content)"
              />
              <CompactRichInput
                v-else
                v-model="bullet.content"
                :placeholder="`成果要点 ${bIdx + 1}`"
                removable
                @remove="item.bullets.splice(bIdx, 1)"
              />
            </div>
          </li>
        </ul>

        <div v-if="item._expanded" class="card-foot-action">
          <el-button text size="small" @click="addBullet(item, 'bullets', 'b')">+ 添加要点</el-button>
        </div>
      </article>
    </div>

    <!-- 7. 项目经历（只展示入选项目 + 主次分档 + 紧凑编辑） -->
    <div v-else-if="stepKey === 'PROJECT'" class="draft-cards">
      <article
        v-for="item in draft.items"
        :key="item._uid"
        class="draft-card"
        :class="{
          'is-featured': item.priority === 'primary' && item._checked,
          'is-unchecked': !item._checked,
        }"
      >
        <header class="draft-card-head">
          <div class="card-head-left">
            <el-checkbox v-model="item._checked" />
            <div class="card-title-block">
              <div class="card-title-row">
                <span class="card-title">{{ item.name || '未命名项目' }}</span>
                <span v-if="item.priority === 'primary'" class="tier-badge is-primary">重点匹配</span>
                <span v-else-if="item.priority === 'secondary'" class="tier-badge is-secondary">辅助加分</span>
              </div>
              <p class="card-meta">
                {{ [item.role, formatPeriod(item.startDate, item.isCurrent ? '至今' : item.endDate)].filter(Boolean).join(' · ') }}
              </p>
            </div>
          </div>
          <button
            type="button"
            class="card-edit-btn"
            :class="{ 'is-active': item._expanded }"
            @click="item._expanded = !item._expanded"
          >
            <el-icon :size="13"><Check v-if="item._expanded" /><EditPen v-else /></el-icon>
            <span>{{ item._expanded ? '完成编辑' : '编辑' }}</span>
          </button>
        </header>

        <p v-if="item.reason" class="reason-micro">{{ item.reason }}</p>
        <p v-if="!item._expanded && item.description" class="plain-desc">{{ item.description }}</p>

        <div v-if="item.techStack?.length" class="tech-tags">
          <span
            v-for="tag in visibleTags(item)"
            :key="tag"
            class="tech-chip"
          >
            {{ tag }}
          </span>
          <button
            v-if="item.techStack.length > MAX_VISIBLE_TAGS"
            type="button"
            class="tech-more-btn"
            @click="item._showAllTags = !item._showAllTags"
          >
            {{ item._showAllTags ? '收起' : `+${item.techStack.length - MAX_VISIBLE_TAGS}` }}
          </button>
        </div>

        <div v-if="item._expanded" class="edit-grid">
          <el-input v-model="item.name" placeholder="项目名称" />
          <el-input v-model="item.role" placeholder="担任角色" />
          <el-input v-model="item.link" class="span-full" placeholder="公开链接（选填）" />
          <el-input
            v-model="item.description"
            class="span-full"
            type="textarea"
            :autosize="{ minRows: 2, maxRows: 4 }"
            resize="none"
            placeholder="项目简介"
          />
        </div>

        <ul v-if="item.highlights?.length" class="bullet-checklist">
          <li
            v-for="(hl, hIdx) in item.highlights"
            :key="hl.id"
            class="bullet-row"
            :class="{ 'is-muted': !hl.selected, 'is-editing': item._expanded }"
          >
            <el-checkbox v-model="hl.selected" :disabled="!item._checked" />
            <div class="bullet-body">
              <div
                v-if="!item._expanded"
                class="rich-preview workbench-rich-text"
                v-html="safeHtml(hl.content)"
              />
              <CompactRichInput
                v-else
                v-model="hl.content"
                :placeholder="`项目亮点 ${hIdx + 1}`"
                removable
                @remove="item.highlights.splice(hIdx, 1)"
              />
            </div>
          </li>
        </ul>

        <div v-if="item._expanded" class="card-foot-action">
          <el-button text size="small" @click="addBullet(item, 'highlights', 'h')">+ 添加亮点</el-button>
        </div>
      </article>
    </div>

    <!-- 8. 开源贡献 OPENSOURCE（零 AI 快选） -->
    <div v-else-if="stepKey === 'OPENSOURCE'" class="draft-cards">
      <article
        v-for="item in draft.items"
        :key="item._uid"
        class="draft-card"
        :class="{ 'is-unchecked': !item._checked }"
      >
        <header class="draft-card-head">
          <div class="card-head-left">
            <el-checkbox v-model="item._checked" />
            <div class="card-title-block">
              <div class="card-title-row">
                <span class="card-title">{{ item.projectName || '未命名开源项目' }}</span>
              </div>
              <p v-if="item.date" class="card-meta">{{ item.date }}</p>
            </div>
          </div>
          <button
            type="button"
            class="card-edit-btn"
            :class="{ 'is-active': item._expanded }"
            @click="item._expanded = !item._expanded"
          >
            <el-icon :size="13"><Check v-if="item._expanded" /><EditPen v-else /></el-icon>
            <span>{{ item._expanded ? '完成编辑' : '编辑' }}</span>
          </button>
        </header>

        <div v-if="!item._expanded" class="skill-body rich-preview workbench-rich-text" v-html="safeHtml(item.description)" />
        <div v-else class="edit-grid">
          <el-input v-model="item.projectName" placeholder="开源项目名" />
          <el-input v-model="item.date" placeholder="日期 YYYY.MM" />
          <el-input v-model="item.projectUrl" class="span-full" placeholder="项目主页链接" />
          <el-input v-model="item.contributionUrl" class="span-full" placeholder="贡献链接" />
          <div class="span-full">
            <CompactRichInput v-model="item.description" show-link placeholder="开源贡献说明…" />
          </div>
        </div>
      </article>
    </div>
  </div>
</template>

<script setup>
import { Check, EditPen } from '@element-plus/icons-vue'
import FeedbackBanner from '@/components/common/FeedbackBanner.vue'
import StatePanel from '@/components/common/StatePanel.vue'
import CompactRichInput from '@/components/common/CompactRichInput.vue'
import { stripHtml } from '@/constants/profileCategories'
import { nextBulletId, stripDuplicateSkillPrefix, wrapPlainAsHtml } from '@/models/resume'
import { sanitizeHtml } from '@/utils/sanitize'

const MAX_VISIBLE_TAGS = 6

const draft = defineModel('draft', { type: Object, required: true })

defineProps({
  stepKey: { type: String, required: true },
  stepLabel: { type: String, default: '' },
  stepMode: { type: String, default: 'manual' },
  missingSkills: { type: Array, default: () => [] },
  rawSkillItems: { type: Array, default: () => [] },
})

const emit = defineEmits(['add-skill', 'append-raw-skill'])

function safeHtml(raw) {
  return sanitizeHtml(raw || '')
}

function honorPlainText(item) {
  if (typeof item._plainText === 'string') return item._plainText
  return stripHtml(item.content)
}

function updateHonorPlain(item, val) {
  item._plainText = val
  item.content = wrapPlainAsHtml(val)
}

function formatPeriod(start, end, expectedGraduation = false) {
  if (!start && !end) return ''
  const endLabel = end && expectedGraduation ? `${end}（预计）` : end
  return [start, endLabel].filter(Boolean).join(' – ')
}

function visibleTags(item) {
  const tags = Array.isArray(item.techStack) ? item.techStack : []
  if (item._showAllTags || tags.length <= MAX_VISIBLE_TAGS) return tags
  return tags.slice(0, MAX_VISIBLE_TAGS)
}

function addBullet(item, field, prefix) {
  if (!Array.isArray(item[field])) item[field] = []
  item[field].push({
    id: nextBulletId(prefix),
    content: '',
    selected: true,
  })
}

function removeDraftItem(idx) {
  draft.value?.items?.splice(idx, 1)
}

function skillOptionLabel(entry) {
  const name = entry?.data?.name?.trim()
  if (name) return name
  const plain = stripHtml(entry?.data?.content || '')
  return plain.length > 28 ? `${plain.slice(0, 28)}…` : plain || '专业技能条目'
}

function handleAppendRawSkill(entry) {
  emit('append-raw-skill', entry)
}
</script>

<style scoped>
.step-editor {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.basic-intent-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-md);
}

.field-item {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.field-label {
  font-size: var(--font-size-caption);
  font-weight: 600;
  color: var(--color-text-secondary);
}

.draft-cards {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.draft-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-md) var(--space-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--card-radius);
  background: var(--color-surface);
  transition:
    border-color var(--duration-fast),
    opacity var(--duration-fast);
}

.draft-card.is-featured {
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-card);
}

.draft-card.is-unchecked {
  opacity: 0.55;
  background: var(--color-background);
}

.draft-card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-md);
}

.card-head-left {
  display: flex;
  align-items: flex-start;
  gap: var(--space-sm);
  min-width: 0;
  flex: 1;
}

.card-title-block {
  display: flex;
  flex-direction: column;
  gap: var(--space-2xs);
  min-width: 0;
}

.card-title-row {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  flex-wrap: wrap;
}

.card-title {
  font-size: var(--font-size-body);
  font-weight: 600;
  color: var(--color-text);
  line-height: var(--line-height-heading);
}

.card-meta {
  font-size: var(--font-size-micro);
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
}

.tier-badge {
  padding: var(--space-2xs) var(--space-sm);
  border-radius: var(--radius-xs);
  font-size: var(--font-size-micro);
  font-weight: 600;
  line-height: var(--line-height-heading);
}

.tier-badge.is-primary {
  background: var(--color-primary-soft);
  color: var(--color-primary-hover);
}

.tier-badge.is-secondary {
  background: var(--color-surface-muted);
  color: var(--color-text-secondary);
}

.card-edit-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-xs);
  flex-shrink: 0;
  padding: var(--space-xs) var(--space-md);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--button-radius);
  background: var(--color-primary-soft);
  color: var(--color-primary);
  font-size: var(--font-size-micro);
  font-weight: 600;
  line-height: var(--line-height-heading);
  transition:
    background-color var(--duration-fast),
    border-color var(--duration-fast),
    color var(--duration-fast);
}

.card-edit-btn:hover {
  border-color: var(--color-primary);
  color: var(--color-primary-hover);
}

.card-edit-btn.is-active {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-surface);
}

.reason-micro {
  padding: var(--space-xs) var(--space-sm);
  border-left: 2px solid var(--color-primary);
  border-radius: 0 var(--radius-xs) var(--radius-xs) 0;
  background: var(--color-background);
  font-size: var(--font-size-micro);
  color: var(--color-primary);
  line-height: var(--line-height-body);
}

.plain-desc {
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
  line-height: var(--line-height-body);
}

.tech-tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-xs);
}

.tech-chip {
  padding: var(--space-2xs) var(--space-sm);
  border-radius: var(--radius-xs);
  background: var(--color-surface-muted);
  color: var(--color-text-secondary);
  font-size: var(--font-size-micro);
}

.tech-more-btn {
  padding: var(--space-2xs) var(--space-sm);
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-xs);
  background: transparent;
  color: var(--color-text-muted);
  font-size: var(--font-size-micro);
}

.tech-more-btn:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.skill-body {
  padding-left: var(--space-xl);
}

.bullet-checklist {
  list-style: none;
  padding: var(--space-xs) 0 0;
  border-top: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.bullet-row {
  display: flex;
  align-items: flex-start;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-md);
  border-radius: var(--radius-sm);
  background: var(--color-background);
  transition: opacity var(--duration-fast);
}

.bullet-row.is-editing {
  padding: 0;
  background: transparent;
}

.bullet-row.is-muted {
  opacity: 0.45;
}

.bullet-body {
  flex: 1;
  min-width: 0;
}

.rich-preview {
  font-size: var(--font-size-caption);
  color: var(--color-text);
  line-height: var(--line-height-body);
  overflow-wrap: anywhere;
}

.rich-preview :deep(p) {
  margin: 0;
}

.edit-stack {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.edit-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-sm);
}

.edit-grid .span-full {
  grid-column: 1 / -1;
}

.card-foot-action {
  display: flex;
  justify-content: flex-start;
}

.skill-actions {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  flex-wrap: wrap;
}

@media (max-width: 720px) {
  .basic-intent-grid,
  .edit-grid {
    grid-template-columns: 1fr;
  }

  .skill-body {
    padding-left: 0;
  }
}
</style>
