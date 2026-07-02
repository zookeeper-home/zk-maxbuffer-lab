# 🐘 ZooKeeper jute.maxbuffer 踩坑靶场

> 把 ZooKeeper 最经典的运维坑——**单个父节点下子节点堆积，`getChildren` 响应包超过 1MB 导致 ZK Server 崩溃**——变成一个可一键启动、可实操排查的靶场。

本靶场故意把 BUG 藏在一个"屎山"业务服务里（多层封装 + 大量无关业务噪音），练习者需要在繁杂代码中定位根因并给出修复方案。

---

## 🎯 这个坑是什么

ZooKeeper 用 `jute.maxbuffer`（默认约 1MB / `0xfffff`）限制单个网络包大小。当某个父节点下子节点过多，`getChildren()` 的响应包序列化后超过该上限，就会抛 `Unreasonable length` / `Packet len is out of range`。客户端往往只拿到笼统的 `ConnectionLossException`，于是无限重试，把 ZK Server 拖进重度 GC 直至崩溃；超大节点落快照后，Server 重启加载直接失败、起不来。

详细原理见前端「📚 知识点讲解」页。

---

## 🚀 一键启动

要求：已安装 Docker 与 docker compose（v2）或 docker-compose（v1）。

```bash
./start.sh
```

启动后访问：

| 服务 | 地址 |
| --- | --- |
| 前端控制台（主入口） | http://localhost:3000 |
| 屎山服务 API | http://localhost:18080 |
| ZK Server | localhost:2181 |
| ZK admin | http://localhost:18181 |

停止：

```bash
./stop.sh             # 保留数据卷
./stop.sh --purge     # 连同 ZK 数据卷一起清理
```

---

## 🧪 练习流程

1. 打开 http://localhost:3000 ，先看「📚 知识点讲解」了解原理。
2. 进入「🎮 实操控制台」：
   - 设定数量（默认 5000），点 **批量注册设备**，观察仪表盘上"估算响应包大小"逐渐逼近 1MB 红线。
   - 当仪表盘显示**已超限**后，点 **查询设备列表（触发 getChildren）**，复现报错与级联重试。
   - 实时日志流会展示 `Unreasonable length` / `ConnectionLoss` / 无退避重试等关键信号。
3. 进入「🔍 排查引导」，按 Checklist 在屎山代码里定位根因。
4. 想清楚后，对照「💡 答案」页验证。

### 复现"重启加载失败"（进阶）

不清空数据卷的情况下，让超大节点落进快照后重启 ZK：

```bash
./stop.sh
./start.sh   # 可能复现 ZK 重启加载快照失败
```

---

## 🏗️ 架构

```
┌─────────────┐   /api    ┌──────────────────┐   Curator    ┌─────────────┐
│  frontend   │ ────────► │  service (屎山)  │ ───────────► │  zk server  │
│ React+AntD  │           │  Java+Spring Boot│               │ jute.maxbuf │
│ nginx:3000  │ ◄──────── │  :8080           │ ◄──────────  │  ~1MB(默认) │
└─────────────┘           └──────────────────┘               └─────────────┘
```

- **zk**：`confluentinc/cp-zookeeper:7.4.0`，故意保留 `jute.maxbuffer` 默认值。
- **service**：IoT 设备注册中心屎山。调用链 `LabController → DeviceManager → DeviceRegistry → AbstractRegistry → ZkRegistryTemplate → CuratorOperationExecutor`，中间掺入 `TenantIsolationService`、`GrayRouteService`、`ConfigHotReloadService`、`MetricsReporter` 等干扰项。
- **frontend**：React 19 + AntDesign 5，四个 Tab：知识点 / 实操控制台 / 排查引导 / 答案。

### 屎山里的"坑"藏在哪里

| 根因 | 位置 | 说明 |
| --- | --- | --- |
| 全量挂单父节点、无分片 | `AbstractRegistry.registerAll` + `application.properties` 的 `lab.registry.rootPath` | 所有设备临时节点挂在 `/iot/devices`，节点名还很长 |
| getChildren 全量拉取 | `ZkRegistryTemplate.listAllChildren` / `CuratorOperationExecutor.fetchChildren` | 无分页无限制，响应包超 1MB |
| 异常吞掉 + 无退避重试 | `AbstractRegistry.listAll` | 把 Server 拖垮的级联放大器 |
| 干扰项 | `ConfigHotReloadService.maxBufferConfig` | 名字误导，永远为 null 的死胡同 |

完整答案见 [`docs/SOLUTION.md`](docs/SOLUTION.md) 与前端「💡 答案」页。

---

## ⚠️ 声明

本靶场是**故意制造的脆弱环境**，仅用于学习故障排查。代码里的反模式都是有意为之，请勿在生产中模仿。
