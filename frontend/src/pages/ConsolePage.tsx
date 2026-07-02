import { useEffect, useRef, useState } from 'react'
import { Card, Row, Col, Button, InputNumber, Input, Statistic, Progress, Space, message, Tag, Typography } from 'antd'
import { api, type StatusInfo, type LogEntry } from '../data/api'

const { Text } = Typography

const MAX_BUFFER = 0xfffff // ~1MB，与后端一致

export default function ConsolePage() {
  const [count, setCount] = useState(5000)
  const [tenant, setTenant] = useState('tenant-001')
  const [status, setStatus] = useState<StatusInfo | null>(null)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [busy, setBusy] = useState<'register' | 'list' | null>(null)
  const lastSeqRef = useRef(0)
  const logPaneRef = useRef<HTMLDivElement>(null)

  // 轮询状态
  useEffect(() => {
    let alive = true
    const poll = async () => {
      try {
        const s = await api.status()
        if (alive) setStatus(s)
      } catch {
        /* ignore */
      }
    }
    poll()
    const t = setInterval(poll, 2000)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [])

  // 轮询日志
  useEffect(() => {
    let alive = true
    const poll = async () => {
      try {
        const r = await api.logs(lastSeqRef.current)
        if (alive && r.entries.length) {
          lastSeqRef.current = r.lastSeq
          setLogs((prev) => [...prev.slice(-200), ...r.entries])
        }
      } catch {
        /* ignore */
      }
    }
    poll()
    const t = setInterval(poll, 1500)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [])

  useEffect(() => {
    if (logPaneRef.current) {
      logPaneRef.current.scrollTop = logPaneRef.current.scrollHeight
    }
  }, [logs])

  const handleRegister = async () => {
    setBusy('register')
    message.loading({ content: `批量注册 ${count} 台设备中...`, key: 'reg', duration: 0 })
    try {
      const r = await api.registerBatch(count, tenant)
      message.success({
        content: `注册完成：请求 ${r.requested}，成功 ${r.registered}，耗时 ${r.costMs}ms`,
        key: 'reg',
        duration: 4,
      })
    } catch (e) {
      message.error({ content: `注册失败：${(e as Error).message}`, key: 'reg' })
    } finally {
      setBusy(null)
    }
  }

  const handleList = async () => {
    setBusy('list')
    message.loading({ content: '查询设备列表中（可能触发 1MB 超限）...', key: 'list', duration: 0 })
    try {
      const r = await api.listAll()
      message.success({
        content: `查询完成：共 ${r.count} 个子节点，耗时 ${r.costMs}ms`,
        key: 'list',
        duration: 5,
      })
    } catch (e) {
      message.error({
        content: `查询失败：${(e as Error).message}（看看日志流，找根因）`,
        key: 'list',
        duration: 6,
      })
    } finally {
      setBusy(null)
    }
  }

  const estBytes = status?.estimatedResponseBytes ?? 0
  const pct = estBytes < 0 ? 0 : Math.min(100, (estBytes / MAX_BUFFER) * 100)
  const overLimit = estBytes >= MAX_BUFFER
  const meterColor = overLimit ? '#ef5350' : pct > 70 ? '#ffb74d' : '#81c784'

  return (
    <div>
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <Card title="📊 状态仪表盘" size="small">
            <Row gutter={24}>
              <Col span={6}>
                <Statistic title="父节点路径" value={status?.rootPath ?? '-'} valueStyle={{ fontSize: 16 }} />
              </Col>
              <Col span={6}>
                <Statistic title="子节点数" value={status?.childCount ?? '-'} />
              </Col>
              <Col span={6}>
                <Statistic
                  title="估算响应包大小"
                  value={estBytes < 0 ? '-' : (estBytes / 1024).toFixed(1) + ' KB'}
                />
              </Col>
              <Col span={6}>
                <Statistic title="jute.maxbuffer 上限" value={(MAX_BUFFER / 1024 / 1024).toFixed(2) + ' MB'} />
              </Col>
            </Row>
            <div style={{ marginTop: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <Text type="secondary">getChildren 响应包大小 → 逼近 1MB 红线</Text>
                {overLimit ? (
                  <Tag color="red">已超限！查询将触发 Unreasonable length</Tag>
                ) : pct > 70 ? (
                  <Tag color="orange">接近上限</Tag>
                ) : (
                  <Tag color="green">安全</Tag>
                )}
              </div>
              <div className="meter-bar">
                <div className="meter-fill" style={{ width: `${pct}%`, background: meterColor }} />
              </div>
            </div>
          </Card>
        </Col>

        <Col span={24}>
          <Card title="🎮 实操控制台" size="small">
            <Space direction="vertical" size="middle" style={{ width: '100%' }}>
              <Space wrap>
                <span>批量注册数量：</span>
                <InputNumber min={100} max={50000} value={count} onChange={(v) => setCount(v ?? 5000)} />
                <span>租户ID：</span>
                <Input value={tenant} onChange={(e) => setTenant(e.target.value)} style={{ width: 160 }} />
                <Button type="primary" loading={busy === 'register'} onClick={handleRegister}>
                  批量注册设备
                </Button>
              </Space>
              <Space wrap>
                <Button danger loading={busy === 'list'} onClick={handleList}>
                  查询设备列表（触发 getChildren）
                </Button>
                <Text type="secondary">
                  点击此按钮后，若子节点数已使响应包超过 1MB，将复现 jute.maxbuffer 超限与级联重试。
                </Text>
              </Space>
            </Space>
          </Card>
        </Col>

        <Col span={24}>
          <Card
            title="📜 实时日志流"
            size="small"
            extra={<Text type="secondary">每 1.5s 刷新</Text>}
          >
            <div className="log-pane" ref={logPaneRef}>
              {logs.length === 0 ? (
                <Text type="secondary">暂无日志，先点"批量注册设备"。</Text>
              ) : (
                logs.map((l) => (
                  <div key={l.seq} className={`log-line-${l.level.toLowerCase()}`}>
                    <span style={{ color: '#555' }}>#{l.seq}</span>{' '}
                    <span style={{ color: '#888' }}>{new Date(l.ts).toLocaleTimeString()}</span>{' '}
                    <span style={{ color: '#4fc3f7' }}>[{l.level}]</span>{' '}
                    <span style={{ color: '#999' }}>{l.logger.split('.').pop()}</span>{' '}
                    {l.message}
                  </div>
                ))
              )}
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  )
}
