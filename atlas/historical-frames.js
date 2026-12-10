// Coordinates use the walk map's local projection, shared with geometry.js.
const pingjiangBook = 'https://library.usts.edu.cn/info/1072/1527.htm';
const pingjiangCatalogue = 'https://shizhiku.com/p/detail/wp99fa5ac4b8/';
const pingjiangGazetteerArticle = 'https://dfzb.suzhou.gov.cn/dfzb/szdq/201811/93f014f81a794a7292a8b29a427149d0.shtml';
window.eightHistoricalFrames = [
  {
    id: 'water-city-1927',
    xy: [357.1,375.66],
    placement: 'departure',
    side: 1,
    radius: 9,
    title: '水都苏州',
    date: '1927 年刊',
    src: 'media/archive-water-city-1927.webp',
    crop: [0,.08,1,.74],
    skyline: [[0,-.05],[.18,-.05],[.23,.035],[.39,.065],[.45,.24],[.56,.24],[.57,.22],[.71,.24],[.73,.09],[.81,-.015],[1,-.05]],
    walkNote: '从白塔东路出发。岸边浮现的是原刊未记桥名的苏州河街。',
    caption: '路线开场的这张苏州河街旧照里，小船泊在石阶旁，沿河人家之间架着一座石拱桥。原刊未记桥名和河段。',
    credit: '樱井一郎摄，《亚东印画辑》第 34 回，1927 年 5 月刊。地图取原照局部，点开放大可看原幅。',
    source: 'https://app.toyobunko-lab.jp/s/main/document/22ee8de9-ce31-71b3-7c2b-3220916c04b4',
    relatedSource: 'https://art-museum.city.nagoya.jp/data/h29_nenpo.pdf#page=21',
    relatedLabel: '名古屋市美术馆作品目录 ↗',
    licence: '公共领域',
    licenceUrl: 'https://commons.wikimedia.org/wiki/File:亜東印画輯_02_168_%22水都蘇州（南支）%22.jpg#Licensing'
  },
  {
    id: 'huxiangshi-1980s', walkStation: 'H02', title: '胡厢使桥', date: '1980 年代',
    xy: [399.27015625,499.537890625], radius: 12, registeredBridge: 'H02',
    src: 'media/archive-huxiangshi-1980s.webp',
    caption: '从河面望向胡厢使桥，石栏与两侧拱脚清晰可见。地图取原照桥拱与河岸局部，放大可看完整照片。',
    credit: '苏州市地方志编纂委员会办公室《平江河上的老桥》，2018 年刊载。原图注记为摄于八十年代。',
    source: pingjiangGazetteerArticle+'#:~:text=胡厢使桥（摄于80年代）',
    relatedSource: 'https://dfzb.suzhou.gov.cn/szdoc/szsdfz/resource/attached/20181127163457_9994.jpg',
    relatedLabel: '市志办原图 ↗'
  },
  {
    ...window.eightWalkPictures.scenes.H03,
    id: 'twin-boats-2015', xy: [406.01,500.98], radius: 6, side: -1,
    waterPoint: [400,508], waterSpan: 4.6,
    date: '2015 年', thumb: 'media/archive-twin-boats-2015.webp', cutout: true,
    caption: '木船靠近双桥的石埠，掌橹人站在蓝花布舱篷旁。拍摄坐标在唐家桥以西约 20 米。',
    credit: 'Zossolino 摄于 2015 年 9 月 24 日。地图沿船篷、船工和船舷取出彩色局部。局部依 CC BY-SA 4.0 共享。'
  },
  {
    id: 'lujia-1950s', walkStation: 'H04', title: '菉葭巷河与洪宅后门廊桥', date: '1950 年代',
    xy: [410,599.37], waterside: 'lujia', radius: 9, src: 'media/archive-lujia-1950s.webp',
    caption: '通利桥西接菉葭巷。旧照记录了填河前的巷内水道与洪钧故居后门廊桥。地图沿今天的巷边接入廊桥，示意这一段旧水巷。',
    credit: '苏州市平江区地方志编纂委员会编《平江区志》上册「古城旧影」，图版 179。摄影者及确切年份未载。',
    source: pingjiangBook, relatedSource: pingjiangCatalogue, relatedLabel: '原书图录 ↗'
  },
  {
    id: 'gujia-1990s', walkStation: 'H06', title: '平江河顾家花园段', date: '1990 年代',
    xy: [431.77,667.91], waterside: 'gujia', radius: 13, src: 'media/archive-gujia-1990s.webp',
    caption: '旧照摄于众安桥附近的平江河顾家花园段。岸边有人俯身，水阶沿着白墙伸向河面。地图借这一段岸线呈现照片里的水阶。',
    credit: '苏州市地方志编纂委员会办公室《平江河上的老桥》，2018 年刊载。原图注记为摄于九十年代。',
    source: pingjiangGazetteerArticle+'#:~:text=顾家花园段',
    relatedSource: 'https://dfzb.suzhou.gov.cn/szdoc/szsdfz/resource/attached/20181127163416_5501.jpg',
    relatedLabel: '市志办原图 ↗'
  },
  {
    ...window.eightWalkPictures.scenes.H07,
    id: 'sujun-arch-2016', xy: [457.62,784.94], radius: 7, side: -1, registeredBridge: 'H07',
    date: '2016 年', thumb: 'media/archive-sujun-arch-2016.webp', cutout: true,
    caption: '从桥南望向青石桥，石栏下的圆拱框住对岸的木窗。拍摄坐标在苏军桥桥心以南约 5 米。',
    credit: 'song songroov 摄于 2016 年 6 月 5 日。地图沿石栏、拱门与水面取出彩色局部。',
    relatedSource: 'https://dfzb.suzhou.gov.cn/dfzb/szdq/201811/93f014f81a794a7292a8b29a427149d0.shtml#:~:text=88苏军桥',
    relatedLabel: '方志里的苏军桥 ↗'
  },
  {
    id: 'pan-gate-2012', xy: [470.2,784.45], radius: 12, side: 1,
    date: '2012 年', title: '卫道观前潘宅门前', src: 'media/archive-pan-gate-2012.webp',
    walkNote: '这里是卫道观前。照片里的潘宅在苏军桥东偏北约 70 米。',
    caption: '沿卫道观前向东，潘宅的石库门和白墙临着石板路。照片摄于宅外，地图在巷口提示这处宅子。',
    credit: '猫猫的日记本摄于 2012 年 3 月 11 日，原幅等比缩小。地图淡化边缘，局部依 CC BY-SA 3.0 共享。',
    source: 'https://commons.wikimedia.org/wiki/File:Former_Residence_of_Pan_Linzhao_2012-03_01.JPG',
    locationSource: 'https://english.suzhou.gov.cn/szsenglish/szgzbs/201611/a76840f4a55f4b90b406c7e69a66815a.shtml',
    licence: 'CC BY-SA 3.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/3.0/'
  },
  {
    id: 'daru-1950s', walkStation: 'H08', title: '填河前的大儒巷', date: '1950 年代',
    xy: [460,839.3], waterside: 'daru', radius: 10, src: 'media/archive-daru-1950s.webp',
    walkNote: '过积庆桥向西进入大儒巷。旧照中，水道紧挨着巷里的民居。',
    caption: '积庆桥西接大儒巷。照片里可见填河前的巷内河道、沿岸房屋与石岸。地图顺着现今巷道的走向接入老照片里的石岸。',
    credit: '苏州市平江区地方志编纂委员会编《平江区志》上册「古城旧影」，图版 178。摄影者及确切年份未载。',
    source: pingjiangBook, relatedSource: pingjiangCatalogue, relatedLabel: '原书图录 ↗'
  },
  {
    id: 'guanqian-street-1927', xy: [454.782,840.201], radius: 8, side: -1,
    companion: true,
    date: '1927 年刊', title: '观前街的挑水人', src: 'media/archive-guanqian-1927.webp',
    crop: [0,.16,1,.77],
    walkNote: '走到大儒巷口了。沿巷往西可到观前街，收尾这张旧照拍在那里。',
    caption: '挑水人走在石板路上，头顶挂着「瑞裕」「松萝」茶招。招牌和当年茶号广告可将画面定位到观前街中段。大儒巷西至临顿路，再往西即是观前街。',
    credit: '《亚东印画辑》第 34 回第 3 图，1927 年 5 月刊，原题《蘇州の街（南支）》。摄影者未详。地图取原照局部，点开放大可看原幅。',
    source: 'https://app.toyobunko-lab.jp/s/main/document/22ee8de9-ce31-71b3-7c2b-3220916c04b4',
    relatedSource: 'https://ascdc.digitalarchives.tw/collection_8064981.html',
    relatedLabel: '1929 年汪瑞裕茶号广告 ↗',
    locationSource: 'https://dfzb.suzhou.gov.cn/dfzb/szdq/202512/613455ea0602466e80b22a7d26818cb4.shtml',
    licence: '公共领域', licenceUrl: 'https://commons.wikimedia.org/wiki/Special:Redirect/page/117791835'
  }
];
