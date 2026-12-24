import { Link } from 'react-router-dom'
import { Typography, Card, Row, Col, Button, Space } from 'antd'
import { ArrowRightOutlined } from '@ant-design/icons'
import ArchitectureDiagram from '../components/ArchitectureDiagram'
import PageQuiz from '../components/PageQuiz'

const { Text } = Typography

/** 学习路线：每站只承诺页面上真实有的东西 */
const paths = [
  {
    title: '① 原理页 · 读取为什么会失败',
    time: '约 6 分钟',
    goal: '看清基线 → 序列化 → 比较 → 拒绝 → 重试这条链，每一步读一个读数。',
    check: '说出 2.40 MB 在哪个帧被判定超限、判定用的两个值是什么。',
    to: '/knowledge',
    cta: '进入原理页',
  },
  {
    title: '② 控制台 · 亲手复现',
    time: '约 4 分钟',
    goal: '先生成子节点再全量读取，先猜占比再揭示读数。',
    check: '解释为什么这次读取失败，并在日志里指出长度检查那一行。',
    to: '/console',
    cta: '进入控制台',
  },
  {
    title: '③ 答案页 · 三层修复',
    time: '约 5 分钟',
    goal: '先做 4 条自查，得到分层诊断，再对照每层的保证与风险。',
    check: '指出你的系统命中了哪几层，并说出每层修复后仍剩的风险。',
    to: '/answer',
    cta: '进入答案页',
  },
  {
    title: '④ 术语表 · 统一说法',
    time: '随查随用',
    goal: '混淆 Unreasonable length 与 ConnectionLoss 时，回到这里对齐含义。',
    check: '能说出两条错误分别由谁产生、在哪里验证。',
    to: '/glossary',
    cta: '查术语表',
  },
]

