# 常见问题与排错

## 启动相关

### `docker compose` 命令不存在

本机用的是 `docker-compose` v1（1.29.2）。`start.sh` 会自动探测并降级。若两者都没有：

```bash
sudo apt install docker-compose      # v1
# 或安装 docker compose plugin (v2)
```

### ZK 健康检查一直不通过

`cp-zookeeper` 首次启动需要初始化。若 30 秒内没起来：

```bash
docker-compose logs zk
```

常见原因：端口 2181/18181 被占用，改 `.env` 里 `ZK_PORT` / `ZK_ADMIN_PORT`。

### 屎山服务构建慢

首次构建要拉 Maven 依赖。后续构建有缓存会快很多。若网络拉依赖失败，可配 Maven 镜像源。

## 运行相关

### 注册设备后查询不报错

需要注册足够多的设备让响应包突破 1MB。默认 5000 个、节点名很长，通常足够。若不够，调大数量（前端控制台可设到 50000）。

### 查询后 ZK Server 真的崩了怎么办

这正是靶场要演示的。重启即可：

```bash
./stop.sh && ./start.sh
```

若数据卷里已落下超大节点快照，重启可能复现"加载失败"。用 `./stop.sh --purge` 清理数据卷后重启。

### 前端日志流不刷新

确保 service 已健康（`curl http://localhost:8080/api/health`）。日志每 1.5s 轮询一次，有延迟属正常。

## 端口冲突

| 服务 | 默认端口 | 环境变量 |
| --- | --- | --- |
| ZK | 2181 / 18181 | `ZK_PORT` / `ZK_ADMIN_PORT` |
| 屎山服务 | 18080 | `SERVICE_PORT` |
| 前端 | 3000 | `FRONTEND_PORT` |

改 `.env` 后重新 `./start.sh`。
