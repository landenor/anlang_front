<script setup lang="ts">
import { ActionSheet as VanActionSheet, Icon as VanIcon, TreeSelect as VanTreeSelect } from 'vant'
import { computed, ref } from 'vue'
import type { LearningLevel } from '../api/learning'
import { useLearningStore } from '../stores/learning'
import { learningLanguages, learningLanguageName, learningLevels } from '../utils/learning'

const settings = useLearningStore()
const show = ref(false)
const mainIndex = ref(0)
const activeId = computed(() => `${settings.language}:${settings.level}`)
const items = learningLanguages.map((language) => ({
  text: language.name,
  children: learningLevels.map((level) => ({ id: `${language.code}:${level.code}`, text: `${level.code} — ${level.name}` })),
}))

function open() {
  mainIndex.value = learningLanguages.findIndex((language) => language.code === settings.language)
  show.value = true
}

function selectLevel(level: LearningLevel) {
  const language = learningLanguages[mainIndex.value]
  if (!language || settings.creating) return
  settings.$patch({ language: language.code, level })
  show.value = false
}

function activateLanguage(event: KeyboardEvent) {
  if ((event.code !== 'Space' && event.code !== 'Enter') || !(event.target instanceof HTMLElement)) return
  if (!event.target.classList.contains('van-tree-select__nav-item')) return
  event.preventDefault()
  if (!event.repeat) event.target.click()
}
</script>

<template>
  <button
    type="button" class="learning-settings-button" :disabled="settings.creating"
    :aria-label="`${learningLanguageName(settings.language)}, уровень ${settings.level}. Выбрать язык и уровень`"
    aria-haspopup="dialog" :aria-expanded="show" @click="open"
  >
    {{ learningLanguageName(settings.language) }} · {{ settings.level }} <van-icon name="arrow-down" />
  </button>
  <van-action-sheet v-model:show="show" title="Язык и уровень" teleport="body">
    <p class="learning-settings-hint">Выберите язык слева, затем уровень справа. Выбор применяется к новым занятиям.</p>
    <van-tree-select
      v-model:main-active-index="mainIndex" :active-id="activeId" :items="items"
      height="min(54dvh, 380px)" @keydown="activateLanguage"
    >
      <template #content>
        <div role="group" aria-label="Уровень владения языком">
          <button
            v-for="level in learningLevels" :key="level.code" type="button" class="learning-level-option"
            :aria-pressed="activeId === `${learningLanguages[mainIndex]?.code}:${level.code}`"
            @click="selectLevel(level.code)"
          >
            <span>{{ level.code }} — {{ level.name }}</span>
            <van-icon v-if="activeId === `${learningLanguages[mainIndex]?.code}:${level.code}`" name="success" />
          </button>
        </div>
      </template>
    </van-tree-select>
  </van-action-sheet>
</template>

<style scoped>
.learning-settings-button { display: flex; align-items: center; gap: 6px; padding: 8px 10px; border: 1px solid var(--van-border-color); border-radius: 20px; background: transparent; color: var(--van-primary-color); font-size: 13px; cursor: pointer; }
.learning-settings-button:disabled { opacity: .5; cursor: default; }
.learning-settings-hint { margin: 8px 20px 16px; font-size: 13px; line-height: 1.6; color: var(--van-text-color-2); }
.learning-level-option { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; min-height: 48px; padding: 12px 16px; border: 0; background: var(--van-background-2); color: var(--van-text-color); text-align: left; font-size: 14px; line-height: 1.5; cursor: pointer; }
.learning-level-option[aria-pressed="true"] { color: var(--van-primary-color); font-weight: 600; }
.learning-level-option:focus-visible, :deep(.van-tree-select__nav-item:focus-visible) { outline: 3px solid var(--van-primary-color); outline-offset: -3px; }
</style>
