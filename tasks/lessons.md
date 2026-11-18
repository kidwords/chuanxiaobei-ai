# 教训

- chinese-traditional-colors/index.html 是 CRLF 换行：正则要写 `\r?\n`，否则匹配失败
- SOLAR_16_COLORS / SOLAR_BLEND_OVERRIDES 是无引号键的 JS 字面量：JSON.parse 会失败，用 `new Function('return ...')()` 求值
- SOLAR_SCENES 是单行超长 JSON：提取用花括号平衡匹配，勿用惰性正则（会吞掉相邻的 SCENES 对象）
- headless 截图锚点滚动不可靠（截图空白）：给页面加 `?only=春` 参数单季渲染绕开
- 本环境 Playwright MCP 启动 Chrome 报 spawn UNKNOWN：改用 Edge headless（`msedge.exe --headless=new --screenshot`）截图
- Google Fonts 的 `<link rel="stylesheet">` 是渲染阻塞资源：内地网络请求超时时整页白屏（连 body 末尾的内联脚本都会等它），静态页一律改 `<link ... media="print" onload="this.media='all'">` 或直接用系统字体栈
- `filter: blur(120px)` 的大面积光晕即使静止也吃 GPU（软件渲染下掉帧更明显），静态观感用 `radial-gradient` 替代；20 张卡片按 `i*30ms` 错峰入场会让首屏「看着像空的」，错峰总量压在 150ms 内
- 用 CDP 量首屏要 `Page.addScriptToEvaluateOnNewDocument` 注入探针，navigate 后再 `Runtime.evaluate` 会落在旧文档上，测得一串 0
- MSYS bash 里给 msedge 传 `--screenshot=/c/Users/...` 会静默失败：日志报「Failed to write file ... 系统找不到指定的路径」，但退出码 0 且不产出文件。路径必须写成 `C:/Users/...`；先 `stat` 一下产物大小再判断截图成功
- 首屏柔光罩 `#home::before` 是 z-index 1，飘落层 `.home-reference-leaf-layer` 原来是 z-index 0：加罩后粒子和节气渐变一起被蒙白（右/左翼饱和度 0.165→0.05，彩色像素归零）。提层到 1 即可还原动效，文字层 .home-inner 同为 1 但 DOM 更后，仍在最上层，对比度不受影响
- 柔光罩是对比度的承重墙（去掉后 23/24 节气 <4.5，最差 冬季 1.09），别直接调低 alpha。宽屏两侧 17% 没有文字，用 `mask-image: linear-gradient(90deg, transparent 0, #000 17%, #000 83%, transparent 100%)` 只把两翼透光，中间文字列满强度；窄屏必须保持整屏满强度，遮罩要放进 `@media (min-width: 1000px)`
