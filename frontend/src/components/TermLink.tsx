import { Link } from 'react-router-dom'

/**
 * 术语首次出现处的锚点：跳到术语表对应条目。
 * HashRouter 下用 `/glossary#term-xxx`，术语页读取 location.hash 滚动定位。
 */
export default function TermLink({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <Link to={`/glossary#term-${id}`} className="term-link">
      {children}
    </Link>
  )
}
