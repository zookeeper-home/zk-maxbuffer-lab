import { Link } from 'react-router-dom'
import { Typography, Card, Row, Col, Collapse } from 'antd'
import { ArrowRightOutlined } from '@ant-design/icons'
import CascadeFailureStoryboard from '../components/CascadeFailureStoryboard'
import TermLink from '../components/TermLink'
import GrowthCurve from '../components/GrowthCurve'
import PageQuiz from '../components/PageQuiz'

const { Text, Paragraph } = Typography

export default function KnowledgePage() {
  return (
    <div className="card-stack">
      <div className="page-header">
        <h2>读取为什么会失败</h2>
        <p>从子节点堆积到长度检查拒绝，再到客户端看到的错误。</p>
      </div>

      {/* 一句话结论 */}
      <section className="lead-block">
        <p>
          一个抽屉里塞了 10 万个文件，一次性列出所有文件名，响应包就可能超过单次数据包上限，读取随之失败。
          若调用方把它当作网络抖动并持续重试，服务压力还会进一步上升。
        </p>
      </section>

      {/* 前提：先给定义，再看因果 */}
      <section className="prereq-block" aria-labelledby="prereq-title">
        <div className="panel-label" id="prereq-title">开始之前需要知道两件事</div>
        <ul>
          <li>
            <strong><TermLink id="getchildren">getChildren(path)</TermLink> 一次返回全部子节点名</strong>
            没有分页参数，也没有条数上限；返回的是名称列表，不含子节点数据。
          </li>
          <li>
            <strong><TermLink id="jute-maxbuffer">jute.maxbuffer</TermLink> 限制单个数据包长度</strong>
            默认 <span className="num">0xfffff</span>（约 1 MB）。客户端与服务端都按它检查收发数据包。
            <Link to="/glossary" className="prereq-more">全部术语</Link>
          </li>
        </ul>
      </section>

      {/* 三个环节 */}
      <Card title="三个环节叠加">
        <ol className="chain">
          <li>
            <Text strong>节点只增不减</Text>
            <p>
              上千到上万个服务实例注册到同一个父节点，节点名里还带租户、UUID、时间戳；
              仓库没有分片，单个目录的子节点数会持续增长。
            </p>
          </li>
          <li>
            <Text strong>读取不分页</Text>
            <p>
              <span className="mono">getChildren()</span> 一次性返回全部子节点名，
              没有分页或返回条数上限，包大小与节点数成正比。
            </p>
          </li>
          <li>
            <Text strong>长度检查拒绝</Text>
            <p>
              序列化后的包超过 <span className="mono">jute.maxbuffer</span>（默认 <span className="num">0xfffff</span>，约 1MB），
              服务端读取失败。是否进一步影响可用性取决于后续的错误处理与负载。
            </p>
          </li>
        </ol>
      </Card>

      {/* 触发场景 */}
      <Card title="什么时候会碰到">
        <Paragraph>
          最常见于<span className="term">服务注册 / 发现</span>：所有实例都注册到同一个固定路径，
          网关或管理端查询「这个目录下有哪些服务」时，需要一次性返回全部子节点名。
         </Paragraph>
        <Paragraph style={{ marginBottom: 0 }}>
          节点少的时候完全正常，问题只在数量或名称长度增长到某个阈值后才出现 —— 这也是它难被提前发现的原因。
        </Paragraph>
      </Card>

      {/* 报错表现 */}
      <Card title="报错长什么样">
        <div className="error-list">
          <div className="error-row">
            <span className="mono">java.io.IOException: Unreasonable length</span>
            <span>服务端数据包长度检查失败</span>
          </div>
          <div className="error-row">
            <span className="mono">Packet len is out of range!</span>
            <span>包体超出 <span className="mono">jute.maxbuffer</span></span>
          </div>
          <div className="error-row">
            <span className="mono">ConnectionLossException</span>
            <span>客户端常见到的笼统错误，表面像网络问题</span>
          </div>
        </div>
        <div className="note-panel">
          客户端往往只能观察到 ConnectionLoss，看起来像网络抖动。排查时要同时看服务端日志与包长度限制，
          否则容易在错误的层面上找原因。
        </div>
      </Card>

      {/* 辨别样例：两组容易混为一谈的现象 */}
      <Card title="容易混淆的两件事">
        <div className="confusion-grid">
          <div>
            <div className="panel-label">① 读取列表超限 vs 持久化数据损坏</div>
            <div className="confusion-table">
              <div className="confusion-head"><span>现象</span><span>真实原因</span><span>如何验证</span></div>
              <div className="confusion-row">
                <span>getChildren 返回错误</span>
                <span>响应包 2.40 MB 超过单包上限 1.00 MB</span>
                <span>服务端日志有 Unreasonable length；ZK 仍在服务</span>
              </div>
              <div className="confusion-row">
                <span>重启后起不来</span>
                <span>日志或快照里的记录在恢复配置下无法反序列化</span>
                <span>看启动日志的恢复阶段报错；单次读取超限本身不触发</span>
              </div>
            </div>
          </div>
          <div>
            <div className="panel-label">② 服务端拒绝 vs 客户端观感</div>
            <div className="confusion-table">
              <div className="confusion-head"><span>现象</span><span>真实原因</span><span>如何验证</span></div>
              <div className="confusion-row">
                <span><TermLink id="unreasonable-length">java.io.IOException: Unreasonable length</TermLink></span>
                <span>服务端在发出响应前做长度检查，判定超限</span>
                <span>在 ZooKeeper 服务端日志或 DataTree 抛错位置找这条</span>
              </div>
              <div className="confusion-row">
                <span><TermLink id="connection-loss">ConnectionLossException</TermLink></span>
                <span>响应没发出，连接中断，客户端只拿到笼统的连接错误</span>
                <span>同一时间窗口对照服务端日志，而不是只看客户端</span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* 增长曲线：可推拉的增长证据 */}
      <GrowthCurve />

      {/* 迁移自测：先自己写，再看答案 */}
      <Card title="迁移到你的系统">
        <div className="teaching-quiz">
          <Collapse
            ghost
            items={[
              {
                key: 'quiz',
                label: '自测：已知 12,000 个子节点、平均名称 90 字节，响应包大约多大？先改哪一层？',
                children: (
                  <div className="quiz-body">
                    <p>
                      按 Jute 序列化，子节点列表里每个名称约占 <span className="mono">1 字节长度前缀 + 名称长度</span>，
                      另有容器头与路径信息的固定开销。粗估：
                    </p>
                    <code className="quiz-code">包长 ≈ 2 × N × (L + 1) = 2 × 12,000 × 91 ≈ 2.18 MB</code>
                    <ol>
                      <li>先算包长与 1 MB 上限比较：2.18 MB &gt; 1.00 MB，单次读取必然失败。</li>
                      <li>再看增长来源：是实例数增长，还是名称里塞了 UUID / 时间戳。</li>
                      <li>最后看异常处理：长度异常应直接失败，不应混入连接错误重试。</li>
                    </ol>
                  </div>
                ),
              },
            ]}
          />
        </div>
      </Card>

      {/* 两种后果 */}
      <Card title="后果：两种可能">
        <Row gutter={[16, 16]}>
          <Col xs={24} lg={12}>
            <div className="consequence">
              <Text strong>A · 重试放大压力</Text>
              <p>
                调用方把 ConnectionLoss 当作瞬时抖动，缺少退避或次数上限，
                重复请求会持续抬高服务端负载。是否进一步触发高 GC 或 OOM，
                取决于资源与实现，不是必然结果。
              </p>
            </div>
          </Col>
          <Col xs={24} lg={12}>
            <div className="consequence">
              <Text strong>B · 重启恢复失败</Text>
              <p>
                在特定条件下，大型记录已经写入持久化日志或快照，而当前恢复配置无法读取它，
                重启恢复可能失败。一次 <span className="mono">getChildren()</span> 超限本身
                不代表数据已损坏，需结合启动日志确认。
              </p>
            </div>
          </Col>
        </Row>

        <hr className="subtle-divider" />
        <div className="panel-label">逐步演示 · 两条路径</div>
        <CascadeFailureStoryboard />
      </Card>

      {/* 为什么经典 */}
      <Card title="为什么这个坑反复出现">
        <ol className="chain">
          <li>
            <Text strong>隐蔽</Text>
            <p>平时子节点少时完全正常，增长到阈值才突然触发，监控上很难提前预警。</p>
          </li>
          <li>
            <Text strong>级联</Text>
            <p>缺少退避的客户端重试会把局部读取错误放大成更广的可用性问题。</p>
          </li>
          <li>
            <Text strong>难恢复</Text>
            <p>若持久化记录在当前配置下不可读，重启可能无法完成恢复，需要结合日志与数据状态排查。</p>
          </li>
        </ol>
      </Card>

      <PageQuiz
        title="原理 · 因果链"
        items={[
          {
            question: '包长是在哪一步、被哪个值判定超限的？',
            answer: <p>在「比较」帧：单包 2.40 MB 与上限 1.00 MB 比较，2.40 MB &gt; 1.00 MB 即判定超限；比较发生在发出响应之前。</p>,
          },
          {
            question: '客户端为什么看到的是 ConnectionLoss？',
            answer: <p>服务端拒绝后响应根本没发出，连接中断，客户端只能收到笼统的连接类错误，真实原因在服务端日志里。</p>,
          },
          {
            question: '一次 getChildren 超限，会让重启也失败吗？',
            answer: <p>不会直接导致。重启失败要求持久化日志或快照里的记录在恢复配置下无法反序列化，这是两件事。</p>,
          },
        ]}
      />

      {/* 下一步 */}
      <section className="next-links">
        <Link to="/console">
          去控制台亲手复现 <ArrowRightOutlined />
        </Link>
        <Link to="/answer">
          看修复方案 <ArrowRightOutlined />
        </Link>
      </section>
    </div>
  )
}
