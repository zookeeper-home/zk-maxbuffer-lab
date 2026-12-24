import React from 'react'

// 实验拓扑：三节点链路，宽度自适应；窄屏自动竖排。
// 与 docker-compose 的链路一一对应：前端 → 业务服务 → ZK Server。
const nodes = [
  { id: '前端控制台', meta: ['React + Ant Design', 'nginx :80'] },
  { id: '业务服务', meta: ['Java + Spring Boot', ':8080'], link: '/api' },
  { id: 'ZK Server', meta: ['Curator 客户端', 'jute.maxbuffer ≈ 1MB'], link: 'Curator' },
]

export default function ArchitectureDiagram() {
  return (
    <div className="arch-flow" role="img" aria-label="前端控制台经业务服务访问 ZooKeeper：请求走 /api，业务服务经 Curator 访问 ZK Server">
      {nodes.map((node, index) => (
        <React.Fragment key={node.id}>
          {node.link && (
            <div className="arch-link">
              <span className="arch-link-label">{node.link}</span>
              <span className="arch-arrow" aria-hidden="true">→</span>
            </div>
          )}
          <div className={`arch-node${index === 2 ? ' is-target' : ''}`}>
            <span className="arch-node-id">{node.id}</span>
            {node.meta.map((line) => (
              <span className="arch-node-meta" key={line}>{line}</span>
            ))}
          </div>
        </React.Fragment>
      ))}
    </div>
  )
}
