import { useRef, useEffect, useState } from 'react'
import * as d3 from 'd3'
import { Button, Space, Tag, Typography } from 'antd'
const { Text } = Typography

/* ===================================================================
 * D3 级联故障动画（可交互 — 两条路径演示）
 * =================================================================== */
export function CascadeFailureAnimation() {
  const ref = useRef<HTMLDivElement>(null)
  const [scenario, setScenario] = useState<'idle' | 'retry' | 'restart'>('idle')

  useEffect(() => {
    if (!ref.current || scenario === 'idle') return
    const el = ref.current
    d3.select(el).selectAll('*').remove()

    const w = el.clientWidth || 600
    const h = scenario === 'retry' ? 280 : 320
    const svg = d3.select(el).append('svg').attr('viewBox', '0 0 ' + w + ' ' + h).attr('class', 'd3-chart')

    if (scenario === 'retry') {
      drawRetryScenario(svg, w, h)
    } else {
      drawRestartScenario(svg, w, h)
    }

    return function () { d3.select(el).selectAll('*').remove() }
  }, [scenario])

  return (
    <div>
      <div ref={ref} style={{ width: '100%', minHeight: 280, margin: '12px 0' }} />
      <div style={{ marginTop: 12, textAlign: 'center' }}>
        <Space>
          <Button size="small" type="primary" danger onClick={() => setScenario('retry')} disabled={scenario === 'retry'}>
            ⚡ 路径 A：客户端无限重试拖垮
          </Button>
          <Button size="small" type="primary" danger onClick={() => setScenario('restart')} disabled={scenario === 'restart'}>
            💥 路径 B：重启加载快照失败
          </Button>
          <Button size="small" onClick={() => setScenario('idle')}>🔄 重置</Button>
        </Space>
        <div style={{ marginTop: 8 }}>
          <Text type="secondary" style={{ fontSize: 12 }}>
            点击按钮查看两种级联崩溃路径的可视化演示
          </Text>
        </div>
      </div>
    </div>
  )
}

function drawRetryScenario(svg: any, w: number, h: number) {
  const g = svg.append('g').attr('transform', 'translate(20, 20)')

  // Client
  const clientX = 80, clientY = 80
  g.append('rect').attr('x', clientX - 40).attr('y', clientY - 25)
    .attr('width', 80).attr('height', 50).attr('rx', 8)
    .attr('fill', '#FEE2E2').attr('stroke', '#DC2626').attr('stroke-width', 2)
  g.append('text').attr('x', clientX).attr('y', clientY + 5)
    .attr('text-anchor', 'middle').attr('font-size', '12px').attr('font-weight', '600')
    .attr('fill', '#DC2626').text('客户端')

  // ZK Server
  const zkX = w - 100, zkY = 80
  g.append('rect').attr('x', zkX - 50).attr('y', zkY - 30)
    .attr('width', 100).attr('height', 60).attr('rx', 8)
    .attr('fill', '#FEF3C7').attr('stroke', '#D97706').attr('stroke-width', 2)
  g.append('text').attr('x', zkX).attr('y', zkY + 5)
    .attr('text-anchor', 'middle').attr('font-size', '12px').attr('font-weight', '600')
    .attr('fill', '#D97706').text('ZK Server')

  // Animated retry arrows
  for (let i = 0; i < 5; i++) {
    const arrow = g.append('line')
      .attr('x1', clientX + 40).attr('y1', clientY)
      .attr('x2', zkX - 50).attr('y2', zkY)
      .attr('stroke', '#DC2626').attr('stroke-width', 2)
      .attr('stroke-dasharray', '4,2')
      .attr('opacity', 0)

    arrow.transition()
      .delay(400 + i * 300)
      .duration(400)
      .ease(d3.easeLinear)
      .attr('opacity', 0.8)
      .transition()
      .duration(200)
      .attr('opacity', 0)
  }

  // Crash effect
  g.append('text')
    .attr('x', zkX).attr('y', zkY + 55)
    .attr('text-anchor', 'middle').attr('font-size', '11px')
    .attr('fill', '#DC2626').attr('opacity', 0)
    .text('⚠ GC 频繁 → OOM → 崩溃')
    .transition()
    .delay(2000)
    .duration(500)
    .attr('opacity', 1)

  // Explanation
  g.append('text')
    .attr('x', w / 2).attr('y', h - 40)
    .attr('text-anchor', 'middle').attr('font-size', '11px')
    .attr('fill', '#64748B')
    .text('ConnectionLoss → 无退避重试 → 瞬间打爆 ZK Server')
}

