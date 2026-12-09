<template>
  <el-dialog v-model="visible" title="AI 诊断" width="min(680px, 92vw)" top="6vh">
    <AppBox v-if="loading" v-loading="loading" class="loading-box"></AppBox>

    <template v-else-if="data">
      <AppBox class="diag-head">
        <ScoreGauge :score="data.totalScore || 0" />
        <AppBox class="diag-summary">
          <AppBox class="score-text">
            综合评分 <el-text class="component-text" tag="b">{{ data.totalScore }}</el-text> 分
          </AppBox>
          <AppBox class="score-tip">{{ scoreLevel }}</AppBox>
        </AppBox>
      </AppBox>

      <!-- 维度评分 -->
      <AppBox class="dims">
        <AppBox v-for="d in (data.dimensionScore?.dimensions || [])" :key="d.code" class="dim-row">
          <el-text class="component-text dim-label">{{ d.label }}</el-text>
          <el-progress
            :percentage="d.score || 0"
            :stroke-width="10"
            :color="barColor(d.score)"
            style="flex: 1"
          />
          <el-text class="component-text dim-score">{{ d.score }}</el-text>
        </AppBox>
      </AppBox>

      <!-- 改进建议 -->
      <AppBox class="section-block">
        <AppBox class="section-title">改进建议</AppBox>
        <AppBox v-for="(a, i) in (data.advices?.advices || [])" :key="i" class="advice-item" :class="a.level">
          <AppBox class="advice-problem">
            <el-tag size="small" :type="levelTagType(a.level)" effect="light">{{ levelText(a.level) }}</el-tag>
            {{ a.problem }}
          </AppBox>
          <AppBox class="advice-suggestion">→ {{ a.suggestion }}</AppBox>
        </AppBox>
        <el-text tag="p" v-if="!data.advices?.advices?.length" class="component-text no-advice">暂无建议，简历已经很完善了 👍</el-text>
      </AppBox>

      <!-- AI 润色 -->
      <AppBox class="section-block">
        <AppBox class="section-title">AI 润色</AppBox>
        <el-input
          v-model="polishTextInput"
          type="textarea"
          :rows="3"
          placeholder="粘贴需要润色的描述，例如工作/项目经历中的一句话"
        />
        <el-button type="primary" size="small" class="polish-btn" :loading="polishing" @click="handlePolish">
          润色
        </el-button>
        <AppBox v-if="polishResult" class="polish-result">
          <AppBox class="polished"><el-text class="component-text" tag="b">润色后：</el-text>{{ polishResult.polished || '（请先输入文本）' }}</AppBox>
          <AppList class="suggestions">
            <AppListItem v-for="(s, i) in polishResult.suggestions || []" :key="i">{{ s }}</AppListItem>
          </AppList>
        </AppBox>
      </AppBox>
    </template>

    <template v-else>
      <el-result icon="error" title="诊断失败" sub-title="请稍后重试" />
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import ScoreGauge from './ScoreGauge.vue'
import { useEditorStore } from '@/stores/editor'
import { getDiagnosis, polishText } from '@/api/diagnosis'

const visible = defineModel({ type: Boolean, default: false })

const store = useEditorStore()

const loading = ref(false)
const data = ref(null)
const polishing = ref(false)
const polishTextInput = ref('')
const polishResult = ref(null)

const scoreLevel = computed(() => {
  const s = data.value?.totalScore || 0
  if (s >= 80) return '优秀，竞争力强 💪'
  if (s >= 60) return '良好，有提升空间'
  return '待提升，建议按建议优化'
})

watch(visible, (v) => {
  if (v) {
    load()
  }
})

async function load() {
  loading.value = true
  data.value = null
  polishResult.value = null
  try {
    const res = await getDiagnosis(store.resumeId)
    if (res.code === 200) {
      data.value = res.data
    }
  } catch {
    /* 拦截器已提示 */
  } finally {
    loading.value = false
  }
}

async function handlePolish() {
  if (!polishTextInput.value.trim()) return ElMessage.warning('请输入要润色的文本')
  polishing.value = true
  try {
    const res = await polishText(store.resumeId, { text: polishTextInput.value })
    if (res.code === 200) {
      polishResult.value = res.data
    }
  } finally {
    polishing.value = false
  }
}

function barColor(score) {
  if (score >= 80) return '#67c23a'
  if (score >= 60) return '#e6a23c'
  return '#f56c6c'
}

function levelText(level) {
  return { error: '严重', warning: '建议', info: '提示' }[level] || '提示'
}

function levelTagType(level) {
  return { error: 'danger', warning: 'warning', info: 'info' }[level] || 'info'
}
</script>

<style scoped>
:deep(.el-dialog__body) {
  max-height: 72vh;
  overflow-y: auto;
}

.loading-box {
  min-height: 200px;
}

.diag-head {
  display: flex;
  align-items: center;
  gap: 24px;
  margin-bottom: 20px;
}

.score-text {
  font-size: 18px;
  color: var(--color-text);
}

.score-text b {
  font-size: 28px;
  color: var(--color-primary);
}

.score-tip {
  margin-top: 4px;
  font-size: 14px;
  color: var(--color-text-muted);
}

.dims {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 20px;
}

.dim-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.dim-label {
  width: 80px;
  flex-shrink: 0;
  font-size: 13px;
  color: var(--color-text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dim-score {
  width: 30px;
  text-align: right;
  font-weight: 600;
  color: var(--color-text);
}

.section-block {
  margin-bottom: 20px;
}

.section-title {
  font-weight: 600;
  color: var(--color-text);
  margin-bottom: 10px;
}

.advice-item {
  border-left: 3px solid var(--color-warning);
  background: #fafbfc;
  padding: 8px 12px;
  margin-bottom: 8px;
  border-radius: 4px;
}

.advice-item.error {
  border-left-color: var(--color-danger);
}

.advice-item.info {
  border-left-color: var(--color-primary);
}

.advice-problem {
  font-size: 13px;
  color: var(--color-text);
  display: flex;
  align-items: center;
  gap: 6px;
}

.advice-suggestion {
  font-size: 13px;
  color: var(--color-text-secondary);
  margin-top: 4px;
}

.no-advice {
  color: var(--color-text-muted);
  font-size: 13px;
}

.polish-btn {
  margin-top: 10px;
}

.polish-result {
  margin-top: 12px;
  background: #f0f9eb;
  border-radius: 6px;
  padding: 10px 12px;
}

.polished {
  font-size: 13px;
  color: var(--color-text);
}

.suggestions {
  margin: 8px 0 0;
  padding-left: 18px;
  font-size: 13px;
  color: var(--color-text-secondary);
}
</style>
