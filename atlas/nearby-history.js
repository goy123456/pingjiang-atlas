(() => {
  'use strict';

  const clamp = (v,lo,hi) => Math.max(lo, Math.min(v,hi));
  function smooth(t) { t=clamp(t,0,1); return t*t*(3-2*t); }

  // The glass-free edge of the old double-bridge study: keep the photograph
  // upright, feather the paper edges, then develop it outward from the bank.
  function prepare(image,frame) {
    if(frame.waterside && window.eightWatersideFrames)return window.eightWatersideFrames.prepare(image,frame.waterside);
    const [x,y,w,h]=frame.crop || [0,0,1,1];
    const sw=image.naturalWidth*w, sh=image.naturalHeight*h;
    const ratio=Math.min(1,760/Math.max(sw,sh));
    const plate=document.createElement('canvas');
    plate.width=Math.max(1,Math.round(sw*ratio));
    plate.height=Math.max(1,Math.round(sh*ratio));
    const ctx=plate.getContext('2d');
    ctx.drawImage(image,x*image.naturalWidth,y*image.naturalHeight,sw,sh,0,0,plate.width,plate.height);
    if(frame.cutout)return plate;
    if(frame.skyline){
      // Trace the edge of the photographed roofline.
      ctx.save();ctx.globalCompositeOperation='destination-out';
      ctx.filter='blur('+Math.max(1,plate.height*.013)+'px)';
      ctx.beginPath();ctx.moveTo(-8,-8);
      for(const [u,v] of frame.skyline)ctx.lineTo(u*plate.width,v*plate.height);
      ctx.lineTo(plate.width+8,-8);ctx.closePath();ctx.fill();ctx.restore();
    }
    ctx.scale(plate.width,plate.height);
    ctx.globalCompositeOperation='destination-in';
    const edge=ctx.createRadialGradient(.5,.48,.28,.5,.48,.63);
    for(const [at,alpha] of [[0,1],[.42,.99],[.7,.72],[1,0]])edge.addColorStop(at,'rgba(0,0,0,'+alpha+')');
    ctx.fillStyle=edge;ctx.fillRect(0,0,1,1);
    for(const edge of [ctx.createLinearGradient(0,0,1,0),ctx.createLinearGradient(0,0,0,1)]){
      for(const [at,alpha] of [[0,0],[.055,.28],[.17,1],[.80,1],[.94,.38],[1,0]])edge.addColorStop(at,'rgba(0,0,0,'+alpha+')');
      ctx.fillStyle=edge;ctx.fillRect(0,0,1,1);
    }
    return plate;
  }

  function create(button,frames,onOpen,onLoad) {
    const all=new Map(frames.map(frame=>['archive-'+frame.id,frame]));
    const plates=new Map(), date=button.querySelector('.archive-date');
    const developed=document.createElement('canvas');
    const bridgePhoto={...window.eightWalkPictures.scenes.H02,id:'huxiangshi-2012',date:'2012 年',title:'胡厢使桥',caption:'Kevin A. McGill 摄于 2012 年 1 月 4 日。顺着桥额可辨认胡厢使桥，水中映着桥拱与两侧房屋。',relatedSource:'https://dfzb.suzhou.gov.cn/szdoc/szsdfz/resource/attached/20181127163457_9994.jpg',relatedLabel:'看八十年代的胡厢使桥 ↗'};
    all.set('archive-'+bridgePhoto.id,bridgePhoto);
    let current=null, bounds=null, exposure=null, dateHalfWidth=0, measuredWidth=0;
    function fetchPlate(frame) {
      if(plates.has(frame))return plates.get(frame);
      const image=new Image();
      plates.set(frame,null);
      image.onload=()=>{plates.set(frame,prepare(image,frame));onLoad();};
      image.onerror=()=>{plates.set(frame,false);onLoad();};
      image.src=frame.thumb || frame.src;
      return null;
    }
    function nearby(xy) {
      if(!xy)return [];
      return frames.map(frame=>{
        const distance=Math.hypot(xy[0]-frame.xy[0],xy[1]-frame.xy[1]);
        return {frame,distance,radius:frame.radius ?? 12};
      }).filter(hit=>hit.distance<hit.radius).sort((a,b)=>a.distance-b.distance);
    }
    const closestPhoto=xy=>nearby(xy).find(({frame})=>!frame.registeredBridge && !frame.companion);
    function loadingAt(xy) {
      const hit=closestPhoto(xy);
      if(!hit || smooth((1-hit.distance/hit.radius)/.72)<.8)return null;
      return fetchPlate(hit.frame)===null?hit.frame.id:null;
    }
    function hide() {button.hidden=true;current=null;bounds=null;exposure=null;}
    function placeDate(occupied) {
      if(!bounds)return;
      const {x,y,w,h,width,height}=bounds,half=dateHalfWidth;
      const locations=[...(bounds.dates||[]).map(([px,py])=>[px-x,py-y]),
        [w/2,h+6],[half+2,h+6],[w-half-2,h+6],[w/2,8],[half+2,8],[w-half-2,8]];
      for(const [dx,dy] of locations){
        const cx=clamp(x+dx,half+4,width-half-4),cy=clamp(y+dy,11,height-11);
        if(occupied.some(([l,t,r,b])=>cx+half>l && cx-half<r && cy+8>t && cy-8<b))continue;
        date.style.left=cx-x+'px';date.style.top=cy-y+'px';return;
      }
      date.style.left=clamp(x+w/2,half+4,width-half-4)-x+'px';
      date.style.top=clamp(y+8,11,height-11)-y+'px';
    }
    function positionButton(frame,x,y,w,h,strength,width,height,dates) {
      exposure={id:frame.id,strength};
      const changed=current!==frame;
      if(changed){
        current=frame;
        button.setAttribute('aria-label','放大照片，'+frame.date+'，'+frame.title);
        button.dataset.frame=frame.id;date.textContent=frame.date;
      }
      button.hidden=false;button.disabled=strength<.28;
      button.style.left=x+'px';button.style.top=y+'px';
      button.style.width=w+'px';button.style.height=(h+13)+'px';
      date.style.opacity=String(smooth((strength-.3)/.5));
      if(changed || measuredWidth!==width){
        dateHalfWidth=Math.ceil(date.offsetWidth/2);
        measuredWidth=width;
      }
      bounds={x,y,w,h,width,height,dates};
      return placeDate;
    }
    function registerBridge(photo,{width,height,foot}){
      const frame=all.get('archive-'+photo.frameId);
      if(!frame){hide();return;}
      const [left,top,right,bottom]=photo.bounds;
      const w=Math.min(width-10,Math.max(44,right-left));
      const x=clamp((left+right-w)/2,5,width-w-5);
      const feetInColumn=foot[0]>=x-16 && foot[0]<=x+w+16;
      const y=Math.max(5,top,feetInColumn?foot[1]+8:0);
      const h=Math.min(Math.max(31,bottom-y),height-y-19);
      if(h<1){hide();return;}
      return positionButton(frame,x,y,w,h,photo.strength,width,height);
    }
    function draw(g,{q,screen,foot,width,height,scale,reducedMotion,photoStrength,archiveInk}) {
      const hit=closestPhoto(q);
      if(!hit){hide();return;}
      const {frame,radius,distance}=hit;
      const t=smooth((1-distance/radius)/.72);
      const naturalStrength=reducedMotion?Number(t>=.36):t;
      const plate=fetchPlate(frame);
      if(!plate || naturalStrength<.025){hide();return;}
      const strength=photoStrength?photoStrength(frame.id,naturalStrength):naturalStrength;
      if(strength===null){hide();return;}
      if(frame.waterside && window.eightWatersideFrames){
        const area=window.eightWatersideFrames.draw(g,plate,frame.waterside,{screen,foot,width,height,scale,reducedMotion},strength);
        if(!area){hide();return;}
        if(strength>.3 && archiveInk){
          const joins=window.eightWatersideFrames.joins?.(frame.waterside)||[];
          for(let i=1;i<joins.length;i++){
            const [x,y]=screen(...joins[i-1]),[xx,yy]=screen(...joins[i]);
            archiveInk.push([Math.min(x,xx)-4,Math.min(y,yy)-7,Math.max(x,xx)+4,Math.max(y,yy)+7]);
          }
        }
        return positionButton(frame,area.x,area.y,area.w,area.h,strength,width,height,area.dates);
      }
      const [anchorX,ay]=screen(...frame.xy);
      const ax=clamp(anchorX,5,width-5);
      const aspect=plate.width/plate.height;
      const small=width<550, gap=small?16:20;
      const preferred=frame.side || -1;
      const available=preferred<0?ax:width-ax;
      const side=available<Math.min(85,width*.22) ? -preferred : preferred;
      const space=side<0?ax:width-ax;
      // Keep the city-wide view at the departure point, off the bridge deck.
      const opening=frame.placement==='departure';
      const above=foot[1]-72,below=height-foot[1]-44;
      const sideRoom=space-gap-3;
      // A lane close to the viewport edge can have less space beside the
      // walker than above them. Keep its photograph on the same bank.
      const aboveLane=frame.walkStation && !opening && sideRoom<Math.min(140,width*.37) &&
        above*aspect>sideRoom;
      const limit=opening?Math.min(width-12,Math.max(above,below)*aspect)
        :aboveLane?Math.min(width*.40,above*aspect):sideRoom;
      const w=frame.waterPoint ? Math.min(frame.waterSpan*scale,width*.42) : Math.min(width*(small ? .50 : .38),340,height*.52*aspect,limit);
      if(w<38){hide();return;}
      const h=w/aspect;
      let x=opening?clamp(ax-w*.55,6,width-w-6):side<0?ax-gap-w:ax+gap;
      let y=clamp(ay-h*.95-6,8,height-h-27);
      if(opening)y=below>=above?clamp(ay+18,foot[1]+13,height-h-22):clamp(ay-h-69,5,foot[1]-h-66);
      if(aboveLane){
        x=clamp(x,6,width-w-6);
        y=clamp(foot[1]-64-h,5,height-h-27);
      }
      if(frame.waterPoint){
        const [wx,wy]=screen(...frame.waterPoint);
        // The water continues north below the double bridge. Use the visible
        // reach on a wide, shallow map, following the direction of its banks.
        y=Math.min(wy-h*.78,height-h-25);
        x=wx-w/2+.14*(y+h*.78-wy);
        if(x<3 || x+w>width-3 || y<3){hide();return;}
      }
      // The sheet stays tied to its bank. If a walker enters that bank, leave
      // the walker's head and feet clear of the touch target.
      if(!opening && foot[0]>x-14 && foot[0]<x+w+14 && foot[1]>y-8 && foot[1]-50<y+h+16){
        const beside=side<0?foot[0]-gap-w:foot[0]+gap;
        if(!frame.waterPoint && beside>=5 && beside+w<=width-5){
          x=beside;
        }else{
          const upper=foot[1]-52-h-14;
          y=upper>=5?upper:clamp(foot[1]+10,5,height-h-24);
        }
      }
      let bitmap=plate;
      if(strength<.99 && !reducedMotion){
        const dw=Math.max(1,Math.ceil(w)),dh=Math.max(1,Math.ceil(h));
        if(developed.width!==dw)developed.width=dw;
        if(developed.height!==dh)developed.height=dh;
        const dc=developed.getContext('2d');
        dc.globalCompositeOperation='source-over';dc.clearRect(0,0,dw,dh);
        dc.drawImage(plate,0,0,dw,dh);
        const ox=side<0?dw*.87:dw*.13,oy=dh*.72;
        const reach=Math.hypot(dw,dh),outer=reach*(strength*1.12+.07);
        const ink=dc.createRadialGradient(ox,oy,Math.max(0,outer-reach*.33),ox,oy,outer);
        ink.addColorStop(0,'#000');ink.addColorStop(1,'transparent');
        dc.globalCompositeOperation='destination-in';dc.fillStyle=ink;dc.fillRect(0,0,dw,dh);
        bitmap=developed;
      }
      g.save();g.globalAlpha*=Math.min(1,strength*2.2);g.drawImage(bitmap,x,y,w,h);g.restore();
      return positionButton(frame,x,y,w,h,strength,width,height);
    }
    button.onclick=()=>{if(current)onOpen('archive-'+current.id);};
    return {draw,registerBridge,hide,nearby,loadingAt,lookup:key=>all.get(key),exposure:()=>exposure};
  }
  window.eightNearbyHistory={create};
})();
