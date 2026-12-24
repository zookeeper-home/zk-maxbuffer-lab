import { useState } from 'react'
import { Card, Typography, Collapse, Row, Col, Button, Space } from 'antd'
import { ArrowRightOutlined } from '@ant-design/icons'
import { FixComparison } from '../components/D3Charts'
import { Link } from 'react-router-dom'
import TermLink from '../components/TermLink'
import PageQuiz from '../components/PageQuiz'

const { Text, Paragraph } = Typography

/** 自查清单：每条是/否问题对应一层；全部作答后才给诊断结论 */
const selfChecks = [
  {
    key: 'shard',
    layer: '数据组织',
    question: '服务实例注册在同一个父节点下，没有按租户或哈希分片？',
  },
  {
    key: 'paging',
    layer: '读取方式',
    question: '查询列表时直接调用 getChildren()，没有条数上限或分段读取？',
  },
  {
    key: 'retry',
    layer: '异常处理',
    question: 'ConnectionLoss 被统一重试，没有区分长度异常、也没有退避上限？',
  },
  {
    key: 'growth',
    layer: '增长趋势',
    question: '节点数会随实例数或设备数继续增长，没有稳定收敛的机制？',
  },
] as const

const roots = [
  {
    index: '01',
    title: '所有节点挂在同一个父节点下',
    problem: '没有分片，单个目录的子节点数随实例数线性增长，终将越过单包上限。',
    fix: '按租户或设备 ID 哈希分片到多个子目录。',
    fixCode: '/iot/devices/shard-01 … shard-N',
    guarantee: '单个目录的子节点数被压在上限内，读取不再随实例总量增长。',
    risk: '分片键设计不当会倾斜；新增分片需要迁移与兼容旧路径。',
  },
  {
    index: '02',
    title: '读取不分页、不限条数',
    problem: '一次 getChildren() 拉取全部子节点名，包大小与节点数成正比。',
    fix: '限制返回条数 / 分页读取；节点名只保留必要字段。',
    fixCode: 'getChildren(path) + 按前缀分段读取',
    guarantee: '单次响应的包长有上界，不随目录内节点总数增长。',
    risk: '分页读取多轮后，调用方要处理「读到的只是快照子集」的一致性。',
  },
  {
    index: '03',
    title: '异常处理把超限当成网络抖动',
    problem: 'ConnectionLoss 被统一重试，缺少退避、次数上限和熔断。',
    fix: '区分错误类型：长度异常直接失败，连接类错误指数退避且有上限。',
    fixCode: 'Unreasonable length → fail fast · ConnectionLoss → backoff + jitter',
    guarantee: '超限错误立即失败不重试，连接类错误的重试有上界。',
    risk: '错误分类表需要随版本维护，否则新错误码会落回笼统重试。',
  },
]

