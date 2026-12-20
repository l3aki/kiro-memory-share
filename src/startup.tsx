import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useAppApi } from '@kirocrew/app-sdk'
import { ensureHost, removeHost } from './domAnchor'
import {
  categoryLabel,
  fmtGb,
  fmtPct,
  kiroTooltip,
  metricColor,
  partRatio,
  totalRatio,
} from './format'
import type { SessionsMemoryPayload } from './types'

export const CACHE_TTL_MS = 5_000
export const SESSIONS_MEMORY_PATH = '/api/sessions/memory'

interface CacheEntry {
  data: SessionsMemoryPayload
  fetchedAt: number
}

function KiroMemoryRows({ payload }: { payload: SessionsMemoryPayload }) {
  const breakdown = payload.totals?.breakdown
  if (!breakdown) return null

  const hostMb = payload.totals?.host_mb ?? null
  const kiroRatio = totalRatio(breakdown, hostMb)
  const tip = kiroTooltip(payload.totals?.rss_is_upper_bound, breakdown.partial)

  return (
    <>
      <div
        data-testid="kiro-memory-total"
        title={tip}
        className="flex items-baseline justify-between gap-4 text-[11px] font-mono tabular-nums"
        style={{ paddingLeft: 8 }}
      >
        <span className="text-muted">Kiro</span>
        <span className="flex items-baseline gap-1.5">
          <span className="text-muted text-[10px]">
            {fmtGb(breakdown.total_mb, { partial: breakdown.partial })}
          </span>
          <span className={metricColor(kiroRatio)}>{fmtPct(kiroRatio)}</span>
        </span>
      </div>
      {breakdown.categories.map(cat => {
        const ratio = partRatio(cat.mb, hostMb)
        return (
          <div
            key={cat.id}
            data-testid={`kiro-memory-part-${cat.id}`}
            className="flex items-baseline justify-between gap-4 text-[11px] font-mono tabular-nums"
            style={{ paddingLeft: 16 }}
          >
            <span className="text-muted">{categoryLabel(cat.id)}</span>
            <span className="flex items-baseline gap-1.5">
              <span className="text-muted text-[10px]">{fmtGb(cat.mb)}</span>
              <span className={metricColor(ratio)}>{fmtPct(ratio)}</span>
            </span>
          </div>
        )
      })}
    </>
  )
}

export default function KiroMemoryShareStartup() {
  const api = useAppApi()
  const apiRef = useRef(api)
  apiRef.current = api

  const [hostEl, setHostEl] = useState<HTMLElement | null>(null)
  const [payload, setPayload] = useState<SessionsMemoryPayload | null>(null)
  const cacheRef = useRef<CacheEntry | null>(null)

  useEffect(() => {
    const sync = () => {
      const next = ensureHost(document)
      setHostEl(prev => (prev === next ? prev : next))
    }

    sync()
    const observer = new MutationObserver(sync)
    observer.observe(document.body, { childList: true, subtree: true })

    return () => {
      observer.disconnect()
      removeHost(document)
    }
  }, [])

  useEffect(() => {
    if (!hostEl) return

    const cached = cacheRef.current
    if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
      setPayload(cached.data)
      return
    }

    const controller = new AbortController()
    let active = true

    apiRef.current
      .get<SessionsMemoryPayload>(SESSIONS_MEMORY_PATH, {
        signal: controller.signal,
      })
      .then(data => {
        if (!active) return
        cacheRef.current = { data, fetchedAt: Date.now() }
        setPayload(data)
      })
      .catch(err => {
        if (!active || controller.signal.aborted) return
        setPayload(null)
        console.debug('[kiro-memory-share] failed to read sessions memory:', err)
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [hostEl])

  if (!hostEl || !payload?.totals?.breakdown) return null
  return createPortal(<KiroMemoryRows payload={payload} />, hostEl)
}
