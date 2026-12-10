# 八桥水巷

沿苏州平江河从白塔东路步行至大儒巷。首页打开八座桥的古今对照，选一座桥可进入该站，也可从保吉利桥出发连走八站。[进入八桥古今对照](https://goy123456.github.io/pingjiang-atlas/#eight)

## 两个全览入口

- **八桥古今对照**（`#eight`）是长期保留的首页。左侧展示原项目《平江图》扫描图，右侧展示现代平江河街地图，两图依八座桥的位置联动。读者在这里查看同一桥位在两张图上的名称与周边河街。[打开古今对照](https://goy123456.github.io/pingjiang-atlas/#eight)
- **八桥步行总图**（`?layout=walk#eight`）提供现代地图上的整条步行路线，供选站、辨方向和进入小人步行近景使用。[打开步行总图](https://goy123456.github.io/pingjiang-atlas/?layout=walk#eight)

后续改版须保留古今对照的默认入口、原图和双图联动。单底图步行总图、桥位示意和双桥鸟瞰各有独立用途与入口。调整导航或首页布局时，需分别从上述两个地址进入，核对选站和返回后的地图。

在已安装 Playwright 和 Chromium 的开发环境中，运行 `node --test tests/compare.cjs` 可检查左右双图、两侧拖动、八桥选点，以及手机逐站实拍和看图后的返回进度。也可通过 `ATLAS_URL` 对发布地址运行同一测试。

八站依次为保吉利桥、胡厢使桥、唐家桥、通利桥、朱马交桥、众安桥、苏军桥（青石桥）和积庆桥。「看桥上这一刻」将人物定位在桥面，「古图桥位」对读宋图所载桥名与今名。页面支持键盘、触屏和减少动态效果偏好。下载本仓库后，可直接用浏览器打开 `index.html`。

首页的「双桥转角」可直接定位到两处桥头，再按「继续步行」看人物转向。[胡厢使桥到唐家桥](https://goy123456.github.io/pingjiang-atlas/#walk-H02/w800) · [通利桥到朱马交桥](https://goy123456.github.io/pingjiang-atlas/#walk-H04/tl485)

页首的「返回」会回到刚才访问的位置，从外部链接进入时可返回八桥全览。「双桥鸟瞰图」可从任一站打开。点图中的胡厢使桥或唐家桥即可进入步行地图，近景桥名、札记中的桥名和宋图桥位也可直接选站。[打开双桥鸟瞰图](https://goy123456.github.io/pingjiang-atlas/?map=bird#eight)

## 逐站步行的照片

八站均在步行页首屏展示实拍。点照片可放大、查看拍摄位置、日期与署名，再返回刚才的步行进度。「桥身原照」直达资料来源刊载的具名照片，「宋图局部」展示这座桥在原扫描中的位置。[从保吉利桥看起](https://goy123456.github.io/pingjiang-atlas/#walk-H01/w1000)

下表的沿途实拍保留原画幅，等比缩小并转为 WebP。拍摄位置取自摄影文件所载坐标，与桥位的距离为近似值。胡厢使桥和青石桥的桥身另经具名照片核对。

| 站点 | 画面与拍摄日期 | 摄影者与许可 |
|---|---|---|
| 保吉利桥 | 桥南的摇橹船，2019-11-04 | [Xiquinho Silva 原作](https://commons.wikimedia.org/wiki/File:66660-Suzhou_(49177047237).jpg) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| 胡厢使桥 | 桥拱和桥额，2012-01-04 | [Kevin A. McGill 原作](https://commons.wikimedia.org/wiki/File:A_stone_arch_bridge_in_Pingjiang_Road,_Suzhou.jpg) · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) |
| 唐家桥 | 双桥旁的摇橹船，2015-09-24 | [Zossolino 原作](https://commons.wikimedia.org/wiki/File:2015-09-24-154450_-_Bootskan%C3%A4le_in_Souzhou.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 通利桥 | 桥东南的临河茶座，2014-09-21 | [song songroov 原作](https://commons.wikimedia.org/wiki/File:Gusu,_Suzhou,_Jiangsu,_China_-_panoramio_(49).jpg) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 朱马交桥 | 桥南的夜航船，2019-11-03 | [Xiquinho Silva 原作](https://commons.wikimedia.org/wiki/File:66506-Suzhou_(49171522671).jpg) · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| 众安桥 | 桥头的石岸与街巷，2016-01-10 | [song songroov 原作](https://commons.wikimedia.org/wiki/File:Gusu,_Suzhou,_Jiangsu,_China_-_panoramio_(148).jpg) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 苏军桥（青石桥） | 桥栏与石拱，2016-06-05 | [song songroov 原作](https://commons.wikimedia.org/wiki/File:Gusu,_Suzhou,_Jiangsu,_China_-_panoramio_(265).jpg) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 积庆桥 | 桥南的水巷与茶招，2015-05-31 | [song songroov 原作](https://commons.wikimedia.org/wiki/File:Gusu,_Suzhou,_Jiangsu,_China_-_panoramio_(134).jpg) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |

「桥身原照」按桥名选用苏州市志办第 87 至 95 条的资料照。众安桥与苏军桥分别链接到带有「众安桥」「青石桥」题字的苏州市旅游咨询中心照片。[市志办图文](https://dfzb.suzhou.gov.cn/dfzb/szdq/201811/93f014f81a794a7292a8b29a427149d0.shtml) · [名城苏州原刊](https://news.2500sz.com/doc/2022/06/09/859937.shtml)

## 地图里的沿途旧影

人物接近下列地点时，旧照从图上的河岸一侧逐渐显现。地图中只标年代。点照片看原幅，展开「照片出处」可读拍摄地点、人物与馆藏记录，返回后接着走。人物、桥名和河名绘制在照片之上。

| 步行位置 | 旧影及其与该处的关系 |
|---|---|
| 白塔东路起步处 | 樱井一郎的《水都苏州》刊于 1927 年 5 月。两岸石阶、小船和石拱桥引出苏州的水路生活，原刊未记具体河段。地图沿原照屋顶轮廓淡去天空，放大可看完整画幅。[东洋文库原册](https://app.toyobunko-lab.jp/s/main/document/22ee8de9-ce31-71b3-7c2b-3220916c04b4) · [名古屋市美术馆作品目录 I-70](https://art-museum.city.nagoya.jp/data/h29_nenpo.pdf#page=21) |
| 保吉利桥 | 从路线北端看苏州全城。1945 年 4 月 28 日的航片可辨认护城河和古城轮廓。美国国家档案馆 RG 373，ON 23143，TV-104。[出版图版，第 13 页](https://supress.sites-pro.stanford.edu/sites/supress/files/media/file/7235_Introduction.pdf#page=13) |
| 胡厢使桥桥心 | 走到桥心时，2012 年原色实拍的拱脚、拱顶与图上的过河位置对齐，水面倒影与两岸的边缘逐渐显现。[走到桥心](https://goy123456.github.io/pingjiang-atlas/#walk-H02/w730) |
| 胡厢使桥与唐家桥的转角 | 《电通》1935 年 10 月 1 日封面刊有唐纳与《都市风光》演员合影。唐纳出生于附近的胡厢使巷。另附市志办刊载的八十年代胡厢使桥实景。[画报封面](https://commons.wikimedia.org/wiki/File:1935年電通公司出品音樂喜劇電影《都市風光》劇組主要演員合影.png) · [桥景图注](https://dfzb.suzhou.gov.cn/dfzb/szdq/201811/93f014f81a794a7292a8b29a427149d0.shtml) |
| 通利桥西侧的菉葭巷 | 洪宅后门曾由一座廊桥通往菉葭巷。赛金花曾住在这所宅子里，与魏斯炅的合影于 1918 年摄于上海。[照片原件](https://commons.wikimedia.org/wiki/File:Sjh.jpg) · [方志中的洪宅与廊桥](https://dfzb.suzhou.gov.cn/dfzb/fzxh/200912/fcaa7c53291743898d7c6d94edf59584.shtml) |
| 众安桥西侧的悬桥巷 | 历史学家顾颉刚的家在巷里的顾家花园。展示的肖像摄于 1924 年，拍摄地点未载。[肖像原件](https://commons.wikimedia.org/wiki/File:Gu_Jiegang_in_1924.jpg) · [顾家花园走访](https://news.pku.edu.cn/bdrw/137-109427.htm) |
| 积庆桥与大儒巷口 | 路线终点展示苏州古城的水上交通。约 1890 至 1923 年间，船夫撑篙穿过一座城内水门。馆藏未载水门名。[美国国会图书馆藏照片](https://www.loc.gov/pictures/item/96514424/) |

## 资料与署名

- **古今对照的原图。** 左侧沿用用户提供、原项目已发布的高清《平江图》。原始扫描件为 12,540 × 18,448 像素，北朝上，图底有 National Library of Australia 馆印。此前发布版据这幅扫描图分级生成图块。项目尚未核实这件扫描件的具体馆藏条目或开放许可。
- **八桥定位。** 古图上八处桥形中心由项目人工判读，以扫描图左上角为原点；现代桥位按项目的 OpenStreetMap 坐标底图标绘。双图联动依赖八个对应点，桥位之间的对应为近似值。街巷、河岸、房舍和两图比例均不宜据此逐点量测。
- **桥位札记。** 地名及河街关系依据苏州市志办第 87–89、91–95 条。札记里的「古图桥位」是按项目核读位置转绘的方位示意，横向间距有所放大。中央研究院历史语言研究所另藏《平江图》拓本，可供参阅。[市志办《平江河上的老桥》](https://dfzb.suzhou.gov.cn/dfzb/szdq/201811/93f014f81a794a7292a8b29a427149d0.shtml) · [中研院馆藏条目](https://museum.sinica.edu.tw/collection/5/item/390/)
- 现代地图使用 © OpenStreetMap contributors 的数据。`atlas/basemap.js` 包含用于绘图的几何数据；底图数据依 ODbL 1.0 提供。步行线与屋面、铺地图案经项目整理绘制。[OpenStreetMap 署名与许可](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)
- `media/pingjiang-river.webp` 为 Michael Edward Meadows 拍摄，刊于 Huang 与 Meadows 的《Land》论文（2025）图 4。图中右侧为平江路，远处为胡厢使桥。本站裁去白边、缩小并转换为 WebP，供札记与照片查看器使用。影像依 CC BY 4.0 提供。[原论文与图注](https://www.mdpi.com/2073-445X/14/4/778#fig_body_display_land-14-00778-f004) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- `media/huxiangshi-2012.webp` 源自 Kevin A. McGill（kevinmcgill）于 2012 年 1 月 4 日拍摄的 *A stone arch bridge in Pingjiang Road, Suzhou*。原页注明平江路，本站依据桥额与志办配图辨认桥名。全幅缩小并转换为 WebP。步行图按两侧拱脚与拱顶配置照片局部的位置与比例，桥身使用制图侧立面。桥心显示原色河岸与倒影，远离桥心时只留略带暖调的拱石。照片及地图中的改作依 CC BY-SA 2.0 共享。[照片原件及作者信息](https://commons.wikimedia.org/wiki/File:A_stone_arch_bridge_in_Pingjiang_Road,_Suzhou.jpg) · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)
- 步行人物使用项目已有的两个方向的像素人物。其余照片出处随各桥札记提供。
- 双桥鸟瞰图沿用项目原创矢量图，按图稿标注的两个桥面位置设置跳转点。街河关系据志办第 93、94 条与 OpenStreetMap 定位，房舍、树影和桥形为制图示意。
