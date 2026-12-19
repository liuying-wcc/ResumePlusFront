<template>
  <section class="welcome" aria-labelledby="ai-intro">
    <svg viewBox="0 0 96 76" width="92" height="74" aria-hidden="true">
      <circle cx="47" cy="39" r="34" fill="var(--color-primary-soft)" />
      <g stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
        <path d="M25 25 48 16 62 54 38 62Z" fill="var(--color-border-strong)" />
        <path d="M35 17H59L69 27V59H35Z" fill="var(--color-surface)" />
        <path d="M59 17V27H69M43 32H55M43 39H61M43 46H53" fill="none" />
        <path
          d="M66 40Q67 54 81 55Q67 56 66 70Q65 56 51 55Q65 54 66 40Z"
          fill="currentColor"
          stroke="var(--color-surface)"
        />
        <path d="M18 7V17M13 12H23M80 21V27M77 24H83" stroke="var(--color-accent)" />
      </g>
    </svg>
    <h3 id="ai-intro">今天想聊点什么？</h3>
    <p>我可以结合当前简历，帮你分析经历、准备面试和规划求职。</p>
    <div class="starters">
      <button
        v-for="item in prompts"
        :key="item.title"
        type="button"
        :disabled="hasDraft"
        :title="hasDraft ? '清空草稿后可选择示例' : item.text"
        @click="$emit('choose', item.text)"
      >
        <el-icon><component :is="item.icon" /></el-icon>
        {{ item.title }}
        <el-icon class="arrow"><TopRight /></el-icon>
      </button>
    </div>
  </section>
</template>

<script setup>
import { ChatLineRound, Compass, EditPen, TopRight } from '@element-plus/icons-vue'

defineEmits(['choose'])
defineProps({ hasDraft: Boolean })
const prompts = [
  {
    icon: ChatLineRound,
    title: '准备面试',
    text: '帮我列出三个 Java 面试准备方向，每个方向给一道例题。',
  },
  {
    icon: EditPen,
    title: '分析简历',
    text: '请读取这份简历，结合目标岗位给我三条具体的优化建议。',
  },
  { icon: Compass, title: '规划求职', text: '请给我一份为期两周的求职计划，按天列出重点任务。' },
]
</script>

<style scoped>
.welcome {
  display: grid;
  justify-items: center;
  text-align: center;
  gap: 8px;
}
svg {
  color: var(--color-primary);
}
h3 {
  font: 600 clamp(21px, 5cqi, 28px)/1.4 var(--font-display);
  color: var(--pine-900);
}
p {
  max-width: 22em;
  font-size: 13px;
  color: var(--color-text-secondary);
}
.starters {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}
button {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  color: var(--color-text);
  display: inline-flex;
  gap: 6px;
  align-items: center;
  padding: 7px 11px;
  border-radius: var(--radius-md);
  font-size: 13px;
  transition: background var(--duration-fast);
}
button:enabled:hover {
  background: var(--color-primary-soft);
  border-color: var(--color-border-strong);
}
button:disabled {
  opacity: 0.62;
}
.el-icon {
  color: var(--color-primary);
  font-size: 16px;
}
.arrow {
  color: var(--color-text-muted);
  font-size: 12px;
}
@container (max-width: 420px) {
  .arrow {
    display: none;
  }
  button {
    padding: 6px 8px;
  }
}
@container (max-width: 320px) {
  .starters {
    display: grid;
    width: 100%;
  }
  button {
    justify-content: center;
  }
}
</style>
