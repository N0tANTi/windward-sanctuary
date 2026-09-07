# 当前状态

更新日期：2026-09-07。

- 已安装 Blender 5.2.1 LTS（winget 官方源，安装包哈希验证通过）。
- 已安装 `blender-mcp==1.9.1` 和其配套 Blender 插件，并保存启用状态。
- 全局 Codex MCP 配置名 `blender`，以本机可执行文件启动 STDIO 服务；连接 `127.0.0.1:9876`。插件监听地址实测为本机回环地址。
- 服务环境 `DISABLE_TELEMETRY=true`，插件 `telemetry_consent=False`。未配置外部资产或付费服务密钥。
- 通过 MCP SDK 完成初始化、列出 28 个工具、读取场景和修改测试属性。首轮读取缺少 `user_prompt` 参数，已修正并复测通过。
- 已生成并查看整体、石门细节两张 1600×1100 渲染；修正树冠遮挡、地层缝隙、溪流外观、穿插草叶与完整瀑布取景。最终场景 611 个对象、482 个网格对象，再次通过 MCP 读取和写入验证。脚本提供 GPU 检测和 CPU 回退。
- 场景是可编辑的静态低多边形模型，模型和 PNG 在本地 `output/`；源码可重建。
- 当前任务的工具列表未动态加载新增 MCP；本次已通过真实 STDIO MCP 客户端验证连接。后续在 Codex 设置的 MCP 页面重启连接，必要时重启应用。
- 已创建并推送至私有仓库 [N0tANTi/windward-sanctuary](https://github.com/N0tANTi/windward-sanctuary)，实测 `isPrivate=true`，本地与远端 main 一致；具体提交以 Git 记录为准。生成文件已排除。

操作见 [Blender runbook](docs/runbooks/blender.md)，历史见 [安装记录](docs/history/2026-09-07.md)。
