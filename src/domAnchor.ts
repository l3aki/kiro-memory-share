export const METRICS_CARD_ID = 'topbar-metrics-card'
export const HOST_ATTR = 'data-kiro-memory-share'

/**
 * Finds the MEM row inside #topbar-metrics-card.
 * MetricsCard always renders [CPU, MEM, DSK] as direct children carrying
 * `font-mono tabular-nums`, so index 1 is locale-independent.
 */
export function findMemRow(card: HTMLElement): HTMLElement | null {
  const rows: HTMLElement[] = []
  for (const child of Array.from(card.children)) {
    if (!(child instanceof HTMLElement)) continue
    if (child.hasAttribute(HOST_ATTR)) continue
    if (
      child.classList.contains('font-mono') &&
      child.classList.contains('tabular-nums')
    ) {
      rows.push(child)
    }
  }
  return rows.length >= 2 ? rows[1] : null
}

/**
 * Ensures a single portal host exists immediately after the MEM row.
 * Idempotent so MutationObserver callbacks do not loop.
 */
export function ensureHost(doc: Document): HTMLElement | null {
  const card = doc.getElementById(METRICS_CARD_ID)
  if (!card) return null

  const memRow = findMemRow(card)
  const existing = card.querySelector<HTMLElement>(`[${HOST_ATTR}="1"]`)
  if (!memRow) {
    existing?.remove()
    return null
  }

  if (existing && memRow.nextElementSibling === existing) {
    return existing
  }

  const host = existing ?? doc.createElement('div')
  host.setAttribute(HOST_ATTR, '1')
  host.className = 'flex flex-col gap-1.5'
  memRow.after(host)
  return host
}

export function removeHost(doc: Document): void {
  for (const el of Array.from(doc.querySelectorAll(`[${HOST_ATTR}="1"]`))) {
    el.remove()
  }
}
