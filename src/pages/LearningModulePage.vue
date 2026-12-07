<script setup lang="ts">
import { Button as VanButton, Icon as VanIcon, Loading as VanLoading, Tag as VanTag } from 'vant'
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { errorMessage } from '../api/http'
import { learningApi, type LearningSection } from '../api/learning'
import AppHeader from '../components/AppHeader.vue'
import { findLearningModule } from '../utils/learning'
import '../styles/learning.css'

const props = defineProps<{ moduleNumber: string }>()
const module = findLearningModule(props.moduleNumber)
const sections = ref<LearningSection[]>([])
const loading = ref(!!module)
const error = ref('')

async function loadSections() {
  if (!module) return
  loading.value = true
  error.value = ''
  try {
    sections.value = await learningApi.sections(module.number)
  } catch (cause) {
    error.value = errorMessage(cause)
  } finally {
    loading.value = false
  }
}

onMounted(loadSections)
</script>

<template>
  <div class="learning-detail-layout">
    <AppHeader title="Обучение" back-to="/learning" />
    <main class="app-content learning-detail-page">
      <div v-if="!module" class="learning-detail-state">
        <h1>Модуль не найден</h1>
        <RouterLink to="/learning">К модулям обучения</RouterLink>
      </div>
      <template v-else>
        <header class="learning-detail-heading">
          <p>Модуль {{ module.number }}</p>
          <h1>{{ module.title }}</h1>
        </header>
        <section aria-labelledby="learning-sections-heading">
          <h2 id="learning-sections-heading">Разделы</h2>
          <div v-if="loading" class="learning-detail-state" role="status"><van-loading>Загружаем разделы…</van-loading></div>
          <div v-else-if="error" class="learning-detail-state">
            <p class="learning-detail-error" role="alert">{{ error }}</p>
            <van-button plain @click="loadSections">Повторить загрузку</van-button>
          </div>
          <p v-else-if="!sections.length" class="learning-detail-state">В этом модуле пока нет разделов.</p>
          <ul v-else class="learning-detail-list">
            <li v-for="section in sections" :key="section.id">
              <RouterLink :to="{ name: 'learning-section', params: { moduleNumber, sectionId: section.id } }" class="learning-detail-card">
                <span class="learning-section-number" aria-hidden="true">{{ section.sectionNumber }}</span>
                <span class="learning-card-title">{{ section.topic }}</span>
                <van-tag plain type="primary" :aria-label="`Уровень ${section.level}`">{{ section.level }}</van-tag>
                <van-icon name="arrow" aria-hidden="true" />
              </RouterLink>
            </li>
          </ul>
        </section>
      </template>
    </main>
  </div>
</template>
