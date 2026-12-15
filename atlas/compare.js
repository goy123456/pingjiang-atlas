(() => {
  'use strict';
  // Source pixel centres from pingjiang-bridge-matches.json and the matching
  // locations in pingjiang-modern.json, in the coordinate systems of the images.
  const stations = [
    ['H01','打急路桥','保吉利桥',[9695,6370],[374.39,372.01]],
    ['H02','胡厢使桥','胡厢使桥',[9710,6998],[400.44,499.24]],
    ['H03','唐家桥','唐家桥',[9792,7087],[406.01,500.98]],
    ['H04','通利桥','通利桥',[9704,7198],[421.05,596.63]],
    ['H05','朱马交桥','朱马交桥',[9802,7308],[428.46,610.08]],
    ['H06','众安桥','众安桥',[9705,7398],[435.65,667.29]],
    ['H07','苏军桥','苏军桥',[9716,7730],[457.62,784.94]],
    ['H08','积庆桥','积庆桥',[9722,7995],[472.04,837.31]]
  ].map(([id,oldName,name,ancient,modern])=>({id,oldName,name,ancient,modern}));
  const byId = new Map(stations.map(s=>[s.id,s]));
  const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
  const times=(v,k)=>[v[0]*k,v[1]*k];
  const rotate=(p,c,s)=>[c*p[0]-s*p[1],s*p[0]+c*p[1]];
  const other=k=>k==='ancient'?'modern':'ancient';
  const originalAngle=Math.atan2(stations[7].modern[0]-stations[0].modern[0],stations[7].modern[1]-stations[0].modern[1]);
  const assets={
    ancient:{file:'static/media/ancient-tiles-v1/overview.jpg',size:[12540,18448],angle:0,tileBase:'static/media/ancient-tiles-v1/'},
    // Keep all bridge and saved camera coordinates in the original street
    // map's space. The second sheet extends that same Mercator grid.
    modern:{file:'static/media/pingjiang-modern.svg',size:[13000,13000],origin:[-6000,-6000],
      detail:[1000,1082.206623678193],context:'static/media/suzhou-context.svg',angle:originalAngle}
  };
  // Least-squares similarity from the original pan link. It maps free movement;
  // selecting a bridge always uses its two directly read positions.
  const mean=side=>times(stations.reduce((p,s)=>add(p,s[side]),[0,0]),1/stations.length);
  const avgA=mean('ancient'),avgM=mean('modern');
  let den=0,real=0,imag=0;
  for(const station of stations){
    const [x,y]=sub(station.ancient,avgA),[X,Y]=sub(station.modern,avgM);
    den+=x*x+y*y;real+=x*X+y*Y;imag+=x*Y-y*X;
  }
  real/=den;imag/=den;
  const forward=v=>rotate(v,real,imag);
  const inverse=v=>times(rotate(v,real,-imag),1/(real*real+imag*imag));
  function el(tag,cls,text) {
    const node=document.createElement(tag);if(cls)node.className=cls;if(text)node.textContent=text;return node;
  }
  function button(cls,text,action) {
    const b=el('button',cls,text);b.type='button';b.addEventListener('click',action);return b;
  }
  function svg(tag) {return document.createElementNS('http://www.w3.org/2000/svg',tag);}
  function bbox(points) {
    return [Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
  }
  function pointerShape(points) {
    const [a,b]=Array.from(points.values());if(!a)return null;
    return b?{p:times(add(a,b),.5),d:Math.hypot(a[0]-b[0],a[1]-b[1])}:{p:a,d:0};
  }
  function create(container,{onSelect}={}) {
    const root=el('section','eight-compare');root.setAttribute('aria-label','八桥古今联动地图');
    const actions=el('div','ec-actions'),group=el('div','ec-action-set'),panes=el('div','ec-panes');
    const places=el('nav','ec-places');places.setAttribute('aria-label','在两幅地图中定位桥位');
    const foot=el('div','ec-foot'),readout=el('p','ec-readout'),walk=el('a','ec-walk');
    readout.setAttribute('aria-live','polite');
    let selected=null,linked=true,labels=true,frame=0,disposed=false;
    const views={},placeButtons=new Map();
    const linkControl=button('', '',()=>{linked=!linked;refreshControls();});
    linkControl.setAttribute('data-compare-link','');
    const names=button('','桥名',()=>{labels=!labels;refreshControls();});
    names.setAttribute('aria-label','显示桥名');
    const reset=button('','复位',()=>{show(null);onSelect?.(null);});reset.setAttribute('data-compare-reset','');
    reset.setAttribute('aria-label','复位到八桥全览');
    const large=button('','放大视图',async()=>{
      if(document.fullscreenElement===root){await document.exitFullscreen();return;}
      if(root.classList.contains('ec-expanded')){root.classList.remove('ec-expanded');refreshControls();resize();return;}
      try{if(!root.requestFullscreen)throw Error();await root.requestFullscreen();}
      catch{if(!container.hidden){root.classList.add('ec-expanded');refreshControls();resize();}}
    });
    function tool(control,label,path){
      const icon=svg('svg'),line=svg('path');
      icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');
      line.setAttribute('d',path);icon.append(line);
      control.replaceChildren(icon,el('span','',label));
      group.append(control);
    }
    tool(linkControl,'双图联动','M10 14l4-4m-6 2-3 3a4 4 0 005 5l4-4m-4-8 4-4a4 4 0 015 5l-3 3');
    tool(names,'桥名','M12 21S4.5 14 4.5 9a7.5 7.5 0 1115 0C19.5 14 12 21 12 21ZM15 9a3 3 0 11-6 0 3 3 0 016 0');
    tool(reset,'复位','M4 5v6h6M4 11a8.2 8.2 0 118 9.2 8 8 0 01-6-2.7');
    tool(large,'全屏','M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6');
    actions.append(group,el('span','ec-help','拖动平移 · 滚轮或双指缩放'));
    foot.append(readout,walk);root.append(actions,panes,places,foot);container.append(root);
    function refreshControls() {
      linkControl.setAttribute('aria-pressed',String(linked));
      names.setAttribute('aria-pressed',String(labels));
      for(const v of Object.values(views)){
        v.markers.hidden=!labels;
        v.lines.style.display=labels?'':'none';
      }
      const expanded=document.fullscreenElement===root||root.classList.contains('ec-expanded');
      large.setAttribute('aria-pressed',String(expanded));large.lastChild.textContent=expanded?'退出':'全屏';
      for(const [id,b] of placeButtons)b.setAttribute('aria-pressed',String(id===selected));
      const st=byId.get(selected);walk.hidden=foot.hidden=!st;
      if(st){
        readout.textContent='宋图 · '+st.oldName+'　/　今名 · '+st.name;
        walk.textContent='进入'+st.name+'步行 →';walk.dataset.atlasStation=st.id;walk.href='index.html#walk-'+st.id;
      }else{
        readout.textContent='';
        walk.removeAttribute('data-atlas-station');walk.removeAttribute('href');
      }
    }
    function choose(id) {show(id);onSelect?.(id);}
    for(const st of stations){
      const b=button('',st.name,()=>choose(st.id));b.dataset.comparePick=st.id;places.append(b);placeButtons.set(st.id,b);
    }
    function buildView(key) {
      const map=assets[key],ancient=key==='ancient';
      const panel=el('section','ec-panel');panel.dataset.compareMap=key;
      const head=el('div','ec-map-head'),toolbar=el('div','ec-zoom'),output=el('output','','100%');
      const title=ancient?'宋 · 平江图':'今 · 平江街巷';
      const heading=el('div','ec-heading');
      const mapTitle=el('h3','');
      mapTitle.append(el('span','ec-era',ancient?'宋':'今'),ancient?'平江图':'平江街巷');
      heading.append(mapTitle);
      if(ancient){
        const whole=button('ec-whole','全幅',()=>{selected=null;fitSheet();onSelect?.(null);});
        whole.setAttribute('aria-label','查看宋图全幅');
        heading.append(whole);
      }
      head.append(heading,toolbar);
      const view=el('div','ec-viewport');view.tabIndex=0;view.setAttribute('role','group');
      view.setAttribute('aria-label',title+'。方向键平移，加减键缩放，Home 回到八桥全览。');
      const stage=el('div','ec-stage'),image=el('img');image.draggable=false;image.alt='';
      const lines=svg('svg');lines.classList.add('ec-leaders');lines.setAttribute('aria-hidden','true');
      const markers=el('div','ec-markers');markers.setAttribute('aria-label',title+'桥位');
      const warning=el('p','ec-warning',title+'底图未能载入。');warning.hidden=true;
      const credit=el('p','ec-credit');
      if(ancient){credit.textContent='《平江图》扫描图 · 桥位据图判读';}
      else{
        for(const [label,url] of [['OpenFreeMap','https://openfreemap.org/'],['© OpenMapTiles','https://openmaptiles.org/'],['© OpenStreetMap contributors','https://www.openstreetmap.org/copyright']]){
          const a=el('a','',label);a.href=url;a.target='_blank';a.rel='noopener';credit.append(a,' ');
        }
      }
      if(map.context){
        const context=el('img');context.alt='';context.draggable=false;
        context.style.width=context.style.height='100%';
        context.onerror=()=>{warning.textContent='周边街区底图未能载入，请刷新重试。';warning.hidden=false;};
        stage.append(context);context.src=map.context;
        const pct=(p,i)=>100*p[i]/map.size[i]+'%';
        const start=times(map.origin,-1);
        Object.assign(image.style,{left:pct(start,0),top:pct(start,1),width:pct(map.detail,0),height:pct(map.detail,1)});
      }else image.style.width=image.style.height='100%';
      stage.append(image);view.append(stage,lines,markers);panel.append(head,view,warning,credit);panes.append(panel);
      const c=Math.cos(map.angle),s=Math.sin(map.angle);
      const extent=bbox(stations.map(st=>rotate(st[key],c,s)));
      const home=rotate([(extent[0]+extent[2])/2,(extent[1]+extent[3])/2],c,-s);
      const v={key,map,view,stage,image,lines,markers,output,home,extent,c,s,center:home.slice(),zoom:1,
        w:0,h:0,fit:1,min:.05,max:18,pins:[],tiles:new Map(),pointers:new Map(),lastPointer:null,gestureStart:null,blockClick:0};
      const zoom=(direction,symbol,label)=>{
        const b=button('',symbol,()=>zoomAt(v,direction==='in'?1.36:1/1.36));
        b.dataset.compareZoom=direction;b.setAttribute('aria-label',label+(ancient?'古图':'今图'));return b;
      };
      v.minus=zoom('out','−','缩小');v.plus=zoom('in','＋','放大');toolbar.append(v.minus,output,v.plus);
      for(const st of stations){
        const name=ancient?st.oldName:st.name;
        const b=button('ec-pin',name,e=>{if(e.detail && performance.now()<v.blockClick)return;choose(st.id);});
        b.dataset.comparePin=st.id;b.setAttribute('aria-label','在双图中定位'+name);
        const path=svg('path'),dot=svg('circle');path.setAttribute('fill','none');path.setAttribute('stroke-width','1.25');
        dot.setAttribute('r','3');dot.setAttribute('stroke','#fbf6e6');dot.setAttribute('stroke-width','1.2');
        lines.append(path,dot);markers.append(b);v.pins.push({st,b,path,dot,name});
      }
      v.ready=new Promise(resolve=>{
        image.onload=()=>{schedule();resolve(true);};
        image.onerror=()=>{warning.hidden=false;resolve(false);};
      });
      image.src=map.file;
      return v;
    }
    // Rotate the viewport back into the source image. All four corners must
    // stay on the sheet, with a small bleed for subpixel rasterisation.
    function viewportSpan(v){
      const c=Math.abs(v.c),s=Math.abs(v.s);
      return [c*v.w+s*v.h+4,s*v.w+c*v.h+4];
    }
    function measure(v) {
      const w=v.view.clientWidth,h=v.view.clientHeight;if(!w||!h)return false;
      v.w=w;v.h=h;
      const [x0,y0,x1,y1]=v.extent;
      v.fit=Math.min((w-Math.min(172,w*.34))/Math.max(1,x1-x0),(h-53)/Math.max(1,y1-y0));
      const [iw,ih]=v.map.size;
      const [spanX,spanY]=viewportSpan(v);
      // Fit the entire historic sheet. The wider city map covers this scale
      // including the corners exposed by rotation.
      v.min=v.key==='modern' ? Math.max(spanX/iw,spanY/ih)/v.fit
        : Math.min(1,Math.min(w/iw,h/ih)/v.fit);
      v.max=Math.max(8,Math.min(32,(v.key==='ancient'?2.5:13)/v.fit));
      return true;
    }
    function scale(v){return v.fit*v.zoom;}
    function pixel(v,world){return add([v.w/2,v.h/2],times(rotate(sub(world,v.center),v.c,v.s),scale(v)));}
    function offset(v,p){return times(rotate(sub(p,[v.w/2,v.h/2]),v.c,-v.s),1/scale(v));}
    function bound(v,p) {
      const r=times(viewportSpan(v),.5/scale(v));
      return p.map((x,i)=>{
        const start=v.map.origin?.[i]??0,end=start+v.map.size[i];
        return 2*r[i]>=v.map.size[i]?(start+end)/2:clamp(x,start+r[i],end-r[i]);
      });
    }
    function cameraGesture(v,before,after,requested) {
      if(!v.w)return;
      const pair=views[other(v.key)],both=linked&&pair?.w;
      const factor=clamp(requested,Math.max(v.min/v.zoom,both?pair.min/pair.zoom:0),Math.min(v.max/v.zoom,both?pair.max/pair.zoom:Infinity));
      const prior=v.center.slice(),anchor=add(prior,offset(v,before));
      v.zoom*=factor;v.center=bound(v,sub(anchor,offset(v,after)));
      if(both){
        const convert=v.key==='ancient'?forward:inverse,back=v.key==='ancient'?inverse:forward;
        const delta=convert(sub(v.center,prior));pair.zoom*=factor;
        const wanted=add(pair.center,delta),actual=bound(pair,wanted);pair.center=actual;
        // Stop at the receiving sheet's edge without accumulating pan drift.
        v.center=bound(v,add(v.center,back(sub(actual,wanted))));
      }
      schedule();
    }
    function zoomAt(v,factor){const middle=[v.w/2,v.h/2];cameraGesture(v,middle,middle,factor);}
    function bind(v) {
      const area=v.view, point=e=>{const r=area.getBoundingClientRect();return [e.clientX-r.left-area.clientLeft,e.clientY-r.top-area.clientTop];};
      area.addEventListener('wheel',e=>{
        e.preventDefault();const p=point(e),units=e.deltaMode===1?16:e.deltaMode===2?v.h:1;
        cameraGesture(v,p,p,Math.exp(-clamp(e.deltaY*units,-300,300)*.0028));
      },{passive:false});
      area.addEventListener('pointerdown',e=>{
        if(e.pointerType==='mouse'&&e.button!==0)return;
        const p=point(e);v.pointers.set(e.pointerId,p);v.lastPointer=pointerShape(v.pointers);
        if(v.pointers.size===1)v.gestureStart=p;
        if(!e.target.closest('button')||v.pointers.size>1){e.preventDefault();area.setPointerCapture(e.pointerId);}
        if(v.pointers.size>1)v.blockClick=performance.now()+600;
      });
      area.addEventListener('pointermove',e=>{
        if(!v.pointers.has(e.pointerId))return;
        const p=point(e),old=v.lastPointer;v.pointers.set(e.pointerId,p);
        const next=pointerShape(v.pointers);
        if(v.pointers.size===1 && v.gestureStart && Math.hypot(...sub(p,v.gestureStart))<4)return;
        v.gestureStart=null;v.blockClick=performance.now()+400;area.classList.add('ec-drag');
        if(!area.hasPointerCapture(e.pointerId))area.setPointerCapture(e.pointerId);
        cameraGesture(v,old.p,next.p,old.d>3&&next.d>3?clamp(next.d/old.d,.5,2):1);
        v.lastPointer=next;e.preventDefault();
      });
      const finish=e=>{if(!v.pointers.delete(e.pointerId))return;v.lastPointer=pointerShape(v.pointers);
        if(!v.pointers.size){v.gestureStart=null;area.classList.remove('ec-drag');}};
      for(const event of ['pointerup','pointercancel','lostpointercapture'])area.addEventListener(event,finish);
      area.addEventListener('keydown',e=>{
        if(e.target!==area)return;
        const delta={ArrowLeft:[54,0],ArrowRight:[-54,0],ArrowUp:[0,54],ArrowDown:[0,-54]}[e.key];
        if(delta){const c=[v.w/2,v.h/2];cameraGesture(v,c,add(c,delta),1);}
        else if(['+','=','Add'].includes(e.key))zoomAt(v,1.36);
        else if(['-','_','Subtract'].includes(e.key))zoomAt(v,1/1.36);
        else if(e.key==='Home'){show(null);onSelect?.(null);}
        else return;e.preventDefault();
      });
    }
    function drawTiles(v) {
      if(!v.map.tileBase)return;
      const z=scale(v),demand=z*Math.min(window.devicePixelRatio||1,3),needed=new Set();
      const [W,H]=v.map.size,T=768;
      if(v.image.naturalWidth && demand>v.image.naturalWidth/W){
        const d=[1,2,4,8].filter(level=>demand*level<=1).at(-1)||1,span=T*d;
        const l=v.center[0]-v.w/(2*z),t=v.center[1]-v.h/(2*z);
        const minX=Math.max(0,Math.floor(l/span)),maxX=Math.min(Math.ceil(W/span)-1,Math.floor((l+v.w/z)/span));
        const minY=Math.max(0,Math.floor(t/span)),maxY=Math.min(Math.ceil(H/span)-1,Math.floor((t+v.h/z)/span));
        for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
          const k=d+'/'+x+'-'+y;needed.add(k);let tile=v.tiles.get(k);
          if(!tile){tile=el('img');tile.alt='';tile.draggable=false;tile.decoding='async';
            tile.style.visibility='hidden';tile.onload=()=>{tile.style.visibility='visible';};
            tile.src=v.map.tileBase+k+'.jpg';v.stage.append(tile);v.tiles.set(k,tile);}
          Object.assign(tile.style,{left:100*x*span/W+'%',top:100*y*span/H+'%',
            width:100*Math.min(span,W-x*span)/W+'%',height:100*Math.min(span,H-y*span)/H+'%'});
        }
      }
      for(const [key,tile] of v.tiles)if(!needed.has(key)){tile.remove();v.tiles.delete(key);}
    }
    function markers(v) {
      const groups=[[],[]],padY=14,compact=v.w<260,step=compact?25:28;
      v.markers.classList.toggle('ec-compact',compact);
      for(const [i,pin] of v.pins.entries()){
        const [x,y]=pixel(v,pin.st[v.key]);const visible=x>=2&&y>=2&&x<=v.w-2&&y<=v.h-2;
        pin.b.hidden=!visible;pin.dot.style.display=pin.path.style.display=visible?'':'none';if(!visible)continue;
        pin.x=x;pin.y=y;pin.word=Math.ceil(pin.name.length*(compact?12:14)+15);
        let side=[0,0,1,0,1,1,0,1][i];
        // In a narrow pane, keep the caption on the clearer side of the river.
        if(Math.min(x,v.w-x)<pin.word+10)side=x<v.w/2?1:0;
        groups[side].push(pin);
      }
      groups.forEach((pins,side)=>{
        pins.sort((a,b)=>a.y-b.y);
        const spacing=Math.min(step,(v.h-2*padY)/Math.max(1,pins.length-1));
        let boundary=padY-spacing;
        for(const p of pins){p.labelY=Math.max(p.y,boundary+spacing);boundary=p.labelY;}
        boundary=v.h-padY+spacing;
        for(let i=pins.length-1;i>=0;i--){pins[i].labelY=Math.min(pins[i].labelY,boundary-spacing);boundary=pins[i].labelY;}
        for(const p of pins){
          const x=clamp(side?p.x+20:p.x-20-p.word,3,v.w-p.word-3),y=p.labelY;
          const active=p.st.id===selected,color=active?'#934a30':'#455b4d';
          p.b.style.cssText='width:'+p.word+'px;transform:translate('+Math.round(x)+'px,'+Math.round(y-12)+'px)';
          p.b.setAttribute('aria-pressed',String(active));p.path.setAttribute('stroke',color);
          p.path.setAttribute('d','M'+p.x+' '+p.y+'L'+(side?x:x+p.word)+' '+y);
          p.dot.setAttribute('cx',p.x);p.dot.setAttribute('cy',p.y);p.dot.setAttribute('r',active?'4.3':'2.8');p.dot.setAttribute('fill',color);
        }
      });
    }
    function render() {
      frame=0;if(disposed)return;
      for(const v of Object.values(views)){
        if(!v.w||!v.h)continue;const z=scale(v),o=pixel(v,v.map.origin||[0,0]);
        v.stage.style.width=v.map.size[0]*z+'px';v.stage.style.height=v.map.size[1]*z+'px';
        v.stage.style.transform='translate('+o[0]+'px,'+o[1]+'px) rotate('+v.map.angle+'rad)';
        v.output.textContent=Math.round(v.zoom*100)+'%';
        const mate=views[other(v.key)];
        v.minus.disabled=v.zoom<=v.min+1e-6 || (linked&&mate.zoom<=mate.min+1e-6);
        v.plus.disabled=v.zoom>=v.max-1e-6 || (linked&&mate.zoom>=mate.max-1e-6);
        v.view.dataset.zoom=v.zoom.toFixed(6);v.view.dataset.center=v.center.join(',');
        drawTiles(v);markers(v);
      }
    }
    function schedule(){if(!disposed&&!frame)frame=requestAnimationFrame(render);}
    function constrain(){
      const {ancient,modern}=views;
      if(linked){
        // A change of aspect ratio may raise the minimum on just one side.
        // Apply that change to both sheets so the relative magnification holds.
        const factor=clamp(1,Math.max(ancient.min/ancient.zoom,modern.min/modern.zoom),
          Math.min(ancient.max/ancient.zoom,modern.max/modern.zoom));
        ancient.zoom*=factor;modern.zoom*=factor;
      }
      for(const v of Object.values(views)){
        v.zoom=clamp(v.zoom,v.min,v.max);
        v.center=bound(v,v.center);
      }
    }
    function fitSheet(defer=true){
      const {ancient,modern}=views;
      ancient.zoom=ancient.min;
      ancient.center=times(ancient.map.size,.5);
      if(linked){
        modern.zoom=ancient.zoom;
        modern.center=add(avgM,forward(sub(ancient.center,avgA)));
      }
      constrain();refreshControls();if(defer)schedule();
    }
    function resize(){
      if(disposed)return;
      const v=views.ancient;
      const whole=v.w && Math.abs(v.zoom-v.min)<1e-6;
      if(Object.values(views).every(measure)){
        if(whole)fitSheet(false);
        else constrain();
        // A ResizeObserver runs just before paint. Waiting for another
        // animation frame here exposes the previous sheet at the new size.
        cancelAnimationFrame(frame);
        render();
      }
    }
    function show(id=null) {
      const st=byId.get(id);selected=st?.id||null;
      for(const v of Object.values(views)){
        measure(v);v.zoom=st?3.35:1;
        v.center=(st?st[v.key]:v.home).slice();
      }
      constrain();refreshControls();schedule();
    }
    function state(){
      const snap=v=>({center:v.center.slice(),zoom:v.zoom});
      return {selected,linked,labels,ancient:snap(views.ancient),modern:snap(views.modern)};
    }
    function restore(snapshot){
      if(!snapshot||!Object.values(views).every(v=>{const p=snapshot[v.key];return Array.isArray(p?.center)&&p.center.length===2&&p.center.every(Number.isFinite)&&Number.isFinite(p.zoom)&&p.zoom>0;}))return;
      selected=byId.has(snapshot.selected)?snapshot.selected:null;linked=snapshot.linked!==false;labels=snapshot.labels!==false;
      for(const v of Object.values(views)){measure(v);v.zoom=snapshot[v.key].zoom;v.center=snapshot[v.key].center.slice();}
      constrain();refreshControls();schedule();
    }
    views.ancient=buildView('ancient');views.modern=buildView('modern');
    for(const v of Object.values(views))bind(v);
    const observer=new ResizeObserver(resize);for(const v of Object.values(views))observer.observe(v.view);
    window.addEventListener('resize',resize);
    function leaveExpanded(){
      if(root.classList.contains('ec-expanded')){root.classList.remove('ec-expanded');refreshControls();resize();}
      if(document.fullscreenElement===root)document.exitFullscreen().catch(()=>{});
    }
    // A station opens in the same document. Its router hides the map host,
    // so the browser's usual automatic full-screen exit on navigation never runs.
    walk.addEventListener('click',e=>{
      if(e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey)leaveExpanded();
    });
    const hostChanges=new MutationObserver(()=>{if(container.hidden)leaveExpanded();});
    hostChanges.observe(container,{attributes:true,attributeFilter:['hidden']});
    const fullChange=()=>{if(container.hidden&&document.fullscreenElement===root)leaveExpanded();refreshControls();resize();};
    document.addEventListener('fullscreenchange',fullChange);
    const escape=e=>{if(e.key==='Escape'&&root.classList.contains('ec-expanded')){root.classList.remove('ec-expanded');refreshControls();resize();large.focus();}};
    document.addEventListener('keydown',escape);
    const api={show,state,restore,resize,ready:Promise.all(Object.values(views).map(v=>v.ready)),destroy(){
      disposed=true;cancelAnimationFrame(frame);observer.disconnect();hostChanges.disconnect();window.removeEventListener('resize',resize);document.removeEventListener('fullscreenchange',fullChange);
      document.removeEventListener('keydown',escape);root.remove();
    }};
    root.eightCompare=api;show(null);return api;
  }
  window.EightCompare=Object.freeze({create});
})();
