// The page's one tooltip (#tip), shared by the charts and the glossary terms.
// Ported from the legacy tip / untip (legacy/index.html, EN copy lines 4541–4545).

const el = () => document.getElementById('tip')

/**
 * Shows `html` near a client position, flipped to stay on screen.
 * Only pass markup built from the page's own strings and numbers.
 */
export function showTip(html: string, x: number, y: number, wide = false): void {
  const t = el()
  if (!t) return
  t.innerHTML = html
  t.classList.toggle('wide', wide)
  t.hidden = false
  const w = t.offsetWidth
  const h = t.offsetHeight
  let L = x + 14
  let T = y - h - 12
  if (L + w > innerWidth - 8) L = x - w - 14
  if (T < 8) T = y + 18
  t.style.left = Math.max(8, L) + 'px'
  t.style.top = T + 'px'
}

export function hideTip(): void {
  const t = el()
  if (t) t.hidden = true
}

/** Escapes text for use inside tooltip markup. */
export const escapeHtml = (v: unknown): string =>
  String(v == null ? '' : v).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
