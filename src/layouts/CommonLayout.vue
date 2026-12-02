<script setup lang="ts">
import { ref, watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import AppTabbar from '../components/AppTabbar.vue'

const route = useRoute()
const transitionName = ref('tab-forward')

watch(() => route.meta.tabIndex, (next, previous) => {
  transitionName.value = (next ?? 0) > (previous ?? 0) ? 'tab-forward' : 'tab-backward'
})

function disableLeavingPage(element: Element) {
  (element as HTMLElement).inert = true
}
</script>

<template>
  <div class="common-layout">
    <div class="tab-content">
      <RouterView v-slot="{ Component, route: pageRoute }">
        <Transition :name="transitionName" @before-leave="disableLeavingPage">
          <component :is="Component" :key="pageRoute.fullPath" />
        </Transition>
      </RouterView>
    </div>
    <AppTabbar />
  </div>
</template>

<style scoped>
.common-layout { display: flex; flex-direction: column; height: 100dvh; padding-top: env(safe-area-inset-top); overflow: hidden; }
.tab-content { position: relative; display: flex; flex: 1; flex-direction: column; min-height: 0; overflow: hidden; }
.tab-forward-enter-active, .tab-forward-leave-active,
.tab-backward-enter-active, .tab-backward-leave-active { transition: opacity 180ms ease, transform 180ms ease; }
.tab-forward-leave-active, .tab-backward-leave-active { position: absolute; inset: 0; pointer-events: none; }
.tab-forward-enter-from, .tab-backward-leave-to { opacity: 0; transform: translateX(24px); }
.tab-forward-leave-to, .tab-backward-enter-from { opacity: 0; transform: translateX(-24px); }

@media (prefers-reduced-motion: reduce) {
  .tab-forward-enter-active, .tab-forward-leave-active,
  .tab-backward-enter-active, .tab-backward-leave-active { transition: none; }
  .tab-forward-enter-from, .tab-forward-leave-to,
  .tab-backward-enter-from, .tab-backward-leave-to { opacity: 1; transform: none; }
}
</style>
