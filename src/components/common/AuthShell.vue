<template>
  <div class="auth-shell">
    <section class="auth-story" aria-label="ResumePlus 简历与职业成长">
      <RouterLink class="auth-brand" to="/auth/login" aria-label="ResumePlus 首页"
        ><BrandLogo
      /></RouterLink>
      <div class="auth-story-copy">
        <p class="eyebrow">YOUR NEXT CHAPTER</p>
        <h1>让你的经历，<br />成为<span>下一次机会。</span></h1>
        <p class="story-description">
          从一份好简历开始。梳理每一段成长，<br
            class="desktop-break"
          />让值得被看见的你，走向更合适的未来。
        </p>
      </div>
      <div class="auth-art" aria-hidden="true">
        <div class="art-orbit" />
        <span class="art-caption">A LITTLE CLARITY. A NEW POSSIBILITY.</span>
        <div class="art-paper paper-back" />
        <div class="art-paper paper-front">
          <div class="paper-kicker">RESUME / 个人简历</div>
          <div class="paper-name">
            你的名字<span class="paper-avatar"
              ><svg viewBox="0 0 32 32" fill="none">
                <circle cx="16" cy="11" r="5" stroke="currentColor" stroke-width="1.5" />
                <path d="M6 28c0-8 20-8 20 0" stroke="currentColor" stroke-width="1.5" /></svg
            ></span>
          </div>
          <div class="paper-role">每一段经历，都有它的闪光点</div>
          <div class="paper-section">关于我 <span>01</span></div>
          <div class="paper-lines"><i /><i /><i /></div>
          <div class="paper-section">工作与项目经历 <span>02</span></div>
          <div class="paper-lines"><i /><i /><i /><i /></div>
          <div class="paper-skills">
            <span>专业技能</span><span>项目经验</span><span>个人优势</span>
          </div>
        </div>
        <div class="art-note">
          <el-icon><Check /></el-icon>
          <div>每一份用心，都值得被看见<small>把经历整理成更好的表达</small></div>
        </div>
        <svg class="art-spark" viewBox="0 0 56 56" fill="none">
          <path
            d="M28 3v50M3 28h50M10 10l36 36M10 46l36-36"
            stroke="currentColor"
            stroke-width="1.5"
          />
        </svg>
      </div>
      <div class="story-footer">
        <span>简历制作 · 智能诊断 · 职位投递</span><span>Made for your next step ↗</span>
      </div>
    </section>
    <main class="auth-main">
      <div class="auth-top-note">
        <span>为下一步，做好准备</span><span class="auth-dot" /> RESUMEPLUS
      </div>
      <div class="auth-form-wrap"><slot /></div>
      <p class="auth-bottom-note">认真记录每一次成长，让机会更近一步。</p>
    </main>
  </div>
</template>
<script setup>
import { Check } from '@element-plus/icons-vue'
import BrandLogo from './BrandLogo.vue'
</script>
