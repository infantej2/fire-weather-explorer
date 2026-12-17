// Strings of the 10-minute lesson. Not in index.ts, so they stay out of the first load.
import { useAppStore } from '../store/app.ts'
import { lessonEn, type LessonStrings } from './lesson.en.ts'
import { lessonFr } from './lesson.fr.ts'

export const LESSON_STRINGS: Record<'en' | 'fr', LessonStrings> = { en: lessonEn, fr: lessonFr }

export function useLessonStrings(): LessonStrings {
  return LESSON_STRINGS[useAppStore((s) => s.lang)]
}
