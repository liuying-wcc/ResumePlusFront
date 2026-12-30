<template>
  <div class="auth-shell">
    <section class="auth-story" aria-label="ResumePlus 简历与职业成长">
      <RouterLink class="auth-brand" to="/auth/login" aria-label="ResumePlus">
        <BrandLogo />
      </RouterLink>

      <div class="auth-story-copy">
        <h1>让你的经历，<br><span>成为下一次机会。</span></h1>
        <p class="story-description">从一份好简历开始，梳理每一段成长。</p>
      </div>

      <div class="auth-art" aria-hidden="true">
        <div class="art-orbit" />
        <div class="art-paper paper-back" />
        <div class="art-paper paper-front">
          <div class="paper-kicker">RESUME / 个人简历</div>
          <div class="paper-name">
            你的名字
            <span class="paper-avatar" />
          </div>
          <div class="paper-role">每一段经历，都有它的闪光点</div>
          <div class="paper-section">关于我</div>
          <div class="paper-lines"><i /><i /></div>
          <div class="paper-section">工作与项目经历</div>
          <div class="paper-lines"><i /><i /></div>
        </div>
        <div class="art-note">
          <el-icon><Check /></el-icon>
          <span>每一份用心，都值得被看见</span>
        </div>
        <svg class="art-spark art-spark-lg" viewBox="0 0 48 48" fill="none">
          <path
            d="M24 4v40M4 24h40M10 10l28 28M10 38l28-28"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          />
        </svg>
        <svg class="art-spark art-spark-sm" viewBox="0 0 28 28" fill="none">
          <path
            d="M14 3v22M3 14h22M6.5 6.5l15 15M6.5 21.5l15-15"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          />
        </svg>
      </div>
    </section>

    <main class="auth-main">
      <section class="auth-card">
        <svg class="card-spark" viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <path
            d="M18 3v30M3 18h30M7.5 7.5l21 21M7.5 28.5l21-21"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          />
        </svg>
        <slot />
      </section>
    </main>
  </div>
</template>

<script setup>
import { Check } from '@element-plus/icons-vue'
import BrandLogo from './BrandLogo.vue'
</script>
