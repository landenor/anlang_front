import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import CommonLayout from './layouts/CommonLayout.vue'
import AuthCallbackPage from './pages/AuthCallbackPage.vue'
import ConfirmEmailPage from './pages/ConfirmEmailPage.vue'
import ForgotPasswordPage from './pages/ForgotPasswordPage.vue'
import ProfilePage from './pages/ProfilePage.vue'
import LoginPage from './pages/LoginPage.vue'
import NotFoundPage from './pages/NotFoundPage.vue'
import RegisterPage from './pages/RegisterPage.vue'
import ResetPasswordPage from './pages/ResetPasswordPage.vue'
import TranslatorPage from './pages/TranslatorPage.vue'
import AudioSettingsPage from './pages/AudioSettingsPage.vue'
import TalkingPage from './pages/TalkingPage.vue'
import TalkingChatPage from './pages/TalkingChatPage.vue'

/** `guest` — только для неавторизованных, `public` — для всех. Без отметки — только после входа. */
export type RouteAccess = 'guest' | 'public'

declare module 'vue-router' {
  interface RouteMeta { access?: RouteAccess; title?: string; tabIndex?: number; backTo?: string }
}

export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: CommonLayout,
    children: [
      { path: '', component: ProfilePage, meta: { title: 'Профиль', tabIndex: 2 } },
      { path: 'translator', component: TranslatorPage, meta: { title: 'Переводчик', tabIndex: 0 } },
      { path: 'talking', name: 'talking', component: TalkingPage, meta: { title: 'Свободное общение', tabIndex: 1 } },
      { path: 'talking/:chatId', name: 'talking-chat', component: TalkingChatPage, meta: { title: 'Разговор', tabIndex: 1, backTo: '/talking' } },
      { path: 'learning', redirect: { name: 'talking' } },
      { path: 'learning/:chatId', redirect: (to) => ({ name: 'talking-chat', params: to.params }) },
      { path: 'settings/audio', component: AudioSettingsPage, meta: { title: 'Звук и микрофон', tabIndex: 2, backTo: '/' } },
    ],
  },
  { path: '/login', component: LoginPage, meta: { access: 'guest' } },
  { path: '/register', component: RegisterPage, meta: { access: 'guest' } },
  { path: '/forgot-password', component: ForgotPasswordPage, meta: { access: 'public' } },
  { path: '/reset-password', component: ResetPasswordPage, meta: { access: 'public' } },
  { path: '/confirm-email', component: ConfirmEmailPage, meta: { access: 'public' } },
  { path: '/auth/callback/:provider', component: AuthCallbackPage, meta: { access: 'public' } },
  { path: '/:pathMatch(.*)*', component: NotFoundPage, meta: { access: 'public' } },
]

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})
