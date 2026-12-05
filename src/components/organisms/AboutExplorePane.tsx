import { useExploreSources } from '../../i18n/explore.ts'
import { Html } from '../atoms/Html.tsx'
import { AboutBlock, Glossary } from './SourcesExtras.tsx'

/** What drives what's Sources tab: sources and method, then the shared glossary and About block. Loads with the mode's strings. */
export default function AboutExplorePane() {
  return (
    <>
      <Html className="sec srcsec" html={useExploreSources().aboutExplore} />
      <Glossary />
      <AboutBlock />
    </>
  )
}
