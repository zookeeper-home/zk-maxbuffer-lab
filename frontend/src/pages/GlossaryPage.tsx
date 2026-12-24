import { useEffect } from 'react'
import { Card, Typography } from 'antd'
import { Link, useLocation } from 'react-router-dom'
import PageQuiz from '../components/PageQuiz'

const { Text } = Typography

type Term = {
  id: string
  term: string
  meaning: string
  impact: string
  verify: string
  also?: string
}

const terms: Term[] = [
  {
    id: 'jute-maxbuffer',
    term: 'jute.maxbuffer',
    meaning: '单个 Jute 数据包的最大长度，默认 0xfffff（约 1 MB）。服务端与客户端都按它检查收发数据包。',
    impact: '决定子节点列表响应在多大时被拒绝；也是恢复阶段读取持久化记录的上限。',
    verify: '服务端日志出现 Unreasonable length 或 Packet len is out of range 时，先看这个配置。',
  },
  {
    id: 'getchildren',
    term: 'getChildren(path)',
    meaning: '一次返回指定路径下全部子节点名称；包含 watcher 版本，但没有分页或条数参数。',
    impact: '响应大小与子节点数成正比，是本案最直接的放大器。',
    verify: '查阅响应体中的 children 数组长度与名称长度分布。',
  },
  {
    id: 'jute',
    term: 'Jute 序列化',
    meaning: 'ZooKeeper 自用的二进制序列化格式，用于数据包与持久化记录。',
    impact: '节点名在包内占「1 字节长度前缀 + 名称内容」，叠加容器头构成包长。',
    verify: '按 2 × N × (L + 1) 粗估包长，再与 jute.maxbuffer 比较。',
  },
  {
    id: 'unreasonable-length',
    term: 'Unreasonable length',
    meaning: '服务端在收发前做长度检查失败抛出的 IOException，说明数据包超过上限。',
    impact: '这是服务端的真实原因；客户端拿不到这条原文。',
    verify: '在 ZooKeeper 服务端日志中检索该字符串，并记录当时的包长。',
    also: 'ConnectionLoss',
  },
  {
    id: 'connection-loss',
    term: 'ConnectionLossException',
    meaning: '客户端与服务器连接中断后返回的笼统错误，可能由网络抖动，也可能由超限包被拒引起。',
    impact: '它掩盖真实原因，容易让调用方误判为瞬时故障而重试。',
    verify: '同一时间窗口对照服务端日志，判断是网络问题还是长度检查拒绝。',
    also: 'Unreasonable length',
  },
  {
    id: 'znode',
    term: 'znode',
    meaning: 'ZooKeeper 数据树中的节点，可存放少量数据并有子节点；本例用的是临时节点。',
    impact: '每个服务实例注册一个 znode，实例数直接决定父节点的子节点数。',
    verify: '统计父节点下 znode 数量，看是否随实例数线性增长。',
  },
  {
    id: 'ephemeral',
    term: '临时节点（ephemeral）',
    meaning: '会话结束即删除的 znode，常用于服务注册与存活探测。',
    impact: '实例重启期间可能出现同名重建，叠加其他唯一后缀后名称更长、数量更多。',
    verify: '看节点名是否含租户、UUID、时间戳等附加字段。',
  },
  {
    id: 'txnlog',
    term: '事务日志（transaction log）',
    meaning: '记录每次写操作的持久化日志，启动时用于恢复内存数据树。',
    impact: '大型记录写入后，恢复阶段可能因超长而读取失败。',
    verify: '启动失败时看日志中恢复阶段的报错位置与记录长度。',
  },
  {
    id: 'snapshot',
    term: '快照（snapshot）',
    meaning: '数据树在某一时刻的持久化副本，与事务日志共同用于恢复。',
    impact: '快照中的大型节点数据同样受单包上限约束。',
    verify: '比较快照大小与配置上限，结合启动日志判断是否卡在恢复。',
  },
  {
    id: 'datatree',
    term: 'DataTree',
    meaning: '服务端内存中的数据树结构与操作入口，长度检查最终在这里或网络层触发。',
    impact: '理解它有助于区分「读取失败」与「数据损坏」：前者发生在传输/检查，后者才是持久化内容问题。',
    verify: '看抛错堆栈是在 DataTree/序列化阶段，还是磁盘读取阶段。',
  },
]

export default function GlossaryPage() {
  const location = useLocation()

  // HashRouter 已占用 #/glossary，这里从 location.hash 的第二段定位术语锚点
  useEffect(() => {
    const hash = window.location.hash
    const anchorId = hash.includes('#term-') ? hash.slice(hash.indexOf('#term-') + 1) : ''
    if (!anchorId) return
    const target = document.getElementById(anchorId)
    if (target) target.scrollIntoView({ block: 'start' })
  }, [location])

  return (
    <div className="card-stack">
      <div className="page-header">
        <h2>术语表</h2>
        <p>全站统一说法。同一个概念在原理页、控制台和答案页都指向这里。</p>
      </div>

      <Card title={`${terms.length} 个术语`}>
        <div className="glossary-list">
          {terms.map((item) => (
            <article className="glossary-item" id={`term-${item.id}`} key={item.id}>
              <h3 className="glossary-term">{item.term}</h3>
              <dl>
                <dt>含义</dt>
                <dd>{item.meaning}</dd>
                <dt>影响面</dt>
                <dd>{item.impact}</dd>
                <dt>验证方式</dt>
                <dd>{item.verify}</dd>
              </dl>
              {item.also && (
                <p className="glossary-also">
                  容易混淆：<a href={`#term-${terms.find((t) => t.term.startsWith(item.also!))?.id}`}>{item.also}</a>
                </p>
              )}
            </article>
          ))}
        </div>
      </Card>

      <PageQuiz
        title="术语 · 对齐说法"
        items={[
          {
            question: 'Unreasonable length 和 ConnectionLoss 谁先发生？',
            answer: <p>Unreasonable length 先发生：服务端长度检查拒绝；响应没发出，客户端才拿到 ConnectionLoss。</p>,
          },
          {
            question: '「读取超限」和「数据损坏」的区别是什么？',
            answer: <p>前者是传输/检查阶段拒绝大包，数据本身完好；后者是持久化内容不可读，需要恢复阶段的报错证据来判断。</p>,
          },
          {
            question: '估算式 2×N×(L+1) 里的系数 2 指什么？',
            answer: <p>2 是粗估系数，用来覆盖长度前缀之外的容器与分隔开销；它是近似值，精确长度以真实响应与日志为准。</p>,
          },
        ]}
      />

      <section className="closing-note">
        <Text strong>术语表不是字典，是排查顺序。</Text>
        <p>
          遇到 maxbuffer 报错时按这个顺序看：包长 → 上限 → 谁检查 → 谁观察到 →
          <Link to="/knowledge"> 原理页 </Link>的因果链会把这些串起来。
        </p>
      </section>
    </div>
  )
}
