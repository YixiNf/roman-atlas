# 罗马疆域史 · 双语配乐版

[魔搭创空间](https://modelscope.cn/studios/Y1skaFlatten/roman-atlas) · [GitHub Pages 主站](https://yixinf.github.io/roman-atlas/)

从公元前 753 年罗马建城，到 1453 年君士坦丁堡陷落。拖动时间轴或点击「从建城播放」，看罗马的疆域与历代统治者如何变化。

多条地区气泡可以同时出现，各自随时间轴淡出。暂停可留住当前气泡，点击气泡可回到事发当年。打开「大事年表」可按地名、年份或事件搜索，试试「埃及」或「1071 年」。在「图层」里可以关闭气泡。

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
