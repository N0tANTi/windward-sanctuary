# 云隘山道 · Mist Pass

用支持 WebGL 2 的浏览器打开[公开试玩](https://n0tanti.github.io/cloud-pass-ride/)或本地 `output/cloud_pass/index.html`。页面会自动开始骑行，56 秒内从晴昼经过夕照、风雨和月夜，再回到天明。前台播放时天气随场景时间推进，暂停时可环顾。生成后的单个 HTML 可断网打开。

| 操作 | 输入 |
| --- | --- |
| 环顾、恢复跟车 | 拖动或方向键；双击画面或按 Home 复位 |
| 拉宽或收紧镜头 | 滚轮、双指捏合或 − / + |
| 暂停、继续 | 单击、轻点或空格 |
| 加速、左右移动 | 按住 W，A / D 调整横向位置 |
| 本机音乐 | 右下角音符选择 MP3，再点可静音。文件夹按钮可换曲。音频只在浏览器本机播放，随骑行暂停。 |

## 重建

本目录运行以下命令，需要 Node.js 18 或更新版、Python 3、Pillow 和 curl。首次构建下载七张环境原图，以及清单中的跑车、人物、服装与肤色素材，逐项核验 SHA-256，后续使用项目的 `.local/cloud_pass_materials/` 缓存。构建会更新 `output/cloud_pass/index.html`。

```powershell
python -m pip install Pillow
npm ci
npm run build
```

安装桌面 Chrome 和 FFmpeg 后可运行 `npm run preview:film`，生成同一页面前 26 秒的 720p、30 fps 无声预览 `output/cloud_pass/ride-preview.mp4`。可通过 `CHROME_PATH`、`FFMPEG_PATH` 指定可执行文件。

本地生成预览后，可运行 `npm run score -- "music.mp3" 34.66`。最后一个参数是原曲入点秒数。工具按预览片长切段、测量响度、添加淡入淡出，生成配乐成片 `ride-scored.mp4` 和可在试玩中选择的 `ride-bgm.mp3`。发布工作流只上传试玩 HTML。

## 镜头与场景

- 路线以 320 米为一圈，里程持续累计。第 78 至 179 米是连续 S 弯石堤，桥面、车轮接触点、栏柱和桥拱共用一条曲线。入弯按速度和曲率计算倾角，跟车镜头降到后轮附近，随后升高，露出左侧水库。
- 开局约 65 公里/小时，第一次下桥后逐渐提速，直道最高约 112 公里/小时。第二次过桥采用低机位跟拍。路肩的流雾随里程和风漂移，掠过镜头的细线在画面边缘短暂出现，迎着夕阳时染上暖色。系统开启减少动态效果时，自动运镜、风线和近景拖影会关闭。
- 片元从深度还原空间位置，借助前一帧相机和路面位移计算近景拖影。骑手单独保护，远山、石柱和草叶因此有不同的清晰度和掠过速度。
- 三组天空摄影、实时三维云、谷雾和风中草籽共享光照与天气。下雨时车辙变暗、出现湿润反光，入夜后车灯和远处的城窗亮起。
- 骑手的夹克、内搭、牛仔裤、靴子和十指沿同一套骑姿骨架贴合车座、脚踏与握把。构建时烘焙骑姿，并在弯曲的肘、膝处细分布面、压出褶皱。
- 面部保留雀斑、唇色及独立眼部。领口内是头部转轴，入弯时会转头、修正倾角，骑行中会眨眼。鬓发与带透明纹理的马尾分层绘制。发根与头模共用同一变换，尾部左右与中央三组骨骼带动发束。发梢随车速抬起，过弯时向外甩，与路肩薄雾共用侧风方向。雨中发梢下垂，暂停时定格，系统开启减少动态效果时摆幅降低。
- 短披肩的领口沿夹克肩线固定，侧风和倾车带动左右下摆错时翻起，露出较暗的内面。布面的起伏由轻量网格实时计算。

## 发布

独立公开仓库的 `main` 保存本场景源码，GitHub Actions 在临时 runner 构建并发布单个 HTML。更新时将本次变更同步至公开仓库；保留公开版的根目录构建路径。核对工作流、匿名访问和浏览器渲染。需要回退时在公开仓库对目标提交执行 `git revert` 并推送，沿用同一发布流程。[公开源码](https://github.com/N0tANTi/cloud-pass-ride) · [Pages 部署](https://github.com/N0tANTi/cloud-pass-ride/actions/workflows/pages.yml)

## 参考与素材

跑车使用 Tevy 的 Sport Motorcycle，保留独立前后轮、轮毂、悬架和车身 PBR 纹理。头部、手、马尾和四件服装取自 CharacterCreator 固定版本的 MakeHuman 素材。面部肤色取自 Margaret Toigo 的雀斑皮肤贴图，构建时仅嵌入所需区域。[跑车](https://tevy.dev/models/sport-motorcycle) · [人物素材与许可](https://github.com/kblood/CharacterCreator/blob/852e48f316b90a0937234886630e4fb4cdfd1f78/LICENSE-NOTES.md) · [MakeHuman 皮肤包与作者](https://static.makehumancommunity.org/assets/assetpacks/skins01.html) · [固定来源与校验值](riding_models.json)

构图和交互参考 ThreeUI 的 Cloud Pass。鱼眼拉镜、循环地形视差及风中粒子的实现参考 MengTo 的三个说明。[试玩原作](https://threeui.com/cloud-pass) · [鱼眼拉镜](https://github.com/MengTo/Skills/tree/main/agent-skills/3d/scroll-fisheye-dolly-zoom) · [循环骑行](https://github.com/MengTo/Skills/tree/main/agent-skills/3d/endless-riding-parallax) · [粒子与云](https://github.com/MengTo/Skills/tree/main/agent-skills/3d/ride-particles-and-clouds)

天空摄影采用 Kloofendal 48d Partly Cloudy、Wasteland Clouds 和 Kloofendal Overcast 的 Pure Sky 版本。地表采用 Rock Face、Rocky Trail 和 Grass Ground，均由 Poly Haven 以 CC0 提供。原始下载地址和内容校验值保存在清单中。[素材清单](materials.json) · [许可](https://polyhaven.com/license)
