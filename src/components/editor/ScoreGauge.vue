<template>
  <div class="score-gauge">
    <el-progress
      type="circle"
      :percentage="score"
      :width="120"
      :stroke-width="12"
      :color="scoreColor"
    >
      <template #default="{ percentage }">
        <div class="gauge-inner">
          <span class="gauge-score">{{ percentage }}</span>
          <span class="gauge-unit">分</span>
        </div>
      </template>
    </el-progress>
  </div>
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
