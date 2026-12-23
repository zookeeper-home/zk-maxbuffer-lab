import { Link } from 'react-router-dom'
import { Typography, Card, Row, Col, Tag, Space, Alert, Steps } from 'antd'
import { ExperimentOutlined } from '@ant-design/icons'
import ArchitectureDiagram from '../components/ArchitectureDiagram'

const { Title, Paragraph, Text } = Typography

export default function HomePage() {
  const host = window.location.hostname
  // 只有局域网/本机靶场才展示可访问地址；Pages 是纯静态展示，没有实验后端
  const isPages = host === 'zookeeper-home.github.io'
  const isLanPreview = !isPages && host !== 'localhost' && host !== '127.0.0.1'

  return (
    <div className="card-stack">
      {/* Hero */}
      <Card className="hero-card" bordered={false}>
        <Row align="middle">
          <Col xs={24} lg={14}>
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
              <div>
                <Tag color="red" style={{ marginBottom: 8 }}>在线实验</Tag>
                <Title level={2} style={{ margin: 0 }}>
                  文件夹里文件太多，服务崩了
                </Title>
                <Paragraph type="secondary" style={{ fontSize: 16, marginTop: 8 }}>
                  一个真实的生产故障，你现在就能亲手复现。
                </Paragraph>
              </div>

              <Link to="/console">
                <Card
                  size="small"
                  style={{
                    minWidth: 200,
                    cursor: 'pointer',
                    borderColor: '#0D9488',
                    boxShadow: '0 2px 8px rgba(13,148,136,0.15)',
                  }}
                >
                  <Space>
                    <ExperimentOutlined style={{ color: '#0D9488', fontSize: 22 }} />
                    <Text strong style={{ fontSize: 16 }}>开始实验</Text>
                  </Space>
                </Card>
              </Link>

              {isLanPreview && (
                <Alert
                  showIcon
                  type="info"
                  message={`打开浏览器访问：${window.location.origin}`}
                  description={
                    <div>
                      <Text>局域网其他设备也可直接访问。</Text>
                    </div>
                  }
                />
              )}
              {!isLanPreview && (
                <Alert
                  showIcon
                  type="info"
                  message={isPages ? '当前是 GitHub Pages 静态演示' : `本机预览：${window.location.origin}`}
                  description={isPages
                    ? '在线版本只展示界面与讲解；动手实验请在本机启动靶场后访问控制台。'
                    : '在局域网其他设备上可用 http://<本机IP>:端口 访问。'}
                />
              )}
            </Space>
          </Col>
          <Col xs={24} lg={10} style={{ marginTop: 16 }}>
            <Card size="small" title="🏗️ 系统架构" style={{ background: '#F8FAFC' }}>
              <ArchitectureDiagram />
            </Card>
          </Col>
        </Row>
      </Card>

      {/* 一句话讲清问题 */}
      <Card title="💡 这个问题到底是什么？">
        <Alert
          showIcon
          type="warning"
          message="一句话总结"
          description="某个文件夹里文件太多，一次性把所有文件名返回时，超过了服务器的单次响应上限，导致服务崩溃。"
          style={{ marginBottom: 16 }}
        />
        <Paragraph>
          就像你有一个文件柜，别人问你某个抽屉里有哪些文件。
          如果抽屉里有 <Text strong>10 万个文件</Text>，你一次性把所有文件名都写在一张纸上交给对方，
          这张纸会非常大，大到对方无法处理。
        </Paragraph>
        <Paragraph>
          在真实的服务系统中，这个问题经常发生在<Text strong>服务注册/发现</Text>场景：
          成千上万个服务实例都往同一个目录下注册，目录越来越大，最终查询时一次性返回的数据超过了限制。
        </Paragraph>
      </Card>

      {/* 三步理解 */}
      <Card title="🧠 三步理解这个故障">
        <Steps
          current={-1}
          status="process"
          size="small"
          items={[
            {
              title: '第一步：文件太多',
              description: '所有文件都塞在同一个文件夹里',
            },
            {
              title: '第二步：一次查完',
              description: '有人要查看文件夹里有什么',
            },
            {
              title: '第三步：超出上限',
              description: '返回结果太大，服务崩溃',
            },
          ]}
          style={{ marginBottom: 20 }}
        />
                <Row gutter={[16, 16]} wrap>
                  <Col xs={24} sm={12} md={8}>
                    <Card type="inner" title="📁 文件太多" size="small">
                      <Paragraph style={{ fontSize: 13 }}>
                        想象你把 <Text strong>10 万个客户资料</Text> 都放在同一个 Excel 文件里。
                        平时没问题，但一旦有人要打开这个文件查看，电脑就会卡死。
                      </Paragraph>
                    </Card>
                  </Col>
                  <Col xs={24} sm={12} md={8}>
                    <Card type="inner" title="🔍 一次查完" size="small">
                      <Paragraph style={{ fontSize: 13 }}>
                        当系统需要知道“这个目录下有哪些服务”时，它会<Text strong>一次性把所有服务名都返回</Text>。
                        如果有 10 万个服务，就要返回 10 万个名字。
                      </Paragraph>
                    </Card>
                  </Col>
                  <Col xs={24} sm={24} md={8}>
                    <Card type="inner" title="💥 超出上限" size="small">
                      <Paragraph style={{ fontSize: 13 }}>
                        服务器默认只接受 <Text strong>约 1MB</Text> 的数据包。
                        超过这个大小，服务器就会直接拒绝，甚至因为处理不过来而崩溃。
                      </Paragraph>
                    </Card>
                  </Col>
                </Row>
      </Card>

      {/* 实验流程 */}
      <Card title="🎯 实验流程">
        <Paragraph type="secondary" style={{ marginBottom: 16 }}>
          不用装环境，不用拉代码。按下面顺序来，5 分钟就能完成：
        </Paragraph>
        <Steps
          current={-1}
          status="process"
          size="small"
          items={[
            { title: '生成数据', description: '往文件夹里塞大量文件' },
            { title: '触发故障', description: '一次性查看所有文件' },
            { title: '看日志', description: '观察系统日志，找到报错信息' },
            { title: '学原理', description: '去知识点页搞懂为什么会崩' },
            { title: '看答案', description: '查看修复方案，对照自己的排查过程' },
          ]}
          style={{ marginBottom: 20 }}
        />
        <Alert
          showIcon
          type="info"
          message="提示"
          description={'实验过程中，控制台会实时显示“预估响应大小”和“系统日志”，帮助你理解故障是如何发生的。'}
          style={{ marginBottom: 12 }}
        />
        <div style={{ marginTop: 16 }}>
          <Link to="/console">
            <Text strong style={{ color: '#0D9488', fontSize: 16 }}>
              第一步：去控制台开始实验 →
            </Text>
          </Link>
        </div>
      </Card>

      {/* 实验说明 */}
      <Card title="⚠️ 实验说明" style={{ background: '#FFFBEB' }}>
        <Paragraph>
          <Text strong>这是一个可反复炸毁的实验环境。</Text>
          你可以放心大胆地去触发故障，观察现象，然后学会怎么修复。
          整个靶场运行在 Docker 里，随时可以重置。
        </Paragraph>
        <Alert
          showIcon
          type="info"
          message="预期现象"
          description={
            <div>
              <Text>当你生成足够多的数据后，查询操作会失败，日志中会出现 "Unreasonable length" 或 "ConnectionLoss" 等错误信息。</Text>
              <br />
              <Text type="secondary">这是正常的——故障已经触发，接下来去日志里找线索吧！</Text>
            </div>
          }
          style={{ marginTop: 12 }}
        />
      </Card>
    </div>
  )
}