function drawRestartScenario(svg: any, w: number, h: number) {
  const g = svg.append('g').attr('transform', 'translate(20, 20)')

  // ZK Server
  const zkX = w / 2, zkY = 60
  g.append('rect').attr('x', zkX - 60).attr('y', zkY - 25)
    .attr('width', 120).attr('height', 50).attr('rx', 8)
    .attr('fill', '#FEF3C7').attr('stroke', '#D97706').attr('stroke-width', 2)
  g.append('text').attr('x', zkX).attr('y', zkY + 5)
    .attr('text-anchor', 'middle').attr('font-size', '12px').attr('font-weight', '600')
    .attr('fill', '#D97706').text('ZK Server')

  // Snapshot
  const snapY = zkY + 80
  g.append('rect').attr('x', zkX - 50).attr('y', snapY - 20)
    .attr('width', 100).attr('height', 40).attr('rx', 6)
    .attr('fill', '#F1F5F9').attr('stroke', '#94A3B8').attr('stroke-width', 1)
  g.append('text').attr('x', zkX).attr('y', snapY + 5)
    .attr('text-anchor', 'middle').attr('font-size', '11px')
    .attr('fill', '#64748B').text('快照含超大节点')

  // Loading animation
  const loadingG = g.append('g').attr('transform', 'translate(' + zkX + ', ' + (snapY + 50) + ')')
  for (let i = 0; i < 3; i++) {
    loadingG.append('circle')
      .attr('cx', -15 + i * 15).attr('cy', 0).attr('r', 4)
      .attr('fill', '#D97706').attr('opacity', 0)
      .transition()
      .delay(800 + i * 200)
      .duration(300)
      .ease(d3.easeCubicOut)
      .attr('opacity', 0.8)
  }

  // Error
  g.append('text')
    .attr('x', zkX).attr('y', snapY + 90)
    .attr('text-anchor', 'middle').attr('font-size', '12px')
    .attr('fill', '#DC2626').attr('font-weight', '600')
    .attr('opacity', 0)
    .text('❌ 反序列化失败 → crash loop')
    .transition()
    .delay(1600)
    .duration(500)
    .attr('opacity', 1)

  // Fix hint
  g.append('text')
    .attr('x', zkX).attr('y', h - 30)
    .attr('text-anchor', 'middle').attr('font-size', '11px')
    .attr('fill', '#64748B')
    .text('临时方案：调大 jute.maxbuffer → 连上 → 清理数据')
}

/* ===================================================================
 * D3 修复对比图（带过渡动画）
 * =================================================================== */
export function FixComparison() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!ref.current) return
    const el = ref.current
    d3.select(el).selectAll('*').remove()

    const data = [
      { layer: '数据组织层', measure: '分片/分层', effect: '治本', bars: 90, color: '#059669' },
      { layer: '读取层', measure: '限流/分页', effect: '防御', bars: 65, color: '#D97706' },
      { layer: '异常处理层', measure: '退避+熔断', effect: '止损', bars: 75, color: '#7C3AED' },
    ]

    const w = el.clientWidth || 500
    const h = 200
    const svg = d3.select(el).append('svg').attr('viewBox', '0 0 ' + w + ' ' + h).attr('class', 'd3-chart')

    const margin = { top: 20, right: 80, bottom: 10, left: 90 }
    const innerW = w - margin.left - margin.right
    const barH = 34
    const gap = 16

    const g = svg.append('g').attr('transform', 'translate(' + margin.left + ', ' + margin.top + ')')

    data.forEach(function (d: any, i: number) {
      const y = i * (barH + gap)
      const bw = innerW * d.bars / 100

      g.append('text')
        .attr('x', -8).attr('y', y + barH / 2 + 4)
        .attr('text-anchor', 'end').attr('font-size', '13px')
        .attr('font-weight', '600').attr('fill', '#334155')
        .text(d.layer)

      g.append('rect')
        .attr('x', 0).attr('y', y)
        .attr('width', innerW).attr('height', barH)
        .attr('rx', 6).attr('fill', '#F1F5F9')

      const bar = g.append('rect')
        .attr('x', 0).attr('y', y)
        .attr('width', 0).attr('height', barH)
        .attr('rx', 6).attr('fill', d.color)
        .attr('opacity', 0.75)

      bar.transition()
        .duration(800)
        .delay(i * 200)
        .ease(d3.easeCubicOut)
        .attr('width', bw)

      g.append('text')
        .attr('x', 8).attr('y', y + barH / 2 + 4)
        .attr('font-size', '12px').attr('fill', '#fff')
        .attr('font-weight', '600').attr('opacity', 0)
        .text(d.measure)
        .transition()
        .duration(400)
        .delay(i * 200 + 600)
        .attr('opacity', 1)

      g.append('rect')
        .attr('x', innerW + 12).attr('y', y + 4)
        .attr('width', 50).attr('height', 22)
        .attr('rx', 11).attr('fill', d.color + '1A')

      g.append('text')
        .attr('x', innerW + 37).attr('y', y + 19)
        .attr('text-anchor', 'middle').attr('font-size', '11px')
        .attr('fill', d.color).attr('font-weight', '600')
        .text(d.effect)
    })

    return function () { d3.select(el).selectAll('*').remove() }
  }, [])

  return <div ref={ref} style={{ width: '100%', minHeight: 200, margin: '16px 0' }} />
}
