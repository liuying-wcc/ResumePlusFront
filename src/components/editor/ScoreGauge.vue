<template>
  <AppBox class="score-gauge">
    <el-progress
      type="circle"
      :percentage="score"
      :width="120"
      :stroke-width="12"
      :color="scoreColor"
    >
      <template #default="{ percentage }">
        <AppBox class="gauge-inner">
          <el-text class="component-text gauge-score">{{ percentage }}</el-text>
          <el-text class="component-text gauge-unit">分</el-text>
        </AppBox>
      </template>
    </el-progress>
  </AppBox>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  score: { type: Number, default: 0 },
})

const scoreColor = computed(() => {
  if (props.score >= 80) return '#67c23a'
  if (props.score >= 60) return '#e6a23c'
  return '#f56c6c'
})
</script>

<style scoped>
.gauge-inner {
  display: flex;
  align-items: baseline;
  justify-content: center;
}

.gauge-score {
  font-size: 32px;
  font-weight: 700;
  color: var(--color-text);
}

.gauge-unit {
  font-size: 14px;
  color: var(--color-text-muted);
  margin-left: 2px;
}
</style>
