<template>
  <div class="settings admin-workspace">
    <ApplicantNav />
    <main>
      <nav aria-label="个人设置">
        <RouterLink v-for="[path,label] in pages" :key="path" :to="'/settings/'+path">{{ label }}</RouterLink>
      </nav>
      <RouterView />
    </main>
  </div>
</template>
<script setup>
import ApplicantNav from '@/components/applicant/ApplicantNav.vue'
import '@/assets/admin.css'
const pages = [['profile','账号资料'],['templates','简历模板'],['dicts','选项字典'],['cli','CLI 授权']]
// TODO(P5) 模型设置和调用费用接入后在此增加入口。
</script>
<style scoped>
.settings { height: 100dvh; display:flex; flex-direction:column; background:var(--color-background); }
main { overflow:auto; padding:clamp(12px,3vw,40px); }
nav { display:flex; gap:24px; flex-wrap:wrap; max-width:1560px; margin:0 auto 22px; border-bottom:1px solid var(--color-border); }
a { color:var(--color-text-secondary); text-decoration:none; padding:0 0 12px; }
.router-link-active { color:var(--color-primary); border-bottom:2px solid currentColor; }
</style>
