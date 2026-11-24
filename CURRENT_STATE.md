# 当前状态

最近更新于 2026-11-23。以下安装与风之遗迹场景的核验日期为 2026-09-07。

- 已安装 Blender 5.2.1 LTS（winget 官方源，安装包哈希验证通过）。
- 已安装 `blender-mcp==1.9.1` 和其配套 Blender 插件，并保存启用状态。
- 全局 Codex MCP 配置名 `blender`，以本机可执行文件启动 STDIO 服务；连接 `127.0.0.1:9876`。插件监听地址实测为本机回环地址。
- 服务环境 `DISABLE_TELEMETRY=true`，插件 `telemetry_consent=False`。未配置外部资产或付费服务密钥。
- 通过 MCP SDK 完成初始化、列出 28 个工具、读取场景和修改测试属性。首轮读取缺少 `user_prompt` 参数，已修正并复测通过。
- 已生成并查看整体、石门细节两张 1600×1100 渲染；修正树冠遮挡、地层缝隙、溪流外观、穿插草叶与完整瀑布取景。最终场景 611 个对象、482 个网格对象，再次通过 MCP 读取和写入验证。脚本提供 GPU 检测和 CPU 回退。
- 风之遗迹是可编辑的静态低多边形模型，模型和 PNG 在本地 `output/`；源码可重建。
- 当前任务的工具列表未动态加载新增 MCP；本次已通过真实 STDIO MCP 客户端验证连接。后续在 Codex 设置的 MCP 页面重启连接，必要时重启应用。
- 已创建并推送至私有仓库 [N0tANTi/windward-sanctuary](https://github.com/N0tANTi/windward-sanctuary)，实测 `isPrivate=true`，本地与远端 main 一致；具体提交以 Git 记录为准。生成文件已排除。

操作见 [Blender runbook](docs/runbooks/blender.md)，历史见 [安装记录](docs/history/2026-09-07.md)。

## 隱松觀 · 2026-09-07

- 用户提供两张妖神线稿与一张古寺场景图，授权选择其中一个完成精细建模；本次选择第二张古寺，完成静态三维场景与两机位渲染。
- 保留灰绿山林、飞檐山门、雕花石拱、石阶与人物尺度关系；加入原创“隱松觀”题字和“山靜聽松雨 / 雲深隱古門”对联。人物为未绑定的静态配景。
- 独立产物目录 `output/mistbound_gate/`；模型 `mistbound_gate.blend`，整体图 `mistbound_gate.png`（1200×1800），近景 `carved_portal.png`（1440×1440）。两张正式图均已查看，先前风之遗迹输出保持独立。
- 4497 个对象，2886 个网格对象，616846 个基础网格面；重新读取统计修改器后的网格面数为 721598（不包含曲线转网格）。39 个材质，11 个分类集合，1 个打包字体，无外部图片依赖。验证结果 `PASS`。
- 经预览调整机位、树木遮挡、入口照度、背景植被和天光；最终 Cycles 128 samples、OptiX、降噪与 AgX。雾气对象在实体显示下为不可选线框，方便探索。
- 源码与说明沿用本项目私有仓库同步；用户参考图、模型与渲染图片不入 Git。验证报告位于输出目录。其他任务的未跟踪文件不纳入此次提交。

重建与浏览见 [隱松觀说明](docs/runbooks/mistbound-gate.md)，过程摘要见 [本次历史](docs/history/2026-09-07-mistbound-gate.md)。

## 月沼白堡 · 2026-11-23

- 已用 Blender 5.2.1 EEVEE 搭建独立的月夜水园场景。镜头从白睡莲旁推进约 14 米，三联拱门、阶瀑和白石城堡位于同一三维场景。已查看同一镜头在首帧、中间帧和末帧的构图。
- 重新打开 `output/moonmere/moonmere.blend`，核验 287 个对象、相机首末位置、可动画的池水与瀑布材质，以及内嵌的夜空贴图和原创立体声环境音。重建命令与预览参数见[项目说明](README.md#月沼白堡--moonmere)。
- 已完整解码 `output/moonmere/moonmere.mp4`。视频为 1920×1080、30 fps、300 帧、10 秒，配有 48 kHz 双声道 AAC。抽看成片中的五帧，并检查连续黑场与画面停顿，未发现异常。

### 同机位光影调整

- 单独生成的 `output/moonmere_silver/moonmere.blend` 使用 EEVEE，包含六张内嵌纹理、内嵌环境声和池面的平面反射探针。已重新打开工程，检查首、中、末三帧，并核对全部 300 帧的相机变换和焦距与第一版一致。
- 调整内容包括局部补光、石材纹理与窗洞、树冠与睡莲的叶面细节、池水反射和月夜云层。原片与两版样片的局部对比图存放于本地 `output/moonmere_silver/lighting-comparison.jpg`。按默认参数重建第一版后核对了对象变换、网格顶点、拓扑和材质索引，与原工程一致。
- 光影调整版成片已完整解码，10 秒、1920×1080、30 fps，共 300 帧，含 48 kHz 双声道 AAC。抽看五个时刻，连续黑场和停帧检查通过。

### Three.js 实时版

- 已按参考片前 10 秒重新设计机位和遮挡。镜头从月亮摇到偏置圆塔，越过两侧阔叶，推进到左前景睡莲。Three.js r187 在 Chrome WebGL 2 中实时构建建筑、植被、反射池面和闪光，导出实测 GPU 为 RTX 3060。
- 本地 `output/moonmere_three/moonmere.html` 是独立实时页面，`moonmere.mp4` 是逐帧采集的有声短片。断网实测播放、暂停、进度拖动、转动视角和重播，手机尺寸视口已检查。重建步骤见[项目说明](README.md#threejs-实时版)。
- 已完整解码 MP4，实测 1920×1080、30 fps、300 帧，H.264 画面和 48 kHz 双声道 AAC 均为 10 秒。自动检查未检出持续黑场或停帧。本地 `reference-comparison.jpg` 使用两片在 0、5、9.3 秒的解码画面对照，参考画面未纳入版本库。

## 云上村落 · 2026-11-23

- 已生成可编辑工程、19 秒成片、全景图和独立配乐，产物位于 `output/cloud_village/`。六个 Python 源文件可在 Blender 5.2.1 中从零重建场景、动画和音频。[使用说明](README.md#云上村落--the-cloud-road)
- 重新打开工程，确认有五台时间线相机，天空贴图、纸纹和音轨均已打包。完整解码成片得到 570 帧、1920×1080、30 fps、H.264 视频与 48 kHz 双声道 AAC。实际剪切点为 4、8、11.5 和 14.5 秒，已抽看五个镜头。
- 参照原片的分镜节奏独立建模与配乐，树冠和建筑保留可见的低多边形轮廓。原作者在讨论中提到了 GPT-6.2 Astra 和参考视频，所用渲染引擎仍未确认。[作者讨论串](https://x.com/EianLu/status/2122949724076646440)

### 同日水彩版

- 为树冠和岩壁分别制作随模型定位的水彩色层，重绘环景积云和近景云海，调整石桥灰缝、住宅配色及钟楼台地。新版在独立目录构建，第一版成片仍在 `output/cloud_village/`。
- 从公开仓库检出的脚本生成工程并重渲染。实测五个时间线机位、两张内嵌图片和一条内嵌音轨，完整解码为 570 帧、1080p、30 fps、48 kHz 双声道 AAC，四个切点与第一版一致。
- 独立公开仓库 `N0tANTi/cloud-village-film` 收录此短片的六个脚本和重建说明。公开提交 `7c81be5`，第一版及其他场景的项目历史保存在原私有仓库。[源码](https://github.com/N0tANTi/cloud-village-film) · [水彩版发行记录](https://github.com/N0tANTi/cloud-village-film/releases/tag/v2.0.0)

### 同日建模教程

- 已交付八章普通话女声教程《云上村落 · 从零建模到渲染》。本地文件为 `output/cloud_village_tutorial/云上村落_从零建模到渲染.mp4`，同目录提供 SRT 和跟练 ZIP。已完整解码，画面为 1920×1080、24 fps，共 14,592 帧，音视频均为 10 分 08 秒。片尾的两个二维码已从成片解码核对。
- [练习讲义](docs/tutorials/cloud-village/从零搭建云上村落.md)按制作步骤整理了九条提示词。讲义里的四个参考图链接按跟练 ZIP 的目录组织。可编辑的[分镜与口播](docs/tutorials/cloud-village/lesson.json)和[灰模练习脚本](docs/tutorials/cloud-village/01_blockout.py)已保留。
- 用 Blender 5.2.1 实测灰模脚本、保存工程和渲染单帧。用公开源码复跑讲义的半尺寸四采样预览命令，得到 960×540、570 帧、30 fps 的 19 秒有声短片。片尾学习入口指向[站内提示词索引](https://note.archein.site/#/prompts)，本课专属讲义和参考图随 ZIP 交付。
- 十轮提示词与八张参考图已公开发布，仓库首页提供在线阅读、完整素材包和离线 HTML 的入口。公开提交 `ea5950f`。通过匿名下载核对了 ZIP、HTML 和八张 PNG 的 SHA-256，均与本地交付一致。[图文版提示词](https://github.com/N0tANTi/cloud-village-film/blob/main/docs/prompts.md) · [发行附件](https://github.com/N0tANTi/cloud-village-film/releases/tag/v2.0.0)
