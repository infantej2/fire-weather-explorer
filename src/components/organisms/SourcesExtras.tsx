import { useSources } from '../../i18n/index.ts'
import { Html } from '../atoms/Html.tsx'

/** The glossary every Sources tab shows after its first section (legacy GLOSS list). */
export function Glossary() {
  const s = useSources()
  return (
    <div className="sec srcsec">
      <h3>{s.glossHeading}</h3>
      <dl className="gloss">
        {Object.entries(s.gloss as Record<string, string[]>).map(([k, [term, def]]) => [
          <dt key={k + 't'}>{term}</dt>,
          <dd key={k + 'd'}>{def}</dd>,
        ])}
      </dl>
    </div>
  )
}

/** The About block at the end of every Sources tab: disclaimer, licences, software, privacy. */
export function AboutBlock() {
  return <Html className="sec srcsec" html={useSources().about} />
}
