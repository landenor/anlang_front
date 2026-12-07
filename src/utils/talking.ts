import type { TalkingLanguage, TalkingLevel } from '../api/talking'

export const talkingLanguages: { code: TalkingLanguage; name: string }[] = [
  { code: 'en', name: 'Английский' },
  { code: 'de', name: 'Немецкий' },
  { code: 'fr', name: 'Французский' },
  { code: 'es', name: 'Испанский' },
  { code: 'it', name: 'Итальянский' },
  { code: 'zh', name: 'Китайский' },
  { code: 'ja', name: 'Японский' },
]

export const talkingLevels: { code: TalkingLevel; name: string }[] = [
  { code: 'A1', name: 'Начальный' },
  { code: 'A2', name: 'Базовый' },
  { code: 'B1', name: 'Средний' },
  { code: 'B2', name: 'Выше среднего' },
  { code: 'C1', name: 'Продвинутый' },
  { code: 'C2', name: 'Свободное владение' },
]

export const talkingLanguageName = (code: string) => talkingLanguages.find((item) => item.code === code)?.name ?? code

export function talkingDate(value: string) {
  return new Date(value).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}
