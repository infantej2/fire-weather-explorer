import type { AriaAttributes, ElementType } from 'react'

/**
 * Renders a string from src/i18n that carries markup (links, bold, lists).
 * Only for the project's own strings: never pass text that came from outside the page.
 */
export function Html({
  as: Tag = 'div',
  html,
  className,
  id,
  live,
}: {
  as?: ElementType
  html: string
  className?: string
  id?: string
  /** aria-live, for text that changes with the page's state */
  live?: AriaAttributes['aria-live']
}) {
  return (
    <Tag
      className={className}
      id={id}
      aria-live={live}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
