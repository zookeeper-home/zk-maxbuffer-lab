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
type Metric = { label: string; value: string; tone?: 'danger' | 'warning' | 'success' }
type Step = {
  id: string
  operation: string
  title: string
  /** 单帧解说：动作 + 对象 + 原因/结果，只陈述一个事实 */
  narration: string
  /** 补充证据：具体条件、日志原文或下一步 */
  detail: string
  focus: 'client' | 'server' | 'network' | 'storage'
  states: Record<'client' | 'server' | 'network' | 'storage', NodeState>
  metrics: Metric[]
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
    description: '响应包超过 jute.maxbuffer 后，客户端往往只看到连接类错误；缺少退避的调用方会把一次失败放大成持续压力。',
    steps: [
      {
        id: 'retry-baseline', operation: '基线', title: '父节点下已有大量实例名',
        narration: '基线：父节点下已注册 45,000 个实例名，合计约 2.40 MB。',
        detail: '基线来自一次真实事故的数据量，后续每一步都以它为起点。',
        focus: 'server', states: { client: 'idle', server: 'idle', network: 'idle', storage: 'idle' },
        metrics: [
          { label: '子节点数', value: '45,000' },
          { label: '估算包长', value: '2.40 MB', tone: 'danger' },
        ],
      },
      {
        id: 'retry-request', operation: '请求', title: '客户端发起一次全量读取',
        narration: '客户端调用 getChildren，请求该父节点下的全部名称。',
        detail: 'getChildren() 没有分页参数，一次请求就是要回全部名称。',
        focus: 'client', states: { client: 'active', server: 'active', network: 'idle', storage: 'idle' },
        metrics: [
          { label: '请求', value: 'getChildren' },
          { label: '返回条数', value: '全部' },
        ],
      },
      {
        id: 'retry-serialize', operation: '序列化', title: '服务端组装响应包',
        narration: '服务端一次序列化全部名称，响应包大小为 2.40 MB。',
        detail: '包大小与节点数成正比：名称越长、节点越多，包越大。',
        focus: 'server', states: { client: 'active', server: 'active', network: 'active', storage: 'idle' },
        metrics: [
          { label: '包长', value: '2.40 MB' },
          { label: '上限', value: '1.00 MB' },
        ],
      },
      {
        id: 'retry-compare', operation: '比较', title: '长度检查比较包长与上限',
        narration: '长度检查比较单包 2.40 MB 与上限 1.00 MB，判定超限。',
        detail: '比较发生在发出响应之前；判定成立才会触发拒绝。',
        focus: 'server', states: { client: 'active', server: 'warning', network: 'active', storage: 'idle' },
        metrics: [
          { label: '包长', value: '2.40 MB > 1.00 MB', tone: 'danger' },
          { label: '判定', value: '超限' },
        ],
      },
      {
        id: 'retry-rejected', operation: '拒绝', title: '响应没有发出',
        narration: '检查拒绝该包，服务端抛出 Unreasonable length，响应未发出。',
        detail: '服务端日志里能看到这条 IOException；客户端收不到响应。',
        focus: 'network', states: { client: 'warning', server: 'failed', network: 'failed', storage: 'idle' },
        metrics: [
          { label: '服务端异常', value: 'Unreasonable length', tone: 'danger' },
          { label: '响应', value: '未发出' },
        ],
      },
      {
        id: 'retry-observe', operation: '观察', title: '客户端只看到笼统错误',
        narration: '响应没有到达，客户端只收到 ConnectionLoss，看起来像网络抖动。',
        detail: '连接类错误掩盖了长度超限这个真正原因。',
        focus: 'client', states: { client: 'warning', server: 'failed', network: 'failed', storage: 'idle' },
        metrics: [
          { label: '客户端错误', value: 'ConnectionLoss', tone: 'warning' },
          { label: '真实原因', value: '超限' },
        ],
      },
      {
        id: 'retry-first', operation: '重试', title: '调用方立即重试',
        narration: '调用方当它是瞬时故障，第 1 次重试立即发出，没有等待。',
        detail: '错误处理里没有退避，也没有区分长度异常与连接异常。',
        focus: 'client', states: { client: 'active', server: 'warning', network: 'active', storage: 'idle' },
        metrics: [
          { label: '重试', value: '1 / 3' },
          { label: '间隔', value: '0 ms', tone: 'warning' },
        ],
      },
      {
        id: 'retry-second', operation: '重试', title: '第二次重试仍无退避',
        narration: '第 2 次重试间隔 0 ms，服务端又序列化了一次 2.40 MB。',
        detail: '每次重试都让服务端重新组装同一个超限响应包。',
        focus: 'server', states: { client: 'active', server: 'warning', network: 'active', storage: 'idle' },
        metrics: [
          { label: '重试', value: '2 / 3' },
          { label: '重复序列化', value: '2 次', tone: 'warning' },
        ],
      },
      {
        id: 'retry-stop', operation: '终止', title: '重试用尽，客户端放弃',
        narration: '重试 3 次全部超限，客户端放弃，服务端多承受 3 次序列化。',
        detail: '终止条件是重试次数用尽；压力是否升级为高 GC 或 OOM，还取决于资源与负载。',
        focus: 'client', states: { client: 'failed', server: 'warning', network: 'failed', storage: 'idle' },
        metrics: [
          { label: '重试', value: '3 / 3 用尽', tone: 'danger' },
          { label: '服务端负担', value: '3 次序列化' },
        ],
      },
    ],
  },
  {
    id: 'recovery',
    label: '路径 B · 重启恢复失败',
    description: '仅当持久化日志或快照中的记录在当前恢复配置下无法读取时，重启恢复才会失败；这与一次 getChildren() 超限是两件事。',
    steps: [
      {
        id: 'recovery-baseline', operation: '基线', title: '日志里已有一条大型记录',
        narration: '基线：持久化日志中已有一条 2.40 MB 的大型记录。',
        detail: '这条记录来自此前某次写入，与客户端读取子节点列表无关。',
        focus: 'storage', states: { client: 'idle', server: 'idle', network: 'idle', storage: 'warning' },
        metrics: [
          { label: '记录长度', value: '2.40 MB', tone: 'danger' },
          { label: '来源', value: '持久化日志' },
        ],
      },
      {
        id: 'recovery-replay', operation: '重放', title: '启动时重建内存数据树',
        narration: '服务端启动，重放日志与快照，重建内存中的数据树。',
        detail: '这一步读取的是磁盘上的持久化状态，不是在重放客户端请求。',
        focus: 'server', states: { client: 'idle', server: 'active', network: 'idle', storage: 'active' },
        metrics: [
          { label: '恢复阶段', value: '重放日志' },
          { label: '待读记录', value: '1 条' },
        ],
      },
      {
        id: 'recovery-compare', operation: '比较', title: '恢复时检查记录长度',
        narration: '恢复解析这条记录，长度 2.40 MB 超过当前读取上限 1.00 MB。',
        detail: '上限同样来自 jute.maxbuffer，但这里限制的是恢复时的反序列化。',
        focus: 'storage', states: { client: 'idle', server: 'warning', network: 'idle', storage: 'active' },
        metrics: [
          { label: '记录长度', value: '2.40 MB > 1.00 MB', tone: 'danger' },
          { label: '判定', value: '超限' },
        ],
      },
      {
        id: 'recovery-failed', operation: '失败', title: '解析被拒绝',
        narration: '解析被拒绝，启动线程抛出 IOException: Unreasonable length，恢复到此为止。',
        detail: '失败发生在恢复阶段；服务端还来不及进入可服务状态。',
        focus: 'server', states: { client: 'idle', server: 'failed', network: 'idle', storage: 'failed' },
        metrics: [
          { label: '异常', value: 'Unreasonable length', tone: 'danger' },
          { label: '恢复', value: '中止' },
        ],
      },
      {
        id: 'recovery-stop', operation: '终止', title: '服务端未能启动',
        narration: '服务端中止启动，不进入服务状态，反复重启不会改变这条记录。',
        detail: '终止原因是记录不可读；需要处理该记录或调整恢复配置，再重新启动。',
        focus: 'server', states: { client: 'warning', server: 'failed', network: 'idle', storage: 'failed' },
        metrics: [
          { label: '启动状态', value: '未完成', tone: 'danger' },
          { label: '重启影响', value: '不改变记录' },
        ],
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

const focusState = (step: Step) => step.states[step.focus]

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

  const focus = focusState(step)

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

      <Card
        size="small"
        className="storyboard-frame"
        aria-label={`第 ${stepIndex + 1} 步：${step.title}`}
        data-step-id={step.id}
      >
        <div className="storyboard-frame-heading">
          <Space size={8} wrap>
            <span className={`sb-op${focus === 'failed' ? ' is-danger' : focus === 'warning' ? ' is-warning' : ''}`}>{step.operation}</span>
            <Text strong>{step.title}</Text>
          </Space>
          <Text type="secondary">{stepIndex + 1} / {scenario.steps.length}</Text>
        </div>
        <div className="storyboard-metrics" aria-label="本帧关键读数">
          {step.metrics.map((metric) => (
            <span key={metric.label} className={`sb-metric${metric.tone ? ` is-${metric.tone}` : ''}`}>
              <small>{metric.label}</small>
              <strong className="num">{metric.value}</strong>
            </span>
          ))}
        </div>
        <div className="storyboard-canvas">
          <svg className="storyboard-diagram" viewBox="0 0 760 210" role="img" aria-label={`${nodeLabels[step.focus]}当前状态：${stateLabels[focus]}`}>
            <defs>
              <marker id="storyboard-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
                <path d="M0,0 L0,6 L7,3 z" style={{ fill: 'var(--border-strong)' }} />
              </marker>
            </defs>
            <line x1={scenarioId === 'retry' ? 174 : 278} y1="92" x2={scenarioId === 'retry' ? 278 : 174} y2="92" className={`storyboard-link ${step.focus === 'client' || step.focus === 'server' ? 'is-focused' : ''}`} markerEnd="url(#storyboard-arrow)" />
            <line x1={scenarioId === 'retry' ? 482 : 586} y1="92" x2={scenarioId === 'retry' ? 586 : 482} y2="92" className={`storyboard-link ${step.focus === 'storage' || step.focus === 'network' ? 'is-focused' : ''}`} markerEnd="url(#storyboard-arrow)" />
            <StoryNode x={24} title="客户端" subtitle="getChildren / 重试" state={step.states.client} focused={step.focus === 'client'} />
            <StoryNode x={278} title="ZooKeeper 服务端" subtitle="序列化 / 恢复" state={step.states.server} focused={step.focus === 'server'} />
            <StoryNode
              x={586}
              title={scenarioId === 'retry' ? '响应数据包' : '日志 / 快照'}
              subtitle={scenarioId === 'retry' ? 'jute.maxbuffer' : '持久化记录'}
              state={scenarioId === 'retry' ? step.states.network : step.states.storage}
              focused={step.focus === (scenarioId === 'retry' ? 'network' : 'storage')}
            />
            <text x="226" y="72" textAnchor="middle" className="storyboard-link-label">{scenarioId === 'retry' ? '请求 / 响应' : '启动读取'}</text>
            <text x="534" y="72" textAnchor="middle" className="storyboard-link-label">{scenarioId === 'retry' ? '长度检查' : '恢复数据'}</text>
          </svg>
        </div>
        <div className="storyboard-narration" aria-live="polite" aria-atomic="true">
          <strong className="sb-narration-text">{step.narration}</strong>
          <div><Text type="secondary" className="sb-detail">{step.detail}</Text></div>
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
        <Text type="secondary" className="storyboard-current-focus">当前焦点：{nodeLabels[step.focus]} · {stateLabels[focus]}</Text>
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
