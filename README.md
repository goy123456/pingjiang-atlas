# 八桥水巷

沿苏州平江河从白塔东路步行至大儒巷。首页打开八座桥的古今对照，选一座桥可进入该站，也可从保吉利桥出发连走八站。[进入八桥古今对照](https://goy123456.github.io/pingjiang-atlas/#eight)

## 两个全览入口

- **八桥古今对照**（`#eight`）是长期保留的首页。左侧展示原项目《平江图》扫描图，右侧展示现代平江河街地图，两图依八座桥的位置联动。读者在这里查看同一桥位在两张图上的名称与周边河街。[打开古今对照](https://goy123456.github.io/pingjiang-atlas/#eight)
- **八桥步行总图**（`?layout=walk#eight`）提供现代地图上的整条步行路线，供选站、辨方向和进入小人步行近景使用。[打开步行总图](https://goy123456.github.io/pingjiang-atlas/?layout=walk#eight)

后续改版须保留古今对照的默认入口、原图和双图联动。单底图步行总图、桥位示意和双桥鸟瞰各有独立用途与入口。调整导航或首页布局时，需分别从上述两个地址进入，核对选站和返回后的地图。

在已安装 Playwright 和 Chromium 的开发环境中，运行 `node --test tests/compare.cjs` 可检查左右双图、两侧拖动、八桥选点，以及手机逐站实拍和看图后的返回进度。也可通过 `ATLAS_URL` 对发布地址运行同一测试。

八站依次为保吉利桥、胡厢使桥、唐家桥、通利桥、朱马交桥、众安桥、苏军桥（青石桥）和积庆桥。点进度条右侧的「⋯」可选择「到桥上」或切换连走模式。展开「古图与出处」可对读宋图桥名与今名，查看桥身原照和宋图局部。页面支持键盘、触屏和减少动态效果偏好。下载本仓库后，可直接用浏览器打开 `index.html`。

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

## 步行地图中的照片

走近下列四处，黑白旧照会在步行地图上随人物的位置显现。连续步行经过转角、照片本会很快消失时，人物会在原地稍停，留出约 2.5 秒看清画面。地图上只标年代，点照片可看完整画幅和出处，关图后仍在原处。这四站的「⋯」菜单中，「走到旧照处」可以直接将人物定位到显影位置，右栏同时展示本站实拍。

| 步行位置 | 旧照中的地点 | 来源 |
|---|---|---|
| [胡厢使桥](https://goy123456.github.io/pingjiang-atlas/#walk-H02/w730) | 八十年代的胡厢使桥。照片里的两侧拱脚与拱顶对准步行图上的桥位。 | [苏州市志办，胡厢使桥原照](https://dfzb.suzhou.gov.cn/szdoc/szsdfz/resource/attached/20181127163457_9994.jpg) |
| [通利桥西，菉葭巷](https://goy123456.github.io/pingjiang-atlas/#walk-H04/w200) | 五十年代，洪钧故居的后门廊桥横跨菉葭巷河。地图沿通利桥以西的巷道接入廊桥。 | [《平江区志》上册「古城旧影」图录](https://shizhiku.com/p/detail/wp99fa5ac4b8/#:~:text=50年代河道未填塞前的菉葭巷河景) |
| [众安桥旁，顾家花园段](https://goy123456.github.io/pingjiang-atlas/#walk-H06/w620) | 九十年代的平江河顾家花园段。照片里石岸和水阶的下缘接到地图的水陆交界处。 | [苏州市志办，顾家花园段原照](https://dfzb.suzhou.gov.cn/szdoc/szsdfz/resource/attached/20181127163416_5501.jpg) |
| [积庆桥西，大儒巷](https://goy123456.github.io/pingjiang-atlas/#walk-H08/w840) | 五十年代填河前的大儒巷，民居尚临水而建。照片里的石栏顺着今天大儒巷的走向向西延伸。 | [苏州科技大学图书馆《平江区志》电子版](https://library.usts.edu.cn/info/1072/1527.htm) |

地图取廊桥两端、水阶折点和石栏柱脚与今图相接，保留接点前方的巷面和河面。三处衔接示意旧照与今日地形的关系，原图注未记精确机位。点开均可看全幅，年代取自原图注。菉葭巷和大儒巷两张分别对应 2006 年《平江区志》上册电子版的图像文件 179、178。这四幅档案照片的出处均未标注开放许可。[市志办《平江河上的老桥》](https://dfzb.suzhou.gov.cn/dfzb/szdq/201811/93f014f81a794a7292a8b29a427149d0.shtml) · [《平江区志》书目](https://ci.nii.ac.jp/ncid/BA88996053)

| 沿途其他照片 | 画面与出处 |
|---|---|
| 白塔东路起点 | 《水都苏州》里，船泊在临河石阶旁。刊物没有记录桥名，这张照片用在步行开场。[原册](https://app.toyobunko-lab.jp/s/main/document/22ee8de9-ce31-71b3-7c2b-3220916c04b4) · [樱井一郎作品目录 I-70](https://art-museum.city.nagoya.jp/data/h29_nenpo.pdf#page=21) |
| 唐家桥 | Zossolino 在双桥附近拍到的船工与木船。地图沿船篷和船身取出局部，置于桥南河面；这是场景示意，取景坐标在桥西约 20 米。[走到唐家桥](https://goy123456.github.io/pingjiang-atlas/#walk-H03/w179) · [2015 年原照](https://commons.wikimedia.org/wiki/File:2015-09-24-154450_-_Bootskan%C3%A4le_in_Souzhou.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| 苏军桥 | 圆拱下可望见对岸的木窗。局部取自 song songroov 2016 年在桥南的照片。[走到苏军桥](https://goy123456.github.io/pingjiang-atlas/#walk-H07/w452) · [原照](https://commons.wikimedia.org/wiki/File:Gusu,_Suzhou,_Jiangsu,_China_-_panoramio_(265).jpg) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| 卫道观前巷口 | 苏军桥东偏北约 70 米的潘宅。2012 年 3 月 11 日，猫猫的日记本从巷内拍下门楼及沿街白墙。地图将全幅等比缩小、边缘淡出。[走进卫道观前](https://goy123456.github.io/pingjiang-atlas/#walk-H07/w1000) · [原作](https://commons.wikimedia.org/wiki/File:Former_Residence_of_Pan_Linzhao_2012-03_01.JPG) · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| 观前街 | 1927 年刊《亚东印画辑》第 34 回中的街景，留作大儒巷向西通往观前街的延伸阅读。图中的「瑞裕」「松萝」招牌可与当年广告比对。[原图与公版记录](https://commons.wikimedia.org/wiki/Special:Redirect/page/117791835) · [茶号广告](https://ascdc.digitalarchives.tw/collection_8064981.html) |

## 水巷对照

[打开雨巷与柳荫](https://goy123456.github.io/pingjiang-atlas/?photo=waterlane#eight)。拖动分界线或用方向键对照两幅画面，点下方的图名可单独看完整照片。

- 雨巷（`media/lane-rain.jpg`）为比尔·霍克（Bill Hocker）1988 年拍摄的苏州水巷。以撑伞人、左岸两艘船、屋墙和枝干核对[作者作品集第 3303 号《Smaller Canal》](https://billhocker.com/album.php?id=3303)。投稿图片与作者展示版本取景边界略有差别。
- 柳荫（`media/lane-willow.jpg`）由项目方提供，摄影者与拍摄日期待核。两张均按收到的文件原样保存，分界线仅在浏览时遮挡部分画面。

2026 年 12 月 15 日核对。作者图注只注明苏州，具体河段及两图是否同机位待核。这组照片独立展示，不计入四处已定位旧影。未查到公开转载许可，署名与来源不代表开放授权。

## 资料与署名

- **古今对照的原图。** 左侧沿用用户提供、原项目已发布的高清《平江图》。原始扫描件为 12,540 × 18,448 像素，北朝上，图底有 National Library of Australia 馆印。此前发布版据这幅扫描图分级生成图块。项目尚未核实这件扫描件的具体馆藏条目或开放许可。
- **八桥定位。** 古图上八处桥形中心由项目人工判读，以扫描图左上角为原点；现代桥位按项目的 OpenStreetMap 坐标底图标绘。双图联动依赖八个对应点，桥位之间的对应为近似值。街巷、河岸、房舍和两图比例均不宜据此逐点量测。
- **桥位札记。** 地名及河街关系依据苏州市志办第 87–89、91–95 条。札记里的「古图桥位」是按项目核读位置转绘的方位示意，横向间距有所放大。中央研究院历史语言研究所另藏《平江图》拓本，可供参阅。[市志办《平江河上的老桥》](https://dfzb.suzhou.gov.cn/dfzb/szdq/201811/93f014f81a794a7292a8b29a427149d0.shtml) · [中研院馆藏条目](https://museum.sinica.edu.tw/collection/5/item/390/)
- 现代地图使用 © OpenStreetMap contributors 的数据。`atlas/basemap.js` 包含用于绘图的几何数据；底图数据依 ODbL 1.0 提供。步行线与屋面、铺地图案经项目整理绘制。[OpenStreetMap 署名与许可](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)
- `media/pingjiang-river.webp` 为 Michael Edward Meadows 拍摄，刊于 Huang 与 Meadows 的《Land》论文（2025）图 4。图中右侧为平江路，远处为胡厢使桥。本站裁去白边、缩小并转换为 WebP，供札记与照片查看器使用。影像依 CC BY 4.0 提供。[原论文与图注](https://www.mdpi.com/2073-445X/14/4/778#fig_body_display_land-14-00778-f004) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- 右栏的 2012 年胡厢使桥全幅彩照由 Kevin A. McGill（kevinmcgill）于 1 月 4 日拍摄，等比缩小并转换为 WebP。原页注明平江路，本站依据桥额与市志办配图辨认桥名。[原作及作者](https://commons.wikimedia.org/wiki/File:A_stone_arch_bridge_in_Pingjiang_Road,_Suzhou.jpg) · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)
- 步行人物使用项目已有的两个方向的像素人物。其余照片出处随各桥札记提供。
- 双桥鸟瞰图沿用项目原创矢量图，按图稿标注的两个桥面位置设置跳转点。街河关系据志办第 93、94 条与 OpenStreetMap 定位，房舍、树影和桥形为制图示意。
