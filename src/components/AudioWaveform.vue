<script setup lang="ts">
import { computed, useId } from 'vue'

const props = defineProps<{
  amplitudes: number[]
  progress: number
}>()

const clipId = `audio-progress-${useId()}`
const bars = computed(() => props.amplitudes.map((value) => 2 + value * 30))
</script>

<template>
  <svg class="audio-waveform" viewBox="0 0 192 32" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <clipPath :id="clipId"><rect :width="192 * progress" height="32" /></clipPath>
    </defs>
    <g class="audio-waveform-bars">
      <rect v-for="(height, index) in bars" :key="index" :x="index * 4 + 1" :y="(32 - height) / 2" width="2" :height="height" rx="1" />
    </g>
    <g class="audio-waveform-played" :clip-path="`url(#${clipId})`">
      <rect v-for="(height, index) in bars" :key="index" :x="index * 4 + 1" :y="(32 - height) / 2" width="2" :height="height" rx="1" />
    </g>
  </svg>
</template>

<style scoped>
.audio-waveform { display: block; width: 100%; height: 32px; }
.audio-waveform-bars { fill: var(--van-text-color-3); opacity: .5; }
.audio-waveform-played { fill: var(--van-primary-color); }
</style>
