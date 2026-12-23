export default function ArchitectureDiagram() {
  const ascii = [
    '┌─────────────┐     /api     ┌──────────────────┐   Curator   ┌─────────────┐',
    '│ 前端控制台   │ ──────────► │   业务服务(屎山)   │ ──────────► │ ZK Server   │',
    '│ React+AntD  │             │ Java+Spring Boot  │             │ jute.maxbuf │',
    '│ nginx:80    │ ◄────────── │     :8080         │ ◄────────── │  ~1MB(默认)  │',
    '└─────────────┘             └──────────────────┘             └─────────────┘',
  ]

  return (
    <pre
      style={{
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
        fontSize: 12,
        lineHeight: 1.5,
        color: '#334155',
        background: '#F8FAFC',
        padding: 16,
        borderRadius: 8,
        overflowX: 'auto',
        margin: 0,
      }}
    >
      {ascii.map((line, i) => (
        <div key={i}>{line}</div>
      ))}
    </pre>
  )
}
