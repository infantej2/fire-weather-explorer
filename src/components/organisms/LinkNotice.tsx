import { useEffect } from 'react'
import { NOTICE_STRINGS } from '../../i18n/notice.ts'
import { useAppStore, type Notice } from '../../store/app.ts'

/** "Copied" goes away by itself after this long, ms. */
const COPIED_MS = 5000

/** What happened with a shared link: copied, opening, or not loaded (#56). */
export default function LinkNotice({ notice }: { notice: Notice }) {
  const t = useAppStore((s) => NOTICE_STRINGS[s.lang])
  const setNotice = useAppStore((s) => s.setNotice)
  useEffect(() => {
    if (notice.kind !== 'copied') return
    const id = setTimeout(() => setNotice(null), COPIED_MS)
    return () => clearTimeout(id)
  }, [notice, setNotice])
  return (
    <div className="linknotice" role="group" aria-label={t.label}>
      <p role="status">
        {notice.kind === 'loading' ? t.loading(notice.place, notice.year) : t[notice.kind]}
      </p>
      {notice.kind === 'copyByHand' && (
        <input
          readOnly
          aria-label={t.link}
          value={notice.url}
          ref={(el) => el?.select()}
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
      {notice.kind !== 'loading' && (
        <button type="button" className="btn sm" onClick={() => setNotice(null)}>
          {t.close}
        </button>
      )}
    </div>
  )
}
