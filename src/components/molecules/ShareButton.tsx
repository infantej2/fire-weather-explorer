import { useT } from '../../i18n/index.ts'
import { useAppStore } from '../../store/app.ts'

const loadShare = () => import('../../store/share.ts')

/** Copies a link to the setup on screen (#56). */
export function ShareButton() {
  const t = useT()
  const share = async () => {
    const { shareHash } = await loadShare()
    const s = useAppStore.getState()
    const url = location.origin + location.pathname + location.search + shareHash(s)
    try {
      await navigator.clipboard.writeText(url)
      s.setNotice({ kind: 'copied' })
    } catch {
      // no clipboard access (an old browser, or permission refused): show the link instead
      s.setNotice({ kind: 'copyByHand', url })
    }
  }
  return (
    <button
      type="button"
      className="btn sm"
      id="shareBtn"
      data-added
      title={t.share.title}
      aria-label={`${t.share.button}: ${t.share.title}`}
      // some browsers only allow copying right after the click, so the code loads a moment before
      onPointerEnter={() => void loadShare()}
      onFocus={() => void loadShare()}
      onClick={() => void share()}
    >
      <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
        <path
          d="M6.5 9.5 9.5 6.5M7 4.5 8.8 2.7a3.1 3.1 0 0 1 4.4 4.4L11.5 9M9 11.5l-1.8 1.8a3.1 3.1 0 0 1-4.4-4.4L4.5 7"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="square"
        />
      </svg>
    </button>
  )
}
