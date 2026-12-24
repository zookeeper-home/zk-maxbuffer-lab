# zk-maxbuffer-lab 项目约定

ZooKeeper `jute.maxbuffer` 踩坑靶场：`frontend/`（React 18 + TS + Ant Design 5 + Vite 5），
`service/`（Spring Boot + Curator），`docker-compose.yml` 编排 ZK 7.4.0 与服务。

- 前端构建/校验：`npm --prefix frontend run build`（仓库根没有 package.json）。
- 预览只绑 `127.0.0.1`；不允许页面引用外部 CDN 或字体。
- 提交一律走 `main`，按具体路径 `git add`，禁止 `git add -A`。

## UI/UX skills

视觉基线与文案口吻在 `.ux-profile.md`（Linear 型、AA 无障碍、克制技术文案、`@ant-design/icons`）。
设计规则的可执行版本在 `DESIGN.md`。

- 改任何 UI 或文案前，先读 `.ux-profile.md` 与 `DESIGN.md`。
- 新建页面先读 `page-patterns` 并命名版式类型；布局必须在 375px 与 1280px 都通过 `viewports` 检查。
- UI 收尾前跑 `ux-audit`；拒绝装饰性渐变、玻璃拟态、emoji 图标、卡片套卡片（见 `anti-slop`）。
