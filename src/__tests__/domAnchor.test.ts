import { beforeEach, describe, expect, it } from 'vitest'
import { ensureHost, findMemRow, HOST_ATTR, METRICS_CARD_ID, removeHost } from '../domAnchor'

function mountCard(withRows = true) {
  const card = document.createElement('div')
  card.id = METRICS_CARD_ID
  const title = document.createElement('div')
  title.textContent = 'System metrics'
  card.appendChild(title)

  if (withRows) {
    for (const label of ['CPU', 'MEM', 'DSK']) {
      const row = document.createElement('div')
      row.className = 'flex items-baseline justify-between gap-4 text-[11px] font-mono tabular-nums'
      row.textContent = label
      card.appendChild(row)
    }
  } else {
    const unavailable = document.createElement('div')
    unavailable.textContent = 'Metrics unavailable'
    card.appendChild(unavailable)
  }

  document.body.appendChild(card)
  return card
}

describe('domAnchor', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  it('returns null when card is absent', () => {
    expect(ensureHost(document)).toBeNull()
  })

  it('inserts host directly after MEM row and stays idempotent', () => {
    const card = mountCard(true)
    const memRow = findMemRow(card)
    expect(memRow?.textContent).toBe('MEM')

    const host1 = ensureHost(document)
    expect(host1).not.toBeNull()
    expect(memRow?.nextElementSibling).toBe(host1)

    const host2 = ensureHost(document)
    expect(host2).toBe(host1)
    expect(card.querySelectorAll(`[${HOST_ATTR}="1"]`)).toHaveLength(1)
  })

  it('does not inject when metrics are unavailable', () => {
    const card = mountCard(false)
    expect(ensureHost(document)).toBeNull()
    expect(card.querySelector(`[${HOST_ATTR}="1"]`)).toBeNull()
  })

  it('removes injected host cleanly', () => {
    mountCard(true)
    ensureHost(document)
    removeHost(document)
    expect(document.querySelector(`[${HOST_ATTR}="1"]`)).toBeNull()
  })
})
