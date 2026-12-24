import { useMemo } from 'react'
import { Card, Typography } from 'antd'

const { Text } = Typography

export type PacketStatus = {
  childCount: number
  estimatedResponseBytes: number
  maxBufferBytes: number
}

/**
 * 控制台的「响应包长度」画布。
 * 数据全部来自 /api/status 的估算字段，不在前端重算；画布只回答一个问题：
 * 当前子节点名列表的估算大小离单包上限还有多远。
 */
export default function ResponsePacketCanvas({ status, placeholder }: { status: PacketStatus | null; placeholder?: string }) {
  const view = useMemo(() => {
    if (!status || status.maxBufferBytes <= 0) {
      return { ratio: 0, over: false, near: false, bytesText: '—', limitText: '—', perNode: 0, count: 0 }
    }
    const ratio = status.estimatedResponseBytes / status.maxBufferBytes
    const perNode = status.childCount > 0 ? Math.round(status.estimatedResponseBytes / status.childCount) : 0
    return {
      ratio,
      over: ratio >= 1,
      near: ratio > 0.7 && ratio < 1,
      bytesText: formatBytes(status.estimatedResponseBytes),
      limitText: formatBytes(status.maxBufferBytes),
      perNode,
      count: status.childCount,
    }
  }, [status])

  // 画布只画到上限的 1.25 倍，超限部分用溢出段表达，避免长条无意义延伸
  const MAX_VISIBLE = 1.25
  const shownRatio = Math.min(view.ratio, MAX_VISIBLE)
  const fillPct = (shownRatio / MAX_VISIBLE) * 100
  const limitPct = (1 / MAX_VISIBLE) * 100
  const tone = view.over ? 'var(--danger)' : view.near ? 'var(--warning)' : 'var(--success)'
  const verdict = view.over ? '超过上限，读取会被长度检查拒绝' : view.near ? '接近上限，增加子节点或加长名称就会越线' : '在安全范围内'

  if (!status) {
    return (
      <Card size="small" className="packet-canvas" aria-label="响应包长度估算画布">
        <div className="packet-heading">
          <Text strong>单次 getChildren 响应包估算</Text>
        </div>
        <div className="note-panel">
          {placeholder ?? <>等待实验后端返回数据。连上 <span className="mono">/api/status</span> 后这里会画出包长与上限。</>}
        </div>
      </Card>
    )
  }

  return (
    <Card size="small" className="packet-canvas" aria-label="响应包长度估算画布">
      <div className="packet-heading">
        <Text strong>单次 getChildren 响应包估算</Text>
        <span className={`packet-verdict${view.over ? ' is-danger' : view.near ? ' is-warning' : ''}`}>{verdict}</span>
      </div>

      <div className="packet-scroll">
      <svg viewBox="0 0 720 132" className="packet-svg" role="img"
        aria-label={`估算 ${view.bytesText}，上限 ${view.limitText}，占上限 ${Math.round(view.ratio * 100)}%`}>
        {/* 包体：一个包就是一个框，宽度代表估算长度 */}
        <rect x="0" y="0" width={Math.max(2, fillPct / 100 * 700)} height="46" rx="6" fill={tone} opacity="0.18" stroke={tone} strokeWidth="1.5" />
        <text x="10" y="28" className="packet-label" style={{ fill: 'var(--text)' }}>
          {view.count} 个子节点名 · 约 {view.bytesText}
        </text>

        {/* 上限参考线；越过它时，服务端长度检查拒绝该包 */}
        <line x1={limitPct / 100 * 700} y1="-8" x2={limitPct / 100 * 700} y2="108" stroke="var(--danger)" strokeWidth="2" strokeDasharray="5,3" />
        <text x={limitPct / 100 * 700} y="20" textAnchor="middle" className="packet-axis" style={{ fill: 'var(--danger)' }}>
          jute.maxbuffer {view.limitText}
        </text>

        {/* 读数：每节点均摊长度，解释“为什么节点一多就越线” */}
        <text x="0" y="82" className="packet-axis" style={{ fill: 'var(--text)' }}>每个子节点名均摊约 {view.perNode} 字节</text>
        <text x="0" y="102" className="packet-axis" style={{ fill: 'var(--text-tertiary)' }}>估算 = 子节点数 × 80 字节（服务端粗算，非精确序列化长度）</text>
      </svg>
      </div>

      <Text type="secondary" className="packet-note">
        长度检查在服务端执行；估算只用于提前看趋势，判定以真实读取结果和日志为准。
      </Text>
    </Card>
  )
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${bytes} B`
}
