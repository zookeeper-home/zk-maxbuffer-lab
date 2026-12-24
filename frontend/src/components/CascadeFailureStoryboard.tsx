import { useEffect, useMemo, useState } from 'react'
import { Button, Card, Progress, Space, Typography } from 'antd'
import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  PauseOutlined,
  PlayCircleOutlined,
  ReloadOutlined,
} from '@ant-design/icons'

const { Paragraph, Text } = Typography

type ScenarioId = 'retry' | 'recovery'
type NodeState = 'idle' | 'active' | 'warning' | 'failed' | 'success'
type Step = {
  id: string
  operation: string
  title: string
  narration: string
  focus: 'client' | 'server' | 'network' | 'storage'
  states: Record<'client' | 'server' | 'network' | 'storage', NodeState>
  detail: string
}

type Scenario = {
  id: ScenarioId
  label: string
  description: string
  steps: Step[]
}

const scenarios: Scenario[] = [
  {
    id: 'retry',
    label: '路径 A · 重试加压',
    description: '单次响应超过 jute.maxbuffer 后，客户端可能只观察到连接类错误；若错误处理缺少退避，持续重试会放大服务端压力。',
    steps: [
      {
        id: 'retry-request', operation: '请求', title: '读取子节点列表',
        narration: '客户端请求父节点下的子节点名称；子节点数量和名称长度共同影响响应大小。',
        focus: 'client', states: { client: 'active', server: 'idle', network: 'idle', storage: 'idle' },
        detail: 'getChildren() 返回的是子节点名称列表，不会自动分页。',
      },
      {
        id: 'retry-serialize', operation: '序列化', title: '服务端组装响应包',
        narration: 'ZooKeeper 服务端序列化子节点列表；当响应包超过接收端配置上限时，读取会失败。',
        focus: 'server', states: { client: 'idle', server: 'warning', network: 'active', storage: 'idle' },
        detail: 'jute.maxbuffer 限制单个 Jute 数据包大小；具体阈值取决于配置。',
      },
      {
        id: 'retry-rejected', operation: '超限', title: '响应未能正常交付',
        narration: '包长度检查拒绝超限数据；客户端可能收到 ConnectionLoss 等连接类错误，而不是清楚的“包太大”。',
        focus: 'network', states: { client: 'warning', server: 'failed', network: 'failed', storage: 'idle' },
        detail: '这是读取/传输失败，不等价于数据已损坏或服务端必然崩溃。',
      },
      {
        id: 'retry-again', operation: '重试', title: '客户端再次发起请求',
        narration: '若调用方把错误当作瞬时网络抖动且没有退避或次数上限，请求可能反复出现。',
        focus: 'client', states: { client: 'warning', server: 'warning', network: 'active', storage: 'idle' },
        detail: '重试策略由客户端实现决定；指数退避、抖动和熔断可限制重试风暴。',
      },
      {
        id: 'retry-pressure', operation: '风险', title: '重复请求可能加剧压力',
        narration: '持续重试会增加服务端处理负担；是否进一步触发高 GC 或 OOM，取决于负载、资源和实现。',
        focus: 'server', states: { client: 'warning', server: 'failed', network: 'warning', storage: 'idle' },
        detail: '级联后果是风险而非必然结果；监控请求速率、GC、延迟和错误率。',
      },
    ],
  },
  {
    id: 'recovery',
    label: '路径 B · 重启恢复失败',
    description: '仅当持久化日志/快照中的记录在当前恢复配置下无法读取时，重启恢复才会失败；一次 getChildren() 超限本身不代表持久化数据损坏。',
    steps: [
      {
        id: 'recovery-record', operation: '持久化', title: '数据文件中已有大型记录',
        narration: '某个操作曾将大型记录写入持久化日志或快照；这与读取子节点列表时响应包超限是不同事件。',
        focus: 'storage', states: { client: 'idle', server: 'idle', network: 'idle', storage: 'warning' },
        detail: '是否形成该记录，取决于此前执行的写入及数据格式。',
      },
      {
        id: 'recovery-start', operation: '重启', title: '服务端启动恢复流程',
        narration: 'ZooKeeper 启动时需要读取日志和快照，以恢复内存中的数据树。',
        focus: 'server', states: { client: 'idle', server: 'active', network: 'idle', storage: 'active' },
        detail: '这一步是持久化状态的恢复，不是在重放客户端 getChildren() 请求。',
      },
      {
        id: 'recovery-limit', operation: '读取', title: '恢复读取遇到长度限制',
        narration: '如果当前恢复配置或解析路径不能接受该记录长度，读取/反序列化会报错。',
        focus: 'storage', states: { client: 'idle', server: 'warning', network: 'idle', storage: 'failed' },
        detail: '失败条件与版本、配置及记录实际内容有关，需结合启动日志确认。',
      },
      {
        id: 'recovery-failed', operation: '失败', title: '本次启动未能完成恢复',
        narration: '在这个特定条件下，服务端可能无法完成启动；反复重启不会自动修复不可读取的数据。',
        focus: 'server', states: { client: 'warning', server: 'failed', network: 'idle', storage: 'failed' },
        detail: '不要把所有 maxbuffer 读取异常都推断为快照损坏或必然 crash loop。',
      },
    ],
  },
]

