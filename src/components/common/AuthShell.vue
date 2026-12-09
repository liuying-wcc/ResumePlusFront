<template>
  <AppBox class="auth-shell">
    <AppBox as="section" class="auth-story" aria-label="ResumePlus 简历与职业成长">
      <RouterLink class="auth-brand" to="/auth/login" aria-label="ResumePlus 首页"
        ><BrandLogo
      /></RouterLink>
      <AppBox class="auth-story-copy">
        <el-text tag="p" class="component-text eyebrow">YOUR NEXT CHAPTER</el-text>
        <AppHeading as="h1">让你的经历，<AppBreak />成为<el-text class="component-text">下一次机会。</el-text></AppHeading>
        <el-text tag="p" class="component-text story-description">
          从一份好简历开始。梳理每一段成长，<AppBreak
            class="desktop-break"
          />让值得被看见的你，走向更合适的未来。
        </el-text>
      </AppBox>
      <AppBox class="auth-art" aria-hidden="true">
        <AppBox class="art-orbit" />
        <el-text class="component-text art-caption">A LITTLE CLARITY. A NEW POSSIBILITY.</el-text>
        <AppBox class="art-paper paper-back" />
        <AppBox class="art-paper paper-front">
          <AppBox class="paper-kicker">RESUME / 个人简历</AppBox>
          <AppBox class="paper-name">
            你的名字<el-text class="component-text paper-avatar"
              ><AppGraphic viewBox="0 0 32 32" fill="none">
                <AppGraphic as="circle" cx="16" cy="11" r="5" stroke="currentColor" stroke-width="1.5" />
                <AppGraphic as="path" d="M6 28c0-8 20-8 20 0" stroke="currentColor" stroke-width="1.5" /></AppGraphic
            ></el-text>
          </AppBox>
          <AppBox class="paper-role">每一段经历，都有它的闪光点</AppBox>
          <AppBox class="paper-section">关于我 <el-text class="component-text">01</el-text></AppBox>
          <AppBox class="paper-lines"><el-text class="component-text" tag="i" /><el-text class="component-text" tag="i" /><el-text class="component-text" tag="i" /></AppBox>
          <AppBox class="paper-section">工作与项目经历 <el-text class="component-text">02</el-text></AppBox>
          <AppBox class="paper-lines"><el-text class="component-text" tag="i" /><el-text class="component-text" tag="i" /><el-text class="component-text" tag="i" /><el-text class="component-text" tag="i" /></AppBox>
          <AppBox class="paper-skills">
            <el-text class="component-text">专业技能</el-text><el-text class="component-text">项目经验</el-text><el-text class="component-text">个人优势</el-text>
          </AppBox>
        </AppBox>
        <AppBox class="art-note">
          <el-icon><Check /></el-icon>
          <AppBox>每一份用心，都值得被看见<el-text class="component-text" tag="small">把经历整理成更好的表达</el-text></AppBox>
        </AppBox>
        <AppGraphic class="art-spark" viewBox="0 0 56 56" fill="none">
          <AppGraphic as="path"
            d="M28 3v50M3 28h50M10 10l36 36M10 46l36-36"
            stroke="currentColor"
            stroke-width="1.5"
          />
        </AppGraphic>
      </AppBox>
      <AppBox class="story-footer">
        <el-text class="component-text">简历制作 · 智能诊断 · 职位投递</el-text><el-text class="component-text">Made for your next step ↗</el-text>
      </AppBox>
    </AppBox>
    <AppBox as="main" class="auth-main">
      <AppBox class="auth-top-note">
        <el-text class="component-text">为下一步，做好准备</el-text><el-text class="component-text auth-dot" /> RESUMEPLUS
      </AppBox>
      <AppBox class="auth-form-wrap"><slot /></AppBox>
      <el-text tag="p" class="component-text auth-bottom-note">认真记录每一次成长，让机会更近一步。</el-text>
    </AppBox>
  </AppBox>
</template>
<script setup>
import { Check } from '@element-plus/icons-vue'
import BrandLogo from './BrandLogo.vue'
</script>
