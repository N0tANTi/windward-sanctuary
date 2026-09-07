# Windward Sanctuary

- 本项目是 Blender 程序化场景，与其他项目的运行数据无关。
- 当前状态：`CURRENT_STATE.md`；后续事项：`ROADMAP.md`；操作说明：`docs/runbooks/blender.md`；安装历史：`docs/history/2026-09-07.md`。
- 生成源文件位于 `scene/`，产物位于 `output/`。不得提交模型、渲染图片、用户配置、密钥、缓存或运行数据。
- 用户已于 2026-09-07 授权创建 GitHub 私有仓库 `windward-sanctuary` 并同步脚本与说明。
- 修改场景后用 Blender 运行脚本，查看渲染图片；改变 MCP 配置后验证真实 MCP 初始化、场景读取和代码执行。
- 重新构建会覆盖 `output/windward_sanctuary.blend`；先备份任何手工编辑。不要覆盖其他已打开的 Blender 项目。
