<script setup lang="ts">
defineProps<{ playing: boolean }>()
</script>

<template>
  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
    <path v-if="playing" d="M6 4h4v16H6zm8 0h4v16h-4z" />
    <path v-else d="M7 3.5v17L21 12Z" />
  </svg>
</template>
