(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const guide = window.eightGuide, stations = guide.stations, routes = window.eightWalkGeometry.stations;
  const pictures = window.eightWalkPictures;
  const oldViews=new Map((window.eightHistoricalFrames || []).filter(frame=>frame.walkStation)
    .map(frame=>[frame.walkStation,frame]));
  const canvas = $('map'), ctx = canvas.getContext('2d', {alpha:false});
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.min(1, Math.max(0,x));
  const names = stations.map(s => s.id);
  const photos = {
    river:{file:'pingjiang-river.webp',title:'沿河远眺',caption:'从平江河望胡厢使桥，右侧是平江路。Michael Edward Meadows 摄，2025 年刊载，拍摄日期未载。原图裁去白边并转为 WebP。',source:guide.photoSource,licence:'CC BY 4.0',licenceUrl:'https://creativecommons.org/licenses/by/4.0/'},
    arch:{file:'huxiangshi-2012.webp',title:'胡厢使桥的近侧拱圈',caption:'Kevin A. McGill 摄于 2012 年 1 月 4 日。原图标注平江路，编者据桥额及志办照片辨认为胡厢使桥。地图从原照裁出拱石，在桥面一侧示意立面。裁切和变形后的图像依同一许可共享。',source:'https://commons.wikimedia.org/wiki/File:A_stone_arch_bridge_in_Pingjiang_Road,_Suzhou.jpg',licence:'CC BY-SA 2.0',licenceUrl:'https://creativecommons.org/licenses/by-sa/2.0/'}
  };
  let index = 0, p = 0, phase = 'walk', tour = false, overview = true, playing = false;
  let loaded = false, last = 0, frame = 0, contentKey = '', lastHashStep = -1, view = {};
  let flight = null, flightFrame = 0, reading = new URLSearchParams(location.search).get('view')==='history'?'history':'walk';
  let panel=null,displayedPanel=null;
  let overviewLayout='compare',compareFocus=null,comparison=null,pendingCompare=null;
  let applyingComparison=false;
  const renderLoadedPhoto=()=>{if(!playing)render();};
  const historical = window.eightNearbyHistory.create($('nearby-history'),window.eightHistoricalFrames || [],openPanel,renderLoadedPhoto);
  const readableStrength=.80, readingTime=2500;
  const riversideIds=new Set([...oldViews.values()].map(frame=>frame.id));
  const viewed=new Set();
  let encounter=null, waitingFor=null, waitTime=0;
  const ramp=t=>{t=clamp(t);return t*t*(3-2*t);};
  function resetReading(){encounter=null;waitingFor=null;waitTime=0;viewed.clear();}
  function beginEncounter(photo,alreadyVisible=false){
    const fadeTime=riversideIds.has(photo?.id)?1900:420;
    encounter=photo?{id:photo.id,fadeTime,age:alreadyVisible?fadeTime:0,clearTime:0,stage:'walking',stageTime:0}:null;
  }
  function photoStrength(id,natural){
    // The connector crosses H02 in reverse before the proper approach.
    // Let the full crossing tell it once. Seeking or picking a stop starts fresh.
    if(viewed.has(id) || (playing && index===0 && phase==='link' &&
       id===oldViews.get('H02')?.id && encounter?.id!==id))return null;
    // The final stop rests beside the stone posts. Keep the full view there.
    if(index===7 && id===oldViews.get('H08')?.id && !motion.matches)
      natural=Math.max(natural,ramp((p-.57)/.21));
    if(!encounter || encounter.id!==id)return playing && !motion.matches?0:natural;
    const e=encounter,{fadeTime}=e;
    if(e.stage==='fade')return e.fadeFrom*(1-ramp(e.stageTime/fadeTime));
    if(e.stage==='leaving')return 0;
    if(e.stage==='read'){
      const rise=motion.matches?1:ramp(e.stageTime/fadeTime);
      return e.readFrom+(1-e.readFrom)*rise;
    }
    if(e.stage==='resume')return 1-(1-natural)*ramp(e.stageTime/fadeTime);
    if(motion.matches)return natural;
    // Distance can change very quickly near a turn. Rate-limit both directions
    // from the last painted pose, never from a speculative render.
    const target=natural*ramp(e.age/fadeTime);
    return Math.max(e.floor??0,Math.min(e.ceiling??1,target));
  }
  const comparing=()=>overview && overviewLayout==='compare';
  const departureIndex=()=>comparing() && compareFocus ? names.indexOf(compareFocus) : 0;
  const active = () => stations[index];
  const readingStation=()=>comparing() && compareFocus ? stations[departureIndex()] : active();
  const route = () => tour ? {...routes[active().id], ...routes[active().id].tour} : routes[active().id];
  function connector() {
    if (index === 0) return [...routes.H01.bank, ...routes.H02.line.slice().reverse().slice(1)];
    return route().onward || null;
  }
  const currentLine = () => phase === 'link' ? connector() : route().line;
  const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
  const length = pts => pts.slice(1).reduce((n,pt,i) => n+distance(pt,pts[i]),0);
  const bridgeFraction=()=>fractionAlong(route().line,routes[active().id].xy);
  function fractionAlong(pts,target) {
    let best=Infinity, bestAlong=0, traveled=0;
    for(let i=1;i<pts.length;i++){
      const a=pts[i-1],b=pts[i],dx=b[0]-a[0],dy=b[1]-a[1],segment=distance(a,b);
      const t=segment?clamp(((target[0]-a[0])*dx+(target[1]-a[1])*dy)/(segment*segment)):0;
      const gap=distance(target,[a[0]+dx*t,a[1]+dy*t]);
      if(gap<best){best=gap;bestAlong=traveled+t*segment;}
      traveled+=segment;
    }
    return bestAlong/(traveled||1);
  }
  function point(pts, fraction) {
    let remaining = clamp(fraction) * length(pts);
    for (let i=1; i<pts.length; i++) {
      const a=pts[i-1], b=pts[i], segment=distance(a,b);
      if (remaining<=segment || i===pts.length-1) {
        const t = clamp(remaining/(segment || 1));
        return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
      }
      remaining-=segment;
    }
    return pts[0];
  }
  function pageURL() {
    const segment = Math.round(p*1000);
    const hash = overview ? '#eight' : '#walk-'+active().id+(segment || tour || phase==='link' ? '/'+(tour?'t':'')+(phase==='link'?'l':'w')+segment : '');
    const url=new URL(location.href);
    url.hash=hash;url.searchParams.delete('bridge');
    if(reading==='history')url.searchParams.set('view','history');else url.searchParams.delete('view');
    if(overview && overviewLayout==='walk')url.searchParams.set('layout','walk');else url.searchParams.delete('layout');
    if(comparing() && compareFocus)url.searchParams.set('focus',compareFocus);else url.searchParams.delete('focus');
    url.searchParams.delete('map');url.searchParams.delete('photo');
    if(panel==='bird')url.searchParams.set('map','bird');
    else if(panel)url.searchParams.set('photo',panel);
    return url;
  }
  const visitDepth=()=>history.state?.atlasDepth||0;
  function save(push=false,fromMap=false) {
    const url=pageURL();
    const keepCamera=comparing() && comparison && !pendingCompare;
    if(location.href===url.href && (push || (!keepCamera && (overview || history.state?.atlasWalkP===p))))return;
    let state=push?{atlasDepth:visitDepth()+1,atlasOverlay:fromMap}:history.state;
    if(keepCamera)state={...state,atlasCompare:comparison.state()};
    if(!overview)state={...state,atlasWalkP:p};
    history[push?'pushState':'replaceState'](state,'',url.href);
  }
  function readHash() {
    const params=new URLSearchParams(location.search);
    overviewLayout=params.get('layout')==='walk'?'walk':'compare';
    compareFocus=names.includes(params.get('focus'))?params.get('focus'):null;
    reading=params.get('view')==='history'?'history':'walk';
    const picture=params.get('photo');
    const parsed = /^#walk-(H0[1-8])(?:\/(t?)(w|l)(\d{1,4}))?$/.exec(location.hash);
    const requested = new URLSearchParams(location.search).get('bridge');
    const key = parsed?.[1] || (!location.hash && names.includes(requested) ? requested : null);
    overview=!key; index=key ? names.indexOf(key) : 0; tour=!!parsed?.[2];
    const photoId=key || (comparing() && compareFocus);
    const stationPicture=photoId && (picture==='scroll'||(picture==='scene' && pictures.scenes[photoId]));
    const knownPicture=Object.hasOwn(photos,picture)||picture==='waterlane'||stationPicture||(photoId && historical.lookup(picture));
    panel=knownPicture?picture:null;
    if(params.get('map')==='bird')panel='bird';
    pendingCompare=comparing()?{focus:compareFocus,snapshot:history.state?.atlasCompare}:null;
    phase=parsed?.[3]==='l' && connector() ? 'link':'walk';
    p=clamp(Number(parsed?.[4] || 0)/1000);
    const exact=history.state?.atlasWalkP;
    if(!overview && Number.isFinite(exact) && Math.round(exact*1000)===Math.round(p*1000))p=clamp(exact);
  }
  function stop() {playing=false; cancelAnimationFrame(frame); last=0; lastHashStep=-1;}
  function fly() {flight = !motion.matches && view.camera ? {from:view.camera, at:performance.now()} : null;}
  function openStation(i, push=true, position=0) {
    if (!(i>=0 && i<stations.length)) return;
    resetReading();
    stop();save();fly();panel=null;overview=false;index=i;p=position;phase='walk';tour=false;
    save(push);render();
  }
  function showOverview(push=true,layout='compare',focus=null) {
    resetReading();
    stop();save();fly();panel=null;overview=true;reading='walk';overviewLayout=layout;compareFocus=focus;
    index=0;phase='walk';p=0;tour=false;
    pendingCompare=comparing()?{focus}:null;
    save(push);render();focusHeading();
  }
  function focusHeading() {
    const title=$('page-title'),intro=title.closest('.intro');
    title.focus({preventScroll:true});
    if(intro.getBoundingClientRect().top<$('atlas-nav').offsetHeight)intro.scrollIntoView({block:'start'});
  }
  function chooseStation(id,position=0) {
    if(!overview&&active().id===id){if(panel)closePanel();return;}
    openStation(names.indexOf(id),true,position);focusHeading();
  }
  function seek(value) {if (!loaded || !Number.isFinite(value)) return;stop();resetReading();overview=false;p=clamp(value);save();render();}
  function text(id, value) {if ($(id).textContent!==value) $(id).textContent=value;}
  function tag(type,content,className) {const node=document.createElement(type);if (content)node.textContent=content;if(className)node.className=className;return node;}
  function link(label,url) {const node=tag('a',label);node.href=url;node.target='_blank';node.rel='noopener';return node;}
  function syncPanels() {
    const stationPicture=panel==='scene'||panel==='scroll';
    const st=readingStation();
    const panelKey=panel && (!overview || compareFocus) ? st.id+'/'+panel : panel;
    if(panelKey===displayedPanel)return;
    displayedPanel=panelKey;
    if(panel!=='bird'&&$('bird-dialog').open)$('bird-dialog').close();
    if(panel!=='waterlane'&&$('lane-dialog').open)$('lane-dialog').close();
    if((!panel||panel==='bird'||panel==='waterlane')&&$('photo-dialog').open)$('photo-dialog').close();
    if(!panel)return;
    if(panel==='waterlane'){showLanePair();return;}
    if(panel==='bird'){if(!$('bird-dialog').open)$('bird-dialog').showModal();return;}
    const oldMap=panel==='scroll',archive=historical.lookup(panel);
    const pic=archive || (oldMap?pictures.scroll(st):panel==='scene'?pictures.scenes[st.id]:photos[panel]);
    $('archive-load-error').hidden=true;
    $('dialog-image').hidden=false;
    $('dialog-image').onerror=archive?()=>{$('archive-load-error').hidden=false;$('dialog-image').hidden=true;}:null;
    $('dialog-image').src=pic.src || 'media/'+pic.file;$('dialog-image').alt=pic.title;
    const dateOnly=Boolean(archive) || panel==='scene';
    text('dialog-title',dateOnly ? pic.date : pic.title);
    const record=$('photo-record');
    record.open=!dateOnly;
    record.classList.toggle('archival',dateOnly);
    let caption=pic.caption || pic.description;
    if(archive)caption=[pic.caption,pic.credit].filter(Boolean).join(' ');
    else if(stationPicture && pic.author)caption=pic.title+'。'+pic.description+' '+pic.author+' 摄于 '+pic.date+'。原照等比缩放并转为 WebP。';
    text('dialog-caption',caption);
    $('dialog-source').href=pic.source;
    $('dialog-source').target=oldMap?'_self':'_blank';
    text('dialog-source',oldMap?'在古今双图中定位 →':'照片出处 ↗');
    $('dialog-licence').hidden=!pic.licence;
    if(pic.licence){
      if(pic.licenceUrl)$('dialog-licence').href=pic.licenceUrl;
      else $('dialog-licence').removeAttribute('href');
      text('dialog-licence',pic.licence);
    }
    const sources=$('archive-sources');
    sources.replaceChildren();
    if(archive?.relatedSource)sources.append(link(archive.relatedLabel || '桥巷档案原图 ↗',archive.relatedSource));
    if(archive?.locationSource)sources.append(link('地点出处 ↗',archive.locationSource));
    sources.hidden=!sources.childElementCount;
    const oldView=oldViews.get(st.id);
    const currentArchive=oldView && archive===oldView;
    $('station-choices').hidden=!stationPicture && !currentArchive;
    $('station-archive').hidden=!oldView;
    $('station-archive').dataset.photo=oldView?'archive-'+oldView.id:'';
    $('station-choices').querySelector('[data-photo="scene"]').hidden=!pictures.scenes[st.id];
    document.querySelector('[data-photo="river"]').parentElement.hidden=stationPicture||dateOnly;
    const closeFrames=archive&&!overview?historical.nearby(view.worldFoot):[];
    const pos=closeFrames.findIndex(hit=>hit.frame===archive);
    $('archive-choices').hidden=pos<0 || closeFrames.length<2;
    if(!$('archive-choices').hidden){
      text('archive-count',(pos+1)+' / '+closeFrames.length);
      $('archive-next').onclick=()=>openPanel('archive-'+closeFrames[(pos+1)%closeFrames.length].frame.id);
    }
    document.querySelectorAll('[data-photo]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.photo===panel)));
    $('photo-dialog').scrollTop=0;
    if(!$('photo-dialog').open)$('photo-dialog').showModal();
  }
  function openPanel(which) {
    if(panel===which)return;
    stop();save();
    const switchPhoto=Boolean(panel && panel!=='bird' && which!=='bird');
    panel=which;save(!switchPhoto,true);render();
  }
  function closePanel(){
    if(history.state?.atlasOverlay && visitDepth()){history.back();return;}
    panel=null;save();render();
  }
  function inspectPhoto(which){openPanel(which);}
  function readerText(type, value, className) {
    const node = tag(type, null, className);
    node.append(window.EightHistory.mentions(value, overview ? null : active().id));
    for(const self of node.querySelectorAll('a[aria-current="location"]'))self.replaceWith(tag('span',self.textContent,'bridge-name'));
    return node;
  }
  function setLinkedText(id,value){
    const node=$(id),key=active().id+'|'+value;
    if(node.dataset.content===key)return;
    node.replaceChildren(window.EightHistory.mentions(value,overview?null:active().id));
    node.dataset.content=key;
  }
  function photo(which) {
    const fig=tag('figure'),button=tag('button',null,'plate-button'),img=tag('img');
    const pic=which==='scene'?pictures.scenes[readingStation().id]:photos[which];
    img.src=pic.src||'media/'+pic.file;img.alt=pic.title;button.type='button';button.setAttribute('aria-label','展开实拍 '+pic.title);
    button.onclick=()=>inspectPhoto(which);button.append(img);
    const caption=which==='scene'?pic.title+' · '+pic.author+' 摄':'从平江河望胡厢使桥 · Michael Edward Meadows 摄';
    fig.append(button,tag('figcaption',caption,'photo-caption'));return fig;
  }
  function showStationPlate(st) {
    const figure=$('station-plate');
    figure.hidden=overview;
    if(overview || figure.dataset.station===st.id)return;
    figure.dataset.station=st.id;
    const scene=pictures.scenes[st.id], image=$('plate-image');
    const update=(pic,mode)=>{
      figure.dataset.picture=mode;
      text('plate-kind',mode==='scene'?pic.author+' 摄':'《平江图》局部');
      text('plate-title',pic.title);
      $('plate-expand').setAttribute('aria-label','放大查看'+pic.title);
      $('plate-scroll').hidden=mode==='scroll';
      image.alt=pic.title;
      image.src=pic.src;
    };
    image.onerror=()=>{
      if(figure.dataset.picture==='scene')update(pictures.scroll(st),'scroll');
    };
    $('plate-original').href=pictures.originals[st.id];
    $('plate-original').setAttribute('aria-label','查看'+st.name+'桥身原照（新窗口）');
    const archiveLink=$('plate-archive');
    if(archiveLink){
      const citation=pictures.archivalSources[st.id];
      archiveLink.hidden=!citation;
      if(citation){
        archiveLink.href=citation[1];
        archiveLink.textContent=citation[0]+' ↗';
      }else archiveLink.removeAttribute('href');
    }
    update(scene||pictures.scroll(st),scene?'scene':'scroll');
  }
  function refreshReader() {
    const focused=comparing() && compareFocus,st=readingStation();
    document.body.classList.toggle('walking',!overview);
    text('eyebrow',comparing()?'苏州 · 古今地图对照':overview?'苏州 · 平江河步行图':'八桥步行　/　第 '+(index+1)+' 站');
    text('page-title',comparing()?'八桥古今全览':overview?'八桥水巷':st.name);
    if(comparing()){
      text('intro-copy',focused?'第 '+(departureIndex()+1)+' 站 · '+st.name+'　'+st.lane:'白塔东路 → 大儒巷　约 3 分钟');
      delete $('intro-copy').dataset.content;
    }else{
      setLinkedText('intro-copy',overview?'白塔东路 → 大儒巷':phase==='link'?'往'+stations[index+1].name:st.lane+' · '+st.river);
    }
    $('lane-pair').hidden=$('old-views').hidden=$('archive-link').hidden=$('departure').hidden=!comparing();
    const playHost=comparing() ? $('departure') : document.querySelector('.transport');
    if($('play').parentElement!==playHost)playHost.prepend($('play'));
    document.title=(overview?'八桥水巷':st.name+' · 八桥水巷')+' · 平江文化图志';
    const body=$('reader-body'), source=$('source-body');body.replaceChildren();source.replaceChildren();
    showStationPlate(st);
    document.querySelector('.reader-tools').hidden=!overview;
    document.querySelector('.plate-actions').hidden=overview;
    $('sources').querySelector('summary').textContent=overview?'查看资料出处':'古图与出处';
    $('sources').open=!overview && reading==='history';
    $('station-history').replaceChildren();
    $('read-walk').setAttribute('aria-pressed',String(reading==='walk'));$('read-history').setAttribute('aria-pressed',String(reading==='history'));
    if (!overview) {
      body.append(readerText('p',st.brief));
      if(reading==='history')$('station-history').append(window.EightHistory.create(st.id));
    } else if (reading==='history') {
      body.append(window.EightHistory.create(overview&&!focused?null:st.id));
    } else if (overview&&!focused) {
      body.append(photo('river'),tag('h2','在桥头辨认水路'),readerText('p','六座桥横跨平江河，唐家桥和朱马交桥则沿平江路跨过东侧的支河。'));
    } else {
      body.append(photo('scene'),tag('h2',st.name),readerText('p',st.note));
    }
    source.append(link(overview&&!focused?'苏州市志办《平江河上的老桥》':'苏州市志办《平江河上的老桥》第 '+st.locator+' 条',guide.gazetteer));
    if(comparing())source.append(tag('p','左图为项目原用的《平江图》高清扫描件，北朝上。八处桥位经图面人工核读，桥与桥之间为近似对应。今图依据 OpenStreetMap 河街数据绘制。'));
    else source.append(tag('p',window.eightScenes.credit));
    if(overview||st.id==='H02') {
      for(const pic of Object.values(photos)){
        const credit=tag('p');credit.append(link(pic.title,pic.source),'。'+pic.caption+' ',link(pic.licence,pic.licenceUrl));source.append(credit);
      }
    }
    if(!overview){
      const refs=tag('p');const named=st.id==='H06'||st.id==='H07';
      refs.append(link(st.id==='H02'?'查看志办所刊 1980 年代原照 ↗':'查看本站照片出处 ↗',named?'https://news.2500sz.com/doc/2022/06/09/859937.shtml':guide.gazetteer+'#:~:text='+encodeURIComponent(st.id==='H02'?'胡厢使桥（摄于80年代）':st.locator+st.name)));source.append(refs);
    }
    $('neighbors').hidden=overview;
    $('overview').setAttribute('aria-current',comparing()?'page':'false');
    $('walk-overview').hidden=!comparing();
    text('directory-title',comparing()?'逐站步行':'沿途八桥');
    for(const [button,offset] of [['prev',-1],['next',1]]){
      const target=stations[(index+offset+stations.length)%stations.length],a=$(button);
      a.href=stationHref(target.id);a.dataset.atlasStation=target.id;
      const previous=offset<0;
      a.textContent=previous?'← '+target.name:target.name+' →';
      a.setAttribute('aria-label',(previous?(index===0?'末站':'上一座'):(index===7?'首站':'下一座'))+'，'+target.name);
    }
    $('more-walk').hidden=overview;
    if(overview)setOptions(false);
    $('photo-switch').hidden=overview||st.id!=='H02'||phase==='link';
    const jump=$('visit-archive');
    if(jump){
      const stop=oldViews.get(st.id);
      jump.hidden=overview || !stop;
      jump.onclick=stop?()=>{
        flight=null;phase='walk';
        if(st.id==='H02')$('expose').checked=true;
        seek(fractionAlong(route().line,stop.xy));
        $('mapbox').scrollIntoView({block:'nearest'});
      }:null;
    }
    $('turn-entries').hidden=!overview;
    $('progress').disabled=overview;$('progress').parentElement.hidden=overview;$('overview-direction').hidden=!overview;
    $('directory').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-current',String(!overview&&i===index)));
  }
  const NS='http://www.w3.org/2000/svg';
  const pins=[];
  function setupStations() {
    const landmarks={H02:'胡厢使桥',H04:'菉葭巷廊桥',H06:'顾家花园水阶',H08:'大儒巷石栏'};
    for(const [id,frame] of oldViews){
      const position=Math.round(1000*fractionAlong(routes[id].line,frame.xy));
      const entry=tag('a'),image=tag('img');
      entry.dataset.atlasStation=id;
      entry.href='#walk-'+id+'/w'+position;
      image.alt='';image.loading='lazy';image.src=frame.src;
      entry.append(image,tag('strong',landmarks[id]||frame.title),tag('span',frame.date));
      $('old-places').append(entry);
    }
    stations.forEach((st,i)=>{
      const b=tag('button');b.type='button';b.dataset.station=st.id;
      b.append(tag('small',String(i+1).padStart(2,'0')),tag('span',st.name),tag('em',st.lane));
      b.onclick=()=>chooseStation(st.id);$('directory').append(b);
      const pin=tag('button');pin.append(tag('small',String(i+1).padStart(2,'0')),tag('span',st.name));pin.type='button';pin.setAttribute('aria-label','走到'+st.name);pin.onclick=()=>chooseStation(st.id);$('pins').append(pin);
      const line=document.createElementNS(NS,'path'),dot=document.createElementNS(NS,'circle');dot.setAttribute('r',2.4);$('leaders').append(line,dot);pins.push({pin,line,dot});
    });
  }
  function easeBetween(value, from, to) {
    const t=clamp((value-from)/(to-from));
    return t*t*(3-2*t);
  }
  function secondJunction(id,foot) {
    const h4=routes.H04,h5=routes.H05;
    const nextToPair=id==='H04'||id==='H05'||(id==='H03'&&phase==='link');
    if(!nextToPair)return null;
    const bend=h4.tour.line[0],mouth=h5.tour.line[0];
    const anchors=[h4.deck[0],bend,mouth,h5.deck[1]];
    // The camera response depends on place so it is identical at a shared endpoint.
    let gap=Infinity;
    for(let i=1;i<anchors.length;i++){
      const a=anchors[i-1],b=anchors[i],dx=b[0]-a[0],dy=b[1]-a[1];
      const along=clamp(((foot[0]-a[0])*dx+(foot[1]-a[1])*dy)/(dx*dx+dy*dy));
      gap=Math.min(gap,distance(foot,[a[0]+along*dx,a[1]+along*dy]));
    }
    const weight=1-easeBetween(gap,3,14),pair=['H04','H05'];
    if(!weight&&(id==='H03'||(id==='H05'&&phase==='link')))return null;
    const before=pt=>p<fractionAlong(currentLine(),pt);
    let caption;
    if(id==='H03')caption='沿平江路向南，前方的通利桥通往菉葭巷。';
    else if(id==='H05'){
      if(phase==='link')caption='走下朱马交桥，沿平江路继续向南。';
      else if(!tour&&before(mouth))caption='沿大柳枝巷向西，到平江路口转向南。';
      else if(before(h5.deck[1]))caption='沿平江路向南，朱马交桥下是大柳枝河。';
      else caption='下了朱马交桥，脚下仍是平江路。';
    }else if(phase==='link'&&!tour)caption='沿平江路向南，走向朱马交桥。';
    else if(phase==='walk'&&tour)caption=before(h4.deck[0])?'从平江路向西，过通利桥去菉葭巷。':'进入菉葭巷，随后从原桥返回。';
    else if(before(h4.deck[1]))caption=phase==='link'?'从菉葭巷折返，向东再过通利桥。':'从菉葭巷向东，过通利桥到平江路。';
    else caption=before(bend)?'通利桥东头接平江路。':'从通利桥东头向南，走向朱马交桥。';
    return {pair,weight,caption};
  }
  function junctionAt(id,foot) {
    if(overview)return null;
    const second=secondJunction(id,foot);
    if(second)return second;
    if(phase!=='walk')return null;
    const pair=['H02','H03'];
    if(id==='H02'){
      const weight=easeBetween(p,.42,.76);
      if(!weight)return null;
      return {pair,weight,caption:p<.94?'向东过平江河，前方是平江路。':'到了东桥头，向南转上唐家桥。'};
    }
    if(id==='H03'){
      const weight=1-easeBetween(p,.42,.76);
      if(!weight)return null;
      return {pair,weight,caption:p<.07?'从胡厢使桥东端转向南。':'沿平江路向南，唐家桥下是胡厢使河。'};
    }
    return null;
  }
  function frameJunction(base,junction,w,h) {
    if(!junction)return base;
    const [a,b]=junction.pair.map(id=>routes[id].xy);
    // Keep the north-up view steady at the turn, across station and segment changes.
    const span=Math.max(Math.min(31,Math.max(18,w/36)),(Math.abs(b[0]-a[0])+7)*w/Math.max(80,w-72),(Math.abs(b[1]-a[1])+9)*w/Math.max(100,h-84));
    const t=junction.weight,midX=(a[0]+b[0])/2,midY=(a[1]+b[1])/2;
    return {x:base.x+(midX-base.x)*t,y:base.y+(midY-base.y)*t,span:base.span+(span-base.span)*t};
  }
  function mapView(q,w,h) {
    if(overview) {
      const xy=stations.map(st=>routes[st.id].xy),xx=xy.map(v=>v[0]),yy=xy.map(v=>v[1]);
      return {x:(Math.min(...xx)+Math.max(...xx))/2,y:(Math.min(...yy)+Math.max(...yy))/2,span:w*Math.max((Math.max(...xx)-Math.min(...xx))/Math.max(w-181,60),(Math.max(...yy)-Math.min(...yy))/Math.max(h-70,90))};
    }
    const near=Math.min(distance(q,routes.H02.xy),distance(q,routes.H03.xy));
    const base=Math.max(35,Math.min(61,w/19))*(.68+.32*clamp((near-3)/18));
    const span=base+(phase==='link'?Math.min(54,length(currentLine())*.42)*Math.sin(Math.PI*p)**2:0);
    // Only reframe an entrance whose bridge would be outside the central view.
    const bridge=routes[active().id].xy;
    const axis=(v,anchor,limit)=>v+Math.sign(anchor-v)*Math.max(0,Math.abs(anchor-v)-limit);
    return {x:phase==='walk'?axis(q[0],bridge[0],span*.29):q[0],y:phase==='walk'?axis(q[1],bridge[1],span*h/w*.29):q[1],span};
  }
  const watersideStops=(window.eightHistoricalFrames || []).filter(frame=>frame.waterside);
  function frameWaterside(base,q,w,h,junction) {
    // Keep the same ground in view when the visitor toggles the photograph.
    if(overview)return base;
    const spot=watersideStops.find(frame=>distance(q,frame.xy)<frame.radius+7);
    const joins=spot && window.eightWatersideFrames?.joins?.(spot.waterside);
    if(!joins?.length)return base;
    const points=[q,...joins];
    // At a paired crossing keep the other bridge in the same north-up view.
    if(junction)for(const id of junction.pair){
      const [x,y]=routes[id].xy;
      points.push([base.x+(x-base.x)*junction.weight,base.y+(y-base.y)*junction.weight]);
    }
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
    const insetX=Math.min(64,w*.13),insetY=Math.min(56,h*.15);
    const span=Math.max(base.span,(right-left)*w/(w-2*insetX),(bottom-top)*w/(h-2*insetY));
    const roomX=span*(.5-insetX/w),roomY=span*(h/2-insetY)/w;
    const x=Math.min(left+roomX,Math.max(right-roomX,base.x));
    const y=Math.min(top+roomY,Math.max(bottom-roomY,base.y));
    // Anticipate the real join from either direction, before the image loads.
    const weight=1-easeBetween(distance(q,spot.xy),spot.radius*.86,spot.radius+7);
    return {x:base.x+(x-base.x)*weight,y:base.y+(y-base.y)*weight,span:base.span+(span-base.span)*weight};
  }
  function cameraFor(target) {
    if(!flight)return target;
    const t=clamp((performance.now()-flight.at)/590);
    if(t===1){flight=null;return target;}
    const v=t*t*(3-2*t),a=flight.from;
    if(!flightFrame)flightFrame=requestAnimationFrame(()=>{flightFrame=0;render();});
    return {x:a.x+(target.x-a.x)*v,y:a.y+(target.y-a.y)*v,span:Math.exp(Math.log(a.span)*(1-v)+Math.log(target.span)*v)};
  }
  function layoutPins(cam,w,h) {
    $('pins').hidden=!overview||!!flight;if($('pins').hidden)return;
    const previous=[-50,-50],s=w/cam.span;
    pins.forEach(({pin,line,dot},i)=>{
      const xy=routes[stations[i].id].xy,x=(xy[0]-cam.x)*s+w/2,y=(xy[1]-cam.y)*s+h/2;
      const side=i%2,margin=w<560?105:125,offset=w<560?19:38,xx=side?Math.min(w-margin,x+offset):Math.max(margin,x-offset);
      const yy=Math.min(h-20,Math.max(20,y,previous[side]+34));previous[side]=yy;
      pin.dataset.side=side?'right':'left';pin.style.left=xx+'px';pin.style.top=yy+'px';
      line.setAttribute('d','M'+x+' '+y+' L'+(xx+(side?-8:8))+' '+yy+' H'+xx);dot.setAttribute('cx',x);dot.setAttribute('cy',y);
    });
  }
  function drawWalk() {
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    const ratio=Math.min(devicePixelRatio||1,2),W=Math.round(w*ratio),H=Math.round(h*ratio);
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
    ctx.setTransform(W/w,0,0,H/h,0,0);
    const line=currentLine(),q=point(line,p),junction=junctionAt(active().id,q),r=route();
    const base=frameJunction(mapView(q,w,h),junction,w,h);
    const camera=cameraFor(frameWaterside(base,q,w,h,junction));
    const showArchive=!flight && !overview && $('expose').checked;
    if(!showArchive)historical.hide();
    view=window.eightScenes.draw(ctx,{id:active().id,width:w,height:h,line,progress:p,phase,start:r.start,end:r.end,camera,overview,pair:junction?.weight>.55?junction.pair:null,variant:tour?'tour':'direct',photosEnabled:$('expose').checked,drawArchive:showArchive?historical.draw:null,registerBridge:showArchive?historical.registerBridge:null,hideArchive:historical.hide,reducedMotion:motion.matches,photoStrength});
    mapLinks.update(view,{currentId:active().id,hidden:overview||!!flight});
    const nearbyButton=$('nearby-history');
    const sceneNote=nearbyButton.hidden?null:historical.lookup('archive-'+nearbyButton.dataset.frame)?.walkNote;
    const caption=sceneNote || junction?.caption || (phase==='link'?'沿街巷走向'+stations[index+1].name+'。':r.start+' → '+r.end);
    // Keep the route description available to screen readers via aria-describedby.
    text('walk-caption',overview?'':caption);
    layoutPins(camera,w,h);
    const deck=routes[active().id].deck,foot=point(line,p);
    const start=line[0],end=line.at(-1);
    const stage=phase==='link'?'两桥之间':distance(foot,start)<.8?'出发':distance(foot,end)<.8?'抵达':distance(foot,routes[active().id].xy)<distance(...deck)*.58?'桥上':p<bridgeFraction()?'走向桥头':'过桥前行';
    $('progress').value=Math.round(p*1000);$('progress').setAttribute('aria-valuetext',active().name+'，'+stage+'，'+Math.round(p*100)+'%');
    $('map').setAttribute('aria-label',overview?'八桥全览，沿平江河由北向南。':'步行地图，'+active().name+'，'+(phase==='link'?'前往下一座桥':r.start+'至'+r.end));
  }
  function comparisonSelected(id) {
    if(applyingComparison || !comparing())return;
    compareFocus=names.includes(id)?id:null;
    save();render();
  }
  function drawComparison() {
    view={overview:true,comparison:true};
    historical.hide();
    text('walk-caption','');
    if(comparison && !pendingCompare)return;
    applyingComparison=true;
    try{
      if(!comparison)comparison=window.EightCompare.create($('compare-map'),{onSelect:comparisonSelected});
      if(pendingCompare?.snapshot)comparison.restore(pendingCompare.snapshot);
      else comparison.show(compareFocus);
      comparison.resize();
      pendingCompare=null;
    }finally{applyingComparison=false;}
  }
  function render() {
    if(!loaded)return;
    const paired=comparing();
    $('mapbox').hidden=paired;$('compare-map').hidden=!paired;
    document.body.classList.toggle('paired-atlas',paired);
    const key=[overview,overviewLayout,compareFocus,index,phase,tour,reading].join('/');
    if(key!==contentKey){contentKey=key;refreshReader();}
    if(paired)drawComparison();else drawWalk();
    const departure=paired ? (compareFocus?'从这里出发':'走八桥') : '从保吉利桥出发';
    text('play',playing?'暂停步行':overview?departure:p>=1&&!$('chain').checked?'重走本段':index===7&&p>=1?'重走八桥':p>0?'继续步行':'开始步行');
    $('back').disabled=paired && !compareFocus && reading==='walk' && !visitDepth();
    $('overview').hidden=!overview && !visitDepth();
    text('back',visitDepth()||$('back').disabled?'← 返回':'← 返回全览');
    if(!panel){
      const linkURL=new URL(location.href);linkURL.searchParams.set('map','bird');
      const birdHref=linkURL.search+(linkURL.hash||'#eight');
      if($('open-bird').getAttribute('href')!==birdHref)$('open-bird').setAttribute('href',birdHref);
    }
    syncPanels();
  }
  function advance(elapsed){
    if(p<1){
      const duration=phase==='link'?Math.max(3600,Math.min(9400,length(currentLine())*80)):(index===1?14500:11000);
      // Small geographic steps near a photograph also cover the short turn at the double bridge.
      p=clamp(p+(encounter?Math.min(elapsed*.78,48):elapsed)/duration);
    }else if(index===7||!$('chain').checked)stop();
    else if(phase==='walk' && connector()){phase='link';p=0;}
    else {index++;phase='walk';p=0;tour=true;}
  }
  function waitForImage(elapsed){
    const q=view.worldFoot,loading=q && !flight && $('expose').checked && (historical.loadingAt(q)||window.eightRiverView.loadingAt(q));
    if(loading!==waitingFor){waitingFor=loading;waitTime=0;}
    if(!loading)return false;
    waitTime+=elapsed;
    return waitTime<5000;
  }
  function step(elapsed){
    const before=historical.exposure();
    if(before?.id!==encounter?.id){beginEncounter(before);elapsed=0;}
    const e=encounter;
    if(e){
      const {fadeTime}=e;
      if(riversideIds.has(e.id)){
        const delta=elapsed/2350;
        e.floor=before.strength-delta;e.ceiling=before.strength+delta;
      }
      e.age+=elapsed;e.stageTime+=elapsed;
      if(before.strength>=readableStrength)e.clearTime+=elapsed;
      if(e.stage==='read' && e.clearTime>=readingTime){
        e.stage=e.exiting?'fade':motion.matches?'walking':'resume';e.stageTime=0;e.fadeFrom=before.strength;
      }
      if(e.stage==='resume' && e.stageTime>=fadeTime)e.stage='walking';
      if(e.stage==='fade' && (motion.matches || e.stageTime>=fadeTime))e.stage='leaving';
      if(e.stage==='read'||e.stage==='fade'){render();return;}
    }
    if(!before && waitForImage(elapsed))return;
    const previous={index,p,phase,tour};
    advance(elapsed);render();
    const next=historical.exposure(), changed=next?.id!==before?.id;
    if(e && playing && e.stage!=='leaving'){
      const leavingClear=before.strength>=readableStrength && next?.strength<readableStrength;
      const needsReading=e.clearTime<readingTime && (changed || leavingClear);
      const needsFade=changed && !motion.matches && before.strength>.10;
      if(needsReading || needsFade){
        // The trial pose and the restoration happen within the same paint. Keep the
        // walker and map at their last real position while this photograph is read.
        ({index,p,phase,tour}=previous);
        e.stage=needsReading?'read':'fade';e.exiting=changed;e.stageTime=0;
        e.readFrom=before.strength;e.fadeFrom=before.strength;
        render();return;
      }
    }
    if(changed){
      if(e && riversideIds.has(e.id) && e.clearTime>=readingTime)viewed.add(e.id);
      beginEncounter(next);
    }
    if(index!==previous.index)save(true);
    if(lastHashStep!==Math.floor(p*10)){lastHashStep=Math.floor(p*10);save();}
  }
  function tick(now) {
    if(!playing)return;
    const elapsed=last?Math.min(now-last,250):0;last=now;
    step(elapsed);
    if(playing)frame=requestAnimationFrame(tick);
  }
  function play() {
    if(!loaded)return;
    if(playing){stop();save();render();return;}
    if(overview){
      if(comparing())$('chain').checked=true;
      openStation(departureIndex());
      focusHeading();
    }
    else if(p>=1&&!$('chain').checked)seek(0);
    else if(index===7&&p>=1)openStation(0);
    const shown=historical.exposure();
    if(shown?.id!==encounter?.id)beginEncounter(shown,true);
    playing=true;last=0;render();frame=requestAnimationFrame(tick);
  }
  const mapLinks=window.eightMapLinks.create($('map-links'),chooseStation);
  function stationHref(id){return (reading==='history'?'?view=history':'')+'#walk-'+id;}
  $('play').onclick=play;
  $('walk-overview').onclick=event=>{
    if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();showOverview(true,'walk');
  };
  $('back').onclick=()=>{if(visitDepth()){stop();save();history.back();}else showOverview(false);};
  document.addEventListener('click',event=>{
    const a=event.target.closest('a');
    if(!a||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    if(a.dataset.atlasStation){
      event.preventDefault();
      if($('old-places').contains(a))$('expose').checked=true;
      const inHistoricalReader=!!a.closest('.eight-history');
      const fraction=/\/w(\d+)$/.exec(a.hash);
      chooseStation(a.dataset.atlasStation,fraction?clamp(Number(fraction[1])/1000):0);
      if(inHistoricalReader)document.querySelector('.eh-station[aria-current="location"]')?.focus();
    }else if(a.hasAttribute('data-lane-pair')){event.preventDefault();openPanel('waterlane');}
    else if(a.hasAttribute('data-home')){event.preventDefault();showOverview();}
    else if(a.id==='open-bird'){event.preventDefault();openPanel('bird');}
    else if((a.hash==='#route-index'||a.hash==='#old-views')&&a.pathname===location.pathname){
      const nav=$(a.hash.slice(1));
      event.preventDefault();nav.focus({preventScroll:true});nav.scrollIntoView({block:'start'});
    }
  });
  $('progress').oninput=()=>seek(Number($('progress').value)/1000);
  $('on-bridge').onclick=()=>{phase='walk';seek(bridgeFraction());};
  $('expose').onchange=()=>{resetReading();render();};$('chain').onchange=render;
  function setOptions(open){
    $('walk-options').hidden=!open;
    $('more-walk').setAttribute('aria-expanded',String(open));
  }
  $('more-walk').onclick=()=>setOptions($('walk-options').hidden);
  $('sources').ontoggle=()=>{
    const mode=$('sources').open?'history':'walk';
    if(overview || reading===mode)return;
    if(mode==='history')stop();
    reading=mode;save();render();
    if(mode==='history')$('station-history').scrollIntoView({block:'nearest'});
  };
  $('nearby-history').onfocus=()=>{if(playing){stop();save();render();}};
  $('plate-expand').onclick=()=>openPanel($('station-plate').dataset.picture);
  $('plate-scroll').onclick=()=>openPanel('scroll');
  $('dialog-source').onclick=event=>{
    if(panel!=='scroll'||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
    event.preventDefault();
    if(comparing())closePanel();
    else showOverview(true,'compare',active().id);
  };
  $('turn-entries').addEventListener('click',event=>{
    const entry=event.target.closest('a');
    if(event.defaultPrevented||!entry||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();
    stop();resetReading();save();flight=null;$('chain').checked=true;
    const url=new URL(location.href);url.hash=entry.hash;url.searchParams.delete('layout');url.searchParams.delete('focus');
    history.pushState({atlasDepth:visitDepth()+1,atlasOverlay:false},'',url);readHash();render();
    focusHeading();
  });
  const split=$('lane-split'),laneView=split.parentElement;
  const laneImages=[$('lane-left'),$('lane-right')];
  const splitButtons=document.querySelectorAll('[data-split]');
  function revealLane(amount){
    split.value=amount;
    laneView.style.setProperty('--split',amount+'%');
    laneView.classList.toggle('single',amount===0||amount===100);
    split.setAttribute('aria-valuetext','雨巷 '+amount+'%，柳荫 '+(100-amount)+'%');
    for(const button of splitButtons)button.setAttribute('aria-pressed',String(+button.dataset.split===amount));
  }
  split.oninput=()=>revealLane(split.valueAsNumber);
  for(const button of splitButtons)button.onclick=()=>revealLane(+button.dataset.split);
  function showLanePair(){
    const failed=new Set();
    $('lane-error').hidden=true;
    split.disabled=false;
    for(const button of splitButtons)button.disabled=false;
    revealLane(50);
    const prints=document.querySelectorAll('.lane-prints img');
    laneImages.forEach((image,i)=>{
      image.alt=prints[i].alt;
      image.onerror=()=>{
        failed.add(i);
        split.disabled=true;
        for(const button of splitButtons)button.disabled=true;
        revealLane(i===0?0:100);
        text('lane-error',failed.size===2?'两张照片暂未载入。':(i===0?'雨巷':'柳荫')+'暂未载入，先显示另一张。');
        $('lane-error').hidden=false;
      };
      image.src=prints[i].src;
    });
    if(!$('lane-dialog').open)$('lane-dialog').showModal();
  }
  for(const [dialog,button] of [['photo-dialog','close-photo'],['bird-dialog','close-bird'],['lane-dialog','close-lane']]){
    $(button).onclick=closePanel;
    $(dialog).addEventListener('cancel',event=>{event.preventDefault();closePanel();});
  }
  document.querySelectorAll('[data-photo]').forEach(b=>b.onclick=()=>inspectPhoto(b.dataset.photo));
  for(const [button,mode] of [['read-walk','walk'],['read-history','history']]){
    $(button).onclick=()=>{if(reading===mode)return;stop();save();reading=mode;save(true);render();};
  }
  function restoreLocation(){stop();resetReading();flight=null;readHash();render();}
  window.addEventListener('hashchange',restoreLocation);
  window.addEventListener('popstate',restoreLocation);
  window.addEventListener('pagehide',()=>{if(loaded&&comparing())save();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden && playing){stop();save();render();}});
  new ResizeObserver(render).observe(canvas);
  const ready=(async()=>{
    readHash();setupStations();await window.eightScenes.ready;
    loaded=true;$('play').disabled=false;render();
    if(location.hash==='#old-views')$('old-views').scrollIntoView({block:'start'});
    window.eightRiverView.ready.then(renderLoadedPhoto);
    return true;
  })().catch(error=>{text('notice','步行地图载入失败，请刷新页面。');console.error(error);return false;});
  window.eightWalk={ready,seek,state:()=>({id:active().id,p,phase,playing,loaded,overview,tour,view,hash:location.hash})};
})();
