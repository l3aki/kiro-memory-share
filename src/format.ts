import type { MemoryBreakdown } from './types'

const CATEGORY_LABELS: Record<string, string> = {
  sessions: 'Sessions',
  warm_pool: 'Warm pool',
  other_agents: 'Other agent runtimes',
  mcp_gateway: 'MCP gateway',
  gateway: 'Gateway',
  gateway_helpers: 'Gateway helpers',
  desktop: 'Desktop app',
}

export function categoryLabel(id: string): string {
  return CATEGORY_LABELS[id] ?? id
}

/** Matches Kiro Crew's website/src/utils/metricColor.ts thresholds. */
export function metricColor(ratio: number | null | undefined): string {
  if (ratio == null || !Number.isFinite(ratio)) return 'text-muted'
  return ratio > 0.9 ? 'text-danger' : ratio > 0.7 ? 'text-warn' : 'text-muted'
}

/** Formats MiB as GB with one decimal, matching MetricsCard MEM detail. */
export function fmtGb(
  mb: number | null | undefined,
  opts?: { partial?: boolean },
): string {
  if (mb == null || !Number.isFinite(mb)) return '—'
  const gb = mb / 1024
  const formatted = new Intl.NumberFormat(undefined, {
    maximumFractionDigits: 1,
  }).format(gb)
  return `${opts?.partial ? '>= ' : ''}${formatted} GB`
}

/** Formats a 0..1 ratio as a whole percent, matching MetricsCard rows. */
export function fmtPct(ratio: number | null | undefined): string {
  if (ratio == null || !Number.isFinite(ratio)) return '—'
  return new Intl.NumberFormat(undefined, {
    style: 'percent',
    maximumFractionDigits: 0,
  }).format(ratio)
}

export function totalRatio(
  breakdown: MemoryBreakdown,
  hostMb: number | null | undefined,
): number | null {
  if (breakdown.host_pct != null && Number.isFinite(breakdown.host_pct)) {
    return breakdown.host_pct / 100
  }
  if (
    Number.isFinite(breakdown.total_mb) &&
    hostMb != null &&
    Number.isFinite(hostMb) &&
    hostMb > 0
  ) {
    return breakdown.total_mb / hostMb
  }
  return null
}

export function partRatio(
  mb: number | null | undefined,
  hostMb: number | null | undefined,
): number | null {
  if (
    mb == null ||
    !Number.isFinite(mb) ||
    hostMb == null ||
    !Number.isFinite(hostMb) ||
    hostMb <= 0
  ) {
    return null
  }
  return mb / hostMb
}

export function kiroTooltip(
  rssIsUpperBound: boolean | undefined,
  partial: boolean,
): string {
  const notes: string[] = []
  if (rssIsUpperBound) {
    notes.push('Resident memory upper bound across Kiro Crew processes (same source as System -> Sessions).')
  } else {
    notes.push('Memory footprint across Kiro Crew processes (same source as System -> Sessions; may differ slightly from the host MEM probe).')
  }
  if (partial) {
    notes.push('Some parts could not be measured on this host and are omitted from the total.')
  }
  return notes.join(' ')
}
