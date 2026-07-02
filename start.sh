#!/usr/bin/env bash
# 一键启动靶场环境（兼容 docker compose v2 与 docker-compose v1）
set -e

cd "$(dirname "$0")"

# 探测 compose 命令
if docker compose version >/dev/null 2>&1; then
  COMPOSE="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then
  COMPOSE="docker-compose"
else
  echo "❌ 未找到 docker compose / docker-compose，请先安装"
  exit 1
fi

# 读取 .env 中的端口（带默认值）
load_env() {
  local key="$1" default="$2"
  local val
  val=$(grep -E "^${key}=" .env 2>/dev/null | tail -1 | cut -d= -f2-)
  echo "${val:-$default}"
}
ZK_PORT=$(load_env ZK_PORT 2181)
ZK_ADMIN_PORT=$(load_env ZK_ADMIN_PORT 8082)
SERVICE_PORT=$(load_env SERVICE_PORT 8090)
FRONTEND_PORT=$(load_env FRONTEND_PORT 3000)

echo "🚀 使用 [$COMPOSE] 启动靶场..."
$COMPOSE up -d --build

echo ""
echo "⏳ 等待服务健康..."
# 等 zk
for i in $(seq 1 30); do
  if echo srvr | nc localhost "$ZK_PORT" 2>/dev/null | grep -q Zookeeper; then
    echo "✅ ZK Server 已就绪 ($ZK_PORT)"
    break
  fi
  sleep 2
done

# 等 service
for i in $(seq 1 40); do
  if curl -sf "http://localhost:${SERVICE_PORT}/api/health" >/dev/null 2>&1; then
    echo "✅ 屎山服务已就绪 ($SERVICE_PORT)"
    break
  fi
  sleep 2
done

echo ""
echo "🎯 靶场已启动！"
echo "   前端控制台:  http://localhost:${FRONTEND_PORT}"
echo "   屎山服务API: http://localhost:${SERVICE_PORT}"
echo "   ZK Server:   localhost:${ZK_PORT}  (admin: http://localhost:${ZK_ADMIN_PORT})"
echo ""
echo "   查看日志: $COMPOSE logs -f"
echo "   停止靶场: ./stop.sh"
