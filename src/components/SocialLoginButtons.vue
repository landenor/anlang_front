<script setup lang="ts">
import { Button as VanButton } from 'vant'

import { onMounted, onUnmounted, ref } from 'vue'
import type { Provider } from '../api/auth'
import { enabledProviders, providerNames, startExternalLogin } from '../auth/externalAuth'
import { showToast } from '../utils/toast'
import SocialProviderIcon from './icons/SocialProviderIcon.vue'

const pending = ref<Provider | null>(null)

// Если пользователь вернулся со страницы провайдера кнопкой «Назад», страница может прийти из bfcache.
const resetPending = () => (pending.value = null)
onMounted(() => window.addEventListener('pageshow', resetPending))
onUnmounted(() => window.removeEventListener('pageshow', resetPending))

async function login(provider: Provider) {
  pending.value = provider
  try {
    await startExternalLogin(provider)
  } catch {
    pending.value = null
    showToast('Не удалось начать вход, попробуйте ещё раз')
  }
}
</script>

<template>
  <section class="block" v-if="enabledProviders.length > 0">
    <div class="auth-divider">или</div>
    <div class="social-buttons margin-top">
      <van-button
        v-for="provider in enabledProviders"
        :key="provider"
        class="social-button"
        :class="`social-${provider}`" type="primary" size="large"
        :loading="pending === provider"
        :disabled="pending !== null"
        @click="login(provider)"
      >
        <SocialProviderIcon class="social-icon" :provider="provider" />
        <span>Войти через {{ providerNames[provider] }}</span>
      </van-button>
    </div>
  </section>
</template>
