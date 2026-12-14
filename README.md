# 罗马疆域史 · V2.1

[魔搭创空间](https://modelscope.cn/studios/Y1skaFlatten/roman-atlas) · [GitHub Pages 主站](https://yixinf.github.io/roman-atlas/)

从公元前 753 年罗马建城，到 1453 年君士坦丁堡陷落。拖动时间轴或点击「从建城播放」，看罗马的疆域与历代统治者如何变化。默认 1× 播完全程约需 5 分 52 秒。

「罗马主线」跟随罗马，「全景」对照各地。切换到地中海、中东、西北欧或东北欧时，时间轴继续播放。在「图层」里关闭「周边势力」，可单看罗马。

选「西北欧」查看前 58 年的高卢诸部、260 年的莱茵河沿岸或 372 年的汪达尔人。菱形标出族群活动，小方块标出罗马辖区与殖民地。点名称查看详情和史料。虚线箭头示意迁徙或越境方向。

相邻势力用不同颜色，部分属国与纳贡方使用宗主的浅色。点色块查看疆域分期和关系来源。试试公元 1 年的毛里塔尼亚、540 年的加萨尼与拉赫姆，或 1391 年的莫斯科大公国。

在网址末尾加上 `?year=-58&view=west` 可直接打开指定年代与视野。公元前年份用负数。视野可选 `all`（全景）、`med`（地中海）、`east`（中东）、`west`（西北欧）和 `north`（东北欧），省略时跟随罗马。

多条地区气泡可以同时出现，各自随时间轴淡出。同屏气泡越多，停留越短。暂停可留住当前气泡，点击气泡可回到事发当年。打开「大事年表」可按地名、年份或事件搜索，试试「帕尔米拉」或「1071 年」。在「图层」里可以关闭气泡。

《战神之子》在公元 627 年从拉丁语切换到希腊语。点「配乐」里的「看地图过渡」试听接唱，在「图层」中调节歌词背景透明度。

![公元 395 年东西分治的罗马疆域](preview.png)

点年份可直接跳转，点头像可查看人物和史料。打开「图层」中的 117 年边界，比较不同时期的版图。

## 资料与配乐

- 疆域取自 James Bennett 等人与 Seshat 的 [Cliopatria](https://github.com/Seshat-Global-History-Databank/cliopatria)，经分期、投影和简化。[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- 地形与水系取自 [Natural Earth](https://www.naturalearthdata.com/)。古城坐标由 [Pleiades contributors](https://pleiades.stoa.org/) 提供，地名译为中文。[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- 142 位人物的剪影由 ImageGen 绘制。事件与人物出处收录在地图中。
- 配乐节选自 Farya Faraji 的《Sons of Mars》和《The Shadows over Me》，歌词按原唱听写并附简体中文翻译。

## 运行与部署

在仓库根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1`，打开 [本地地图](http://127.0.0.1:8000/)。修改源码后，运行 `npm ci` 和 `npm run build` 重新生成网页。

静态部署只需根目录的 `index.html`、`sons-of-mars.mp3` 和 8 个 `.webp` 文件。配乐在首次播放或打开配乐面板时加载。

### 发布和回滚

1. **保存版本**　将构建好的网页和资源随源码提交到 `main`。在 [Releases](https://github.com/YixiNf/roman-atlas/releases/new) 创建新标签（如 `v2.1`），确认目标提交后点 **Publish release**。这一步不会改变网站。
2. **上线**　打开 [发布罗马疆域史](https://github.com/YixiNf/roman-atlas/actions/workflows/deploy.yml)，点 **Run workflow**。分支保留 `main`，填写[标签名](https://github.com/YixiNf/roman-atlas/tags)，选择「全部平台」「GitHub Pages」或「魔搭创空间」，再点 **Run workflow**。
3. **回滚或补发**　用同一按钮选择目标平台。回滚时填写旧标签（如 `v1`）。若仅一站失败，修复后可只重发该站。

两个站点共用同一份静态文件，分别核对线上版本和首页内容。可查看 [GitHub Pages 版本](https://yixinf.github.io/roman-atlas/version.json) 和 [魔搭版本](https://y1skaflatten-roman-atlas.ms.show/version.json)。魔搭部署使用 GitHub Actions 密钥 `MODELSCOPE_API_TOKEN`，保留创空间原有说明和部署设置。

## 周边势力数据

图名和常用颜色在 [powers.json](data/powers.json)，配色时对照了同期相距约 220 公里以内的疆界。[subjects.json](data/subjects.json) 依次记录起止年、附属方、宗主、关系、浅色编号与来源。年份含两端，只在双方有疆域记录的时段使用。名义臣属、册封与纳贡分别标注。

[peoples.json](data/peoples.json) 的 `groups` 依次记录展示起止年、名称、颜色、代表地点经纬度、晕染半径（公里，零表示行政标记）、来源键、说明和可选的名称显示比例。`tracks` 依次记录开始年、抵达年、最后显示年、颜色和各点经纬度。时段和路径用于展示史料中的阶段与方向，晕染范围不计入疆域。

日常构建直接读取 [powers.gz](data/powers.gz) 和用于裁切晕染范围的 [activity-land.gz](data/activity-land.gz)。如需从原图重新制图，把 Cliopatria 和 Natural Earth 的陆地、湖泊压缩包分别命名为 `clio.zip`、`land-full.zip`、`lakes.zip`，放在同一目录。安装 NumPy、Shapely 2、pyproj 和 pyshp 后，运行 `python3 prepare.py 原图目录 powers`，再运行 `npm run build`。
