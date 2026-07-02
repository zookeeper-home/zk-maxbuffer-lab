import { Tabs, Typography } from 'antd'
import KnowledgePage from './pages/KnowledgePage'
import ConsolePage from './pages/ConsolePage'
import GuidePage from './pages/GuidePage'
import AnswerPage from './pages/AnswerPage'

const { Text } = Typography

export default function App() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-logo">
          <span className="app-logo-icon">🐘</span>
          <div>
            <div className="app-logo-title">ZooKeeper jute.maxbuffer 踩坑靶场</div>
            <div className="app-logo-sub">把经典的 1MB 超限坑，变成可实操的故障排查练习</div>
          </div>
        </div>
        <a
          href="https://github.com/zookeeper-home/zk-maxbuffer-lab"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#888', textDecoration: 'none' }}
        >
          <Text style={{ color: '#888' }}>GitHub →</Text>
        </a>
      </header>

      <div className="app-content">
        <Tabs
          defaultActiveKey="knowledge"
          items={[
            { key: 'knowledge', label: '📚 知识点讲解', children: <KnowledgePage /> },
            { key: 'console', label: '🎮 实操控制台', children: <ConsolePage /> },
            { key: 'guide', label: '🔍 排查引导', children: <GuidePage /> },
            { key: 'answer', label: '💡 答案', children: <AnswerPage /> },
          ]}
        />
      </div>
    </div>
  )
}
