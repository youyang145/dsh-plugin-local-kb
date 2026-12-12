# DSH 适配器 · dsh-plugin-local-kb

> **骨架（设计与规范）**：[youyang145/local-experience-kb](https://github.com/youyang145/local-experience-kb)
> **参考实现（核心库 + 面板）**：[youyang145/local-experience-kb-mvp](https://github.com/youyang145/local-experience-kb-mvp)
> 本目录是它的 **DeepSeek Harness 宿主适配器**：把库接进 DSH 的工具、系统提示和右下角挂件。

## 它做了什么

| 能力 | 说明 |
|---|---|
| 7 个工具 | `kb_consult` / `kb_deep` / `kb_index` / `kb_read` / `kb_stage` / `kb_record` / `kb_recommend` |
| 每轮索引 | `systemPrompt.section` 注入分区目录与召回规则，压缩不会盖掉 |
| 右下角挂件 | K 按钮 → 可拖动/缩放的面板小窗；待拍板入口 |
| 面板服务 | 懒启动 7788，不随 DSH 启动占端口 |
| MCP | 面板里的开关，`POST /mcp`，六个工具 + 连接编号 + 留痕 |
| 备份 | 整库 zip；面板从外部导入/导出，只接受含 `manifest.json` 的本工具备份包 |

## 工具边界

| 工具 | 干什么 | 写不写库 |
|---|---|---|
| `kb_consult` | 先判要不要查（闲聊跳过），返回索引摘要 + 命中简介 + 反例警示 | 不写 |
| `kb_index` | 只看分区目录 | 不写 |
| `kb_read` | 按 id 读正文，最多 3 条 | 不写 |
| `kb_stage` | 材料分块放进「待分区」收件箱，最多 5 块 | 只写收件箱 |
| `kb_record` | 套用/复现记账（used / succeeded / occurrences）；`undo:true` 撤回最近一次 | 只改计数 |
| `kb_recommend` | 建议转正/推翻，必须带理由 | 只进「待拍板」，人决定 |

> 只在回答里说“建议转正/推翻”不会进待拍板；必须调用 `kb_recommend(id, action, reason)`。入口在面板左侧「待拍板」。
> 实际套用了经验必须调用 `kb_record(id, outcome)`；记错了用 `undo:true`，只回滚最近一次。

## 刷新当前会话的工具

旧会话如果看不到 `kb_*`，在输入框执行：

```text
/kb-refresh
```

命令只重新注册 7 个工具，不产生模型消息；下一步 DSH 应发出工具更新。若命令列表里没有它，重启一次 DSH。

## 安装

直接装这个仓库：

```powershell
dsh plugin --profile <你的 profile> add "https://github.com/youyang145/dsh-plugin-local-kb.git" --ignore-workspace-root-check
```

或者本地目录：

```powershell
dsh plugin --profile <你的 profile> add "<仓库>\dsh-plugin" `
  --ignore-workspace-root-check `
  --store-dir "<可写目录>"
```

- `--store-dir` 指向可写目录，否则 pnpm 写默认 store 会报错；
- 装完 `dsh --profile <你的 profile> --dump-config` 里能看到 `id: local-kb`；
- 重启 DSH 生效。

## 配置

`cordis.patch.yml` 只需要一个 `home`（库根目录，含 `index.db`）：

```yaml
- insert:
    - id: local-kb
      name: 'dsh-plugin-local-kb'
      config:
        home: 'D:\kb\local-experience-kb'
        # widget: false   # 可选：不注入右下角挂件，用于排查嵌入冲突
```

## 运行环境（已验证 / 未验证）

| 项 | 要求 / 状态 |
|---|---|
| DSH | `0.2.1-rc.3` **运行实测**；`0.2.2-rc.5` 初步正常；`0.3.0-rc.1` 官方桌面端 **运行实测**（7 工具 / K / 面板） |
| Node | 插件 `>=22.13.0`（依赖内置 `node:sqlite`）；DSH `0.2.2` 自带 `>=24.9` |
| 操作系统 | Windows x64 **实测**；Linux / macOS 未验证 |
| 安装方式 | 本地目录安装实测；**GitHub 地址安装已实测**（独立 profile，0.19.0） |
| 验证日期 | 2026-11-21 |

DSH 官方目前只发布 rc（当前桌面端 `0.3.0-rc.1`），没有稳定版。升级后按顺序验证：

1. `dump-config` 出现 `id: local-kb`；
2. 工具列表 7 个（MCP 端点仍是 6 个）；
3. 右下角 K 挂件；
4. 面板能打开；
5. 索引注入有内容。

任一步失败就回退到 `0.2.1-rc.3`。

## 本地验证

```bash
node harness.mjs     # 假 ctx，跑七个工具
```

## 打包

```bash
npm pack             # files 已包含 lib/**、lib/web/**、widget.js
```

`lib/kb` 是核心库的打包副本，随插件发布同步一次；不是第二套维护。

## 给验收任务的建议

验收任务最好写死两件事，别让模型自己找：

```text
只允许写 <workspace>/验收答案.md。
附件目录只读；写不进去就停下报告，不要改 attachments，也不要为了找可写路径去翻端口/进程。
库内没有的事实直接写“不确定/库内没有”，不要用代码猜测。
```

## 限制

- 面板仍是独立进程（7788），懒启动；
- 自动索引只到"目录 + 召回规则"，正文要用 `kb_read` 按需读；
- 主库写入只由人在面板操作，工具没有直接写主库的权限。
- **面板端口固定 7788**：同一台机同时跑两个 DSH/profile 时，第二个面板会复用已有 7788；已改为端口占用不崩溃，但两个库不会同时拥有独立面板。
- **模型可能过度探索**：库内没有答案时，它可能继续翻端口/进程/代码。这是模型/宿主行为，不是经验库 bug；用上面的任务约束和“零命中就停”提示收敛，不把它写进 core。

## 许可

代码 Apache-2.0；设计文档与手稿在骨架仓库，CC BY 4.0。
