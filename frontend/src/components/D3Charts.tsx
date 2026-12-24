import { useRef, useEffect } from 'react'
import * as d3 from 'd3'

/* ===================================================================
 * D3 修复对比图（静态条形，避免自动播放）
 * =================================================================== */
export function FixComparison() {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!ref.current) return
    const el = ref.current
    d3.select(el).selectAll('*').remove()

    // D3 需要具体色值，无法读取 CSS 变量；以下颜色与 index.css :root 的
    // --success / --warning / --accent / --text / --surface-sunken 一一对应，改动请同步 DESIGN.md
    const data = [
      { layer: '数据组织层', measure: '分片/分层', effect: '治本', bars: 90, color: '#1C7A55' },
      { layer: '读取层', measure: '限流/分页', effect: '防御', bars: 65, color: '#8F570D' },
      { layer: '异常处理层', measure: '退避+熔断', effect: '止损', bars: 75, color: '#2B5FD9' },
    ]

    const w = Math.max(el.clientWidth || 0, 320)
    const h = 18 + 3 * 30 + 2 * 14 + 6
    const svg = d3.select(el).append('svg').attr('viewBox', '0 0 ' + w + ' ' + h).attr('class', 'd3-chart')

    const margin = { top: 18, right: 62, bottom: 6, left: 82 }
    const innerW = w - margin.left - margin.right
    const barH = 30
    const gap = 14

    const g = svg.append('g').attr('transform', 'translate(' + margin.left + ', ' + margin.top + ')')

    data.forEach(function (d: any, i: number) {
      const y = i * (barH + gap)
      const bw = innerW * d.bars / 100

      g.append('text')
        .attr('x', -8).attr('y', y + barH / 2 + 4)
        .attr('text-anchor', 'end').attr('font-size', '12.5px')
        .attr('font-weight', '600').attr('fill', '#1B2230')
        .text(d.layer)

      g.append('rect')
        .attr('x', 0).attr('y', y)
        .attr('width', innerW).attr('height', barH)
        .attr('rx', 6).attr('fill', '#F1F3F6')

      g.append('rect')
        .attr('x', 0).attr('y', y)
        .attr('width', bw).attr('height', barH)
        .attr('rx', 6).attr('fill', d.color)
        .attr('opacity', 0.9)

      g.append('text')
        .attr('x', 8).attr('y', y + barH / 2 + 4)
        .attr('font-size', '12px').attr('fill', '#fff')
        .attr('font-weight', '600').attr('opacity', 1)
        .text(d.measure)

      g.append('rect')
        .attr('x', innerW + 8).attr('y', y + 4)
        .attr('width', 46).attr('height', 22)
        .attr('rx', 4).attr('fill', d.color + '1A')

      g.append('text')
        .attr('x', innerW + 31).attr('y', y + 19)
        .attr('text-anchor', 'middle').attr('font-size', '11px')
        .attr('fill', d.color).attr('font-weight', '600')
        .text(d.effect)
    })

    return function () { d3.select(el).selectAll('*').remove() }
  }, [])

  return (
    <div className="chart-scroll">
      <div ref={ref} style={{ width: '100%', minHeight: 150, margin: '10px 0 2px' }} />
    </div>
  )
}
