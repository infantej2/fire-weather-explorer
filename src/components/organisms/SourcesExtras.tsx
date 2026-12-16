import { useId, useState } from 'react'
import { useGlossaryStrings } from '../../i18n/glossary.ts'
import { useSources } from '../../i18n/index.ts'
import { useAppStore } from '../../store/app.ts'
import { useProjectStrings } from '../../i18n/project.ts'
import { BUG_URL, REPO_URL, SCIENCE_URL } from '../project.ts'
import { Html } from '../atoms/Html.tsx'
import { searchGlossary } from '../glossary.ts'

/** The glossary every Sources tab shows after its first section, with a search box (#49). */
export function Glossary() {
  const s = useSources()
  const g = useGlossaryStrings()
  const lang = useAppStore((st) => st.lang)
  const [query, setQuery] = useState('')
  const id = useId()
  const items = searchGlossary(lang, query)
  return (
    <div className="sec srcsec">
      <h3>{s.glossHeading}</h3>
      <div className="glossfind">
        <label htmlFor={id}>{g.search}</label>
        <input
          id={id}
          type="search"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.currentTarget.value)}
        />
      </div>
      {/* always in the page, so screen readers announce the message when it appears */}
      <p className="glossnone" role="status">
        {items.length ? '' : g.none}
      </p>
      {items.length > 0 && (
        <dl className="gloss">
          {items.map(({ key, term, meaning, source, other }) => [
            <dt key={key + 't'}>
              {term}{' '}
              <span className="glossother" lang={lang === 'en' ? 'fr' : 'en'}>
                {other}
              </span>
            </dt>,
            <dd key={key + 'd'}>
              {meaning}
              {source && (
                <>
                  {' '}
                  <a
                    className="glosssrc"
                    href={g.sources[source][1]}
                    target="_blank"
                    rel="noopener"
                  >
                    {g.sources[source][0]}
                  </a>
                </>
              )}
            </dd>,
          ])}
        </dl>
      )}
    </div>
  )
}

/** The source code and the two report forms on GitHub (#58). */
function ProjectLinks() {
  const p = useProjectStrings()
  const links = [
    [REPO_URL, p.code],
    [BUG_URL, p.bug],
    [SCIENCE_URL, p.science],
  ] as const
  return (
    <div className="sec srcsec" data-project>
      <h3>{p.heading}</h3>
      <p className="help">{p.text}</p>
      <div className="row">
        {links.map(([url, text]) => (
          <a key={url} className="btn sm" href={url} target="_blank" rel="noopener">
            {text} <span aria-hidden="true">↗</span>
          </a>
        ))}
      </div>
    </div>
  )
}

/**
 * The end of every Sources tab: links to the project, then the About block (disclaimer, licences,
 * software, privacy).
 */
export function AboutBlock() {
  const { about } = useSources()
  return (
    <>
      <ProjectLinks />
      <Html className="sec srcsec" html={about} />
    </>
  )
}
