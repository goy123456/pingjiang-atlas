(()=>{'use strict';
 const $=id=>document.getElementById(id), picker=$('picker'),play=$('go'),slider=$('progress'),next=$('next'),box=$('mapbox'),cv=$('map'),ctx=cv.getContext('2d',{alpha:false});
 const chain=$('chain'),ink=$('photos'),a=$('photo-a'),b=$('photo-b'),overviewBtn=$('overview'),overlay=$('stations-overlay');
 const rec=window.eightStations||[],geo=window.eightWalkGeometry?.stations||{},ids=rec.map(x=>x.id),at=id=>rec.find(x=>x.id===id);
 const clamp=n=>Math.max(0,Math.min(1,n)),ease=t=>(t=clamp(t))*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*t;
 const eq=(p,q)=>!!p&&!!q&&Math.hypot(p[0]-q[0],p[1]-q[1])<.025;
 const len=pts=>pts.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1]),0);
 function pos(pts,t){let rem=clamp(t)*len(pts);for(let k=1;k<pts.length;k++){const u=pts[k-1],v=pts[k],d=Math.hypot(v[0]-u[0],v[1]-u[1]);if(rem<=d||k===pts.length-1){const f=d?clamp(rem/d):0;return {q:[lerp(u[0],v[0],f),lerp(u[1],v[1],f)],dx:v[0]-u[0],dy:v[1]-u[1]}}rem-=d}return {q:pts[0],dx:0,dy:0}}
 const twin=id=>id==='H02'||id==='H03', after=id=>ids[ids.indexOf(id)+1], through=(id,t)=>t&&geo[id].tour?{...geo[id],...geo[id].tour}:geo[id];
 function linkCaption(){if(id==='H01')return '沿平江路南行，经胡厢使桥到曹胡徐巷，从巷内开始双桥段。';if(tour&&['H04','H06','H07'].includes(id))return '从巷口原路过桥，回到平江路，接着向南。';if(id==='H04')return '沿平江路向南，前方是跨支河的朱马交桥。';return '沿相连的街巷前行。'}
 function leg(id,t){if(id==='H01')return [...geo.H01.bank,...geo.H02.line.slice().reverse().slice(1)];if(id==='H02')return null;return through(id,t).onward||null}
 let id='H01',tour=false,phase='walk',p=0,playing=false,loaded=false,raf=0,last=0,persisted=-1,lastPhotoKey='',manual=null,view={},lastDom='',fatal=false;
 let overview=false,flight=null,flightRaf=0;const pins=[],motion=matchMedia('(prefers-reduced-motion: reduce)');
 const match=()=>{const m=/^#walk-(H0[1-8])(?:\/(t?)(w|l)(\d{1,4}))?$/.exec(location.hash);return m?{id:m[1],tour:!!m[2],phase:m[3]==='l'?'link':'walk',p:clamp((+m[4]||0)/1000)}:{id:'H01',tour:false,phase:'walk',p:0}};
 function hash(){const n=Math.round(p*1000);return '#walk-'+id+(!n&&!tour&&phase==='walk'?'':'/'+(tour?'t':'')+(phase==='link'?'l':'w')+n)}
 function save(push=false){const h=hash();if(location.hash===h)return;try{history[push?'pushState':'replaceState'](null,'',h)}catch{/* File previews may restrict History. Preserve the actual location. */ location.replace(h)}}
 function choose(v,how='replace'){id=v.id;tour=!!v.tour;phase=v.phase==='link'&&leg(id,tour)?'link':'walk';p=clamp(v.p||0);manual=null;lastPhotoKey='';lastDom='';persisted=-1;
   if(how!=='read')save(how==='push');render()}
 function halt(){playing=false;cancelAnimationFrame(raf);last=0;save();render()}
 function seek(n){playing=false;cancelAnimationFrame(raf);last=0;p=clamp(n);manual=null;save();render()}
 function nextState(){const dest=after(id);if(!dest){playing=false;return false}
   if(phase==='walk'&&leg(id,tour)){choose({id,tour,phase:'link',p:0});return true}
   choose({id:dest,tour:true,phase:'walk',p:0});return true}
 function advance(){if(!after(id)){halt();choose({id:'H01',p:0},'push');return}
   // An explicit skip completes the current segment. Auto play never skips.
   playing=false;cancelAnimationFrame(raf);last=0;const wasLink=phase==='link';nextState();
   if(!wasLink&&phase==='link')start()}
 const duration=()=>phase==='link'?Math.max(3200,Math.min(9600,len(leg(id,tour))*74)):id==='H02'?23500:id==='H03'?16500:11500;
 function tick(t){if(!playing)return;const dt=last?t-last:0;last=t;p=clamp(p+Math.min(dt,250)/duration());render();
   if(Math.floor(p*8)!==persisted){persisted=Math.floor(p*8);save()}
   if(p>=1){if(!chain.checked||!after(id)){halt();return}nextState()}
   raf=requestAnimationFrame(tick)}
 function start(){if(!loaded||playing||fatal)return;if(overview){flightFromHere();overview=false}if(p>=1){if(chain.checked&&after(id))nextState();else if(chain.checked)choose({id:'H01',p:0});else seek(0)}
  manual=null;playing=true;last=0;render();raf=requestAnimationFrame(tick)}
 function scaled(){const w=box.clientWidth,h=box.clientHeight,ratio=Math.min(devicePixelRatio||1,2);if(!w||!h)return null;
   if(cv.width!==Math.round(w*ratio)||cv.height!==Math.round(h*ratio)){cv.width=Math.round(w*ratio);cv.height=Math.round(h*ratio)}
   ctx.setTransform(cv.width/w,0,0,cv.height/h,0,0);return {w,h}}
 function flightFromHere(){cancelAnimationFrame(flightRaf);flightRaf=0;flight=view.camera&&!motion.matches?{from:{...view.camera},at:performance.now()}:null}
 function nearCamera(q,pts,w,h){
   // Only world position and viewport determine the scale at a handoff.
   // A long connecting walk can pull out, but reaches that same scale at both ends.
   const dt=Math.min(...['H02','H03'].map(k=>Math.hypot(q[0]-geo[k].xy[0],q[1]-geo[k].xy[1])));
   const ordinary=Math.max(34,Math.min(60,w/20)),close=lerp(ordinary*.64,ordinary,ease((dt-3)/19));
   const pull=phase==='link'?Math.min(58,Math.max(0,(len(pts)-22)*.47))*Math.sin(Math.PI*p)**2:0;
   return {x:q[0],y:q[1],span:close+pull}
 }
 function whole(w,h){
   const pp=Object.values(geo).flatMap(s=>[s.xy,...s.line]),xx=pp.map(z=>z[0]),yy=pp.map(z=>z[1]);
   const left=Math.min(...xx),right=Math.max(...xx),top=Math.min(...yy),bottom=Math.max(...yy);
   return {x:(left+right)/2,y:(top+bottom)/2,span:w*Math.max((right-left)/Math.max(1,w-176),(bottom-top)/Math.max(1,h-68))}
 }
 function moveCamera(to){
   if(!flight)return to;
   const age=(performance.now()-flight.at)/740;
   if(age>=1){flight=null;return to}const t=ease(age),from=flight.from,dx=to.x-from.x,dy=to.y-from.y;
   const arc=Math.min(180,Math.hypot(dx,dy)*.38)*Math.sin(Math.PI*t)**2;
   if(!flightRaf)flightRaf=requestAnimationFrame(()=>{flightRaf=0;render()});
   return {x:lerp(from.x,to.x,t),y:lerp(from.y,to.y,t),span:Math.exp(lerp(Math.log(from.span),Math.log(to.span),t))+arc}
 }
 const svgNS='http://www.w3.org/2000/svg';
 function buildPins(){for(const [n,st] of rec.entries()){
   const btn=document.createElement('button'),g=document.createElementNS(svgNS,'g'),line=document.createElementNS(svgNS,'path'),dot=document.createElementNS(svgNS,'rect');
   const short=st.name.split('（')[0];btn.type='button';btn.dataset.id=st.id;btn.dataset.side=n%2?'right':'left';btn.textContent=short;btn.setAttribute('aria-label','前往'+short);
   g.append(line,dot);$('leaders').append(g);overlay.append(btn);pins.push({g,line,dot,btn,id:st.id,n});
   btn.onclick=()=>{goStation(st.id);overviewBtn.focus({preventScroll:true})}
 }}
 function layoutPins(camera,w,h){
   overlay.hidden=!overview||!!flight;if(overlay.hidden)return;
   const lastY=[-100,-100];for(const k of pins){const xy=geo[k.id].xy,s=w/camera.span,x=(xy[0]-camera.x)*s+w/2,y=(xy[1]-camera.y)*s+h/2,i=k.n%2,right=!!i,active=id===k.id;
     const yy=Math.min(h-13,Math.max(13,y,lastY[i]+26));lastY[i]=yy;
     const xx=right?Math.min(w-72,x+25):Math.max(72,x-25);
     k.btn.style.left=xx+'px';k.btn.style.top=yy+'px';k.btn.setAttribute('aria-current',String(active));k.g.setAttribute('class',active?'active':'');
     k.line.setAttribute('d','M'+x+' '+y+' L'+(xx+(right?-8:8))+' '+yy+' H'+xx);
     k.dot.setAttribute('x',x-2);k.dot.setAttribute('y',y-2);k.dot.setAttribute('width',4);k.dot.setAttribute('height',4);
   }
 }
 function goStation(k){const returnToWalker=overview&&k===id&&phase==='walk';halt();flightFromHere();overview=false;if(returnToWalker)render();else choose({id:k,p:0},'push')}
 function map(w,h){
  const r=through(id,tour),pts=phase==='link'?leg(id,tour):r.line,q=pos(pts,p).q;
  const camera=moveCamera(overview?whole(w,h):nearCamera(q,pts,w,h)),s=w/camera.span;
  const layer=window.eightScenes.draw(ctx,{id,phase,progress:p,width:w,height:h,line:pts,variant:tour?'tour':'direct',start:r.start,end:r.end,photosEnabled:ink.checked,camera,overview});
  view={camera,worldFoot:q,foot:[(q[0]-camera.x)*s+w/2,(q[1]-camera.y)*s+h/2],...layer};layoutPins(camera,w,h);
  const st=at(id),short=st.name.split('（')[0];
  text('maplabel',phase==='link'?(overview?short+' → ':'前往')+at(after(id)).name.split('（')[0]:overview?'当前位置 ／ '+short:st.cross+' ／ '+short);
  overviewBtn.setAttribute('aria-pressed',String(overview));const name=overview?'返回近景':'八桥全览';overviewBtn.setAttribute('aria-label',name);if(overviewBtn.lastElementChild.textContent!==name)overviewBtn.lastElementChild.textContent=name;
 }
 function text(id,value){const el=$(id);if(el.textContent!==value)el.textContent=value}
 function link(href,title){const el=document.createElement('a');el.href=href;el.target='_blank';el.rel='noopener';el.textContent=title;return el}
 function par(node,...items){const el=document.createElement('p');el.append(...items);node.append(el)}
 function evidence(st){const n=$('source-list');n.replaceChildren();par(n,st.text);par(n,link(st.source,'苏州市志办 · '+st.locator));
  par(n,'步行线沿项目今图街道和桥面。底图 © OpenStreetMap contributors；屋面与铺地为示意。');
  const sample=window.eightPhotoDetails?.sources?.[st.id]||window.eightTwinInlay?.sources?.[st.id];if(sample)par(n,'地图局部：'+sample.label.replace(/。$/,'')+'。');
  for(const ph of st.photos){par(n,link(ph.src,ph.label),' · ',link(ph.source,'出处'),'。'+ph.evidence+' '+ph.credit+'。',ph.licence?link(ph.licence,ph.rights):(ph.rights||''));}
  for(const ref of st.photoSources)par(n,link(ref.source,'影像出处 · '+ref.label),' — '+ref.credit);par(n,link('https://www.openstreetmap.org/copyright','街区底图 · © OpenStreetMap contributors / ODbL'))}
 function setImg(img,url){if(img.getAttribute('src')!==url){if(url)img.setAttribute('src',url);else img.removeAttribute('src')}}
 function photoPlan(st){
  const dated=Array.isArray(st.pair)&&st.pair.length===2,t=phase==='link'?1:p;
  const slots=dated?st.pair:[0];
  const i=manual??slots[0],j=manual===null&&slots.length===2?slots[1]:null;
  const alpha=j===null?0:dated?ease((t-.22)/.59):id==='H06'&&!tour?ease((t-.78)/.21):ease((t-.08)/.32);
  return {i,j,alpha,t,dated,active:j!==null&&alpha>=.5?j:i}
 }
 function paintPhoto(st){
  const list=st.photos,{i,j,alpha,t,dated,active}=photoPlan(st);
  // A field photo is a different viewpoint unless the sources explicitly
  // establish otherwise. Never label a monochrome copy as a historic frame.
  const k=[id,i,j,active,ink.checked,phase].join(':');
  if(k!==lastPhotoKey){lastPhotoKey=k;const pic=list[active];$('photo-plate').hidden=!ink.checked||!pic;
   if(pic&&ink.checked){setImg(a,list[i].src);setImg(b,j===null?null:list[j].src);a.alt=pic.label;
    $('full').href=pic.src;$('full').setAttribute('aria-label','打开原照片：'+pic.label);
    text('photo-label',pic.label);text('phototag',j!==null&&dated?'年代对读 · 不同机位':pic.role==='context'?'桥头周边实景':pic.role==='archive'?'有年代的影像':'桥梁实景');
    text('count',(active+1)+' / '+list.length);$('prev-photo').hidden=$('next-photo').hidden=list.length<2}}
  if(ink.checked){a.style.opacity=j===null?String(.45+.55*ease(t/.64)):'1';b.style.opacity=String(alpha)}
 }
 function render(){if(!loaded)return;const st=at(id),r=through(id,tour),dest=after(id),n=ids.indexOf(id),key=[id,tour,phase].join(':');
  if(lastDom!==key){lastDom=key;picker.value=id;text('number','第'+('一二三四五六七八'[n])+'站 ／ 共八站');text('name',st.name);document.title=st.name+' · 八桥步行';
    text('landings',phase==='link'?st.name.split('（')[0]+' → '+at(dest).name.split('（')[0]:r.start+' → '+r.end);
    text('route-kind',phase==='link'?'两桥之间':'本段步行方向');
    text('relation',phase==='link'?linkCaption():(st.north?'沿街跨过':'横过')+st.cross+'。');
    $('compare').href='../visitor-compare.html?bridge='+id;
    $('sources').open=false;evidence(st)}
  $('place-note').hidden=st.photos.length>0;text('place-note-text',st.text);ink.parentElement.hidden=st.photos.length===0;
  const sizes=scaled();if(sizes)map(sizes.w,sizes.h);paintPhoto(st);slider.value=Math.round(p*1000);slider.setAttribute('aria-valuetext',(phase==='link'?'站间':'本桥')+' '+Math.round(p*100)+'%');
  text('go',playing?'暂停':p>=1?(chain.checked&&dest?'继续前行':'再走一次'):p>0?'继续走':'开始步行');text('next',!dest?'回到起点':phase==='link'?'跳至下一座':p<1?'跳过本段':'走向下一座');
 }
 function photoStep(d){const st=at(id),n=st.photos.length;if(n<2)return;const j=photoPlan(st).active;halt();manual=(j+d+n)%n;paintPhoto(st)}
 $('prev-photo').onclick=()=>photoStep(-1);$('next-photo').onclick=()=>photoStep(1);
 play.onclick=()=>playing?halt():start();next.onclick=advance;slider.oninput=()=>seek(+slider.value/1000);ink.onchange=()=>{lastPhotoKey='';render()};chain.onchange=()=>render();
 picker.onchange=()=>goStation(picker.value);
 overviewBtn.onclick=()=>{halt();flightFromHere();overview=!overview;render()};
 window.addEventListener('hashchange',()=>{if(!loaded||location.hash===hash())return;playing=false;overview=false;flight=null;cancelAnimationFrame(raf);choose(match(),'read')});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)halt()});window.addEventListener('pagehide',()=>{if(loaded)save()});
 new ResizeObserver(render).observe(box);
 for(const im of [a,b])im.addEventListener('error',()=>{if(im.hasAttribute('src'))$('notice').textContent='本地照片未载入；地图仍可步行。'});
 const ready=(async()=>{if(ids.length!==8||new Set(ids).size!==8||!window.eightScenes)throw Error('八桥图层不齐');
   for(const k of ids.slice(0,-1))for(const t of [true,false]){const l=leg(k,t),r=through(k,t),z=through(after(k),true);
    if(l?(!eq(l[0],r.line.at(-1))||!eq(l.at(-1),z.line[0])):!eq(r.line.at(-1),z.line[0]))throw Error('站间道路没有接上：'+k)}
   await Promise.all([window.eightScenes.ready,window.eightPhotoDetails?.ready,window.eightTwinInlay?.ready]);
   for(const [i,st] of rec.entries())picker.add(new Option((i+1)+'　'+st.name,st.id));buildPins();
   loaded=true;overview=!location.hash;for(const el of [play,next,picker,slider,overviewBtn])el.disabled=false;choose(match());return true})().catch(e=>{fatal=true;$('notice').textContent='无法打开完整八桥图册：'+e.message;return false});
 window.eightWalk={ready,state:()=>({id,p,tour,phase,playing,loaded,overview,view,hash:location.hash}),seek};
})();
