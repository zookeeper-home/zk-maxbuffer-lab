# 🔓 答案与排查思路（剧透）

> 先看前端「🔍 排查引导」自行尝试，卡住再回来对照。

## 现象

- 注册阶段不报错，**查询设备列表时**才报错。
- 日志里出现 `Unreasonable length` / `Packet len is out of range` / `ConnectionLoss`。
- 一次查询后 ZK Server 可能进入重度 GC 甚至崩溃。

## 三个根因

### 根因一：所有设备临时节点挂在单一父节点 `/iot/devices`，无分片

- 位置：`AbstractRegistry.registerAll` + `application.properties` 的 `lab.registry.rootPath=/iot/devices`。
- 所有节点路径 = `rootPath + "/" + nodeName`，`nodeName` = `tenantHash-grayGroup-deviceId-uuid-ts`（很长）。
- 设备量一大，单父节点子节点数极多，`getChildren` 响应包迅速突破 1MB。
- **修复**：按 hash 分片到多级父节点，如 `/iot/devices/{shard0-31}`，单父节点子节点数受控。

### 根因二：getChildren 全量拉取，无分页无限制

- 位置：`ZkRegistryTemplate.listAllChildren` → `CuratorOperationExecutor.fetchChildren` → `client.getChildren().forPath(rootPath)`。
- 响应包超 `jute.maxbuffer`（~1MB）即抛 `Unreasonable length`。
- **修复**：分页/限流读取；根本上靠根因一让单父节点不会太大。

### 根因三：异常被吞 + 无退避无限重试，级联压垮 Server

- 位置：`AbstractRegistry.listAll`。
- catch 异常后只打 debug 日志、不退避、重试到 200 次上限（真实坑里常常是无限重试）。客户端把 `ConnectionLossException` 当网络抖动疯狂重连，打爆 Server 引发 GC 直至崩溃。
- 更糟：超大节点落快照后，Server 重启加载快照直接失败、起不来（crash 循环）。
- **修复**：`Unreasonable length` 这类异常**不重试**（重试更糟）；`ConnectionLoss` 指数退避 + 重试上限 + 熔断；区分异常类型分别处理。

## 三层修复总结

| 层 | 措施 | 作用 |
| --- | --- | --- |
| 数据组织 | 分片/分层 | 治本 |
| 读取 | getChildren 限流/分页 | 防御 |
| 异常处理 | 退避 + 重试上限 + 区分类型 | 止损 |

## 干扰项（排查时容易误判）

- `ConfigHotReloadService.maxBufferConfig`：名字像和 jute.maxbuffer 有关，实际永远 null，是死胡同。
- `MetricsReporter`：偶尔打印 `connectionLoss 计数`，是上报模块自身统计，不是根因。
- `TenantIsolationService` / `GrayRouteService`：到处被调用，看起来重要，实则只拼字符串，与故障无关。
- 代码里有 `// TODO: 后续考虑分片` 注释但没做——这是线索不是答案。

## 额外知识点

试图把 `jute.maxbuffer` 调到 1GB+ 绕过 → 触发 `ZOOKEEPER-4843` 整型溢出（`maxBufferSize + extraMaxBufferSize` 溢出成负数），反而恒报 Unreasonable Length。3.9.3 / 3.10.0 修复。调大 buffer 不是长久方案，会让 leader/follower 同步时间不可预测、quorum 不稳定。

ZooKeeper 的设计初衷是存 KB 级协调元数据，不是数据存储。
