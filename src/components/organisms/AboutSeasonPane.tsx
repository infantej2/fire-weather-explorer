import { useSources } from '../../i18n/index.ts'
import { Html } from '../atoms/Html.tsx'
import { AboutBlock, Glossary } from './SourcesExtras.tsx'

/** Season's Sources tab: sources and method, then the shared glossary and About block. */
export default function AboutSeasonPane() {
  return (
    <>
      <Html className="sec srcsec" html={useSources().aboutSeason} />
      <Glossary />
      <AboutBlock />
    </>
  )
}
