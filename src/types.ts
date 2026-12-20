export interface MemoryBreakdownTopProcess {
  name: string
  procs: number
  mb: number
}

export interface MemoryBreakdownCategory {
  id: string
  mb: number | null
  procs: number | null
  top: MemoryBreakdownTopProcess[]
}

export interface MemoryBreakdown {
  total_mb: number
  host_pct: number | null
  partial: boolean
  categories: MemoryBreakdownCategory[]
}

export interface SessionsMemoryPayload {
  totals?: {
    rss_mb?: number
    host_mb?: number | null
    host_pct?: number | null
    rss_is_upper_bound?: boolean
    breakdown?: MemoryBreakdown | null
  }
  timings_ms?: Record<string, number>
}
