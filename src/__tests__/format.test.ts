import { describe, expect, it } from 'vitest'
import {
  categoryLabel,
  fmtGb,
  fmtPct,
  kiroTooltip,
  metricColor,
  partRatio,
  totalRatio,
} from '../format'

describe('format helpers', () => {
  it('maps known category ids and falls back to raw id', () => {
    expect(categoryLabel('sessions')).toBe('Sessions')
    expect(categoryLabel('warm_pool')).toBe('Warm pool')
    expect(categoryLabel('other_agents')).toBe('Other agent runtimes')
    expect(categoryLabel('mcp_gateway')).toBe('MCP gateway')
    expect(categoryLabel('gateway')).toBe('Gateway')
    expect(categoryLabel('gateway_helpers')).toBe('Gateway helpers')
    expect(categoryLabel('desktop')).toBe('Desktop app')
    expect(categoryLabel('future_part')).toBe('future_part')
  })

  it('matches Kiro Crew metricColor thresholds', () => {
    expect(metricColor(0.7)).toBe('text-muted')
    expect(metricColor(0.71)).toBe('text-warn')
    expect(metricColor(0.9)).toBe('text-warn')
    expect(metricColor(0.91)).toBe('text-danger')
    expect(metricColor(null)).toBe('text-muted')
  })

  it('formats GB values, null dashes and partial prefix', () => {
    expect(fmtGb(2867.2)).toMatch(/2[.,]8 GB/)
    expect(fmtGb(2867.2, { partial: true })).toMatch(/^>= 2[.,]8 GB$/)
    expect(fmtGb(null)).toBe('—')
    expect(fmtGb(undefined)).toBe('—')
  })

  it('formats percentages and handles null ratios', () => {
    expect(fmtPct(0.18)).toMatch(/18%/)
    expect(fmtPct(null)).toBe('—')
  })

  it('computes totalRatio from host_pct or fallback host_mb', () => {
    expect(
      totalRatio({ total_mb: 2048, host_pct: 12.5, partial: false, categories: [] }, 16384),
    ).toBeCloseTo(0.125)
    expect(
      totalRatio({ total_mb: 2048, host_pct: null, partial: false, categories: [] }, 16384),
    ).toBeCloseTo(0.125)
    expect(
      totalRatio({ total_mb: 2048, host_pct: null, partial: false, categories: [] }, null),
    ).toBeNull()
  })

  it('computes partRatio safely', () => {
    expect(partRatio(1024, 16384)).toBeCloseTo(0.0625)
    expect(partRatio(null, 16384)).toBeNull()
    expect(partRatio(1024, 0)).toBeNull()
  })

  it('builds tooltip note for upper bound and partial breakdown', () => {
    expect(kiroTooltip(true, false)).toContain('upper bound')
    expect(kiroTooltip(false, true)).toContain('could not be measured')
  })
})
