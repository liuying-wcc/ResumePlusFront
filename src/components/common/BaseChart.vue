<template>
  <AppBox ref="el" class="base-chart" :style="{ height }"></AppBox>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import * as echarts from 'echarts'

const props = defineProps({
  /** echarts option */
  option: { type: Object, required: true },
  height: { type: String, default: '280px' },
})

const el = ref(null)
let chart = null
let observer = null

onMounted(() => {
  chart = echarts.init(el.value)
  chart.setOption(props.option, true)
  // 容器尺寸变化时自适应（含侧栏/全屏切换）
  observer = new ResizeObserver(() => chart?.resize())
  observer.observe(el.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  chart?.dispose()
  chart = null
})

watch(
  () => props.option,
  (opt) => chart?.setOption(opt, true),
  { deep: true },
)
</script>

<style scoped>
.base-chart {
  width: 100%;
}
</style>
