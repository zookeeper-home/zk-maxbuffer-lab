import { Card, Typography, Steps, Alert, Tag } from 'antd'

const { Title, Paragraph, Text } = Typography

export default function GuidePage() {
  return (
    <Card>
      <Title level={3}>🔍 排查引导（只引导，不剧透答案）</Title>
      <Alert
        type="info"
        showIcon
        message="练习目标"
        description="在屎山代码里找出导致 ZK Server 报错/崩溃的根因，并说出修复方向。先自己想，想不通再看「答案」页。"
        style={{ marginBottom: 24 }}
      />

      <Title level={4}>排查 Checklist</Title>
      <Steps
        direction="vertical"
        current={-1}
        items={[
          {
            title: '观察现象',
            description:
              '点「查询设备列表」后，看实时日志流里出现了什么异常？是 ConnectionLoss？还是 Unreasonable length？错误从哪个类抛出？',
          },
          {
            title: '定位调用链',
            description:
              '从日志里的类名，顺藤摸瓜：LabController → DeviceManager → DeviceRegistry → AbstractRegistry → ZkRegistryTemplate → CuratorOperationExecutor。哪一层在做实际操作？',
          },
          {
            title: '盯住两个动作',
            description:
              '重点看两段逻辑：「批量注册」时所有节点挂在哪个父节点下？「查询列表」时是怎么拉数据的、异常怎么处理的？',
          },
          {
            title: '识别干扰项',
            description:
              'TenantIsolationService、GrayRouteService、ConfigHotReloadService、MetricsReporter 看起来都"像有问题"——它们是真凶还是噪音？特别注意一个名叫 maxBufferConfig 的字段。',
          },
          {
            title: '验证猜想',
            description:
              '你的根因猜想能否解释：① 为什么注册阶段不报错、查询阶段才报错？② 为什么一次查询能把 Server 拖垮？',
          },
          {
            title: '给出修复',
            description:
              '至少从三个层面给修复方案：数据组织、读取方式、异常处理。想清楚再翻「答案」页对照。',
          },
        ]}
      />

      <Alert
        type="warning"
        showIcon
        style={{ marginTop: 24 }}
        message="提示"
        description={
          <div>
            仪表盘上的 <Text strong>「估算响应包大小」</Text> 是重要线索：观察它什么时候越过 1MB 红线。
            <br />
            <Tag color="red">Unreasonable length</Tag>
            <Tag color="orange">ConnectionLoss</Tag>
            <Tag color="purple">无退避重试</Tag>
            这几个关键词是解题的钥匙。
          </div>
        }
      />
    </Card>
  )
}
