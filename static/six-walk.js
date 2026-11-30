(()=>{
 const q=s=>document.querySelector(s),d=q('#sw-walk'),entry=q('#sw-entry'),twin=q('#tw-entry');
 if(!d||!entry)return;
 const routes=JSON.parse(q('#sw-routes').textContent),by=new Map(routes.map(r=>[r.id,r]));
 const pick=q('#sw-picker'),map=q('#sw-map'),go=q('#sw-go'),trail=q('#sw-trail'),ink=q('#sw-ink'),actor=q('#sw-person'),art=actor.querySelector('image');
 let r,selected=null,raf=0,phase='ready',beforeOpen;
 const onward=q('#sw-next'),svgPath=pts=>'M'+pts.map(p=>p.join(',')).join(' L');
 let legT=0, finishLeg=null;
 const tourRoute=id=>({...by.get(id),...by.get(id).tour,through:true});
 const savedStep=step=>(r.through?'tour:':'')+step;
 function frame(line){
   const xs=line.map(p=>p[0]),ys=line.map(p=>p[1]),w=Math.max(43,Math.max(...xs)-Math.min(...xs)+17,(Math.max(...ys)-Math.min(...ys)+12)*1.55),h=w/1.55;
   return [(Math.min(...xs)+Math.max(...xs)-w)/2,(Math.min(...ys)+Math.max(...ys)-h)/2,w,h];
 }
 const stops=routes.flatMap(a=>a.id==='H01'?[a,{id:'H02',name:'胡厢使桥 → 唐家桥'}]:[a]);
 for(const a of stops)pick.add(new Option(a.name,a.id));
 twin.before(entry);
 function context(id){
   const pair=id==='H02'||id==='H03';
   selected=by.has(id)||pair?id:'H01';
   entry.hidden=pair;twin.hidden=!pair;
   entry.textContent=selected==='H01'?'从保吉利桥出发 →':by.has(selected)?'走一遍'+by.get(selected).name+' ↱':'走一遍八桥 ↱';
 }
 context(q('#bridge-list [data-bridge][aria-pressed=true]')?.dataset.bridge);
 window.addEventListener('comparison-context',e=>context(e.detail?.bridge?.id));
 const ns='http://www.w3.org/2000/svg';
 function pin(pt,text,below){
   const group=document.createElementNS(ns,'g'),dot=document.createElementNS(ns,'circle'),lab=document.createElementNS(ns,'text');
   group.setAttribute('transform','translate('+pt.join(' ')+')');dot.setAttribute('r','.27');lab.setAttribute('y',below?'2.1':'-1.4');
   lab.textContent=text;group.append(dot,lab);q('#sw-pins').append(group);
 }
 function draw(t){
   const len=trail.getTotalLength(),dist=t*len,p=trail.getPointAtLength(dist),a=trail.getPointAtLength(Math.max(0,dist-.06)),b=trail.getPointAtLength(Math.min(len,dist+.06));
   const dx=b.x-a.x,dy=b.y-a.y,vertical=Math.abs(dy)>Math.abs(dx);
   const file='media/double-bridge-pixel-'+(vertical&&dy>0?'south':'east')+'.png';
   if(art.getAttribute('href')!==file)art.setAttribute('href',file);
   art.setAttribute('transform',dx<0&&!vertical?'scale(-1 1)':'scale(1)');actor.setAttribute('transform','translate('+p.x+' '+p.y+')');
   ink.setAttribute('stroke-dasharray',t+' '+(1.001-t));ink.style.visibility=t?'visible':'hidden';
 }
 function render(id,through=false){
   cancelAnimationFrame(raf);finishLeg=null;r=through?tourRoute(id):by.get(id);phase='ready';d.dataset.walk=id;d.dataset.phase=phase;pick.value=id;
   q('#sw-title').textContent=r.name;q('#sw-step').textContent='起点 · '+r.start;q('#sw-caption').textContent=r.start+' → '+r.name+' → '+r.end;
   q('#sw-source').textContent='苏州市志办《平江河上的老桥》 · 第'+r.locator+'条';q('#sw-walk details').open=false;
   q('#sw-geometry-note').textContent='步行线沿今图街道与桥面绘制。';onward.hidden=true;q('#sw-record').hidden=false;go.hidden=false;
   const path=pts=>'M'+pts.map(p=>p.join(',')).join(' L');trail.setAttribute('d',path(r.line));ink.setAttribute('d',path(r.line));q('#sw-deck').setAttribute('d',path(r.deck));
   const start=r.line[0],end=r.line.at(-1);
   map.setAttribute('viewBox',frame(r.line).join(' '));
   map.setAttribute('aria-label',r.name+'局部今图，'+r.start+'经过桥面至'+r.end);
   q('#sw-pins').replaceChildren();pin(start,r.start,true);pin(end,r.end,true);
   go.disabled=false;go.textContent='出发过桥 →';draw(0);atlasWalkUrl.save(id,savedStep('ready'))
 }
 function stop(){cancelAnimationFrame(raf);phase='done';d.dataset.phase=phase;draw(1);go.disabled=false;go.textContent='再走一次 ↺';q('#sw-step').textContent='抵达 · '+r.end;q('#sw-caption').textContent=r.note;onward.hidden=false;onward.textContent=r.id==='H08'?'重新从保吉利桥出发 ↺':'走向'+nextName()+' →';if(r.id==='H08'&&r.through)q('#sw-step').textContent='巡游终点 · '+r.end;atlasWalkUrl.save(r.id,savedStep('done'))}
 const nextId=()=>r.id==='H03'?'H04':stops[stops.findIndex(s=>s.id===r.id)+1]?.id;
 const nextName=()=>by.get(nextId())?.name.split('（')[0]||'胡厢使桥';
 // Every leg starts at the previous landing and ends at the next route's first point.
 const twinView=[378,484,48,32];
 function fromTwin(){
   const line=by.get('H04').fromTwin;
   return {id:'H03',name:'唐家桥',line:[line[0]],onward:line,locator:93,
     xy:[406.01,500.98],deck:[[405.57,498.67],[406.45,503.29]]};
 }
 function connect(resume=0){
   cancelAnimationFrame(raf);
   const to=nextId(),first=to==='H02',dest=first?null:tourRoute(to);
   const readPath=el=>[...el.getAttribute('d').matchAll(/([\d.]+),([\d.]+)/g)].map(m=>[+m[1],+m[2]]);
   const west=first?readPath(q('#tw-east')).reverse():null;
   if(first&&r.bank.at(-1).join()!==west[0].join())throw Error('Disconnected twin approach');
   const points=first?r.bank.concat(west.slice(1)):r.onward,
     last=first?west.at(-1):dest.line[0];
   if(points[0].join()!==r.line.at(-1).join()||points.at(-1).join()!==last.join())throw Error('Disconnected walk: '+r.id);
   const start=r.id==='H03'?twinView:frame(r.line),end=first?twinView:frame(dest.line);
   const endXY=first?[400.44,499.24]:dest.xy;
   const wide=frame([...points,r.xy,endXY]),name=nextName(),short=r.name.split('（')[0];
   // For short neighbouring bridges never zoom in during the overview.
   const w=Math.max(wide[2]*1.28,start[2],end[2]);wide[0]-=(w-wide[2])/2;wide[1]-=(w-wide[2])/3.1;wide[2]=w;wide[3]=w/1.55;
   const back=r.through&&['H04','H06','H07'].includes(r.id);
   const caption=first?'沿东岸南行，再向西过胡厢使桥进曹胡徐巷。':
     back?'从'+r.end+'原桥折返，沿平江路走向'+name+'。':
     '沿平江路向南，走到'+name+'的'+(['H04','H06','H07'].includes(to)?'东侧桥口。':'北侧路口。');
   phase='link';d.dataset.phase=phase;d.dataset.walk=r.id;pick.value=r.id==='H03'?'H02':r.id;
   q('#sw-title').textContent=short+' → '+name;q('#sw-step').textContent='桥间步行';q('#sw-caption').textContent=caption;
   q('#sw-source').textContent='苏州市志办 · 第'+r.locator+'、'+(first?94:dest.locator)+'条';
   q('#sw-geometry-note').textContent='桥与河巷的关系见地方志，桥间步行线沿今图相连的道路绘制。';
   q('#sw-walk details').open=false;q('#sw-record').hidden=true;go.hidden=true;onward.hidden=false;onward.textContent='跳过这段步行 →';
   trail.setAttribute('d',svgPath(points));ink.setAttribute('d',svgPath(points));q('#sw-deck').setAttribute('d',svgPath(r.deck)+' '+(first?q('[data-pick="H02"] .tw-mark').getAttribute('d'):svgPath(dest.deck)));
   const pins=q('#sw-pins');pins.replaceChildren();pin(r.xy,short,false);pin(endXY,name,true);
   // Label the long north–south street itself, never the return over a bridge.
   const south=points.slice(1).map((p,i)=>[points[i],p]).filter(([a,b])=>b[1]-a[1]>20&&Math.abs(b[0]-a[0])<(b[1]-a[1])*.4).sort(([a,b],[c,d])=>(d[1]-c[1])-(b[1]-a[1]))[0];
   if(south)pin(south[0].map((x,i)=>(x+south[1][i])/2),'平江路 ↓',false);
   map.setAttribute('aria-label',short+'到'+name+'。'+caption);
   const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>(x=clamp(x))*x*(3-2*x),mix=(a,b,f)=>a.map((x,i)=>x+(b[i]-x)*f);
   const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
   function paint(t){
     legT=t;
     const view=reduced?wide:t<.16?mix(start,wide,smooth(t/.16)):mix(wide,end,smooth((t-.84)/.16));
     map.setAttribute('viewBox',view.join(' '));draw(clamp((t-.16)/.68));
     const k=view[2]/46;actor.setAttribute('transform',actor.getAttribute('transform')+' scale('+Math.max(1,k*.83)+')');
     [...pins.children].forEach((el,i)=>{const lab=el.lastChild;lab.style.textAnchor=i===0?'end':'start';lab.style.fontSize=(1.25*k)+'px';lab.style.strokeWidth=(.24*k)+'px';lab.setAttribute('x',(i===0?-1.2:1.1)*k);lab.setAttribute('y',(i===1?2.1:-1.4)*k)});
   }
   finishLeg=()=>{cancelAnimationFrame(raf);finishLeg=null;if(first)advance('H02');else{render(to,true);go.focus({preventScroll:true})}};
   try{sessionStorage.removeItem(progressKey())}catch{}
   atlasWalkUrl.save(r.id,savedStep('link:'+resume));paint(resume);onward.focus({preventScroll:true});
   if(reduced){onward.textContent='抵达'+name+' →';return}
   const duration=Math.min(8200,Math.max(3800,trail.getTotalLength()*62)),begin=performance.now()-resume*duration;
   function tick(now){if(!d.open||phase!=='link')return;const t=clamp((now-begin)/duration);paint(t);if(t<1)raf=requestAnimationFrame(tick);else finishLeg()}
   raf=requestAnimationFrame(tick);
 }
 const progressKey=()=>location.pathname+':walk-link:'+r.id+':'+Boolean(r.through);
 function checkpoint(){if(d.open&&phase==='link'){try{sessionStorage.setItem(progressKey(),String(legT))}catch{}}}
 // History changes made inside pagehide can be discarded by a browser reload.
 // Use the tab's checkpoint only when this history entry already owns this leg.
 window.addEventListener('pagehide',checkpoint);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)checkpoint()});
 function resumed(t){try{return Math.min(1,Math.max(t,Number(sessionStorage.getItem(progressKey()))||0))}catch{return t}}
 function walk(){
   if(phase==='walking')return;phase='walking';atlasWalkUrl.save(r.id,savedStep('ready'));d.dataset.phase=phase;onward.hidden=true;go.disabled=true;go.textContent='过桥中…';q('#sw-caption').textContent='走过'+r.name+'，桥下是'+r.river+'。';q('#sw-step').textContent='途中 · '+r.start;
   if(matchMedia('(prefers-reduced-motion: reduce)').matches){stop();return}
   const begin=performance.now();function tick(now){const t=Math.min(1,(now-begin)/3500);draw(t);if(t<1)raf=requestAnimationFrame(tick);else stop()}raf=requestAnimationFrame(tick)
 }
 function show(){if(!d.open){beforeOpen=document.activeElement;d.showModal()}}
 function open(id,through=false){show();render(by.has(id)?id:routes[0].id,through);go.focus({preventScroll:true})}
 function advance(id){
   if(id==='H02'){cancelAnimationFrame(raf);d.close();window.dispatchEvent(new Event('walk-enter-twin'));return}
   render(id);go.focus({preventScroll:true})
 }
 window.addEventListener('walk-leave-twin',()=>{show();r=fromTwin();connect()});
 entry.onclick=()=>open(selected);go.onclick=walk;pick.onchange=()=>advance(pick.value);q('#sw-close').onclick=()=>d.close();
 onward.onclick=()=>{if(phase==='link'){finishLeg();return}if(phase==='done'){if(r.id==='H08')advance('H01');else connect()}};
 q('#sw-record').onclick=()=>{d.close();q('#bridge-list [data-bridge="'+r.id+'"]')?.click()};
 d.addEventListener('close',()=>{if(d.open)return;cancelAnimationFrame(raf);atlasWalkUrl.leave();if(!document.querySelector('dialog[open]')&&beforeOpen?.isConnected&&!beforeOpen.hidden)beforeOpen.focus({preventScroll:true})});
 function restore(){
   const dest=atlasWalkUrl.read(),tw=q('#tw-walk');
   if(!dest){if(d.open)d.close();if(tw.open)tw.close();return}
   const through=dest.step?.startsWith('tour:'),step=through?dest.step.slice(5):dest.step;
   const link=typeof step==='string'&&step.startsWith('link:'),progress=link?Math.min(1,Math.max(0,Number(step.slice(5))||0)):0;
   if(dest.id==='H03'&&link){if(tw.open)tw.close();show();r=fromTwin();connect(resumed(progress))}
   else if(by.has(dest.id)){
     if(tw.open)tw.close();open(dest.id,through);if(step==='done')stop();
     else if(link&&dest.id!=='H08')connect(resumed(progress));
   }else{
     if(d.open)d.close();window.dispatchEvent(new CustomEvent('walk-enter-twin',{detail:dest}));
   }
 }
 window.addEventListener('hashchange',restore);restore();
})();
