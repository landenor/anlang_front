import { learningApi } from '../api/learning'

export const learningModules = [
  { number: 1, title: 'Первые шаги', icon: '🌱', color: 'green' },
  { number: 2, title: 'Повседневное общение', icon: '💬', color: 'blue' },
  { number: 3, title: 'Реальные ситуации', icon: '👥', color: 'violet' },
  { number: 4, title: 'Расширение границ', icon: '🏠', color: 'orange' },
  { number: 5, title: 'Уверенные беседы на разные темы', icon: '✈️', color: 'sky' },
  { number: 6, title: 'Выражение мыслей и эмоций', icon: '💗', color: 'pink' },
  { number: 7, title: 'Аргументация и сложные темы', icon: '⚖️', color: 'violet' },
  { number: 8, title: 'Свободное владение разговорным английским', icon: '👑', color: 'amber' },
]

export function findLearningModule(number: string) {
  return learningModules.find((module) => String(module.number) === number)
}

export async function getLearningSection(moduleNumber: string, sectionId: string) {
  const module = findLearningModule(moduleNumber)
  if (!module) throw new Error('Модуль не найден.')
  const sections = await learningApi.sections(module.number)
  const section = sections.find(({ id }) => id === sectionId.toLowerCase())
  if (!section) throw new Error('Раздел не найден в этом модуле.')
  return section
}
