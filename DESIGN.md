# DESIGN.md — ZK 靶场设计系统

本文件是 UI 改动的唯一依据。基线来自 `.ux-profile.md`（Linear 型：高密度、1px 描边、
单一强调色、极简动效）。所有值以 CSS 变量落在 `frontend/src/index.css` 的 `:root`，
Ant Design 主题（`frontend/src/main.tsx`）从同一套值映射。

## 色彩

单色画布 + 一个强调色。语义色只在表达状态时出现，不做装饰。

| Token | 值 | 用途 |
| --- | --- | --- |
| `--bg` | `#F7F8FA` | 页面底色（冷灰白，不用纯白铺满） |
| `--surface` | `#FFFFFF` | 卡片、面板 |
| `--surface-sunken` | `#F1F3F6` | 输入区、代码/日志底衬 |
| `--surface-code` | `#14181F` | 终端风格日志面板 |
| `--border` | `#E3E6EB` | 默认 1px 描边 |
| `--border-strong` | `#CBD1DA` | 需要强调的边界（分组线） |
| `--text` | `#1B2230` | 标题与正文 |
| `--text-secondary` | `#5A6472` | 说明文字 |
| `--text-tertiary` | `#636C79` | 标注、时间戳 |
| `--accent` | `#2B5FD9` | 唯一强调色：主按钮、链接、当前步骤 |
| `--accent-hover` | `#244FC0` | hover |
| `--accent-soft` | `#EEF3FD` | 强调色的浅底衬 |
| `--danger` | `#C0342B` | 失败、ERROR |
| `--danger-soft` | `#FCEFED` | 失败浅底 |
| `--warning` | `#8F570D` | 警告、WARN |
| `--warning-soft` | `#FBF3E6` | 警告浅底 |
| `--success` | `#1C7A55` | 通过、INFO 成功态 |
| `--success-soft` | `#EAF6F0` | 成功浅底 |

规则：

- **禁止**多色渐变、`conic-gradient`、`background-clip: text`、霓虹投影。
- 强调色每屏最多用于一个主行动点；其余交互用边框/文字色。
- 语义浅底只能配对应语义文字色，不混搭（例如警告底不配红色字）。
- 深色日志面板内文字用 `#D5DAE2`，级别色取亮一档的语义色（见下）。

## 字体

系统字体栈，不引外部字体：

```
-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", Roboto, sans-serif
```

等宽：`ui-monospace, "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace`。

| 层级 | 字号 / 行高 / 字重 |
| --- | --- |
| 页面标题 | 20px / 1.35 / 650 |
| 区块标题（卡片） | 14px / 1.4 / 600 |
| 正文 | 14px / 1.7 / 400 |
| 辅助说明 | 13px / 1.65 / 400，`--text-secondary` |
| 标注 / 时间戳 / 轴标签 | 12px / 1.5 / 400，`--text-tertiary` |
| 代码 / 标识符 | 12.5px 等宽 |

- 标题不加 emoji；emoji 只允许出现在正文叙述里，不作为图标。
- 中文正文不用 `letter-spacing`；英文全大写标签可加 0.04em。

## 间距与栅格

4px 基准，只用 4 的倍数：4 / 8 / 12 / 16 / 20 / 24 / 32 / 40。

- 页面内容最大宽度 1120px，桌面左右留白 32px，窄屏 16px。
- 卡片内边距：桌面 20px，窄屏 16px。卡片间距 16px（同一组）/ 24px（不同章节）。
- 栅格断点：`xs < 576`、`sm ≥ 576`、`lg ≥ 992`；两栏工作台在 `lg` 才分栏。
- 段落之间 12px，段落内行距靠 `line-height`，不额外加 margin。

## 圆角与层级

| Token | 值 |
| --- | --- |
| `--radius-sm` | 4px（Tag、小控件） |
| `--radius` | 6px（按钮、输入框、面板） |
| `--radius-lg` | 8px（卡片） |
| `--shadow-sm` | `0 1px 2px rgba(16,24,40,.05)` |
| `--shadow-md` | `0 4px 12px -4px rgba(16,24,40,.08)` |

- 深度机制只有一种：1px 描边为主，必要时加 `--shadow-sm`。禁止描边 + 渐变 + 模糊叠加。
- 卡片不套卡片。分组用 `--surface-sunken` 底衬或 `1px` 分隔线，不用内层整卡。

## 动效

| 场景 | 时长 / 缓动 |
| --- | --- |
| 颜色、描边变化 | 120ms ease-out |
| 面板展开/收起 | 180ms ease-out |
| 故事板逐帧 | 由用户控制，自动播放间隔 ≥ 2400ms |

- 只动画 `color`、`background-color`、`border-color`、`opacity`、`transform`。
- `prefers-reduced-motion: reduce` 下：关闭过渡与自动播放，只保留即时状态切换。
- 不做视差、不做循环呼吸、不做入场渐显。

## 组件规则

**按钮**

- 主按钮：`--accent` 实底、白字、6px 圆角、无投影（`primaryShadow: none`）。
- 次按钮：白底 + `--border` 描边 + `--text` 文字。
- 危险按钮（触发故障）：`--danger` 描边 + 危险色文字的白底按钮，hover 才填底。
- 按钮文字说清动作（"生成 5,000 个节点"），不用 emoji、不用"点击这里"。

**卡片**

- 标题 14px/600，无 emoji，右上角可放一个次要操作。
- 一章一卡；同章节内的并列信息用列表或栅格，不再开内层卡。

**状态表达**

- 必须同时有颜色与文字（例如"已超上限"文字 + 红色条），不能只靠色相。
- 数字使用等宽数字（`font-variant-numeric: tabular-nums`）避免跳动。

**日志面板**

- 深色底 `--surface-code`，等宽字体，行高 1.6，级别前缀固定宽度对齐。
- 级别色：ERROR `#FF8A80`、WARN `#F0B45E`、INFO `#8AB4F8`；正文 `#D5DAE2`，时间戳 `#7B8494`。

## 文案

- 描述事实与机制："单次响应超过 `jute.maxbuffer`，读取被拒绝"，不写"崩了""炸了"当结论。
- 每个提示给出下一步动作；错误信息不指责用户。
- 术语保留英文标识符：`getChildren()`、`jute.maxbuffer`、`ConnectionLossException`。

## 禁止清单（对齐 anti-slop）

`backdrop-filter` · 多色渐变 · 彩虹/霓虹描边 · 悬浮胶囊标签 · 卡通空状态 ·
emoji 当图标 · 输入框装饰图标 · 卡片套卡片 · 重投影 · `border-radius ≥ 16px` 的控件 ·
渐变文字标题 · 三重深度叠加 · 全屏居中大 spinner 当空状态
