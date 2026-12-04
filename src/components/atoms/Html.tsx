import type { ElementType } from 'react'

/**
 * Renders a string from src/i18n that carries markup (links, bold, lists).
 * Only for the project's own strings: never pass text that came from outside the page.
 */
export function Html({
  as: Tag = 'div',
  html,
  className,
}: {
  as?: ElementType
  html: string
  className?: string
}) {
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />
}
