import { useMapSources } from '../../i18n/map.ts'
import { Html } from '../atoms/Html.tsx'
import { AboutBlock, Glossary } from './SourcesExtras.tsx'

/** Danger vs fires' Sources tab: sources and method, then the shared glossary and About block. Loads with the map's strings. */
export default function AboutDangerPane() {
  return (
    <>
      <Html className="sec srcsec" html={useMapSources().aboutDanger} />
      <Glossary />
      <AboutBlock />
    </>
  )
}
