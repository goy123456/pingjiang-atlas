(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const guide = window.eightGuide, stations = guide.stations, routes = window.eightWalkGeometry.stations;
  const canvas = $('map'), ctx = canvas.getContext('2d', {alpha:false});
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.min(1, Math.max(0,x));
  const names = stations.map(s => s.id);
  const photos = {
    river:{file:'pingjiang-river.webp',title:'沿河远眺',caption:'从平江河望胡厢使桥，右侧是平江路。Michael Edward Meadows 摄，2025 年刊载，拍摄日期未载。裁去白边并转为 WebP，取景窗另作局部裁切。',source:guide.photoSource,licence:'CC BY 4.0',licenceUrl:'https://creativecommons.org/licenses/by/4.0/'},
    arch:{file:'huxiangshi-2012.webp',title:'胡厢使桥的近侧拱圈',caption:'Kevin A. McGill 摄于 2012 年 1 月 4 日。原图标注平江路，编者据桥额及志办照片辨认为胡厢使桥。全幅缩小并转为 WebP，步行取景窗所用局部依同一许可共享。',source:'https://commons.wikimedia.org/wiki/File:A_stone_arch_bridge_in_Pingjiang_Road,_Suzhou.jpg',licence:'CC BY-SA 2.0',licenceUrl:'https://creativecommons.org/licenses/by-sa/2.0/'}
  };
  let index = 0, p = 0, phase = 'walk', tour = false, overview = true, playing = false;
  let loaded = false, last = 0, frame = 0, contentKey = '', lastHashStep = -1, view = {};
  let flight = null, flightFrame = 0, reading = new URLSearchParams(location.search).get('view')==='history'?'history':'walk';
  const active = () => stations[index];
  const route = () => tour ? {...routes[active().id], ...routes[active().id].tour} : routes[active().id];
  function connector() {
    if (index === 0) return [...routes.H01.bank, ...routes.H02.line.slice().reverse().slice(1)];
    return route().onward || null;
  }
  const currentLine = () => phase === 'link' ? connector() : route().line;
  const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
  const length = pts => pts.slice(1).reduce((n,pt,i) => n+distance(pt,pts[i]),0);
  function bridgeFraction() {
    const pts=route().line, target=routes[active().id].xy;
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
  function save(push=false) {
    const segment = Math.round(p*1000);
    const hash = overview ? '#eight' : '#walk-'+active().id+(segment || tour || phase==='link' ? '/'+(tour?'t':'')+(phase==='link'?'l':'w')+segment : '');
    const url=new URL(location.href);
    url.hash=hash;url.searchParams.delete('bridge');
    if(reading==='history')url.searchParams.set('view','history');else url.searchParams.delete('view');
    if (location.href !== url.href) {
      try {history[push?'pushState':'replaceState'](null,'',url.href);}
      catch {location.hash=hash;}
    }
  }
  function readHash() {
    reading=new URLSearchParams(location.search).get('view')==='history'?'history':'walk';
    const parsed = /^#walk-(H0[1-8])(?:\/(t?)(w|l)(\d{1,4}))?$/.exec(location.hash);
    const requested = new URLSearchParams(location.search).get('bridge');
    const key = parsed?.[1] || (!location.hash && names.includes(requested) ? requested : null);
    overview=!key; index=key ? names.indexOf(key) : 0; tour=!!parsed?.[2];
    phase=parsed?.[3]==='l' && connector() ? 'link':'walk';
    p=clamp(Number(parsed?.[4] || 0)/1000);
  }
  function stop() {playing=false; cancelAnimationFrame(frame); last=0; lastHashStep=-1;}
  function fly() {flight = !motion.matches && view.camera ? {from:view.camera, at:performance.now()} : null;}
  function openStation(i, push=true) {
    if (!(i>=0 && i<stations.length)) return;
    stop();fly();overview=false;index=i;p=0;phase='walk';tour=false;
    save(push);render();
  }
  function showOverview() {stop();fly();overview=true;save(true);render();}
  function seek(value) {if (!loaded || !Number.isFinite(value)) return;stop();overview=false;p=clamp(value);save();render();}
  function text(id, value) {if ($(id).textContent!==value) $(id).textContent=value;}
  function tag(type,content,className) {const node=document.createElement(type);if (content)node.textContent=content;if(className)node.className=className;return node;}
  function link(label,url) {const node=tag('a',label);node.href=url;node.target='_blank';node.rel='noopener';return node;}
  function inspectPhoto(which) {
    if(playing){stop();save();render();}
    const pic=photos[which];$('dialog-image').src='media/'+pic.file;$('dialog-image').alt=pic.title;
    text('dialog-title',pic.title);text('dialog-caption',pic.caption);
    $('dialog-source').href=pic.source;$('dialog-licence').href=pic.licenceUrl;text('dialog-licence',pic.licence);
    document.querySelectorAll('[data-photo]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.photo===which)));
    if(!$('photo-dialog').open)$('photo-dialog').showModal();
  }
  function photo(which) {
    const fig=tag('figure'),button=tag('button',null,'plate-button'),img=tag('img'),pic=photos[which];
    img.src='media/'+pic.file;img.alt=pic.title;button.type='button';button.setAttribute('aria-label','展开实拍：'+pic.title);
    button.onclick=()=>inspectPhoto(which);button.append(img,tag('span','查看实拍 ↗','plate-open'));
    fig.append(button,tag('figcaption',which==='arch'?'胡厢使桥 · Kevin A. McGill，2012 年摄':'从平江河望胡厢使桥 · Michael Edward Meadows 摄','photo-caption'));return fig;
  }
  function refreshReader() {
    const st=active(), r=route();
    text('eyebrow',overview?'苏州 · 平江河步行图':'八桥步行　/　第 '+(index+1)+' 站');
    text('page-title',overview?'八桥水巷':st.name);
    text('intro-copy',overview?'从白塔东路走到大儒巷，沿平江河读八座桥。':phase==='link'?'沿街巷走向'+stations[index+1].name+'。':st.lane+'　/　'+st.river);
    document.title=(overview?'八桥水巷':st.name+' · 八桥水巷')+' · 平江文化图志';
    const body=$('reader-body'), source=$('source-body');body.replaceChildren();source.replaceChildren();
    $('read-walk').setAttribute('aria-pressed',String(reading==='walk'));$('read-history').setAttribute('aria-pressed',String(reading==='history'));
    if (reading==='history') {
      body.append(window.EightHistory.create(overview?null:st.id));
    } else if (overview) {
      body.append(photo('river'),tag('h2','在桥头辨认水路'),tag('p','六座桥从街巷横过平江河。唐家桥和朱马交桥另取一个方向，沿平江路跨过东侧的支河。'));
    } else {
      const where=phase==='link'?st.name+' → '+stations[index+1].name:r.start+' → '+r.end;
      body.append(tag('h2',st.heading),tag('p',st.note),tag('p',where,'route-line'),tag('p','桥下　'+st.river,'water-name'));
      if(st.id==='H02') body.append(photo('arch'));
      else {
        const pair=tag('div',null,'name-pair');pair.append(tag('span','宋图桥名'),tag('strong',st.song),tag('span','今名'),tag('strong',st.name+(st.id==='H07'?'（青石桥）':'')));body.append(pair);
      }
    }
    source.append(link(overview?'苏州市志办《平江河上的老桥》':'苏州市志办《平江河上的老桥》第 '+st.locator+' 条',guide.gazetteer));
    if(overview||st.id==='H02') {
      for(const pic of Object.values(photos)){
        const credit=tag('p');credit.append(link(pic.title,pic.source),'。'+pic.caption+' ',link(pic.licence,pic.licenceUrl));source.append(credit);
      }
    }
    if(!overview){
      const refs=tag('p');const named=st.id==='H06'||st.id==='H07';
      refs.append(link(st.id==='H02'?'查看志办所刊 1980 年代原照 ↗':'查看本站照片出处 ↗',named?'https://news.2500sz.com/doc/2022/06/09/859937.shtml':guide.gazetteer+'#:~:text='+encodeURIComponent(st.id==='H02'?'胡厢使桥（摄于80年代）':st.locator+st.name)));source.append(refs);
    }
    $('sources').open=false;
    $('overview').hidden=overview;$('next').hidden=overview;
    $('walk-options').hidden=overview;$('photo-switch').hidden=overview||st.id!=='H02'||phase==='link';
    $('progress').disabled=overview;$('progress').parentElement.hidden=overview;$('overview-direction').hidden=!overview;
    $('directory').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-current',String(!overview&&i===index)));
  }
  const NS='http://www.w3.org/2000/svg';
  const pins=[];
  function setupStations() {
    stations.forEach((st,i)=>{
      const b=tag('button');b.type='button';b.dataset.station=st.id;
      b.append(tag('small',String(i+1).padStart(2,'0')),tag('span',st.name),tag('em',st.lane));
      b.onclick=()=>{openStation(i);if($('mapbox').getBoundingClientRect().top<0)$('mapbox').scrollIntoView({block:'start'});$('overview').focus({preventScroll:true});};$('directory').append(b);
      const pin=tag('button');pin.append(tag('small',String(i+1).padStart(2,'0')),tag('span',st.name));pin.type='button';pin.setAttribute('aria-label','走到'+st.name);pin.onclick=()=>{openStation(i);$('overview').focus({preventScroll:true});};$('pins').append(pin);
      const line=document.createElementNS(NS,'path'),dot=document.createElementNS(NS,'circle');dot.setAttribute('r',2.4);$('leaders').append(line,dot);pins.push({pin,line,dot});
    });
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
  function render() {
    if(!loaded)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    const key=[overview,index,phase,tour,reading].join('/');
    if(key!==contentKey){contentKey=key;refreshReader();}
    const ratio=Math.min(devicePixelRatio||1,2),W=Math.round(w*ratio),H=Math.round(h*ratio);
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
    ctx.setTransform(W/w,0,0,H/h,0,0);
    const line=currentLine(),q=point(line,p),camera=cameraFor(mapView(q,w,h)),r=route();
    view=window.eightScenes.draw(ctx,{id:active().id,width:w,height:h,line,progress:p,phase,start:r.start,end:r.end,camera,overview,variant:tour?'tour':'direct',photosEnabled:false});
    view.photoVisible=window.eightRiverView.draw(ctx,{width:w,height:h,id:active().id,p,phase,overview,view,enabled:$('expose').checked});
    layoutPins(camera,w,h);
    text('play',playing?'暂停步行':overview?'从保吉利桥出发':p>=1&&!$('chain').checked?'重走本段':index===7&&p>=1?'重走八桥':p>0?'继续步行':'开始步行');
    text('next',index===7?'回到起点':'下一座 →');
    const deck=routes[active().id].deck,foot=point(line,p);
    const start=line[0],end=line.at(-1);
    const stage=phase==='link'?'两桥之间':distance(foot,start)<.8?'出发':distance(foot,end)<.8?'抵达':distance(foot,routes[active().id].xy)<distance(...deck)*.58?'桥上':p<bridgeFraction()?'走向桥头':'过桥前行';
    text('range-title',stage+' · '+Math.round(p*100)+'%');
    $('progress').value=Math.round(p*1000);$('progress').setAttribute('aria-valuetext',active().name+'，'+stage+'，'+Math.round(p*100)+'%');
    $('map').setAttribute('aria-label',overview?'八桥全览，沿平江河由北向南。':'步行地图，'+active().name+'，'+(phase==='link'?'前往下一座桥':r.start+'至'+r.end));
  }
  function tick(now) {
    if(!playing)return;
    const duration=phase==='link'?Math.max(3600,Math.min(9400,length(currentLine())*80)):(index===1?14500:11000);
    if(last)p=clamp(p+Math.min(now-last,250)/duration);last=now;
    if (p>=1) {
      if(index===7||!$('chain').checked){stop();p=1;}
      else if(phase==='walk' && connector()){phase='link';p=0;}
      else {index++;phase='walk';p=0;tour=true;}
    }
    render();
    if(lastHashStep!==Math.floor(p*10)){lastHashStep=Math.floor(p*10);save();}
    if(playing)frame=requestAnimationFrame(tick);
  }
  function play() {
    if(!loaded)return;
    if(playing){stop();save();render();return;}
    if(overview)openStation(0);
    else if(p>=1&&!$('chain').checked)seek(0);
    else if(index===7&&p>=1)openStation(0);
    playing=true;last=0;render();frame=requestAnimationFrame(tick);
  }
  $('play').onclick=play;$('next').onclick=()=>openStation((index+1)%stations.length);$('overview').onclick=showOverview;
  $('progress').oninput=()=>seek(Number($('progress').value)/1000);
  $('on-bridge').onclick=()=>{phase='walk';seek(bridgeFraction());};
  $('expose').onchange=render;$('chain').onchange=render;
  $('close-photo').onclick=()=>$('photo-dialog').close();
  document.querySelectorAll('[data-photo]').forEach(b=>b.onclick=()=>inspectPhoto(b.dataset.photo));
  for(const [button,mode] of [['read-walk','walk'],['read-history','history']]){
    $(button).onclick=()=>{reading=mode;save();render();};
  }
  window.addEventListener('hashchange',()=>{stop();flight=null;readHash();render();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden && playing){stop();save();render();}});
  new ResizeObserver(render).observe(canvas);
  const ready=(async()=>{readHash();setupStations();await window.eightScenes.ready;loaded=true;$('play').disabled=false;render();window.eightRiverView.ready.then(render);return true;})().catch(error=>{text('notice','步行地图载入失败，请刷新页面。');console.error(error);return false;});
  window.eightWalk={ready,seek,state:()=>({id:active().id,p,phase,playing,loaded,overview,tour,view,hash:location.hash})};
})();
