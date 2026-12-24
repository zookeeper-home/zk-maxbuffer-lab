import { useState } from 'react'
import { Layout, Tabs, Typography, Button, Space } from 'antd'
import {
  HomeOutlined,
  ExperimentOutlined,
  BookOutlined,
  BulbOutlined,
  ReadOutlined,
  GithubOutlined,
} from '@ant-design/icons'
import { Routes, Route, Link, useLocation } from 'react-router-dom'
import KnowledgePage from './pages/KnowledgePage'
import ConsolePage from './pages/ConsolePage'
import AnswerPage from './pages/AnswerPage'
import HomePage from './pages/HomePage'
import GlossaryPage from './pages/GlossaryPage'

const { Header, Content } = Layout
const { Text } = Typography

const tabItems = [
  {
    key: '/',
    label: (
      <Link to="/" style={{ color: 'inherit', textDecoration: 'none' }}>
        <Space size={6}>
          <HomeOutlined />
          <span>首页</span>
        </Space>
      </Link>
    ),
  },
  {
    key: '/console',
    label: (
      <Link to="/console" style={{ color: 'inherit', textDecoration: 'none' }}>
        <Space size={6}>
          <ExperimentOutlined />
          <span>实验</span>
        </Space>
      </Link>
    ),
  },
  {
    key: '/knowledge',
    label: (
      <Link to="/knowledge" style={{ color: 'inherit', textDecoration: 'none' }}>
        <Space size={6}>
          <BookOutlined />
          <span>原理</span>
        </Space>
      </Link>
    ),
  },
  {
    key: '/answer',
    label: (
      <Link to="/answer" style={{ color: 'inherit', textDecoration: 'none' }}>
        <Space size={6}>
          <BulbOutlined />
          <span>答案</span>
        </Space>
      </Link>
    ),
  },
  {
    key: '/glossary',
    label: (
      <Link to="/glossary" style={{ color: 'inherit', textDecoration: 'none' }}>
        <Space size={6}>
          <ReadOutlined />
          <span>术语</span>
        </Space>
      </Link>
    ),
  },
]

export default function App() {
  const location = useLocation()

  return (
    <Layout className="app-shell">
      <Header className="app-header">
        <div className="app-header-inner">
          <Link to="/" className="app-logo">
            <span className="app-logo-mark" aria-hidden="true">ZK</span>
            <span className="app-logo-text">jute.maxbuffer 靶场</span>
          </Link>

          <Tabs
            activeKey={location.pathname === '/' ? '/' : location.pathname}
            items={tabItems}
            className="app-tabs"
            size="small"
          />

          <a
            href="https://github.com/zookeeper-home/zk-maxbuffer-lab"
            target="_blank"
            rel="noopener noreferrer"
            className="app-github-link"
          >
            <GithubOutlined /> <span className="hide-sm">GitHub</span>
          </a>
        </div>
      </Header>

      <Content className="app-content">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/knowledge" element={<KnowledgePage />} />
          <Route path="/console" element={<ConsolePage />} />
          <Route path="/answer" element={<AnswerPage />} />
          <Route path="/glossary" element={<GlossaryPage />} />
        </Routes>
      </Content>
    </Layout>
  )
}
