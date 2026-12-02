import { defineStore } from 'pinia'
import { computed, onScopeDispose, ref, watch } from 'vue'

type ThemePreference = 'system' | 'light' | 'dark'

const STORAGE_KEY = 'anlang:theme'

function readPreference(): ThemePreference {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Если хранилище недоступно, используем системную тему.
  }
  return 'system'
}

export const useThemeStore = defineStore('theme', () => {
  const preference = ref<ThemePreference>(readPreference())
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const systemDark = ref(media.matches)
  const theme = computed(() => preference.value === 'system'
    ? (systemDark.value ? 'dark' : 'light')
    : preference.value)

  function updateSystemTheme() {
    systemDark.value = media.matches
  }

  media.addEventListener('change', updateSystemTheme)
  onScopeDispose(() => media.removeEventListener('change', updateSystemTheme))

  watch(preference, (value) => {
    try {
      localStorage.setItem(STORAGE_KEY, value)
    } catch {
      // При недоступном хранилище выбор действует до перезагрузки страницы.
    }
  })

  return { preference, theme }
})
