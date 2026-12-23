import { useState, useRef, useEffect } from 'react'
import { Button, InputNumber, Input, Space, message, Tag, Typography, Alert, Card, Row, Col, Statistic, Steps } from 'antd'
import { Link } from 'react-router-dom'
import { BookOutlined, BulbOutlined } from '@ant-design/icons'
import { api, type StatusInfo, type LogEntry } from '../data/api'
import ResponsePacketCanvas from '../components/ResponsePacketCanvas'

const { Text, Title, Paragraph } = Typography

const MAX_BUFFER = 0xfffff

export default function ConsolePage() {
  const [count, setCount] = useState(5000)
  const [tenant, setTenant] = useState('tenant-001')
  const [status, setStatus] = useState<StatusInfo | null>(null)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [busy, setBusy] = useState<'register' | 'list' | null>(null)
  const [step, setStep] = useState(0) // 0=未开始, 1=已生成数据, 2=故障已触发
  const lastSeqRef = useRef(0)
  const logPaneRef = useRef<HTMLDivElement>(null)

  // 轮询状态
  useEffect(() => {
    let alive = true
    const poll = async () => {
      try {
        const s = await api.status()
        if (alive) setStatus(s)
      } catch { /* ignore */ }
    }
    poll()
    const t = setInterval(poll, 2000)
    return () => { alive = false; clearInterval(t) }
  }, [])

  // 轮询日志
  useEffect(() => {
    let alive = true
    const poll = async () => {
      try {
        const r = await api.logs(lastSeqRef.current)
        if (alive && r.entries.length) {
          lastSeqRef.current = r.lastSeq
          setLogs((prev) => [...prev.slice(-100), ...r.entries])
        }
      } catch { /* ignore */ }
    }
    poll()
    const t = setInterval(poll, 1500)
    return () => { alive = false; clearInterval(t) }
  }, [])

  // 自动滚动日志到底部
  useEffect(() => {
    if (logPaneRef.current) {
      logPaneRef.current.scrollTop = logPaneRef.current.scrollHeight
    }
  }, [logs])

  // 生成测试数据
  const handleRegister = async () => {
    setBusy('register')
    message.loading({ content: `正在往文件夹里塞 ${count} 个文件...`, key: 'reg', duration: 0 })
    try {
      const r = await api.registerBatch(count, tenant)
      message.success({
        content: `✅ 搞定！成功往文件夹里塞了 ${r.registered} 个文件`,
        key: 'reg', duration: 3,
      })
      setStep(1)
    } catch (e) {
      message.error({ content: `❌ 出错了：${(e as Error).message}`, key: 'reg' })
    } finally { setBusy(null) }
  }

  // 查询所有数据（触发故障）
  const handleList = async () => {
    setBusy('list')
    message.loading({ content: '正在一次性查看所有文件名...', key: 'list', duration: 0 })
    try {
      const r = await api.listAll()
      message.success({
        content: `✅ 查到了！文件夹里共有 ${r.count} 个文件`,
        key: 'list', duration: 4,
      })
    } catch (e) {
      message.error({
        content: `❌ 查询失败！这是正常的——故障已经触发。去下方日志看看发生了什么。`,
        key: 'list', duration: 6,
      })
      setStep(2)
    } finally { setBusy(null) }
  }

  // 日志提示文字
  const getLogHint = (msg: string) => {
    const lower = msg.toLowerCase()
    if (lower.includes('unreasonable length') || lower.includes('packet len')) {
      return '💡 数据包太大，服务端拒绝响应'
    }
    if (lower.includes('connectionloss')) {
      return '💡 客户端收到连接类错误（可能混有长度超限的根因）'
    }
    if (lower.includes('session establishment')) {
      return '💡 客户端连接建立成功'
    }
    return ''
  }

  // 判断是否已经超限
  const estBytes = status?.estimatedResponseBytes ?? 0
  const overLimit = estBytes >= MAX_BUFFER
  const childCount = status?.childCount ?? 0

  return (
    <div style={{ maxWidth: 960, margin: '0 auto' }}>
      {/* 页面标题 */}
      <div style={{ marginBottom: 24 }}>
        <Title level={2} style={{ margin: 0 }}>🎮 实操控制台</Title>
        <Paragraph type="secondary" style={{ fontSize: 15, marginTop: 4 }}>
          按顺序操作，观察会发生什么
        </Paragraph>
      </div>

      {/* 步骤进度 */}
      <Card style={{ marginBottom: 24 }} size="small">
        <Steps
          current={step === 0 ? 0 : step === 1 ? 1 : 2}
          status={step === 2 ? 'error' : 'process'}
          items={[
            { title: '生成数据', description: '往文件夹里塞大量文件' },
            { title: '触发故障', description: '一次性查看所有文件' },
            { title: '故障完成', description: step === 2 ? '看看日志里发生了什么' : '' },
          ]}
        />
      </Card>

      {/* 当前指引 */}
      <Alert
        showIcon
        type="info"
        message={
          step === 0 ? '👋 先点下面的「往文件夹里塞文件」按钮，开始实验' :
          step === 1 ? '🎯 很好！现在点「一次性查看所有文件」，看看会发生什么' :
          '🔍 读取已失败！去下方日志找长度检查与重试的线索'
        }
        style={{ marginBottom: 24 }}
      />

      {/* 操作区域 - 两栏布局 */}
      <Row gutter={[20, 20]}>
        <Col xs={24} lg={12}>
          <Card title="🎯 操作面板" size="small">
            <Space direction="vertical" size="large" style={{ width: '100%' }}>

              {/* 第一步 */}
              <div>
                <Text strong style={{ fontSize: 15 }}>第一步：往文件夹里塞文件</Text>
                <br />
                <Text type="secondary" style={{ fontSize: 13 }}>
                  模拟真实场景：往一个目录下注册大量设备。
                </Text>
                <div style={{ marginTop: 12 }}>
                  <Space wrap align="center" size="middle">
                    <Text style={{ fontSize: 13 }}>数量：</Text>
                    <InputNumber
                      min={100}
                      max={50000}
                      value={count}
                      onChange={(v) => setCount(v ?? 5000)}
                      style={{ width: 120 }}
                      disabled={step >= 1}
                    />
                    <Text style={{ fontSize: 13 }}>租户名：</Text>
                    <Input
                      value={tenant}
                      onChange={(e) => setTenant(e.target.value)}
                      style={{ width: 160 }}
                      placeholder="随便填"
                      disabled={step >= 1}
                    />
                    <Button
                      type="primary"
                      size="large"
                      loading={busy === 'register'}
                      onClick={handleRegister}
                      disabled={step >= 1}
                    >
                      往文件夹里塞文件
                    </Button>
                  </Space>
                  {step >= 1 && (
                    <div style={{ marginTop: 10 }}>
                      <Tag color="green">✅ 已完成</Tag>
                    </div>
                  )}
                </div>
              </div>

              {/* 分隔线 */}
              <div style={{ borderTop: '1px solid #f0f0f0' }} />

              {/* 第二步 */}
              <div>
                <Text strong style={{ fontSize: 15 }}>第二步：一次性查看所有文件（触发故障）</Text>
                <br />
                <Text type="secondary" style={{ fontSize: 13 }}>
                  模拟客户端查看目录下所有文件。如果数据量够大，这一步会触发故障。
                </Text>
                <div style={{ marginTop: 12 }}>
                  <Button
                    danger
                    size="large"
                    loading={busy === 'list'}
                    onClick={handleList}
                    disabled={step < 1}
                  >
                    一次性查看所有文件
                  </Button>
                  {step < 1 && (
                    <div style={{ marginTop: 8 }}>
                      <Text type="secondary" style={{ fontSize: 12 }}>请先完成第一步</Text>
                    </div>
                  )}
                  {overLimit && step >= 1 && (
                    <div style={{ marginTop: 8 }}>
                      <Tag color="orange">⚠️ 数据量已超上限，查询大概率会失败</Tag>
                    </div>
                  )}
                </div>
              </div>
            </Space>
          </Card>
        </Col>

        {/* 右栏：状态 + 说明 */}
        <Col xs={24} lg={12}>
          <Card title="📊 当前状态" size="small" style={{ marginBottom: 16 }}>
            <Row gutter={16}>
              <Col span={12}>
                <Statistic title="文件夹里的文件数量" value={childCount} suffix="个" />
              </Col>
              <Col span={12}>
                <Statistic title="服务端单次响应上限" value={1.00} suffix="MB" />
              </Col>
            </Row>
            <div style={{ marginTop: 16 }}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                预估响应数据大小（越大越危险）
              </Text>
              <div style={{
                height: 12,
                borderRadius: 6,
                background: '#E5E7EB',
                marginTop: 8,
                overflow: 'hidden',
              }}>
                <div style={{
                  width: `${Math.min(100, (estBytes / MAX_BUFFER) * 100)}%`,
                  height: '100%',
                  borderRadius: 6,
                  background: overLimit ? '#EF4444' : estBytes / MAX_BUFFER > 0.7 ? '#F59E0B' : '#10B981',
                  transition: 'all 0.3s',
                }} />
              </div>
              <div style={{ marginTop: 8 }}>
                {overLimit ? (
                  <Tag color="red">⚠️ 已超上限！查询会失败</Tag>
                ) : (
                  <Tag color={estBytes / MAX_BUFFER > 0.7 ? 'orange' : 'green'}>
                    {estBytes / MAX_BUFFER > 0.7 ? '接近上限' : '✅ 安全'}
                  </Tag>
                )}
              </div>
            </div>
          </Card>

          <ResponsePacketCanvas
            status={status ? {
              childCount: status.childCount,
              estimatedResponseBytes: status.estimatedResponseBytes,
              maxBufferBytes: status.maxBufferBytes,
            } : null}
          />

          <Card title="💡 这是什么实验？" size="small" style={{ marginTop: 16 }}>
            <Paragraph style={{ fontSize: 13, marginBottom: 12 }}>
              一个目录下挂满子节点后，一次 <Text code>getChildren()</Text> 的响应包可能超过单包长度上限。
              读取会被长度检查拒绝；若调用方把连接类错误当作网络抖动并持续重试，服务压力还会继续上升。
            </Paragraph>
            <Paragraph style={{ fontSize: 13, marginBottom: 12 }}>
              这个靶场让你亲手复现这个故障，然后学会怎么修复它。
            </Paragraph>
            <Link to="/knowledge">
              <Button type="link" style={{ padding: 0, fontSize: 13 }}>
                先看看原理 →
              </Button>
            </Link>
          </Card>
        </Col>
      </Row>

      {/* 日志流 - 占满宽度 */}
      <Card
        title="📜 系统运行日志"
        size="small"
        extra={
          <Space>
            <Text type="secondary" style={{ fontSize: 12 }}>实时更新</Text>
          </Space>
        }
        style={{ marginTop: 20 }}
      >
        <Alert
          showIcon
          type="info"
          message="日志说明"
          description={
            <div style={{ fontSize: 12 }}>
              <Text>日志会显示系统运行时的各种事件。故障发生时，这里会出现关键报错信息。</Text>
              <br />
              <Space size="small" style={{ marginTop: 4 }}>
                <Tag color="red">ERROR</Tag> 严重错误
                <Tag color="orange">WARN</Tag> 警告
                <Tag color="green">INFO</Tag> 普通信息
              </Space>
            </div>
          }
          style={{ marginBottom: 12 }}
        />
        <div
          ref={logPaneRef}
          style={{
            maxHeight: 360,
            overflowY: 'auto',
            background: '#F8FAFC',
            padding: 12,
            borderRadius: 6,
            fontFamily: 'monospace',
            fontSize: 13,
          }}
        >
          {logs.length === 0 ? (
            <Text type="secondary">暂无日志，完成第一步后会自动开始记录。</Text>
          ) : (
            logs.map((l) => {
              const hint = getLogHint(l.message)
              return (
                <div
                  key={l.seq}
                  style={{
                    padding: '6px 0',
                    borderBottom: '1px solid #E2E8F0',
                    lineHeight: 1.6,
                  }}
                >
                  <span style={{ color: '#94A3B8' }}>#{l.seq}</span>{' '}
                  <span style={{ color: '#94A3B8' }}>{new Date(l.ts).toLocaleTimeString()}</span>{' '}
                  <span style={{
                    color: l.level === 'ERROR' ? '#DC2626' : l.level === 'WARN' ? '#D97706' : '#1976D2',
                    fontWeight: 600,
                  }}>[{l.level}]</span>{' '}
                  <span style={{ color: '#64748B' }}>{l.logger.split('.').pop()}</span>{' '}
                  <span style={{ color: '#334155' }}>{l.message}</span>
                  {hint && (
                    <div style={{ color: '#D97706', fontSize: 12, marginTop: 2, paddingLeft: 8 }}>
                      {hint}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </Card>

      {/* 故障完成后的引导 */}
      {step >= 2 && (
        <Card
          title="💡 接下来可以做什么？"
          style={{ marginTop: 20, background: '#FFFBEB', borderColor: '#FCD34D' }}
        >
          <Space direction="vertical" size="middle" style={{ width: '100%' }}>
            <Text>你已经成功触发了故障！现在可以去：</Text>
            <Space wrap size="middle">
              <Link to="/knowledge">
                <Button icon={<BookOutlined />}>📖 原理页 — 了解为什么会崩</Button>
              </Link>
              <Link to="/answer">
                <Button type="primary" icon={<BulbOutlined />}>💡 答案页 — 查看修复方案</Button>
              </Link>
            </Space>
          </Space>
        </Card>
      )}
    </div>
  )
}
