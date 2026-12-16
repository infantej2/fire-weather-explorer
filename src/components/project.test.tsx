import { existsSync } from 'node:fs'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { PROJECT_STRINGS } from '../i18n/project.ts'
import { useAppStore } from '../store/app.ts'
import { MODES } from '../store/modes.ts'
import { GuideDialog } from './organisms/GuideDialog.tsx'
import { AboutBlock } from './organisms/SourcesExtras.tsx'
import { BUG_URL, REPO_URL, REPORT_URL, SCIENCE_URL } from './project.ts'

afterEach(cleanup)

describe('links to the project', () => {
  test('the report links open forms that exist', () => {
    for (const url of [BUG_URL, SCIENCE_URL]) {
      const form = new URL(url).searchParams.get('template')
      expect(existsSync(`.github/ISSUE_TEMPLATE/${form}`), url).toBe(true)
    }
  })

  test.each(['en', 'fr'] as const)('the Sources tab links to the code and both forms · %s', (l) => {
    useAppStore.setState({ lang: l })
    render(<AboutBlock />)
    const p = PROJECT_STRINGS[l]
    const href = (name: string) =>
      screen.getByRole('link', { name: new RegExp('^' + name) }).getAttribute('href')
    expect([href(p.code), href(p.bug), href(p.science)]).toEqual([REPO_URL, BUG_URL, SCIENCE_URL])
  })

  test.each(MODES)("the %s guide opens that mode's sources", (mode) => {
    useAppStore.setState({ lang: 'en' })
    const onClose = vi.fn()
    render(<GuideDialog mode={mode} open onClose={onClose} />)
    expect(screen.getByText('Report a problem').getAttribute('href')).toBe(REPORT_URL)
    fireEvent.click(screen.getByText('Sources and credits'))
    expect(useAppStore.getState().tab[mode]).toBe(`about-${mode}`)
    expect(onClose).toHaveBeenCalled()
  })
})
