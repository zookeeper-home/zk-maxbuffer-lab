# 多阶段：Node 构建 + nginx 托管
FROM node:20-alpine AS builder
WORKDIR /build
COPY package.json ./
RUN npm install
COPY tsconfig.json vite.config.ts index.html ./
COPY src ./src
COPY public ./public
RUN npm run build

FROM nginx:alpine
COPY --from=builder /build/dist /usr/share/nginx/html
# nginx 配置：SPA 路由 + /api 反代到 service
RUN cat > /etc/nginx/conf.d/default.conf <<'EOF'
server {
    listen 80;
    server_name _;
    root /usr/share/nginx/html;
    index index.html;

    location /api/ {
        proxy_pass http://service:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 120s;
    }

    # base 前缀 /zk-maxbuffer-lab/ 剥离后映射到 root（本地 Docker 部署）
    location /zk-maxbuffer-lab/ {
        alias /usr/share/nginx/html/;
        try_files $uri $uri/ /zk-maxbuffer-lab/index.html;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
EOF
EXPOSE 80
