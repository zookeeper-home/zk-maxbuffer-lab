import { Link } from 'react-router-dom'
import { Typography, Card, Row, Col } from 'antd'
import { ArrowRightOutlined } from '@ant-design/icons'
import CascadeFailureStoryboard from '../components/CascadeFailureStoryboard'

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
