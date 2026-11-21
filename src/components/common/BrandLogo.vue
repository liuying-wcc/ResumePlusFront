<template>
  <span class="brand-logo">
    <svg class="brand-symbol" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <rect width="36" height="36" rx="10" fill="currentColor" />
      <path
        d="M11 26V10h8a5 5 0 0 1 0 10h-8m8 0 6 6"
        stroke="#fff"
        stroke-width="2.2"
        stroke-linejoin="round"
      />
      <path d="M25 8v6m-3-3h6" stroke="#e8b79a" stroke-width="2" stroke-linecap="round" />
    </svg>
    <span>Resume<span class="brand-plus">Plus</span></span>
  </span>
</template>
<style scoped>
.brand-logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--pine-900);
  font-size: 21px;
  font-weight: 700;
  letter-spacing: -0.8px;
  white-space: nowrap;
}
.brand-symbol {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
}
.brand-plus {
  font-weight: 400;
}
</style>
