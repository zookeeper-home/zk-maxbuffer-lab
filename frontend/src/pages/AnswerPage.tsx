import { Card, Typography, Collapse, Alert, Tag, Divider } from 'antd'

const { Title, Paragraph, Text } = Typography

export default function AnswerPage() {
  return (
    <Card>
      <Title level={3}>💡 答案与修复方案</Title>
      <Alert
        type="error"
        showIcon
        message="剧透警告"
        description="以下内容会直接给出根因与修复。请先尝试独立排查，实在卡住再看。"
        style={{ marginBottom: 24 }}
      />

      <Collapse
        accordion
        items={[
          {
            key: '1',
            label: <Text strong>根因一：所有设备临时节点挂在单一父节点 /iot/devices 下，无分片</Text>,
            children: (
              <>
                <Paragraph>
                  在 <Text code>AbstractRegistry.registerAll</Text> 里，所有设备的临时节点都被拼成
                  <Text code> rootPath + "/" + nodeName </Text>，而 <Text code>rootPath</Text> 固定为{' '}
                  <Text code>/iot/devices</Text>（见 <Text code>application.properties</Text> 的{' '}
                  <Text code>lab.registry.rootPath</Text>）。
                </Paragraph>
                <Paragraph>
                  节点名还很长：<Text code>tenantHash-grayGroup-deviceId-uuid-ts</Text>。设备量一大，
                  单个父节点下子节点数极多，<Text code>getChildren</Text> 响应包迅速突破 1MB。
                </Paragraph>
                <Tag color="red">修复：分片/分层</Tag>
                <Paragraph style={{ marginTop: 8 }}>
                  按 hash 把设备分散到多级父节点，如 <Text code>/iot/devices/{`{shard0-31}`}</Text>，
                  单个父节点子节点数被控制在安全范围。
                </Paragraph>
              </>
            ),
          },
          {
            key: '2',
            label: <Text strong>根因二：getChildren 全量拉取，无分页无限制</Text>,
            children: (
              <>
                <Paragraph>
                  <Text code>ZkRegistryTemplate.listAllChildren → CuratorOperationExecutor.fetchChildren</Text>{' '}
                  一次性 <Text code>client.getChildren().forPath(rootPath)</Text>，没有分页、没有数量限制。
                  响应包超过 jute.maxbuffer（~1MB）即抛 <Text code>Unreasonable length</Text> /{' '}
                  <Text code>Packet len is out of range</Text>。
                </Paragraph>
                <Tag color="orange">修复：限制读取</Tag>
                <Paragraph style={{ marginTop: 8 }}>
                  对子节点做分页或限制单次拉取数量；或改用带分页的 API（社区有 patch）。
                  根本上还是靠根因一的分片，让单个父节点就不会太大。
                </Paragraph>
              </>
            ),
          },
          {
            key: '3',
            label: <Text strong>根因三：异常被吞 + 无退避无限重试，级联压垮 Server</Text>,
            children: (
              <>
                <Paragraph>
                  <Text code>AbstractRegistry.listAll</Text> catch 住异常后，<Text strong>只打 debug 日志</Text>、
                  <Text strong> 不退避、不设合理上限</Text>地疯狂重试。客户端拿到笼统的{' '}
                  <Text code>ConnectionLossException</Text> 误以为是网络抖动，持续打爆 ZK Server，
                  引发重度 GC 直至崩溃。更糟的是超大节点落快照后，Server 重启加载直接失败、起不来。
                </Paragraph>
                <Tag color="purple">修复：异常退避 + 重试上限</Tag>
                <Paragraph style={{ marginTop: 8 }}>
                  对 <Text code>Unreasonable length</Text> 这类异常不应重试（重试只会更糟）；
                  对 <Text code>ConnectionLoss</Text> 要指数退避 + 重试上限 + 熔断；并区分异常类型分别处理。
                </Paragraph>
              </>
            ),
          },
        ]}
      />

      <Divider />

      <Title level={4}>三层修复总结</Title>
      <Paragraph>
        <ol>
          <li>
            <Text strong>数据组织层</Text>：分片/分层，避免单父节点子节点过多（治本）。
          </li>
          <li>
            <Text strong>读取层</Text>：getChildren 限流/分页，不全量拉（防御）。
          </li>
          <li>
            <Text strong>异常处理层</Text>：退避 + 重试上限 + 区分异常类型，绝不让无限重试放大故障（止损）。
          </li>
        </ol>
      </Paragraph>

      <Alert
        type="info"
        showIcon
        message="额外知识点"
        description={
          <div>
            若试图把 jute.maxbuffer 调到 1GB+ 绕过，会触发 <Text strong>ZOOKEEPER-4843</Text> 整型溢出，
            反而恒报 Unreasonable Length（3.9.3 / 3.10.0 修复）。调大 buffer 不是长久方案，
            会让 leader/follower 同步时间不可预测、quorum 不稳定。
          </div>
        }
      />
    </Card>
  )
}
