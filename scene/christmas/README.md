# Christmas, With Love

《CHANGE》的独立圣诞贺卡，沿用四比三画幅、手写笔刷、像素相机和离线逐帧播放器。画面和原创配乐共用每拍 12 帧的时间线。成片为 1280 × 960、768 帧，时长 32.032 秒。丝带形态在 `ribbon.js`，分镜在 `card.js`，钢琴旋律与节奏在 `score.py`。

## 换照片

在 Edge 中打开 `output/christmas/Christmas-with-love.html`。底部三个按钮分别替换约第 14、18、22 秒出现的相片，每张独立展示四秒，随后一起入镜。选图后自动跳到该张。横图、竖图和方图整张呈现。点「保存贺卡」可下载带所选照片与音乐的独立 HTML。照片在浏览器本地处理。

## 导出 MP4

在仓库根目录运行。需要 Python 3、NumPy、Pillow、Playwright、桌面 Edge、FFmpeg 和 FFprobe。首次构建会缓存钢琴单音和用到的示范照片，之后可以离线重建。

```powershell
python scene/christmas/build.py
python scene/christmas/build.py --card "D:/Cards/my-saved-card.html"
```

也可以直接传一至三张本机照片，未填的位置使用示范图。

```powershell
python scene/christmas/build.py --photos "D:/Photos/place.jpg" "D:/Photos/moment.png" "D:/Photos/people.jpg"
```

`--preview` 只生成独立贺卡和分镜预览。样片文件以 `Christmas-with-love` 命名，自选照片版以 `Christmas-personal` 命名，均保存到 `output/christmas/`。完整渲染检查帧数、尺寸和音画时长，全片解码成功后替换同名结果。保留多个个人版本时请给成片另存文件名。照片、音频、贺卡和渲染文件仅留本机。

## DO NOT FOLD 折纸鹿版

运行 `python scene/christmas/build.py --fold`，在 `output/christmas/fold/` 播放 `DO-NOT-FOLD.mp4` 或打开同名 HTML。折纸鹿版 28.028 秒，在第 12、15、18 秒依次进入三张照片。个人图片按原比例呈现。独立贺卡底部可以逐张换照并另存。要把保存的贺卡导出为 MP4，运行 `python scene/christmas/build.py --fold --card "D:/Cards/DO-NOT-FOLD.html"`。也可以使用上文的 `--photos`。

`fold/deer.js` 定义纸面印刷纹理对应的三角面、腿部关节和鹿角。`fold/film.js` 编排翻面、踏字、穿过照片和跳出邮票的动作。`fold/music.py` 写入独立旋律、拨弦低音、纸响、蹄声与盖戳重音，使用下列同一组钢琴单音和档案照片。

## ONE MORE SECOND 动效版

运行 `python scene/christmas/build.py --second`，在 `output/christmas/second/` 播放 `ONE-MORE-SECOND.mp4` 或打开同名离线贺卡。成片为 640 帧、26.693 秒。第 230–239 帧，指尖捏住秒针，配乐留出完整一拍的空白。胶片经过三张照片，再卷成一棵树。照片可以从贺卡底部替换。用 `python scene/christmas/build.py --second --card "D:/Cards/ONE-MORE-SECOND.html"` 可从已保存的贺卡重新导出个人版，也可以用 `--photos` 按顺序指定一至三张图片。

`second/clock.js` 和 `chrono.vert`、`chrono.frag` 生成和照亮钟面、金属刻度与指针。`hands.js` 和 `celluloid.js` 控制捏取动作与带齿孔的胶片。`edit.js` 编排镜头，复用 `music.py` 的底鼓和军鼓时间点。照片替换和成片输出沿用同一个播放器。

## SNOWPRINT 雪晶版

运行 `python scene/christmas/build.py --snow` 可在 `output/christmas/snow/` 生成 `SNOWPRINT.mp4` 和同名离线贺卡。片长 24.024 秒，576 帧。贺卡连续循环播放。在约 5.7、12.1 和 17.9 秒，雪晶分别拼出照片、投下网点阴影，再从斜面汇成第三张照片。第一和第三张保留自选图的颜色，第二张由照片的明暗控制网点大小。

贺卡下方可换三张照片并保存。要导出自选照片的 MP4，运行 `python scene/christmas/build.py --snow --card "D:/Cards/SNOWPRINT.html"`，或使用 `--photos`。个人版文件名为 `SNOWPRINT-personal`。`snow/crystal.js` 生成晶面并从六个枝杈采样，`snow.vert` 控制雪晶、丝带和投影，`snow/music.py` 编排钢琴、打击乐与可跨过首尾的混响。

## 素材署名

- 钢琴使用 Alexander Holm 录制的 *Salamander Grand Piano*，按本片乐谱移调、调整音长与力度，并混入合成低音、鼓刷与轻铃。采样署名也写入独立贺卡和 MP4 元数据。[Tone.js 分发与采样说明](https://github.com/Tonejs/audio/tree/master/salamander) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- 第一张示范图为 Detroit Publishing Co. 的中央公园滑冰场景，美国国会图书馆 Prints and Photographs Division，Detroit Publishing Company Collection。[馆藏记录](https://www.loc.gov/item/2016803607/)
- 第二张为 Bain News Service 的纽约圣诞树市场，美国国会图书馆 George Grantham Bain Collection，数字图号 ggbain.10046。[馆藏记录](https://www.loc.gov/item/2014690030/)
- 第三张为 Griffith & Griffith 的 *Grandpa's Visit Christmas Morning*，美国国会图书馆立体照片藏品。本片取左侧画面。三张示范图均经过裁边和调色。[馆藏记录](https://www.loc.gov/item/90710777/)
