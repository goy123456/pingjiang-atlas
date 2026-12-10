(() => {
  'use strict';
  const gazetteerImages = 'https://dfzb.suzhou.gov.cn/szdoc/szsdfz/resource/attached/';
  const tourismImages = 'https://news.2500sz.com/uploadfiles/202206/09/';
  const gazetteer = 'https://shizhiku.com/p/detail/wp99fa5ac4b8/';
  const archivalSources = {
    H02: ['1980 年代桥照', gazetteerImages+'20181127163457_9994.jpg'],
    H04: ['1950 年代菉葭巷图录', gazetteer+'#:~:text=50年代河道未填塞前的菉葭巷河景'],
    H06: ['1990 年代顾家花园河景', gazetteerImages+'20181127163416_5501.jpg'],
    H08: ['1950 年代大儒巷图录', gazetteer+'#:~:text=大儒巷河景']
  };
  const originals = {
    H01:gazetteerImages+'20181128091446_7035.jpg',
    H02:gazetteerImages+'20181128091354_2874.jpg',
    H03:gazetteerImages+'20181128091305_1473.jpg',
    H04:gazetteerImages+'20181128091241_6069.jpg',
    H05:gazetteerImages+'20181128091201_6552.jpg',
    H06:tourismImages+'2022060914164687297316.jpg',
    H07:tourismImages+'2022060914164634489522.jpg',
    H08:gazetteerImages+'20181127164854_2856.jpg'
  };
  const commons = name => 'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(name.replaceAll(' ','_'));
  const photographers = {
    silva:{author:'Xiquinho Silva',licence:'CC BY 2.0',licenceUrl:'https://creativecommons.org/licenses/by/2.0/'},
    song:{author:'song songroov',licence:'CC BY 3.0',licenceUrl:'https://creativecommons.org/licenses/by/3.0/'},
    zossolino:{author:'Zossolino',licence:'CC BY-SA 4.0',licenceUrl:'https://creativecommons.org/licenses/by-sa/4.0/'}
  };
  const riverside = (station, title, description, date, photographer, file) => ({
    src:'media/approach-'+station+'.webp',title,description,date,...photographers[photographer],source:commons(file)
  });
  const panoramio = n => 'Gusu, Suzhou, Jiangsu, China - panoramio ('+n+').jpg';
  const scenes = {
    H01:riverside('H01','保吉利桥南的摇橹船','两艘摇橹船在平江河上相遇。照片标注的拍摄位置在保吉利桥以南约 40 米。','2019-11-04','silva','66660-Suzhou (49177047237).jpg'),
    H02:{src:'media/huxiangshi-2012.webp',title:'胡厢使桥的石拱',description:'从临水一侧看桥拱和桥额。原照标注平江路，项目依据桥额与地方志配图辨认为胡厢使桥。',date:'2012-01-04',author:'Kevin A. McGill',source:commons('A stone arch bridge in Pingjiang Road, Suzhou.jpg'),licence:'CC BY-SA 2.0',licenceUrl:'https://creativecommons.org/licenses/by-sa/2.0/'},
    H03:riverside('H03','双桥旁的摇橹船','摇橹船从石栏旁经过。照片标注的位置在唐家桥以西约 20 米，靠近与胡厢使桥相接的桥头。','2015-09-24','zossolino','2015-09-24-154450 - Bootskanäle in Souzhou.jpg'),
    H04:riverside('H04','通利桥东南的临河茶座','蓝色阳伞沿石岸排开。照片标注的位置在通利桥东南约 27 米。','2014-09-21','song',panoramio(49)),
    H05:riverside('H05','朱马交桥南的夜航船','船从沿河白墙旁驶过。照片标注的位置在朱马交桥以南约 35 米。','2019-11-03','silva','66506-Suzhou (49171522671).jpg'),
    H06:riverside('H06','众安桥旁的河街','行人沿着店面和石岸之间的窄路走过。照片标注的位置在众安桥东北约 10 米。','2016-01-10','song',panoramio(148)),
    H07:riverside('H07','青石桥的石拱','镜头正对石拱、桥栏和临河木楼。照片标注的位置在苏军桥以南约 5 米，项目据地理位置与具名照片中的桥栏辨认。','2016-06-05','song',panoramio(265)),
    H08:riverside('H08','积庆桥南的水巷','临水的老墙上悬着一方“茶”字招牌。照片标注的位置在积庆桥以南约 26 米。','2015-05-31','song',panoramio(134))
  };
  function scroll(st) {
    return {
      src:'static/media/ancient-tiles-v1/'+st.id+'.jpg', title:'宋图中的'+st.song,
      description:'《平江图》原扫描局部。图中央是项目据图判读的'+st.song+'桥位，今名'+st.name+'。',
      source:'?focus='+st.id+'#eight'
    };
  }
  window.eightWalkPictures = {scenes,originals,archivalSources,scroll};
})();
