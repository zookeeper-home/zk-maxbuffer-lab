import { useState, useRef, useEffect } from 'react'
import { Button, InputNumber, Input, message, Typography, Card, Row, Col, Steps, Space } from 'antd'
import { Link } from 'react-router-dom'
import { BookOutlined, ArrowRightOutlined } from '@ant-design/icons'
import { api, type StatusInfo, type LogEntry } from '../data/api'
import ResponsePacketCanvas from '../components/ResponsePacketCanvas'
import TermLink from '../components/TermLink'
import PageQuiz from '../components/PageQuiz'

const { Text, Paragraph } = Typography

const MAX_BUFFER = 0xfffff

const levelClass = (level: string) =>
  level === 'ERROR' ? 'log-error' : level === 'WARN' ? 'log-warn' : 'log-info'

export default function ConsolePage() {
  const [count, setCount] = useState(5000)
  const [tenant, setTenant] = useState('tenant-001')
  const [status, setStatus] = useState<StatusInfo | null>(null)
  const [offline, setOffline] = useState(false)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [busy, setBusy] = useState<'register' | 'list' | null>(null)
  const [step, setStep] = useState(0) // 0=未开始, 1=已生成数据, 2=读取失败
  // 先猜再看：未作答前不展示实时读数（T-R08）
  const [prediction, setPrediction] = useState<'safe' | 'near' | 'over' | null>(null)
  const lastSeqRef = useRef(0)
  const logPaneRef = useRef<HTMLDivElement>(null)

  // 轮询状态；失败时标记为离线（Pages 静态演示没有 /api）
  useEffect(() => {
    let alive = true
    const poll = async () => {
      try {
        const s = await api.status()
        if (alive) {
          setStatus(s)
          setOffline(false)
        }
      } catch {
        if (alive) setOffline(true)
      }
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
      } catch { /* 离线时保持现有日志 */ }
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

  const handleRegister = async () => {
    setBusy('register')
    message.loading({ content: `正在注册 ${count} 个节点…`, key: 'reg', duration: 0 })
    try {
      const r = await api.registerBatch(count, tenant)
      message.success({ content: `已注册 ${r.registered} 个节点`, key: 'reg', duration: 3 })
      setStep(1)
    } catch (e) {
      message.error({ content: `注册失败：${(e as Error).message}`, key: 'reg' })
    } finally { setBusy(null) }
  }

  const handleList = async () => {
    setBusy('list')
    message.loading({ content: '正在全量读取子节点名…', key: 'list', duration: 0 })
    try {
      const r = await api.listAll()
      message.success({ content: `读取完成，共 ${r.count} 个子节点`, key: 'list', duration: 4 })
    } catch {
      message.error({
        content: '读取失败。若数据量已超上限，这是预期结果，请对照下方日志确认。',
        key: 'list', duration: 6,
      })
      setStep(2)
    } finally { setBusy(null) }
  }

  const getLogHint = (msg: string) => {
    const lower = msg.toLowerCase()
    if (lower.includes('unreasonable length') || lower.includes('packet len')) {
      return '服务端长度检查拒绝该数据包'
    }
    if (lower.includes('connectionloss')) {
      return '客户端收到连接类错误，可能混有长度超限的根因'
    }
    if (lower.includes('session establishment')) {
      return '客户端会话建立成功'
    }
    return ''
  }

  const estBytes = status?.estimatedResponseBytes ?? 0
  const childCount = status?.childCount ?? 0
  const ratio = status?.maxBufferBytes ? estBytes / status.maxBufferBytes : 0
  const overLimit = ratio >= 1
  const actualBand: 'safe' | 'near' | 'over' = ratio >= 1 ? 'over' : ratio >= 0.5 ? 'near' : 'safe'

  return (
    <div className="card-stack console-page">
      <div className="page-header">
        <h2>实验控制台</h2>
        <p>按顺序执行两步操作，然后去日志里找长度检查记录。</p>
      </div>

      {offline && (
        <div className="note-panel">
          连不上实验后端（<span className="mono">/api</span> 无响应）。GitHub Pages 上的版本只展示界面；
          要动手实验，请在本机执行 <span className="mono">./start.sh</span> 后访问
          <span className="mono"> http://localhost:3000</span>。
        </div>
      )}

      <Card size="small" className="section-break">
        <Steps
          size="small"
          current={step}
          status={step === 2 ? 'error' : 'process'}
          items={[
            { title: '生成数据', description: '批量注册子节点' },
            { title: '触发读取', description: '一次全量读取' },
            { title: step === 2 ? '读取失败' : '观察日志', description: '对照长度检查' },
          ]}
        />
      </Card>

      <Row gutter={[16, 16]}>
        {/* 左：操作区 */}
        <Col xs={24} lg={13}>
          <Card title="操作" size="small">
            <div className="op-block">
              <div className="op-head">
                <span className="op-index">01</span>
                <Text strong>往父节点批量注册子节点</Text>
              </div>
              <Paragraph type="secondary" className="op-desc">
                节点数量和名称长度共同决定一次响应的包大小。
              </Paragraph>
              <Space wrap align="center" size={12} className="op-controls">
                <label className="field">
                  <span>数量</span>
                  <InputNumber
                    min={100}
                    max={50000}
                    value={count}
                    onChange={(v) => setCount(v ?? 5000)}
                    style={{ width: 120 }}
                    disabled={step >= 1}
                  />
                </label>
                <label className="field">
                  <span>租户</span>
                  <Input
                    value={tenant}
                    onChange={(e) => setTenant(e.target.value)}
                    style={{ width: 150 }}
                    disabled={step >= 1}
                  />
                </label>
                <Button
                  type="primary"
                  loading={busy === 'register'}
                  onClick={handleRegister}
                  disabled={step >= 1 || offline}
                >
                  注册 {count.toLocaleString()} 个节点
                </Button>
              </Space>
              {step >= 1 && <Text type="secondary" className="op-done">已完成</Text>}
            </div>

            <hr className="subtle-divider" />

            <div className="op-block">
              <div className="op-head">
                <span className="op-index">02</span>
                <Text strong>一次性读取全部子节点名</Text>
              </div>
              <Paragraph type="secondary" className="op-desc">
                对应一次 <TermLink id="getchildren">getChildren()</TermLink>；越过
                <TermLink id="jute-maxbuffer"> jute.maxbuffer </TermLink>后读取失败。
              </Paragraph>
              <Space wrap align="center" size={12} className="op-controls">
                <Button
                  danger
                  loading={busy === 'list'}
                  onClick={handleList}
                  disabled={step < 1 || offline}
                >
                  全量读取
                </Button>
                {step < 1 && <Text type="secondary" className="op-note">需先完成第 01 步</Text>}
                {overLimit && step >= 1 && (
                  <Text className="op-note is-danger">估算已超上限，读取大概率失败</Text>
                )}
              </Space>
            </div>
          </Card>
        </Col>

        {/* 右：状态与说明 */}
        <Col xs={24} lg={11}>
          <Card title="当前数据量" size="small">
            <div className="readout-grid">
              <div className="readout">
                <span className="readout-value num">{prediction ? childCount.toLocaleString() : '—'}</span>
                <span className="readout-label">子节点数</span>
              </div>
              <div className="readout">
                <span className={`readout-value num${prediction && overLimit ? ' is-danger' : prediction && ratio > 0.7 ? ' is-warning' : ''}`}>
                  {prediction ? `${Math.round(ratio * 100)}%` : '—'}
                </span>
                <span className="readout-label">估算占单包上限</span>
              </div>
              <div className="readout">
                <span className="readout-value num">1.00 MB</span>
                <span className="readout-label">jute.maxbuffer 默认值</span>
              </div>
            </div>
            <div className="bar-track" aria-hidden="true">
              <div
                className={`bar-fill${overLimit ? ' is-danger' : ratio > 0.7 ? ' is-warning' : ''}`}
                style={{ width: prediction ? `${Math.min(100, ratio * 100)}%` : '0%' }}
              />
            </div>
            <div className="bar-status">
              {!prediction
                ? '先在下方估计一个区间，再揭示实际读数。'
                : overLimit
                  ? '超过上限：读取会被长度检查拒绝'
                  : ratio > 0.7
                    ? '接近上限：再加节点或加长名称就会越线'
                    : '在安全范围内'}
            </div>
            <div className="predict-panel" style={{ marginTop: 12 }}>
              <label className="predict-question" id="predict-q">
                先猜：这些子节点名读完时，响应包占单包上限的比例是多少？
              </label>
              <div className="predict-options" role="group" aria-labelledby="predict-q">
                {([
                  ['safe', '低于 50%'],
                  ['near', '50% 到 100% 之间'],
                  ['over', '超过 100%'],
                ] as const).map(([key, text]) => (
                  <button
                    type="button"
                    key={key}
                    aria-pressed={prediction === key}
                    onClick={() => setPrediction(key)}
                  >
                    {text}
                  </button>
                ))}
              </div>
              {prediction && (
                <p className={`predict-verdict${prediction === actualBand ? ' is-correct' : ' is-off'}`}>
                  实际：<strong className="num">{childCount.toLocaleString()} 个节点</strong>，估算
                  <strong className="num"> {Math.round(ratio * 100)}%</strong>。
                  {prediction === actualBand
                    ? '你的估计与实际一致。估算式：2 × N × (L + 1)，N 为节点数、L 为平均名称字节数。'
                    : `与你的估计不同。估算式：2 × N × (L + 1)，当前均摊约 80 字节/名称。`}
                </p>
              )}
            </div>
          </Card>

          <ResponsePacketCanvas
            status={status && prediction ? {
              childCount: status.childCount,
              estimatedResponseBytes: status.estimatedResponseBytes,
              maxBufferBytes: status.maxBufferBytes,
            } : null}
            placeholder={status ? '已回答上方估计后，这里会画出包长与上限的对比。' : undefined}
          />

          <div className="note-panel section-break">
            一个父节点挂满子节点后，单次读取的响应包可能超过单包长度上限，读取被长度检查拒绝；
            如果调用方把它当网络抖动并持续重试，服务端压力还会继续上升。
            <div className="note-link">
              <Link to="/knowledge">原理页：逐步演示这条链 <ArrowRightOutlined /></Link>
            </div>
          </div>
        </Col>
      </Row>

      {/* 日志流 */}
      <Card
        title="服务端日志"
        size="small"
        className="section-break"
        extra={<Text type="secondary" className="card-extra">自动刷新 · 最新 100 条</Text>}
      >
        <div className="log-legend">
          <span><i className="dot is-error" />ERROR 严重错误</span>
          <span><i className="dot is-warn" />WARN 警告</span>
          <span><i className="dot is-info" />INFO 普通信息</span>
        </div>
        <div className={`log-pane${logs.length === 0 ? ' is-empty' : ''}`} ref={logPaneRef}>
          {logs.length === 0 ? (
            <div className="log-hint">暂无日志。完成第 01 步后开始记录。</div>
          ) : (
            logs.map((l) => {
              const hint = getLogHint(l.message)
              return (
                <div className="log-line" key={l.seq}>
                  <span className="log-seq">#{l.seq}</span>{' '}
                  <span className="log-meta">{new Date(l.ts).toLocaleTimeString()}</span>{' '}
                  <span className={levelClass(l.level)}>[{l.level}]</span>{' '}
                  <span className="log-meta">{l.logger.split('.').pop()}</span>{' '}
                  <span>{l.message}</span>
                  {hint && <div className="log-hint">{hint}</div>}
                </div>
              )
            })
          )}
        </div>
      </Card>

      {step >= 2 && (
        <Card title="读取已失败，接下来" size="small">
          <div className="error-explain">
            <div>
              <span className="fix-label">触发条件</span>
              估算包长越过 <span className="mono">jute.maxbuffer</span>（默认 1 MB），服务端在发出响应前做长度检查并拒绝。
            </div>
            <div>
              <span className="fix-label">下一步证据</span>
              在服务端日志里找 <span className="mono">Unreasonable length</span> 或
              <span className="mono"> Packet len is out of range</span>，与客户端拿到的 ConnectionLoss 对照时间窗口。
            </div>
          </div>
          <Space wrap size={12} style={{ marginTop: 14 }}>
            <Link to="/knowledge">
              <Button icon={<BookOutlined />}>对照原理页</Button>
            </Link>
            <Link to="/answer">
              <Button type="primary">查看修复方案</Button>
            </Link>
          </Space>
        </Card>
      )}

      <PageQuiz
        title="控制台 · 实验结果"
        items={[
          {
            question: '为什么把子节点数调大后，「全量读取」会失败？',
            answer: <p>getChildren 一次返回全部名称，包长随节点数增长；越过 jute.maxbuffer 后服务端长度检查拒绝该包。</p>,
          },
          {
            question: '日志里怎么区分「超限」和「真的断网」？',
            answer: <p>超限有服务端 Unreasonable length / Packet len is out of range；断网只有客户端 ConnectionLoss 且服务端无对应拒绝记录。</p>,
          },
          {
            question: 'GitHub Pages 上为什么读不到真实数据？',
            answer: <p>Pages 是纯静态部署，没有 /api 后端；要动手实验需在本机用 ./start.sh 起动靶场。</p>,
          },
        ]}
      />
    </div>
  )
}
