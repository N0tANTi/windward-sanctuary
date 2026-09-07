# Blender 建模与连接

## 前提

Windows；Blender 5.2.1 LTS；uv 管理的 `blender-mcp==1.9.1`。软件位置可用 `winget list --id BlenderFoundation.Blender` 和 `uv tool dir` 查询。

Blender 安装在 `C:/Program Files/Blender Foundation/Blender 5.2/blender.exe`。插件位于 `%APPDATA%/Blender Foundation/Blender/5.2/scripts/addons/blender_mcp.py`，MCP 可执行文件位于用户的 `.local/bin/blender-mcp.exe`。配置使用现有 uv 工具环境，不会在每次连接时自动下载最新版。

## 连接

1. 打开 Blender 与本项目 `.blend`。插件已启用且默认自动启动本地服务。
2. 若未连接，在 3D 视图按 N，进入 MCP for Blender 面板启动服务。
3. Codex 设置 → MCP servers → `blender` → Restart。必要时重启 Codex 以加载新增工具。
4. 验证：`codex mcp get blender`；运行下方真实协议检查。

```powershell
$toolPython = Join-Path $env:APPDATA 'uv/tools/blender-mcp/Scripts/python.exe'
& $toolPython scene/check_mcp.py
```

预期输出 `MCP_END_TO_END_OK`，检查会在当前打开场景的内存中添加 `mcp_connection_verified` 属性，不自动保存。`--reload` 会重新打开本项目输出模型，只能在确认当前场景没有未保存改动时使用。

Blender 必须运行图形界面进程；社区插件明确不支持 background 模式接收命令。批量建模渲染可独立使用 `--background --factory-startup --python scene/build_scene.py`，不依赖 MCP。

## 安装重现

```powershell
winget install --id BlenderFoundation.Blender -e --source winget
uv tool install blender-mcp==1.9.1
$env:BLENDERMCP_ADDONS_DIR = Join-Path $env:APPDATA 'Blender Foundation/Blender/5.2/scripts/addons'
New-Item -ItemType Directory -Force -Path $env:BLENDERMCP_ADDONS_DIR
& (Join-Path $env:USERPROFILE '.local/bin/blender-mcp.exe') install-addon
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background --python scene/enable_mcp.py
codex mcp add blender --env DISABLE_TELEMETRY=true --env BLENDER_HOST=127.0.0.1 -- (Join-Path $env:USERPROFILE '.local/bin/blender-mcp.exe')
```

`enable_mcp.py` 保存插件启用状态并关闭遥测。保留本机其他 MCP 配置。

## 重建与恢复

见 README 的重建命令。设置 `SCENE_RES_PERCENT=50` 可快速预览；`SCENE_DETAIL=0` 可跳过第二机位。正式生成使用默认值。检查两张渲染和报告；重新打开模型确认可编辑。

重建覆盖同名输出，手工修改要另存副本。Blender 的代码执行工具可执行本机 Python，只对可信建模任务使用，服务只监听本机；不需要开放防火墙端口。

移除连接：`codex mcp remove blender`。在 Blender 首选项禁用 MCP 插件，再按需要 `uv tool uninstall blender-mcp`。Blender 本体可以从 Windows 已安装应用卸载。保留场景文件和源码即可恢复建模，不依赖 MCP。

## 来源

- [Blender 官方下载](https://www.blender.org/download/)
- [社区 Blender MCP](https://github.com/ahujasid/blender-mcp)（第三方集成）
- [OpenAI MCP 文档](https://developers.openai.com/codex/mcp)
