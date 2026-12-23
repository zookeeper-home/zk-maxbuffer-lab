import { Link } from 'react-router-dom'
import { Typography, Card, Collapse, Alert, Tag, Row, Col, Steps, Divider } from 'antd'
import CascadeFailureStoryboard from '../components/CascadeFailureStoryboard'

const { Title, Paragraph, Text } = Typography

export default function KnowledgePage() {
  return (
    <div className="card-stack">
      <div className="page-header">
        <Title level={2}>📚 搞懂原理：读取为何会失败</Title>
        <p>用大白话讲清楚整个故障是怎么发生的</p>
      </div>

      {/* 一句话总结 */}
      <Card title="💡 一句话总结" className="highlight-card">
        <Alert
          showIcon
          type="warning"
          message="想象一个抽屉里塞了 10 万个文件。一次性列出所有文件名可能超过单次数据包上限，读取会失败；若调用方持续重试，服务压力还可能进一步上升。"
          style={{ border: 'none', background: '#FFFBEB' }}
        />
      </Card>

      {/* 三步理解 */}
      <Card title="🧠 三步理解这个故障">
        <Steps
          current={-1}
          status="process"
          size="small"
          items={[
            { title: '文件太多', description: '所有文件塞在同一个文件夹' },
            { title: '一次查完', description: '有人要查看文件夹里有什么' },
            { title: '读取失败', description: '响应包超过长度上限' },
          ]}
          style={{ marginBottom: 20 }}
        />
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={8}>
            <Card type="inner" title="📁 文件太多" size="small">
              <Paragraph style={{ fontSize: 13 }}>
                想象你把 <Text strong>10 万个客户资料</Text> 都放在同一个 Excel 文件里。
                平时可能没问题，但一次性列出所有名称会产生很大的响应数据。
              </Paragraph>
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={8}>
            <Card type="inner" title="🔍 一次查完" size="small">
              <Paragraph style={{ fontSize: 13 }}>
                当系统需要知道“这个目录下有哪些服务”时，它会<Text strong>一次性把所有服务名都返回</Text>。
                如果有 10 万个服务，就要返回 10 万个名字。
              </Paragraph>
            </Card>
          </Col>
          <Col xs={24} sm={24} lg={8}>
            <Card type="inner" title="💥 超出上限" size="small">
              <Paragraph style={{ fontSize: 13 }}>
                服务器默认只接受 <Text strong>约 1MB</Text> 的数据包。
                超过这个大小时，数据包会被长度检查拒绝；是否进一步影响服务可用性取决于后续错误处理与负载。
              </Paragraph>
            </Card>
          </Col>
        </Row>
      </Card>

      {/* 触发场景 */}
      <Card title="🎯 什么时候会触发这个问题？">
        <Paragraph>
          最常见于 <Text strong>服务注册/发现</Text> 场景：
        </Paragraph>
        <Paragraph>
          成千上万个服务实例都往同一个目录下注册，就像一个大文件夹里塞满了小文件。
          当客户端（比如网关）要查看"这个目录下有哪些服务"时，
          服务端需要一次性返回所有子节点的名字。
        </Paragraph>
        <Alert
          showIcon
          type="info"
          message="注意"
          description="平时子节点少时可能正常；随着节点数量或名称长度增长，单次响应可能超过数据包上限，读取随之失败。重试和恢复后果取决于客户端策略与持久化状态。"
          style={{ marginTop: 16 }}
        />
      </Card>

      {/* 报错表现 */}
      <Card title="🚨 报错是什么样的？">
        <Paragraph>
          你看到的报错可能并不直接指向真正的问题：
        </Paragraph>
        <Paragraph>
          <ul style={{ paddingLeft: 20, lineHeight: 2 }}>
            <li><Text code>java.io.IOException: Unreasonable length</Text> — 数据包长度检查失败</li>
            <li><Text code>Packet len is out of range!</Text> — 包太大了</li>
            <li><Text code>ConnectionLossException</Text> — 客户端只看到这个（最坑）</li>
          </ul>
        </Paragraph>
        <Alert
          showIcon
          type="warning"
          message="最坑的地方"
          description="部分调用场景中客户端只观察到笼统的 ConnectionLossException，表面像网络问题；排查时还需结合服务端日志与包长度限制判断。"
          style={{ marginTop: 16 }}
        />
      </Card>

      {/* 为什么会崩 */}
      <Card title={'💥 为什么会"直接 crash"？'}>
        <Paragraph>
          不是简单的"报个错"，而是会引发连锁反应，甚至导致服务完全不可用。
        </Paragraph>
        <Paragraph>
          <Text strong>场景 A：客户端疯狂重试拖垮服务端</Text>
          <br />
          客户端可能只拿到笼统的 ConnectionLossException。若调用方把它当作瞬时网络抖动，且缺少退避或次数上限，重复请求会增加服务端压力；是否进一步触发高 GC 或 OOM，取决于负载、资源和实现。
        </Paragraph>
        <Paragraph>
          <Text strong>场景 B：重启后加载失败，陷入死循环</Text>
          <br />
          在特定场景中，大型记录已经写入持久化日志或快照，而当前恢复配置无法读取它；此时重启恢复可能失败。一次 getChildren() 响应超限本身不代表数据已持久化或快照损坏，需结合启动日志确认。
        </Paragraph>

        <Divider orientation="left" style={{ margin: '16px 0 12px' }}>
          <Tag color="red">交互式动画演示</Tag>
        </Divider>
        <CascadeFailureStoryboard />
      </Card>

      {/* 为什么这个坑这么经典 */}
      <Card title="⭐ 为什么这个坑这么经典？">
        <Paragraph>
          这个问题是 <Text strong>ZooKeeper 最经典的运维坑之一</Text>，原因有三：
        </Paragraph>
        <Paragraph>
          <Text strong>1. 隐蔽性强</Text> — 平时子节点少时完全正常，一旦增长到某个阈值突然触发，很难提前发现。
        </Paragraph>
        <Paragraph>
          <Text strong>2. 级联效应</Text> — 缺少退避的客户端重试可能增加服务压力，把局部读取错误放大成更广泛的可用性问题。
        </Paragraph>
        <Paragraph>
          <Text strong>3. 恢复困难</Text> — 若持久化记录在当前恢复配置下无法读取，服务端重启可能无法完成恢复，需要结合日志和数据状态排查。
        </Paragraph>
      </Card>

      {/* 快速导航 */}
      <Card title="📖 继续学习">
        <Row gutter={16}>
          <Col span={12}>
            <Link to="/console">
              <Card
                hoverable
                style={{ cursor: 'pointer' }}
                styles={{ body: { padding: 20 } }}
              >
                <Text strong style={{ fontSize: 16 }}>🎮 去控制台实验</Text>
                <br />
                <Text type="secondary">亲手触发故障，观察现象</Text>
              </Card>
            </Link>
          </Col>
          <Col span={12}>
            <Link to="/answer">
              <Card
                hoverable
                style={{ cursor: 'pointer' }}
                styles={{ body: { padding: 20 } }}
              >
                <Text strong style={{ fontSize: 16 }}>💡 查看答案</Text>
                <br />
                <Text type="secondary">了解修复方案和最佳实践</Text>
              </Card>
            </Link>
          </Col>
        </Row>
      </Card>
    </div>
  )
}
