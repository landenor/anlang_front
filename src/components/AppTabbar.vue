<script setup lang="ts">
import { Tabbar as VanTabbar, TabbarItem as VanTabbarItem } from 'vant'
import { useRoute } from 'vue-router'

const route = useRoute()

function activateTab(event: KeyboardEvent) {
  if (!event.repeat) (event.target as HTMLElement).click()
}
</script>

<template>
  <van-tabbar
    :model-value="route.meta.tabIndex"
    :fixed="false"
    safe-area-inset-bottom
    class="app-tabbar"
    aria-label="Основная навигация"
    @keydown.enter.prevent="activateTab"
    @keydown.space.prevent="activateTab"
  >
    <van-tabbar-item :name="0" to="/learning" icon="wap-home-o">Обучение</van-tabbar-item>
    <van-tabbar-item :name="1" to="/translator" icon="chat-o">Переводчик</van-tabbar-item>
    <van-tabbar-item :name="2" to="/talking" icon="notes-o">Общение</van-tabbar-item>
    <van-tabbar-item :name="3" to="/" icon="user-o">Профиль</van-tabbar-item>
  </van-tabbar>
</template>

<style scoped>
.app-tabbar {
  --van-tabbar-background: var(--app-surface-background);
  --van-tabbar-item-active-background: transparent;
  flex-shrink: 0;
}
.app-tabbar :deep(.van-tabbar-item:focus-visible) { outline: 3px solid var(--van-primary-color); outline-offset: -3px; }
</style>
