import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { HOST_ATTR, METRICS_CARD_ID } from '../domAnchor'
import type { SessionsMemoryPayload } from '../types'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const getMock = vi.fn()
const apiMock = { get: getMock }

vi.mock('@kirocrew/app-sdk', () => ({
  useAppApi: () => apiMock,
}))

import KiroMemoryShareStartup, { CACHE_TTL_MS, SESSIONS_MEMORY_PATH } from '../startup'

let activeRoots: Root[] = []

function mountStartup() {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)
  activeRoots.push(root)
  act(() => {
    root.render(<KiroMemoryShareStartup />)
  })
  return {
    unmount: () => {
      act(() => {
        root.unmount()
      })
      container.remove()
    },
  }
}

async function flush() {
  await act(async () => {
    for (let i = 0; i < 6; i++) {
      await Promise.resolve()
    }
  })
}

function appendMetricsCard() {
  const card = document.createElement('div')
  card.id = METRICS_CARD_ID
  const title = document.createElement('div')
  title.textContent = 'System metrics'
  card.appendChild(title)

  for (const label of ['CPU', 'MEM', 'DSK']) {
    const row = document.createElement('div')
    row.className = 'flex items-baseline justify-between gap-4 text-[11px] font-mono tabular-nums'
    row.textContent = label
    card.appendChild(row)
  }

  document.body.appendChild(card)
  return card
}

const samplePayload: SessionsMemoryPayload = {
  totals: {
    host_mb: 16384,
    rss_is_upper_bound: false,
    breakdown: {
      total_mb: 2867.2,
      host_pct: 17.5,
      partial: false,
      categories: [
        { id: 'sessions', mb: 1945.6, procs: 12, top: [] },
        { id: 'mcp_gateway', mb: 409.6, procs: 4, top: [] },
        { id: 'gateway', mb: 307.2, procs: 1, top: [] },
        { id: 'desktop', mb: null, procs: null, top: [] },
      ],
    },
  },
}

describe('KiroMemoryShareStartup', () => {
  beforeEach(() => {
    getMock.mockReset()
    document.body.innerHTML = ''
    activeRoots = []
  })

  afterEach(() => {
    for (const root of activeRoots) {
      act(() => {
        root.unmount()
      })
    }
    activeRoots = []
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('makes zero requests while card is closed', () => {
    mountStartup()
    expect(getMock).not.toHaveBeenCalled()
  })

  it('fetches once on card open and renders Kiro total plus parts under MEM', async () => {
    getMock.mockResolvedValueOnce(samplePayload)
    const { unmount } = mountStartup()

    let card!: HTMLElement
    await act(async () => {
      card = appendMetricsCard()
    })
    await flush()

    expect(card.querySelector('[data-testid="kiro-memory-total"]')).not.toBeNull()
    expect(getMock).toHaveBeenCalledTimes(1)
    expect(getMock).toHaveBeenCalledWith(
      SESSIONS_MEMORY_PATH,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )

    const total = card.querySelector('[data-testid="kiro-memory-total"]')!
    expect(total.textContent).toContain('Kiro')
    expect(total.textContent).toMatch(/2[.,]8 GB/)
    expect(total.textContent).toMatch(/18%/)

    const desktop = card.querySelector('[data-testid="kiro-memory-part-desktop"]')!
    expect(desktop.textContent).toContain('Desktop app')
    expect(desktop.textContent).toContain('—')

    // Host sits immediately between MEM (index 2) and DSK (index 4).
    const children = Array.from(card.children)
    expect(children[2].textContent).toBe('MEM')
    expect(children[3].getAttribute(HOST_ATTR)).toBe('1')
    expect(children[4].textContent).toBe('DSK')

    unmount()
    expect(card.querySelector(`[${HOST_ATTR}="1"]`)).toBeNull()
  })

  it('reuses cache within 5s when card closes and reopens', async () => {
    getMock.mockResolvedValue(samplePayload)
    mountStartup()

    let card!: HTMLElement
    await act(async () => {
      card = appendMetricsCard()
    })
    await flush()
    expect(card.querySelector('[data-testid="kiro-memory-total"]')).not.toBeNull()
    expect(getMock).toHaveBeenCalledTimes(1)

    await act(async () => {
      card.remove()
    })
    await flush()

    let card2!: HTMLElement
    await act(async () => {
      card2 = appendMetricsCard()
    })
    await flush()
    expect(card2.querySelector('[data-testid="kiro-memory-total"]')).not.toBeNull()
    expect(getMock).toHaveBeenCalledTimes(1)
  })

  it('refetches after cache TTL expires', async () => {
    let now = 1_000
    vi.spyOn(Date, 'now').mockImplementation(() => now)

    getMock.mockResolvedValue(samplePayload)
    mountStartup()

    let card!: HTMLElement
    await act(async () => {
      card = appendMetricsCard()
    })
    await flush()
    expect(getMock).toHaveBeenCalledTimes(1)

    await act(async () => {
      card.remove()
    })
    await flush()

    now += CACHE_TTL_MS + 10
    await act(async () => {
      appendMetricsCard()
    })
    await flush()
    expect(getMock).toHaveBeenCalledTimes(2)
  })

  it('renders >= prefix when partial and renders nothing when breakdown is missing', async () => {
    let now = 10_000
    vi.spyOn(Date, 'now').mockImplementation(() => now)

    getMock.mockResolvedValueOnce({
      totals: {
        host_mb: 16384,
        breakdown: { total_mb: 2048, host_pct: 12.5, partial: true, categories: [] },
      },
    })
    mountStartup()

    let card!: HTMLElement
    await act(async () => {
      card = appendMetricsCard()
    })
    await flush()
    expect(card.querySelector('[data-testid="kiro-memory-total"]')?.textContent).toContain('>= ')

    await act(async () => {
      card.remove()
    })
    await flush()

    now += CACHE_TTL_MS + 100
    getMock.mockResolvedValueOnce({ totals: { breakdown: null } })
    let card2!: HTMLElement
    await act(async () => {
      card2 = appendMetricsCard()
    })
    await flush()
    expect(getMock).toHaveBeenCalledTimes(2)
    expect(card2.querySelector('[data-testid="kiro-memory-total"]')).toBeNull()
  })
})
