# 级联故障逐帧故事板实施计划

> **执行方式：** 由主会话在当前工作区顺序实施；保留所有既存未提交改动，不提交、不发布。
> Steps use checkbox (`- [ ]`) syntax.

**Goal:** 把知识页中的级联故障动画改造成逐帧、可控、可读且准确表达因果边界的教学故事板。

**Architecture:** 路径步骤数据 → React 根据路径和帧索引推导完整 SVG 场景 → 控件更新索引/播放状态 → 同步更新帧说明与进度。一个可清理定时器管理播放；`matchMedia` 控制减少动态效果偏好。新组件取代知识页的既有动画组件，不触碰其他 D3 图表。

**Tech Stack:** React 18、TypeScript 5、Ant Design 5、原生 SVG/CSS；不增加依赖。

**Risks:**
- 仓库已有多处用户未提交前端改动 → 仅更改新组件和 KnowledgePage 中动画 import/使用，不覆盖其他页面或配置。
- 故障路径易把条件性后果说成必然 → 文案明确区分包超限、重试加压、持久化记录恢复失败。
- 自动播放定时器可能在切换/卸载后推进旧路径 → 单 effect 管理 timeout，依赖变化与 cleanup 时清理。
- 当前项目没有单测框架 → 用 build 类型检查、内置数据不变量校验和浏览器验收；不声称未运行的 E2E 通过。

---

### Task 1: 创建逐帧故障故事板

**Depends on:** None
**Files:**
- Create: `frontend/src/components/CascadeFailureStoryboard.tsx`

- [ ] **Step 1: 创建 CascadeFailureStoryboard — 用完整场景快照呈现两条条件化故障路径**

组件步骤数据包含固定 ID、操作徽标、标题、解说和每个参与者的状态；所有场景包括客户端、ZooKeeper 服务端和网络/持久化介质。示例因果顺序：路径 A 的请求→包超限→观察到连接错误→重试次数增加→服务压力风险；路径 B 的持久化大记录→启动恢复→恢复解析失败→服务未能恢复。每帧为完整快照，不依靠过渡动画保留信息；路径 B 的恢复箭头从持久化介质指向服务端。

- [ ] **Step 2: 添加播放和逐步控制 — 让图形与解说始终对齐**

提供上一步、下一步、播放/暂停、重置、切换路径。播放用单个 `window.setTimeout` effect 并在停播、切换路径、到末帧和卸载时清除；到末帧自动停止。尊重 `prefers-reduced-motion`：禁用自动播放，保留即时步进。按钮显示禁用边界和中文 aria-label，当前解说用 polite live region。

- [ ] **Step 3: 验证故事板组件 — 确认类型、打包和基础数据约束**

Run: `npm --prefix frontend run build`
Expected:
  - Exit code: 0
  - Output contains: `built in`
  - Output does NOT contain: `error TS` 或 `error during build`

---

### Task 2: 集成教学故事板并核对教学语义

**Depends on:** Task 1
**Files:**
- Modify: `frontend/src/pages/KnowledgePage.tsx:1-4,125-129`
- Create: `docs/superpowers/specs/2026-12-12-causal-failure-storyboard-design.md`
- Create: `docs/superpowers/plans/2026-12-12-causal-failure-storyboard.md`

- [ ] **Step 1: 替换知识页动画入口 — 将旧的自动播放图改为可逐帧故事板**

只替换 `KnowledgePage.tsx` 中 `CascadeFailureAnimation` 的 import 和组件引用，保留知识页其余用户改动。同步修正同卡片上下文，明确重试造成压力的条件性，以及恢复失败仅发生在持久化内容与恢复限制相冲突的场景；不将两者混为一谈。

- [ ] **Step 2: 验证应用构建 — 检查页面集成且不影响其他改动**

Run: `npm --prefix frontend run build`
Expected:
  - Exit code: 0
  - Output contains: `built in`
  - Output does NOT contain: `error TS` 或 `error during build`

- [ ] **Step 3: 验证静态发布资源 — 检查所需文件进入 Vite 输出**

Run: `test -f frontend/dist/index.html && find frontend/dist/assets -maxdepth 1 -type f -name '*.js' -print`
Expected:
  - Exit code: 0
  - Output contains: 至少一个 `.js` bundle 路径
  - Output does NOT contain: `find: ‘frontend/dist/assets’: No such file or directory`

- [ ] **Step 4: 提交与发布边界核验 — 确认变更未越界**

Run: `git status --short`
Expected:
  - Exit code: 0
  - Output contains: 故事板组件与文档新增、知识页变更
  - Output 仍保留原先用户未提交的文件状态；不执行 git add、commit 或部署
