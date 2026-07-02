#!/usr/bin/env bash
# 停止靶场环境
set -e
cd "$(dirname "$0")"

if docker compose version >/dev/null 2>&1; then
  COMPOSE="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then
  COMPOSE="docker-compose"
else
  echo "❌ 未找到 docker compose / docker-compose"; exit 1
fi

echo "🛑 停止靶场..."
$COMPOSE down

# 询问是否清理 ZK 数据卷（清理后无法复现"重启加载快照失败"场景）
if [ "$1" = "--purge" ]; then
  echo "🧹 清理 ZK 数据卷..."
  $COMPOSE down -v
  echo "✅ 已清理数据卷"
fi

echo "👋 已停止"
