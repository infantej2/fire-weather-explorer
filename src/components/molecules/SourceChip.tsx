import { useSeasonStrings, useT } from '../../i18n/index.ts'
import { useAppStore } from '../../store/app.ts'
import { sourceName } from '../season.ts'

/** Stage bar chip: what the loaded season is (real, typical or made-up) and its name. */
export function SourceChip() {
  const t = useT()
  const ss = useSeasonStrings()
  const { mode, source, live } = useAppStore()
  const k = source.kind
  return (
    <span className="chip srcchip" id="srcChip" data-kind={k} title={t.source.chipTitle[k]}>
      <em id="srcRole">{t.source.role[mode]}</em>
      <b id="srcKind">{t.source.kind[k]}</b>
      <span id="srcText">
        {sourceName(t, ss, source, live) + (source.edited ? t.source.edited : '')}
      </span>
    </span>
  )
}
