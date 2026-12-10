# 风之遗迹 · Windward Sanctuary

本仓库收录多个独立场景。最早的《风之遗迹》用 Blender Python 生成草地悬崖、符文石门、悬浮晶体、溪流与远山。下方两部行走作品可独立构建，无需启动 Blender。

## 越过青丘与雾谷渡口

**[从参考片到可行走的三维场景 · 中文制作教程](docs/tutorials/ink-walks.md)** 讲解构图、角色建模、地形与材质、步态、跟拍、导航和声音，并列出每个效果对应的源码。

| 作品 | 本地体验 | 入口 |
|---|---|---|
| 越过青丘 | 红围巾旅人走过手绘感田野，25.8 秒无声跟拍 | [源码](scene/greenway/) · [构建与验收](docs/runbooks/greenway.md) |
| 雾谷渡口 | 勘测员沿溪涉水，含《独行》和《循光》 | [源码](scene/fogford/) · [构建与验收](docs/runbooks/fogford.md) |

《循光》当前使用[完整配乐的离线试玩](docs/runbooks/fogford.md#循光全曲试玩与短片)。自动跟拍 38 秒，之后可驻足听歌或自由行走。短片仍为 38 秒。音乐、参考片、成片和打包后的 HTML 仅存本机。

## 赤锈矿海 · 云隙

一部 40 秒的高速飞行短片，也是可以接管驾驶的离线场景。中文制作手记按六个镜头说明矿区建模、漫画描边、振翼、斗轮旁的远雷，以及冲出雨带时如何让同一束阳光照上机翼和湖面。[制作手记、技术栈与重建步骤](scene/vane_pass/README.md) · [操作与验收记录](docs/runbooks/vane-pass.md)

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

## 新场景：隱松觀 · Mistbound Gate

根据用户第二张古寺参考图建立的精细场景：灰绿山林、高大飞檐、雕花石拱、湿石阶、盘曲树木与两个静态旅人。建筑、屋瓦、雕刻、窗棂和叶片均为三维几何；采用程序化材质与体积雾。

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background --factory-startup --python scene/build_mist_temple.py
```

模型 `output/mistbound_gate/mistbound_gate.blend`，整体图 `mistbound_gate.png`，雕刻近景 `carved_portal.png`。这些产物与先前场景分开存放。重建参数、模型浏览与检查见 [隱松觀说明](docs/runbooks/mistbound-gate.md)。

## 月沼白堡 · Moonmere

10 秒的贴水推进镜头。相机从白睡莲旁经过，沿水道接近三联拱门和哥特式城堡。睡莲、树木、建筑、月夜天幕和池畔环境声都由脚本生成。

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' -b --factory-startup --python-exit-code 1 -P scene/build_moonmere.py -- --render
```

默认将工程 `moonmere.blend`、成片 `moonmere.mp4` 和环境声 `pond_at_night.wav` 写入 `output/moonmere/`。工程内嵌天幕和环境声。打开工程后按数字小键盘 0 查看机位。脚本默认使用 EEVEE、1920×1080、30 fps 和 24 个渲染采样。

检查构图可用 `--stills --percent 50 --samples 6 --output output/moonmere_preview`，生成首帧、中间帧和末帧。保留手工编辑时将新版写入另一目录。若要覆盖已有工程，先另存副本，再显式使用 `--replace`。

同机位的光影调整版采用斜向月光、城堡与拱廊的局部补光、带平面反射探针的深色池水，以及程序生成的石材和植物纹理。使用下列命令重建交付的 12 采样成片及三张剧照，输出位于 `output/moonmere_silver/`。两版均保留原来的 10 秒相机动画与环境声。

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' -b --factory-startup --python-exit-code 1 -P scene/build_moonmere.py -- --refined --samples 12 --render --stills
```

### Three.js 实时版

这一版按参考片的前十秒重新安排机位。镜头从月亮往下摇，掠过白堡与拱廊，最后靠近左前景的睡莲。建筑、树木、云层和水面均由浏览器里的 Three.js 实时绘制。

在 `scene/moonmere_three/` 中安装锁定的依赖并构建：

```powershell
Set-Location scene/moonmere_three
npm.cmd ci
npm.cmd run build
npm.cmd run film
```

构建需要 Node.js 和 npm。生成的 `output/moonmere_three/moonmere.html` 可在支持 WebGL 2 的浏览器中直接打开，支持播放、暂停、拖动进度和转动视角。页面已内嵌库与场景代码，可离线打开。导出 MP4 还需要 Chrome 和 FFmpeg。可通过 `CHROME_PATH` 和 `FFMPEG_PATH` 指定可执行文件。导出默认使用原有的池畔环境声，若从空输出目录重建则使用 Python 和 NumPy 生成音轨。只检查六张小尺寸预览可运行 `node capture.mjs --preview`。

在同一目录运行 `node capture.mjs --refined` 可生成同机位的材质调整版。新版的实时页面、六张剧照和 10 秒短片位于 `output/moonmere_three_refined/`。此次调整集中在石墙上的树影与湿痕、睡莲花瓣的透光与重叠阴影，以及浮叶聚成的叶群和水面空隙。

两版 MP4 都生成后，运行 `python compare.py "原片路径.mp4"` 可重新生成两版同步播放的 `side-by-side.mp4`，以及从三段视频解码裁切的 `details-comparison.jpg`。对照脚本需要 Pillow、FFmpeg 和 1920×1080 的本地参考片。可用 `--font` 指定支持中文的字体文件。

石雕与调色版使用 `node capture.mjs --engraved` 生成，产物位于 `output/moonmere_three_engraved/`。这一版沿用相机动画，增加白堡窗饰、拱廊石雕和不同深浅的石灰岩砌块，并调整树冠受光、近景叶影和全片暗部。打开其中的 `moonmere.html`，停在任一帧，点「调色」可以单独开关后期调色。运行 `python compare.py --engraved "原片路径.mp4"` 可将这版与上一版同步并排，并生成原片、上一版和新版的局部对照图。

月沼白堡的独立公开仓库收录源码、四步复做提示词和四张自制静态参考图。[公开仓库](https://github.com/N0tANTi/moonmere-three) · [制作流程与提示词](https://github.com/N0tANTi/moonmere-three/blob/main/PROCESS.md) · [静态参考图](https://github.com/N0tANTi/moonmere-three/releases/tag/v1.0.0)

## 云上村落 · The Cloud Road

一部 19 秒的浮岛短片，参考 Eian 发布的天空之城片段安排五个镜头。房屋、石桥、植被、云海、热气球和配乐均由本项目脚本生成。场景使用 Blender 5.2 的 EEVEE、分段明暗着色和纸纹合成。[参考原帖](https://x.com/EianLu/status/2122949724076646440)

水彩版为岩壁、树冠和天空分别绘制色层，在纸面上合成轻微渗边与颗粒。公开仓库提供独立源码，发行页提供成片、工程和剧照。在这个多场景工作目录重建新版时，可用 `--output output/cloud_village_watercolor` 将其与第一版输出分开。[公开仓库](https://github.com/N0tANTi/cloud-village-film) · [水彩版发行页](https://github.com/N0tANTi/cloud-village-film/releases/tag/v2.0.0)

```powershell
& 'C:/Program Files/Blender Foundation/Blender 5.2/blender.exe' --background --factory-startup --python-exit-code 1 --python scene/build_cloud_village.py -- --render
```

默认在 `output/cloud_village/` 生成可编辑的 `cloud_village.blend`、`cloud_village.mp4` 和独立配乐 `village_score.wav`。只建场景时省略 `--render`。可用 `--output <新目录>` 保存另一版，或在备份手工修改后用 `--replace` 允许重新构建同名工程。打开工程后，时间线标记对应五个机位。材质组 `Watercolour · sun, shadow and pigment` 控制村庄用色，合成器控制描边和纸纹，序列编辑器中的音轨可独立替换。

可替换进场景的 CC0 素材包括以下三组。当前版本的几何均由脚本生成。替换主屋时，先在第三个机位核对屋脊和阳台的位置，再在第一个机位检查它与钟楼的轮廓是否分开。

- 教堂、风车、树木和云可以从 KayKit 免费基础包的 glTF 或 FBX 导入。[KayKit Medieval Hexagon](https://kaylousberg.itch.io/kaykit-medieval-hexagon)
- 扩充房型可用 Quaternius 的 44 件中世纪村庄建筑与道具，包含原生 Blender 格式。[Medieval Village Pack](https://quaternius.com/packs/medievalvillage.html)
- Pixor 的单拱石桥提供 GLB 和保留可编辑结构的 Blender 文件，可作为桥洞和拱石的起点。[Stone Bridge](https://pixor.art/library/village/bridge-stone/)

## 云隘山道 · Mist Pass

Three.js 实时骑行场景。浏览器打开 `output/cloud_pass/index.html` 即可沿草甸驶上 S 弯石堤，跨过峡谷，再回到旧驿道。路边花草、十一孔石桥、摩托和骑手均由源码生成，天气随骑行自动循环。[操作、重建和素材来源](scene/cloud_pass/README.md)