export default function AnswerPage() {
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const answeredCount = selfChecks.filter((item) => typeof checked[item.key] === 'boolean').length
  const allAnswered = answeredCount === selfChecks.length
  const hits = selfChecks.filter((item) => checked[item.key]).length
  const diagnosis = hits >= 3
    ? {
        tone: 'is-warning',
        title: `${hits} / ${selfChecks.length} 层命中：完整防线缺失`,
        body: '三层缺口叠加时，单改一层只能缓解症状；按下面三层一起改，并优先处理命中数最多的那层。',
      }
    : hits >= 1
      ? {
          tone: 'is-warning',
          title: `${hits} / ${selfChecks.length} 层命中：已有部分防线`,
          body: '剩余命中的层仍会在数据量增长后触发问题；至少补齐读取方式与异常处理两层。',
        }
      : {
          tone: 'is-correct',
          title: `0 / ${selfChecks.length} 层命中：症状可能来自别处`,
          body: '三层都已覆盖却仍报错，先回到原理页核对包长与上限，再查配置是否被改过。',
        }

  return (
    <div className="card-stack">
      <div className="page-header">
        <h2>修复方案</h2>
        <p>先独立排查，再对照这里的三层修复，看你的结论停在哪一层。</p>
      </div>

      <section className="lead-block">
        <p>
          这不是单一原因：数据组织、读取方式、异常处理三层同时存在缺口。
          只改其中一层能缓解症状，三层一起改才是完整防线。
          不熟悉的术语见 <Link to="/glossary">术语表</Link>，例如
          <TermLink id="getchildren">getChildren</TermLink> 与
          <TermLink id="jute-maxbuffer">jute.maxbuffer</TermLink>。
        </p>
      </section>

      {/* 先自查，后揭示：全部作答前不显示诊断结论 */}
      <Card title="先自查：你的系统里有几层缺口？">
        <div className="self-check" role="group" aria-labelledby="self-check-title">
          <p className="panel-label" id="self-check-title">逐个回答是 / 否，全部作答后才给结论</p>
          {selfChecks.map((item) => (
            <div className="self-check-row" key={item.key}>
              <span className="self-check-question">
                <span className="op-index">{item.layer}</span>
                {item.question}
              </span>
              <div className="self-check-options">
                {([
                  [true, '是'],
                  [false, '否'],
                ] as const).map(([value, text]) => (
                  <button
                    type="button"
                    key={text}
                    aria-pressed={checked[item.key] === value}
                    onClick={() => setChecked((prev) => ({ ...prev, [item.key]: value }))}
                  >
                    {text}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="self-check-verdict" aria-live="polite">
            {allAnswered
              ? (
                <p className={diagnosis.tone}>
                  <strong>{diagnosis.title}</strong>
                  <span>{diagnosis.body}</span>
                </p>
              )
              : (
                <p className="self-check-placeholder">
                  已作答 {answeredCount} / {selfChecks.length} 项，全部作答后显示诊断结论。
                </p>
              )}
          </div>
        </div>
      </Card>

      <Card title="三个根因与对应修复">
        <div className="root-list">
          {roots.map((root) => (
            <div className="root-item" key={root.index}>
              <div className="root-head">
                <span className="op-index">{root.index}</span>
                <Text strong>{root.title}</Text>
              </div>
              <p className="root-problem">{root.problem}</p>
              <div className="root-fix">
                <span className="fix-label">修复</span>
                <span>{root.fix}</span>
              </div>
              <div className="root-code mono">{root.fixCode}</div>
              <div className="root-invariant">
                <div>
                  <span className="fix-label">保证</span>
                  {root.guarantee}
                </div>
                <div>
                  <span className="fix-label fix-label-risk">仍剩风险</span>
                  {root.risk}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card title="展开看细节">
        <Collapse
          accordion
          ghost
          items={[
            {
              key: '1',
              label: '根因一：所有设备挂在同一个目录下',
              children: (
                <>
                  <Paragraph>
                    代码把所有设备的临时节点注册到同一个固定路径 <span className="mono">/iot/devices</span> 下。
                    设备量增长到几千、几万后，这个目录的子节点数就撑不住了。
                  </Paragraph>
                  <Paragraph>
                    按设备 ID 哈希分散到多个子目录：<span className="mono">/iot/devices/shard-01</span>、
                    <span className="mono">/iot/devices/shard-02</span> …
                    单个目录的子节点数被压在一个可控范围内。
                  </Paragraph>
                </>
              ),
            },
            {
              key: '2',
              label: '根因二：一次性拉取所有数据',
              children: (
                <>
                  <Paragraph>
                    查询设备列表时直接调用 <span className="mono">getChildren()</span>，
                    有多少设备就返回多少个节点名；节点名里还带租户 ID、设备 ID、UUID、时间戳，
                    序列化后轻松越过 1MB。
                  </Paragraph>
                  <Paragraph>
                    改为分段 / 分页读取，每次只拿一部分；节点名只保留必要字段，
                    不要把整份元数据塞进名字里。
                  </Paragraph>
                </>
              ),
            },
            {
              key: '3',
              label: '根因三：异常处理不当，重试变成压力源',
              children: (
                <>
                  <Paragraph>
                    服务端因包太大拒绝响应时，客户端拿到的是笼统的
                    <span className="mono">ConnectionLossException</span>，
                    代码把它当成网络抖动，于是不断重试。
                  </Paragraph>
                  <Paragraph>
                    按错误类型分别处理：<span className="mono">Unreasonable length</span> 这类重试无效，
                    直接失败并上报；<span className="mono">ConnectionLoss</span> 可以重试，但要指数退避、
                    加抖动、设次数上限，并配合熔断。
                  </Paragraph>
                </>
              ),
            },
          ]}
        />
      </Card>

      <Card title="三层修复的效果叠加">
        <Paragraph type="secondary" style={{ fontSize: 12.5, marginBottom: 4 }}>
          从数据组织、读取、异常处理三个层面各补一道，形成完整防线。
        </Paragraph>
        <FixComparison />
      </Card>

      <Card title="为什么不能只调大 jute.maxbuffer">
        <Paragraph>
          有人会想：「把 <span className="mono">jute.maxbuffer</span> 调大不就好了？」
        </Paragraph>
        <Paragraph>
          调到 1GB 以上会触发整数溢出问题（ZOOKEEPER-4843），判断逻辑失效，
          哪怕包很小也会报错。即使没有这个 bug，调大上限也只是把问题往后推：
          节点继续增长，下一次越过新阈值时同样会失败。
        </Paragraph>
        <Paragraph style={{ marginBottom: 0 }}>
          <Text strong>ZooKeeper 的设计初衷是存少量协调元数据，不是当数据库用。</Text>
          真正的修复是改数据组织方式和读取方式。
        </Paragraph>
      </Card>

      <PageQuiz
        title="答案 · 修复方案"
        items={[
          {
            question: '只做分片、不做分页读取，还会失败吗？',
            answer: <p>分片压低了单个目录的子节点数，但如果某个分片仍随增长累积、而读取依旧一次拉全部，越线后照样失败。</p>,
          },
          {
            question: '为什么「直接调大 jute.maxbuffer」不算修复？',
            answer: <p>调到 1 GB 以上会触发 ZOOKEEPER-4843 的整数溢出；即使没有，调大也只是推迟下一次越线，数据组织问题没解决。</p>,
          },
          {
            question: '三层都改完之后，还需要监控什么？',
            answer: <p>子节点数增长速率、单次读取包长、重试率与错误分类分布；这些是防线是否仍然成立的证据。</p>,
          },
        ]}
      />

      <section className="next-links">
        <Link to="/console">
          回到控制台再试一次 <ArrowRightOutlined />
        </Link>
        <Link to="/knowledge">
          回到原理页 <ArrowRightOutlined />
        </Link>
      </section>
    </div>
  )
}
