import { defineStore } from 'pinia'
import { ref, shallowRef, watch } from 'vue'
import type { CreatedLearningChat, LearningLanguage, LearningLevel } from '../api/learning'
import { learningLanguages, learningLevels } from '../utils/learning'

const STORAGE_KEY = 'anlang:learning-settings'

function readSettings(): { language: LearningLanguage; level: LearningLevel } {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (saved && typeof saved === 'object' && 'language' in saved && 'level' in saved) {
      const language = learningLanguages.find((item) => item.code === saved.language)?.code
      const level = learningLevels.find((item) => item.code === saved.level)?.code
      if (language && level) return { language, level }
    }
  } catch {
    // При недоступном или повреждённом хранилище используем начальные настройки.
  }
  return { language: 'en', level: 'A1' }
}

export const useLearningStore = defineStore('learning', () => {
  const saved = readSettings()
  const language = ref(saved.language)
  const level = ref(saved.level)
  const creating = ref(false)
  // Передаём приветствие новой странице один раз, без сохранения истории в браузере.
  const createdChat = shallowRef<CreatedLearningChat | null>(null)

  watch([language, level], ([nextLanguage, nextLevel]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ language: nextLanguage, level: nextLevel }))
    } catch {
      // Выбор продолжает действовать до перезагрузки страницы.
    }
  }, { flush: 'sync', immediate: true })

  function takeCreatedChat(id: string) {
    const result = createdChat.value
    createdChat.value = null
    return result?.chat.id === id ? result : null
  }

  return { language, level, creating, createdChat, takeCreatedChat }
})
