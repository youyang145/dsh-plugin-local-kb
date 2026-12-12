# Changelog

本项目遵循 Keep a Changelog 与语义化版本。

## [0.21.0] - 2026-12-13

### Added

- 同步核心 0.9.0：面板支持从外部文件导入/导出本工具格式的备份包；
- 备份列表显示 manifest 里的备份时间，精确到秒；
- 导入包先校验 manifest、格式、文件清单和哈希，再进入现有恢复确认。

### Tests

- 核心 67 项测试；插件 7 工具、Client mock、`/kb-refresh` 测试通过。

## [0.20.1] - 2026-12-13

### Added

- 新增 `/kb-refresh` 宿主命令：注销并重新注册 7 个工具，让旧会话通过 DSH 官方动态工具更新收到 `tool-addition`，不需要新开会话。
- 不修改 Session 日志、不伪造工具更新；只走 `ctx.tools.register` 的官方 registry 变化。

### Tests

- 新增 `test-refresh.test.mjs`：注销 7 个、重注册 7 个；通过。
- 7 工具 harness 正常；Client mock 正常。

### Known limit

- 命令必须先在当前 UI 的命令列表中可见；若命令未注册，仍需要重启宿主或新开会话。

## [0.20.0] - 2026-12-12

### Added

- 官方桌面端 Client 半端：`dsh.client` + `client.js`，在桌面页加载 K 挂件，不再依赖不生效的 Host `tapIndex`。
- Host 启动时预热 7788 面板，K 不再依赖会被桌面端 401 拦掉的 `/dsh-kb/start`。
- K 面板支持左/上/右下三条缩放边，位置和大小写入 localStorage。
- `kb_record` 支持 `undo:true`，只回滚最近一次记账。
- 系统提示补充零命中停止规则、提案必须真正调用 `kb_recommend`、实际套用经验必须 `kb_record`。

### Changed

- K 去掉全屏模式；固定为可拖动、可缩放的浮动窗。
- 拖动/缩放用 `requestAnimationFrame` 合并样式写入，加 pointer capture；拖动时 iframe 穿透，鼠标越过面板内容不丢事件。
- K 按钮的拖动阈值从起点计算，超过 4px 不再触发打开/关闭；补键盘 Enter/Space。
- 同步核心 0.8.0（记账撤回、L1 硬上限、端口冲突修复）。

### Fixed

- K 面板被健康检查误判成“面板没启动 / Failed to fetch”，整块替换 iframe。
- `⤢` 放大状态残留，关掉再开仍全屏挡住界面。
- 缩放增量重复累加，越拖越大；左/上锚点被覆盖，第二次移动多跳一截。

### Tests

- 66 项核心测试、7 工具 harness、Client mock 测试通过。
- headless 交互回归：拖动 clamp、右下缩放、左侧缩放位置跟随。

## [0.19.0] - 2026-12-06

### Added

- 同步核心 0.7.0。
- 系统提示增加“项目事实优先”：版本、设计、参数、进度、决定、坑、测试结果先查库，代码只用于验证。
- 明确 L1 索引只是目录快照，不是库的全部。
- 引用规则：实际使用 `kb_consult` / `kb_read` 命中时标 `[n]` 并保留来源链接。
- `kb_deep` 新增 `mode`、`concurrency` 参数，透传流式/自动深扫。
- 挂件支持按块定位、小窗拖动/收起/缩放，以及跨页同源引用链接。

### Fixed

- 面板搜索时仍渲染全部分区树。
- 挂件只更新了副本、实际注入的 `widget.js` 未同步。

### Tests

- 63 项核心测试通过；插件 harness 7 个工具正常。
