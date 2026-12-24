# 视觉改版说明（2026-12-24）

目标是去掉模板化的 AI 观感：渐变 hero、emoji 卡片标题、卡片套卡片、三重重复的状态提示、
自动播放的装饰动画。改版后的基线记录在仓库根 `DESIGN.md`（可执行规则）与 `.ux-profile.md`（审美与口吻）。

## 落地内容

| 区域 | 之前 | 现在 |
| --- | --- | --- |
| 全站配色 | 蓝主色 + 青绿点缀 + 135° 渐变 hero | 冷灰白画布 + 单一强调色 `#2B5FD9`，语义色只表达状态 |
| 卡片标题 | `💡 / 🎯 / 📊 / 🚨` 等 emoji | 纯文字标题，14px/600，无投影 |
| 首页 | 整卡可点的「开始实验」+ 内层三张卡 | 抬头一句事实 + 单个主按钮；故障链用编号列表；事实摘要用 1px 分隔网格 |
| 控制台 | Statistic + Tag + Alert 三重重复状态 | 三个数字读数 + 一条进度条 + 终端风格日志面板 |
| 原理页 / 答案页 | 内层卡片、Tag 修复标签、D3 自动动画 | 编号链、1px 分隔表格、静态对比图；故事板保留逐步交互 |
| 拓扑图 | 8 个字符宽的 ASCII 图（768px 被裁切） | 自适应 flex 节点图，窄屏竖排 |

## 可访问性与动效

- 正文对比度 5.65:1，强调链接 5.61:1，标注色提到 `#636C79`（≥4.5:1 于三种底衬），
  警告色提到 `#8F570D`，深色日志面板 ERROR/WARN/INFO 均 ≥7.7:1。
- 故事板步进按钮最小 44×44px 触控区，`aria-live` 播报当前步骤；`prefers-reduced-motion` 下自动播放按钮禁用。
- 只动画颜色/透明度/宽度，时长 120–180ms；`FixComparison` 改为静态绘制。

## 截图（由 `python3 /tmp/zk_ui_smoke.py` 在 390 / 768 / 1280 下实拍）

- `home-desktop.png`、`home-mobile.png`
- `console-desktop.png`、`console-mobile.png`
- `knowledge-desktop.png`、`answer-mobile.png`

## 验收记录

- `npm --prefix frontend run build`：tsc 与 vite 均通过。
- 四页 × 三档视口：无 pageerror、无横向溢出、无 emoji 标题、无渐变元素。
- reduced-motion 上下文下故事板自动播放按钮为 disabled，路径 B 跳步与前进/回退均正确。
