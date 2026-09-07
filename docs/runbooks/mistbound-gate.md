# 隱松觀 · Mistbound Gate

## 设计依据

依据用户提供的第二张古寺场景图建立三维空间：竖幅仰视、灰绿山林、飞檐山门、雕刻拱框、湿石阶、曲干树木和雾气。它是参考图的立体场景演绎，参考图仅用于观察构图与风格。

建筑包括逐片曲面瓦、脊饰、檐椽、斗拱、上层窗棂与木栏、石拱浮雕、兽面门饰、铜钉木门、莲花栏柱与石灯。植被采用独立叶片、羽状蕨叶、草叶、树干和枝条几何体。材质由程序化纹理产生。

门额为原创“隱松觀”，对联为“山靜聽松雨 / 雲深隱古門”。两个旅人用于体现尺度，属于未绑定骨骼的静态配景人物。

## 打开与浏览

输出目录：`output/mistbound_gate/`。

- `mistbound_gate.blend`：可编辑的完整场景。
- `mistbound_gate.png`：竖幅整体渲染。
- `carved_portal.png`：门框雕刻与门扇细节。
- `scene_report.json` 与 `validation.json`：生成与重新读取模型的验证记录。

双击 `.blend` 打开，文件默认使用整体相机。鼠标放在场景区域，数字小键盘 0 退出相机，中键旋转，Shift+中键平移，滚轮缩放。F3 搜索 `Walk Navigation` 进入漫游。Shift+Alt+Z 恢复辅助线。材质预览适合探索；Z 后选择 Rendered 才会计算最终灯光和体积雾。体积与大量树叶需要一定显卡性能。

Outliner 按 11 个集合整理建筑、屋顶、浮雕、台阶、地表、树木、草木、石灯、旅人、背景和环境。雾气范围在实体显示中使用线框，且不可选，方便浏览模型。编辑前另存副本。

## 重建与检查

在项目根目录运行：

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background --factory-startup --python scene/build_mist_temple.py
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background output/mistbound_gate/mistbound_gate.blend --python scene/verify_mist_temple.py
```

正式图使用 Cycles、OptiX GPU（不可用则回退）、降噪与 AgX 色彩管理。设置 `TEMPLE_PREVIEW=1` 可生成低分辨率草稿和 `preview.blend`；设置 `TEMPLE_DETAIL=0` 可跳过第二机位。正式运行前移除预览环境变量。

重建仅覆盖这个子目录的同名产物，不覆盖先前的风之遗迹或其他已打开的场景。字体打包到模型；不需要外部纹理、模型下载或 API 密钥。

修改相机、几何或灯光后，查看新渲染确认构图、遮挡、材质与清晰度。验证脚本检查文件身份、组件、集合、相机与字体依赖，并统计应用修改器后的网格面数。

源码和说明入 Git；输出与用户参考图不入库。需要回退时从 Git 恢复对应版本脚本后重建；手工编辑的模型须单独备份。