export default function HomePage() {
  const host = window.location.hostname
  // 只有局域网/本机靶场才展示可访问地址；Pages 是纯静态展示，没有实验后端
  const isPages = host === 'zookeeper-home.github.io'
  const isLanPreview = !isPages && host !== 'localhost' && host !== '127.0.0.1'

  return (
    <div className="card-stack">
      {/* 抬头：问题 + 主行动点 */}
      <section className="hero">
        <Text className="hero-eyebrow">ZooKeeper · jute.maxbuffer</Text>
            <h1 className="hero-title">子节点堆积到某个阈值后，一次 getChildren 就再也读不回来</h1>
            <p className="hero-lede">
              一个父节点下塞满子节点，单次响应超过 <span className="mono">jute.maxbuffer</span>，
              长度检查拒绝这个数据包。这个靶场让你在本机亲手复现它，再去看日志里的真实报错。
            </p>

            <Space size="middle" wrap className="hero-actions">
              <Link to="/console">
                <Button type="primary" size="large" icon={<ArrowRightOutlined />} iconPosition="end">
                  打开控制台
                </Button>
              </Link>
              <Link to="/knowledge">
                <Button size="large">先读原理</Button>
              </Link>
            </Space>

        <p className="hero-env">
          {isPages
            ? '当前是 GitHub Pages 静态演示：界面与讲解可用，动手实验需在本机启动靶场。'
            : isLanPreview
              ? `局域网地址：${window.location.origin}`
              : `本机预览：${window.location.origin}`}
        </p>

        <div className="arch-panel">
          <div className="panel-label">实验拓扑</div>
          <ArchitectureDiagram />
        </div>
      </section>

      {/* 学习目标：看完全站能独立回答什么 */}
      <section className="section-break" aria-labelledby="learning-goals-title">
        <div className="panel-label" id="learning-goals-title">看完全站你会掌握什么</div>
        <ul className="learning-goals">
          <li>能算出某个父节点的子节点列表在响应里大约多大，并写出估算式。</li>
          <li>能从服务端日志与客户端错误分别指出：包被长度检查拒绝，还是连接断了。</li>
          <li>能判断一次读取失败应该先改数据组织、读取方式，还是异常处理。</li>
        </ul>
      </section>

      {/* 事实摘要 */}
      <section className="fact-grid">
        <div className="fact">
          <span className="fact-value num">~1 MB</span>
          <span className="fact-label">单包上限（jute.maxbuffer 默认 0xfffff）</span>
        </div>
        <div className="fact">
          <span className="fact-value num">× 80 B</span>
          <span className="fact-label">每个子节点名在响应里的粗略均摊</span>
        </div>
        <div className="fact">
          <span className="fact-value">Unreasonable length</span>
          <span className="fact-label">超限时服务端日志里的长度检查失败</span>
        </div>
        <div className="fact">
          <span className="fact-value">ConnectionLoss</span>
          <span className="fact-label">客户端常见到的笼统错误，像网络抖动</span>
        </div>
      </section>

      {/* 故障链 */}
      <Card title="故障是怎么发生的" className="section-break">
        <ol className="chain">
          <li>
            <Text strong>节点持续堆积</Text>
            <p>成千上万个服务实例注册到同一个父节点，节点名本身还带租户、UUID、时间戳。</p>
          </li>
          <li>
            <Text strong>一次读完</Text>
            <p><span className="mono">getChildren()</span> 返回全部子节点名，不分页；节点越多，响应包越大。</p>
          </li>
          <li>
            <Text strong>长度检查拒绝</Text>
            <p>序列化后的包超过 <span className="mono">jute.maxbuffer</span>，读取失败；客户端往往只拿到连接类错误。</p>
          </li>
          <li>
            <Text strong>重试放大压力</Text>
            <p>缺少退避与次数上限的调用方反复重试，把一次读取失败放大成更广的可用性问题。</p>
          </li>
        </ol>
        <div className="note-panel">
          想看到每一步的状态变化和包长度增长，去 <Link to="/knowledge">原理页</Link> 的逐帧演示，
          或直接在 <Link to="/console">控制台</Link> 里改数量看估算条。
        </div>
      </Card>

      {/* 学习路线：把四个页面串成一条可自测的路径 */}
      <Card title="学习路线">
        <div className="learning-path">
          {paths.map((stop) => (
            <div className="learning-stop" key={stop.to}>
              <div className="learning-stop-head">
                <span className="learning-stop-title">{stop.title}</span>
                <span className="learning-stop-time">{stop.time}</span>
              </div>
              <p className="learning-stop-goal">{stop.goal}</p>
              <p className="learning-stop-check"><span>自测</span>{stop.check}</p>
              <Link to={stop.to}>{stop.cta} <ArrowRightOutlined /></Link>
            </div>
          ))}
        </div>
      </Card>

      {/* 怎么用这个靶场 */}
      <Card title="实验流程">
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={6}>
            <div className="step-cell">
              <span className="step-index">01</span>
              <Text strong>生成数据</Text>
              <p>往同一个父节点批量注册节点，数量与名称长度一起决定包大小。</p>
            </div>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <div className="step-cell">
              <span className="step-index">02</span>
              <Text strong>触发读取</Text>
              <p>执行一次全量读取，越过上限后失败；观察客户端拿到的错误类型。</p>
            </div>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <div className="step-cell">
              <span className="step-index">03</span>
              <Text strong>对照日志</Text>
              <p>在日志流里找长度检查记录，区分服务端报错与客户端观感。</p>
            </div>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <div className="step-cell">
              <span className="step-index">04</span>
              <Text strong>对照修复</Text>
              <p>去答案页对照分片、限流、退避三层修复，检查自己的排查路径。</p>
            </div>
          </Col>
        </Row>
      </Card>

      <PageQuiz
        title="首页 · 入口选择"
        items={[
          {
            question: '第一次来，应该先点哪个入口？',
            answer: <p>先读原理，再进控制台：理解长度检查发生在哪一步，实验时才知道该看哪行日志。</p>,
          },
          {
            question: 'GitHub Pages 上能做哪些事？',
            answer: <p>页面、讲解、故事板与控制台界面都能操作；真实读写需要本机 <span className="mono">./start.sh</span> 起的后端。</p>,
          },
          {
            question: '这个靶场会改变别的环境吗？',
            answer: <p>不会。靶场跑在独立容器里，<span className="mono">./stop.sh --purge</span> 可以整体清掉。</p>,
          },
        ]}
      />

      <section className="closing-note">
        <Text strong>可以反复炸毁的实验环境。</Text>
        <p>
          靶场跑在 Docker 里，随时可以重置。故意让读取失败、观察日志、改数据量再试，
          都不会影响其他东西 —— <span className="mono">./start.sh</span> 起，<span className="mono">./stop.sh --purge</span> 清。
        </p>
      </section>
    </div>
  )
}
