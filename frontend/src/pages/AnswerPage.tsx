import { Card, Typography, Collapse, Alert, Tag, Row, Col, Button } from 'antd'
import { FixComparison } from '../components/D3Charts'
import { Link } from 'react-router-dom'

const { Title, Paragraph, Text } = Typography

export default function AnswerPage() {
  return (
    <div className="card-stack">
      <div className="page-header">
        <Title level={2}>💡 答案与修复方案</Title>
        <p>先自己想，想不通再看答案。对照你的排查过程，看看是否一致。</p>
      </div>

      <Alert
        showIcon
        type="warning"
        message="建议"
        description="请先尝试独立排查，实在卡住再看答案。自己找到的答案印象更深刻。"
        style={{ marginBottom: 24 }}
      />

      {/* 根因总结 - 用大白话 */}
      <Card title="🎯 根因总结" className="highlight-card">
        <Paragraph>
          这个故障不是单一原因造成的，而是三个问题叠加在一起：
        </Paragraph>

        <Row gutter={16}>
          <Col span={8}>
            <Card type="inner" title="根因 1：文件都塞在一个文件夹里" size="small">
              <Paragraph style={{ fontSize: 13 }}>
                所有设备都挂在同一个目录下，<Text strong>没有分片</Text>。
                <br />
                就像把所有文件塞进一个文件夹，文件多了自然顶不住。
              </Paragraph>
              <Tag color="red">修复：分散到多个文件夹</Tag>
            </Card>
          </Col>
          <Col span={8}>
            <Card type="inner" title="根因 2：一次性查完所有文件" size="small">
              <Paragraph style={{ fontSize: 13 }}>
                查询时<Text strong>一次性拉取所有子节点</Text>，不做分页、不做限制。
                <br />
                相当于执行 ls 时要返回 10 万个文件名。
              </Paragraph>
              <Tag color="orange">修复：分页/限制</Tag>
            </Card>
          </Col>
          <Col span={8}>
            <Card type="inner" title="根因 3：出错了就疯狂重试" size="small">
              <Paragraph style={{ fontSize: 13 }}>
                客户端<Text strong>没有退避重试机制</Text>，出错了就疯狂重试，反而把服务端打垮。
                <br />
                就像一个人打不通电话就一直重拨。
              </Paragraph>
              <Tag color="purple">修复：退避 + 熔断</Tag>
            </Card>
          </Col>
        </Row>
      </Card>

      {/* 详细解释 */}
      <Card title="📖 详细解释">
        <Collapse
          accordion
          items={[
            {
              key: '1',
              label: <Text strong>根因一：所有设备挂在同一个目录下</Text>,
              children: (
                <>
                  <Paragraph>
                    在代码里，所有设备的临时节点都被注册到同一个固定路径
                    <Text code>/iot/devices</Text> 下。
                    设备数量少的时候没问题，但一旦设备量增长到几千、几万，
                    这个目录下的子节点就太多了。
                  </Paragraph>
                  <Paragraph>
                    这就像你把所有客户信息都写在同一个 Excel 文件里，
                    文件越来越大，最后打不开了。
                  </Paragraph>
                  <Tag color="red">修复方向：分片/分层</Tag>
                  <Paragraph style={{ marginTop: 8 }}>
                    按设备 ID 的哈希值，把设备分散到多个子目录。
                    例如：<Text code>/iot/devices/shard-01</Text>、
                    <Text code>/iot/devices/shard-02</Text>...
                    这样单个目录下的子节点数就不会太多。
                  </Paragraph>
                </>
              ),
            },
            {
              key: '2',
              label: <Text strong>根因二：一次性拉取所有数据</Text>,
              children: (
                <>
                  <Paragraph>
                    当需要查询设备列表时，代码直接调用
                    <Text code>getChildren()</Text> 一次性获取目录下所有子节点。
                    如果有 10 万个设备，就要返回 10 万个节点名。
                  </Paragraph>
                  <Paragraph>
                    每个节点名都很长（包含租户 ID、设备 ID、UUID、时间戳等），
                    序列化后的数据包轻松超过 1MB，触发了 ZooKeeper 的限制。
                  </Paragraph>
                  <Tag color="orange">修复方向：分页/限制</Tag>
                  <Paragraph style={{ marginTop: 8 }}>
                    不要一次性拉取全部。分页查询，每次只拿一页。
                    或者只返回必要的字段，不要把所有信息都塞进节点名。
                  </Paragraph>
                </>
              ),
            },
            {
              key: '3',
              label: <Text strong>根因三：异常处理不当，重试变成攻击</Text>,
              children: (
                <>
                  <Paragraph>
                    当服务端因为包太大拒绝响应时，客户端收到的是笼统的
                    <Text code>ConnectionLossException</Text>。
                    代码里的异常处理逻辑把它当成了网络抖动，于是疯狂重试。
                  </Paragraph>
                  <Paragraph>
                    没有退避机制，没有重试次数限制，就像一个人打不通电话就一直重拨，
                    结果把对方电话线打爆了。
                  </Paragraph>
                  <Tag color="purple">修复方向：退避 + 熔断</Tag>
                  <Paragraph style={{ marginTop: 8 }}>
                    对不同类型的异常要区别对待：
                    <Text code>Unreasonable length</Text> 这种错误重试也没用，应该直接失败；
                    <Text code>ConnectionLoss</Text> 可以重试，但要指数退避，设上限。
                  </Paragraph>
                </>
              ),
            },
          ]}
        />
      </Card>

      {/* 三层修复对比 */}
      <Card title="📊 三层修复效果对比" size="small">
        <Paragraph type="secondary" style={{ marginBottom: 12 }}>
          从三个层面入手，效果叠加，形成完整防线。
        </Paragraph>
        <FixComparison />
      </Card>

      {/* 额外知识点 */}
      <Alert
        showIcon
        type="info"
        message="额外知识点"
        description={
          <div>
            有人可能会想："那我调大 jute.maxbuffer 不就好了？"
            <br />
            但调到 1GB 以上会触发一个整数溢出 bug（ZOOKEEPER-4843），
            导致判断逻辑永远失败，哪怕包很小也报错。
            <br />
            <Text strong>调大 buffer 只是临时方案，真正的问题是数据组织方式。</Text>
            <br />
            <Text strong>ZooKeeper 的设计初衷是存少量协调元数据，不是当数据库用。</Text>
          </div>
        }
      />

      {/* 继续实验 */}
      <Card title="🔄 还想再试一次？" style={{ marginTop: 16 }}>
        <Paragraph>
          实验环境可以随时重置，你可以反复尝试不同的数据量，观察故障触发时机。
        </Paragraph>
        <Link to="/console">
          <Button type="primary">回到控制台再试一次</Button>
        </Link>
      </Card>
    </div>
  )
}
