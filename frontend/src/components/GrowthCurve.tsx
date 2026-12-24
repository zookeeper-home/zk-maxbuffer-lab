import { useMemo, useState } from 'react'
import { Card, Typography } from 'antd'

const { Text } = Typography

const LIMIT = 0xfffff // 1 MB 默认 jute.maxbuffer
const MAX_N = 60000
const pad = { top: 18, right: 16, bottom: 34, left: 52 }
const W = 640
const H = 240
const plotW = W - pad.left - pad.right
const plotH = H - pad.top - pad.bottom

const fmtBytes = (bytes: number) => {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${bytes} B`
}

/**
 * 增长曲线：滑杆调 N（节点数）与 L（平均名称字节数），实时算 2 × N × (L + 1)，
 * 并给出越线临界节点数 N* = 1 MB / (2 × (L + 1))。
 * 这一块是「迁移预测」的配套证据，不代替真实读取结果。
 */
export default function GrowthCurve() {
  const [n, setN] = useState(20000)
  const [l, setL] = useState(80)

  const view = useMemo(() => {
    const estimate = 2 * n * (l + 1)
    const critical = Math.floor(LIMIT / (2 * (l + 1)))
    const yMax = Math.max(estimate, LIMIT) * 1.15
    const x = (value: number) => pad.left + (value / MAX_N) * plotW
    const y = (value: number) => pad.top + plotH - (value / yMax) * plotH
    return {
      estimate,
      critical,
      over: estimate >= LIMIT,
      x,
      y,
      yMax,
      line: `${x(0)},${y(0)} ${x(MAX_N)},${y(2 * MAX_N * (l + 1))}`,
      marker: { cx: x(n), cy: y(estimate) },
      limitY: y(LIMIT),
    }
  }, [n, l])

  const clampN = (value: number) => Math.max(500, Math.min(MAX_N, value))

  return (
    <Card title="增长曲线：节点数 → 响应包长">
      <div className="growth-controls">
        <label className="growth-field">
          <span>子节点数 N <strong className="num">{n.toLocaleString()}</strong></span>
          <input
            type="range"
            min={500}
            max={MAX_N}
            step={500}
            value={n}
            onChange={(event) => setN(clampN(Number(event.target.value)))}
            aria-label="子节点数"
          />
        </label>
        <label className="growth-field">
          <span>平均名称长度 L <strong className="num">{l} B</strong></span>
          <input
            type="range"
            min={40}
            max={140}
            step={10}
            value={l}
            onChange={(event) => setL(Number(event.target.value))}
            aria-label="平均名称长度（字节）"
          />
        </label>
      </div>

      <div className="growth-readout">
        <span className={`sb-metric${view.over ? ' is-danger' : view.estimate > LIMIT * 0.7 ? ' is-warning' : ' is-success'}`}>
          <small>估算包长 2 × N × (L + 1)</small>
          <strong className="num">{fmtBytes(view.estimate)}</strong>
        </span>
        <span className="sb-metric">
          <small>越线临界 N*</small>
          <strong className="num">{view.critical.toLocaleString()}</strong>
        </span>
        <span className={`sb-metric${view.over ? ' is-danger' : ''}`}>
          <small>判定</small>
          <strong>{view.over ? '超过上限' : '在安全范围'}</strong>
        </span>
      </div>

      <div className="chart-scroll">
        <svg viewBox={`0 0 ${W} ${H}`} className="growth-svg" role="img"
          aria-label={`${n} 个节点、平均 ${l} 字节名称，估算 ${fmtBytes(view.estimate)}；临界 ${view.critical.toLocaleString()} 个节点`}>
          {/* 超过上限的区域 */}
          <rect x={pad.left} y={pad.top} width={plotW} height={Math.max(0, view.limitY - pad.top)} fill="var(--danger-soft)" />
          {/* 轴 */}
          <line x1={pad.left} y1={pad.top + plotH} x2={pad.left + plotW} y2={pad.top + plotH} stroke="var(--border-strong)" />
          <line x1={pad.left} y1={pad.top} x2={pad.left} y2={pad.top + plotH} stroke="var(--border-strong)" />
          <text x={pad.left - 8} y={view.limitY + 4} textAnchor="end" className="growth-axis">1.00 MB</text>
          <text x={pad.left - 8} y={pad.top + plotH + 4} textAnchor="end" className="growth-axis">0</text>
          <text x={pad.left} y={H - 10} className="growth-axis">0</text>
          <text x={pad.left + plotW} y={H - 10} textAnchor="end" className="growth-axis">{MAX_N.toLocaleString()} 个节点</text>

          {/* 上限参考线 */}
          <line x1={pad.left} y1={view.limitY} x2={pad.left + plotW} y2={view.limitY} stroke="var(--danger)" strokeWidth="1.5" strokeDasharray="5,3" />
          <text x={pad.left + 6} y={view.limitY - 6} className="growth-note">jute.maxbuffer 1 MB</text>

          {/* 增长线：包长与节点数成正比 */}
          <polyline points={view.line} fill="none" stroke="var(--chart-series-1)" strokeWidth="2" />

          {/* 当前点 */}
          <line x1={view.marker.cx} y1={pad.top} x2={view.marker.cx} y2={pad.top + plotH} stroke="var(--border-strong)" strokeWidth="1" />
          <circle cx={view.marker.cx} cy={view.marker.cy} r="5" fill={view.over ? 'var(--danger)' : 'var(--chart-series-1)'} />
          <text x={view.marker.cx + 8} y={Math.max(pad.top + 12, view.marker.cy - 8)} className="growth-note">当前 {fmtBytes(view.estimate)}</text>

          {/* 临界点 */}
          {view.critical <= MAX_N && (
            <>
              <line x1={view.x(view.critical)} y1={view.limitY} x2={view.x(view.critical)} y2={pad.top + plotH} stroke="var(--warning)" strokeWidth="1" strokeDasharray="2,3" />
              <text x={view.x(view.critical) + 6} y={view.limitY + 16} className="growth-note">N* = {view.critical.toLocaleString()}</text>
            </>
          )}
        </svg>
      </div>

      <Text type="secondary" className="growth-caption">
        N* = 1 MB ÷ (2 × (L + 1))：在当前名称长度下，节点数越过这个值，单次 getChildren 的响应就会超限。
        估算式用于提前判断趋势，判定仍以真实读取与日志为准。
      </Text>
    </Card>
  )
}
