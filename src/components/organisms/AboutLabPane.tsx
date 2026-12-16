import { useSources } from '../../i18n/index.ts'
import { Html } from '../atoms/Html.tsx'
import { AboutBlock, Glossary } from './SourcesExtras.tsx'

/** Fire lab's Sources tab: sources and method, then the shared glossary and About block. */
export default function AboutLabPane() {
  return (
    <>
      <Html className="sec srcsec" html={useSources().aboutLab} />
      <Glossary />
      <AboutBlock />
    </>
  )
}
