<script setup lang="ts">
import { Icon as VanIcon, NavBar as VanNavBar } from 'vant'
import { RouterLink, type RouteLocationRaw } from 'vue-router'

defineProps<{ title: string; backTo?: RouteLocationRaw }>()
</script>
<template>
  <van-nav-bar :title="title">
    <template v-if="$slots.title" #title><slot name="title" :title="title" /></template>
    <template v-if="backTo" #left>
      <RouterLink :to="backTo" class="app-header-back" aria-label="Назад">
        <van-icon name="arrow-left" class="van-nav-bar__arrow" aria-hidden="true" />
      </RouterLink>
    </template>
    <template v-if="$slots.right" #right><slot name="right" /></template>
  </van-nav-bar>
</template>

<style scoped>
:deep(.van-nav-bar__left) { padding: 0; }
.app-header-back { display: flex; align-items: center; align-self: stretch; min-height: 44px; padding: 0 var(--van-padding-md); }
.app-header-back:focus-visible { outline-offset: -3px; }
</style>
