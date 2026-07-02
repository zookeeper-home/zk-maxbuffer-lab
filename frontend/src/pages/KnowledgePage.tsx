import { Card, Typography, Divider, Tag, Alert } from 'antd'

const { Title, Paragraph, Text } = Typography

export default function KnowledgePage() {
  return (
    <div>
      <Card>
        <Title level={3}>🧠 知识点：jute.maxbuffer 超限</Title>
        <Alert
          type="warning"
          showIcon
          message="一句话"
          description="ZooKeeper 用 jute.maxbuffer 限制单个请求/响应包的大小（默认约 1MB）。当某个父节点下子节点过多，getChildren 的响应包序列化后超过该上限，就会报错并可能级联压垮整个 ZK Server。"
          style={{ marginBottom: 24 }}
        />

        <Title level={4}>1. 什么是 jute.maxbuffer</Title>
        <Paragraph>
          jute 是 ZooKeeper 内部的序列化框架。<Text code>jute.maxbuffer</Text> 给{' '}
          <Text strong>单个网络包</Text>设了一个上限，限制的不是"单个 znode 的数据"，而是{' '}
          <Text strong>一整个请求或响应</Text>——包括 <Text code>getChildren()</Text>{' '}
          返回的那一长串子节点名字列表。
        </Paragraph>
        <Paragraph>
          <Tag color="orange">默认值约 1MB（0xfffff = 1048575 字节）</Tag>
          较新版本客户端默认已提升到 4MB。本靶场故意保留默认 ~1MB，制造练习环境。
        </Paragraph>

        <Divider />

        <Title level={4}>2. 触发场景</Title>
        <Paragraph>
          典型踩坑：<Text strong>服务注册/发现</Text>。成千上万个实例在{' '}
          <Text strong>同一个父节点</Text>下注册临时节点，节点名还很长（含
          租户ID、UUID、时间戳）。某次 <Text code>getChildren</Text>{' '}
          把全部子节点名序列化，响应包突破 1MB。
        </Paragraph>

        <Divider />

        <Title level={4}>3. 报错表现</Title>
        <Paragraph>
          <ul>
            <li>
              <Text code>java.io.IOException: Unreasonable length</Text>
            </li>
            <li>
              <Text code>Packet len is out of range!</Text>
            </li>
            <li>
              客户端往往只拿到笼统的 <Text code>ConnectionLossException</Text>（这是最坑的地方）
            </li>
          </ul>
        </Paragraph>

        <Divider />

        <Title level={4}>4. 为什么会"直接 crash"</Title>
        <Paragraph>
          有两条级联路径，后者才是真正的灾难：
        </Paragraph>
        <Paragraph>
          <Text strong>路径 A（客户端重试拖垮）：</Text>
          客户端拿到 <Text code>ConnectionLossException</Text> 后以为是网络抖动，{' '}
          <Text strong>无退避地无限重试</Text>，瞬间打爆 ZK Server，引发重度 GC 直至崩溃。
        </Paragraph>
        <Paragraph>
          <Text strong>路径 B（重启加载失败）：</Text>
          超大节点的数据已落进事务日志/快照，ZK Server{' '}
          <Text strong>重启加载快照时反序列化直接失败</Text>，陷入 crash 循环、起不来。
          此时普通手段删不掉，得专门把 jute.maxbuffer 调到超大值才能连上去清理。
        </Paragraph>

        <Divider />

        <Title level={4}>5. 连带坑：ZOOKEEPER-4843</Title>
        <Paragraph>
          想靠"调大 jute.maxbuffer"绕过时，若调到 <Text strong>1GB 及以上</Text>，{' '}
          <Text code>maxBufferSize + extraMaxBufferSize</Text> 会{' '}
          <Text strong>整型溢出成负数</Text>，导致 checkLength 判断永远失败，哪怕包很小也报
          Unreasonable Length。该 bug 在 3.9.3 / 3.10.0 才修复。
        </Paragraph>

        <Divider />

        <Title level={4}>6. 正确姿势</Title>
        <Paragraph>
          <ul>
            <li>不要设计"单父节点挂海量子节点"，应分片/分层（如 /iot/devices/{`{shard}`}）</li>
            <li>getChildren 做分页或限制，不要全量拉</li>
            <li>客户端与服务端 jute.maxbuffer 保持一致</li>
            <li>异常处理要退避 + 重试上限，绝不能无限重试</li>
            <li>不要靠无脑调大 buffer 当长久方案，会拖垮 leader/follower 同步</li>
          </ul>
        </Paragraph>
        <Alert
          type="info"
          showIcon
          message="ZooKeeper 的设计初衷是存 KB 级协调元数据，不是数据存储。"
        />
      </Card>
    </div>
  )
}