const nodeLabels: Record<Step['focus'] | 'server', string> = {
  client: '客户端', server: 'ZooKeeper 服务端', network: '响应数据包', storage: '日志 / 快照',
}

const stateLabels: Record<NodeState, string> = {
  idle: '等待', active: '处理中', warning: '注意', failed: '失败', success: '完成',
}

export default function CascadeFailureStoryboard() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>('retry')
  const [stepIndex, setStepIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const scenario = scenarios.find((item) => item.id === scenarioId) ?? scenarios[0]
  const step = scenario.steps[stepIndex]
  const progress = useMemo(() => Math.round(((stepIndex + 1) / scenario.steps.length) * 100), [stepIndex, scenario.steps.length])

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (reducedMotion) setPlaying(false)
  }, [reducedMotion])

  useEffect(() => {
    if (!playing || reducedMotion) return
    if (stepIndex >= scenario.steps.length - 1) {
      setPlaying(false)
      return
    }
    const timer = window.setTimeout(() => setStepIndex((index) => Math.min(scenario.steps.length - 1, index + 1)), 2400)
    return () => window.clearTimeout(timer)
  }, [playing, reducedMotion, stepIndex, scenario.steps.length])

  const selectScenario = (id: ScenarioId) => {
    setPlaying(false)
    setScenarioId(id)
    setStepIndex(0)
  }

  const reset = () => {
    setPlaying(false)
    setStepIndex(0)
  }

  const moveStep = (delta: number) => {
    setPlaying(false)
    setStepIndex((index) => Math.max(0, Math.min(scenario.steps.length - 1, index + delta)))
  }

  return (
    <section className="failure-storyboard" aria-label="级联故障逐步演示">
      <div className="storyboard-toolbar">
        <Space wrap>
          {scenarios.map((item) => (
            <Button
              key={item.id}
              size="small"
              type={scenarioId === item.id ? 'primary' : 'default'}
              onClick={() => selectScenario(item.id)}
              aria-pressed={scenarioId === item.id}
            >
              {item.label}
            </Button>
          ))}
        </Space>
        {reducedMotion && <span className="sb-note">已按系统设置关闭自动播放</span>}
      </div>

      <Paragraph className="storyboard-intro">{scenario.description}</Paragraph>

      <Card size="small" className="storyboard-frame" aria-label={`第 ${stepIndex + 1} 步：${step.title}`}>
        <div className="storyboard-frame-heading">
          <Space size={8} wrap>
            <span className={`sb-op${step.states[step.focus] === 'failed' ? ' is-danger' : step.states[step.focus] === 'warning' ? ' is-warning' : ''}`}>{step.operation}</span>
            <Text strong>{step.title}</Text>
          </Space>
          <Text type="secondary">{stepIndex + 1} / {scenario.steps.length}</Text>
        </div>
        <div className="storyboard-canvas">
          <svg className="storyboard-diagram" viewBox="0 0 760 210" role="img" aria-label={`${nodeLabels[step.focus]}当前状态：${stateLabels[step.states[step.focus]]}`}>
          <defs>
            <marker id="storyboard-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
              <path d="M0,0 L0,6 L7,3 z" style={{ fill: 'var(--border-strong)' }} />
            </marker>
          </defs>
          <line x1={scenarioId === 'retry' ? 174 : 278} y1="92" x2={scenarioId === 'retry' ? 278 : 174} y2="92" className={`storyboard-link ${step.focus === 'client' || step.focus === 'server' ? 'is-focused' : ''}`} markerEnd="url(#storyboard-arrow)" />
          <line x1={scenarioId === 'retry' ? 482 : 586} y1="92" x2={scenarioId === 'retry' ? 586 : 482} y2="92" className={`storyboard-link ${step.focus === 'storage' || step.focus === 'network' ? 'is-focused' : ''}`} markerEnd="url(#storyboard-arrow)" />
          <StoryNode x={24} title="客户端" subtitle="getChildren / 重试" state={step.states.client} focused={step.focus === 'client'} />
          <StoryNode x={278} title="ZooKeeper 服务端" subtitle="序列化 / 恢复" state={step.states.server} focused={step.focus === 'server'} />
          <StoryNode x={586} title={scenarioId === 'retry' ? '响应数据包' : '日志 / 快照'} subtitle={scenarioId === 'retry' ? 'jute.maxbuffer' : '持久化记录'} state={scenarioId === 'retry' ? step.states.network : step.states.storage} focused={step.focus === (scenarioId === 'retry' ? 'network' : 'storage')} />
          <text x="226" y="72" textAnchor="middle" className="storyboard-link-label">{scenarioId === 'retry' ? '请求 / 响应' : '启动读取'}</text>
          <text x="534" y="72" textAnchor="middle" className="storyboard-link-label">{scenarioId === 'retry' ? '长度检查' : '恢复数据'}</text>
          </svg>
        </div>
        <div className="storyboard-narration" aria-live="polite" aria-atomic="true">
          <Text strong>{step.narration}</Text>
          <div><Text type="secondary">{step.detail}</Text></div>
        </div>
      </Card>

      <div className="storyboard-progress" aria-label={`演示进度 ${stepIndex + 1}/${scenario.steps.length}`}>
        <Progress percent={progress} showInfo={false} size="small" />
        <div className="storyboard-step-list">
          {scenario.steps.map((item, index) => (
            <button
              type="button"
              key={item.id}
              className={`storyboard-step-dot ${index === stepIndex ? 'is-current' : ''} ${index < stepIndex ? 'is-complete' : ''}`}
              onClick={() => { setPlaying(false); setStepIndex(index) }}
              aria-label={`跳转到第 ${index + 1} 步：${item.title}`}
              aria-current={index === stepIndex ? 'step' : undefined}
            >
              <span>{index + 1}</span><small>{item.operation}</small>
            </button>
          ))}
        </div>
      </div>

      <div className="storyboard-controls">
        <Space wrap>
          <Button size="small" icon={<ArrowLeftOutlined />} onClick={() => moveStep(-1)} disabled={stepIndex === 0} aria-label="上一步">上一步</Button>
          <Button
            size="small"
            type="primary"
            icon={playing ? <PauseOutlined /> : <PlayCircleOutlined />}
            onClick={() => {
              if (stepIndex === scenario.steps.length - 1 && !playing) setStepIndex(0)
              setPlaying((value) => !value)
            }}
            disabled={reducedMotion}
            aria-label={playing ? '暂停演示' : '播放演示'}
          >
            {playing ? '暂停' : '自动播放'}
          </Button>
          <Button size="small" icon={<ArrowRightOutlined />} onClick={() => moveStep(1)} disabled={stepIndex === scenario.steps.length - 1} aria-label="下一步">下一步</Button>
          <Button size="small" icon={<ReloadOutlined />} onClick={reset}>重置</Button>
        </Space>
        <Text type="secondary" className="storyboard-current-focus">当前焦点：{nodeLabels[step.focus]} · {stateLabels[step.states[step.focus]]}</Text>
      </div>
    </section>
  )
}

function StoryNode({ x, title, subtitle, state, focused }: { x: number; title: string; subtitle: string; state: NodeState; focused: boolean }) {
  return (
    <g className={`storyboard-node state-${state} ${focused ? 'is-focused' : ''}`}>
      <rect x={x} y="46" width="150" height="92" rx="6" />
      <text x={x + 75} y="80" textAnchor="middle" className="storyboard-node-title">{title}</text>
      <text x={x + 75} y="103" textAnchor="middle" className="storyboard-node-subtitle">{subtitle}</text>
      <text x={x + 75} y="124" textAnchor="middle" className="storyboard-node-state">{stateLabels[state]}</text>
    </g>
  )
}
