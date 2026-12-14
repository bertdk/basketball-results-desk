import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { BoxScore } from './pbp'

const W = 340, H = 200, L = 28, R = 8, T = 8, B = 24
const HOME = '#B03A08', AWAY = '#14213D'

export function ScoreChart({ box, home, away }: { box: BoxScore; home: string; away: string }) {
  const periods = Math.max(box.periods.length, 1)
  const maxMin = periods * 10
  const top = Math.max(box.homeTotal, box.awayTotal, 1)
  const step = top > 80 ? 20 : top > 40 ? 10 : 5
  const yMax = Math.ceil(top / step) * step
  const x = (m: number) => L + (m / maxMin) * (W - L - R)
  const y = (v: number) => H - B - (v / yMax) * (H - T - B)
  const pts = [{ minute: 0, t: 0, home: 0, away: 0 }, ...box.timeline]
  const line = (k: 'home' | 'away') => pts.map((p) => `${x(p.t).toFixed(1)},${y(p[k]).toFixed(1)}`).join(' ')
  const [sel, setSel] = useState<number | null>(null)
  const cur = sel === null ? null : pts[sel]

  const pick = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const m = ((e.clientX - r.left) / r.width) * W
    let best = 0
    pts.forEach((p, i) => { if (Math.abs(x(p.t) - m) < Math.abs(x(pts[best].t) - m)) best = i })
    setSel(best)
  }
  const key = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') setSel((s) => Math.min((s ?? -1) + 1, pts.length - 1))
    else if (e.key === 'ArrowLeft') setSel((s) => Math.max((s ?? pts.length) - 1, 0))
    else if (e.key === 'Escape') setSel(null)
    else return
    e.preventDefault()
  }
  const label = cur && `Q${Math.min(Math.max(Math.ceil(cur.minute / 10), 1), periods)}, ${cur.minute}′: ${home} ${cur.home} – ${away} ${cur.away}`
  const tipW = 112
  const tipX = cur ? Math.min(Math.max(x(cur.t) - tipW / 2, L), W - R - tipW) : 0
  const ticks = Array.from({ length: yMax / step + 1 }, (_, i) => i * step)

  return (
    <>
      <svg
        viewBox={`0 0 ${W} ${H}`} role="img" tabIndex={0} style={{ width: '100%', touchAction: 'pan-y', outlineOffset: 2 }}
        aria-label={`Scoreverloop: ${box.homeTotal >= box.awayTotal ? home : away} eindigt voor. Gebruik pijltjestoetsen voor details.`}
        onPointerMove={pick} onPointerDown={pick} onPointerLeave={(e) => e.pointerType === 'mouse' && setSel(null)}
        onKeyDown={key} onBlur={() => setSel(null)}
      >
        {ticks.map((v) => (
          <g key={v}>
            <path d={`M${L} ${y(v)}H${W - R}`} stroke="#E3E7EF" />
            <text x={L - 4} y={y(v) + 3} fontSize="9" textAnchor="end" fill="#55607A">{v}</text>
          </g>
        ))}
        {Array.from({ length: periods + 1 }, (_, i) => (
          <g key={i}>
            <path d={`M${x(i * 10)} ${T}V${H - B}`} stroke="#E3E7EF" />
            <text x={x(i * 10 + 5)} y={H - 8} fontSize="9" textAnchor="middle" fill="#55607A">{i < periods ? `Q${i + 1}` : ''}</text>
            <text x={x(i * 10)} y={H - B + 10} fontSize="8" textAnchor="middle" fill="#8A93A8">{i * 10}′</text>
          </g>
        ))}
        <path d={`M${L} ${H - B}H${W - R}M${L} ${T}V${H - B}`} stroke="#C5CBD8" />
        <polyline fill="none" stroke={HOME} strokeWidth="2.5" points={line('home')} />
        <polyline fill="none" stroke={AWAY} strokeWidth="2.5" points={line('away')} />
        {cur && (
          <g pointerEvents="none">
            <path d={`M${x(cur.t)} ${T}V${H - B}`} stroke="#55607A" strokeDasharray="3 3" />
            <circle cx={x(cur.t)} cy={y(cur.home)} r="4" fill={HOME} />
            <circle cx={x(cur.t)} cy={y(cur.away)} r="4" fill={AWAY} />
            <rect x={tipX} y={T} width={tipW} height="30" rx="4" fill="#fff" stroke="#C5CBD8" />
            <text x={tipX + 6} y={T + 12} fontSize="9" fill="#55607A">Q{Math.min(Math.max(Math.ceil(cur.minute / 10), 1), periods)} · {cur.minute}′</text>
            <text x={tipX + 6} y={T + 24} fontSize="10" fontWeight="700"><tspan fill={HOME}>{cur.home}</tspan><tspan fill="#55607A"> – </tspan><tspan fill={AWAY}>{cur.away}</tspan></text>
          </g>
        )}
      </svg>
      <div className="muted" aria-live="polite" style={{ minHeight: 18 }}>{label ?? 'Tik of beweeg over de grafiek voor details.'}</div>
    </>
  )
}
