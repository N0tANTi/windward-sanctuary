# 风之遗迹 · Windward Sanctuary

原创低多边形冒险场景，参考《塞尔达》的自然探索氛围：草地悬崖、符文石门、悬浮晶体、树木、残柱、溪流瀑布与远山。全部通过 Blender Python 生成，不依赖外部素材或付费生成服务。

## 使用

本机安装 Blender 5.2.1 LTS 后，在项目根目录执行：

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background --factory-startup --python scene/build_scene.py
```

输出均在 `output/`：

- `windward_sanctuary.blend`：可编辑模型，按地形、遗迹、植物、水体、背景、相机灯光分组，包含两个相机。
- `windward_sanctuary.png`：整体预览。
- `gate_detail.png`：石门细节。
- `scene_report.json`：构建统计。

双击 `.blend` 用 Blender 打开。数字小键盘 0 切换相机视角，鼠标中键旋转，滚轮缩放，F12 渲染。它是静态场景模型，尚未制作角色、玩法、流体模拟或动画。

源代码通过 GitHub 同步；上述生成文件按项目规则只保存在本地，可从脚本重建。手工编辑前另存副本。

连接、重建和卸载步骤见 [操作说明](docs/runbooks/blender.md)。验证情况见 [当前状态](CURRENT_STATE.md)。
