// North-up vector street plates. Geographic outlines, deck endpoints and
// walking centre lines are separate; shadows, roof hatching and paving are
// cartographic symbols, not measured masonry or a photographic registration.
(() => {
 'use strict';
 const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n)),lerp=(a,b,t)=>a+(b-a)*t;
 const smooth=(a,b,n)=>{const u=clamp((n-a)/(b-a));return u*u*(3-2*u)};
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const media='media/walker-';
 const sprites={};
 const ready=Promise.all(['east','south'].map(k=>new Promise(resolve=>{const im=new Image();im.onload=()=>{sprites[k]=im;resolve(true)};im.onerror=()=>resolve(false);im.src=media+k+'.png'})));
 const paths=new Map(),closeTiles=new Map(),districtTiles=new Map(),patternCanvases=new Map(),probe=document.createElement('canvas').getContext('2d');
 const sourceId='pingjiang-modern-osm-world',SIZE=80;
 function path(d){if(!paths.has(d))paths.set(d,new Path2D(d));return paths.get(d)}
 function stroke(g,arr,c,w){g.strokeStyle=c;g.lineWidth=w;g.beginPath();arr.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}
 function along(line,t){
   const lens=line.slice(1).map((v,i)=>dist(v,line[i])),total=lens.reduce((a,b)=>a+b,0);
   let n=t*total;
   for(let i=0;i<lens.length;i++){
     if(n<=lens[i]||i===lens.length-1){const f=clamp(n/(lens[i]||1)),a=line[i],b=line[i+1];
       return {q:[lerp(a[0],b[0],f),lerp(a[1],b[1],f)],vector:[b[0]-a[0],b[1]-a[1]],distance:t*total};}
     n-=lens[i];
   }
   return {q:line[0],vector:[1,0],distance:0};
 }
 function pattern(g,kind){
   const size=36,scale=8;let pat=patternCanvases.get(kind);
   if(!pat){pat=document.createElement('canvas');pat.width=pat.height=size*scale;
     const z=pat.getContext('2d');z.scale(scale,scale);let seed={paper:7181,green:6602,water:9213}[kind];
     const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
     for(let i=0;i<(kind==='water'?206:115);i++){const x=rnd()*size,y=rnd()*size;
       if(kind==='paper'){z.fillStyle=i%3?'rgba(125,122,96,.08)':'rgba(255,251,225,.38)';z.fillRect(x,y,.12+rnd()*.29,.075+rnd()*.13)}
       else if(kind==='green')stroke(z,[[x,y],[x+.18,y-.16],[x+.41,y+.09]],'#adba97',.1);
       else{const l=.30+rnd()*1.20;stroke(z,[[x,y],[x+l*.42,y-.10],[x+l,y-.06]],i%4?'#bfd1be':'#90aea3',.09)}
     }patternCanvases.set(kind,pat)}
   const fill=g.createPattern(pat,'repeat');fill.setTransform(new DOMMatrix().scale(1/scale));return fill;
 }
 function tile(tx,ty,px){
   const tiles=px>2?closeTiles:districtTiles,key=tx+':'+ty,stored=tiles.get(key);
   if(stored){tiles.delete(key);tiles.set(key,stored);return stored}
   // Adjacent tiles overlap by two raster pixels. Patterns, gradients, road
   // joints and roof palette never use the tile origin or the selected stop.
   const geom=window.eightLocalOSM,bleed=2/px,sz=SIZE+2*bleed,ox=tx*SIZE-bleed,oy=ty*SIZE-bleed;
   const c=document.createElement('canvas');c.width=c.height=sz*px;
   const g=c.getContext('2d');g.setTransform(px,0,0,px,-ox*px,-oy*px);
   g.fillStyle='#e8e5d7';g.fillRect(ox,oy,sz,sz);g.lineJoin='round';g.lineCap='round';
   const near=([,,b])=>b[0]<ox+sz+4&&b[1]<oy+sz+4&&b[2]>ox-4&&b[3]>oy-4;
   const each=(name,fn)=>geom[name].forEach((entry,i)=>{if(near(entry)){const [d,k,b]=entry;fn(path(d),k,b,i,d)}});
   g.fillStyle=pattern(g,'paper');g.fillRect(ox,oy,sz,sz);
   const pairs=d=>[...d.matchAll(/([ML])(-?[\d.]+),(-?[\d.]+)/g)].map(m=>[+m[2],+m[3],m[1]]);
   function sampleLine(d,spacing,fn){
     const pts=pairs(d);let phase=0,ix=0;
     for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[x,y,op]=pts[i];
       if(op==='M'){phase=0;continue}const dx=x-a,dy=y-b,len=Math.hypot(dx,dy);if(len<.01)continue;
       const count=Math.max(0,Math.ceil((len-phase)/spacing-1e-10)),base=phase;phase+=count*spacing-len;
       if(Math.max(a,x)<ox-4||Math.min(a,x)>ox+sz+4||Math.max(b,y)<oy-4||Math.min(b,y)>oy+sz+4){ix+=count;continue}
       const tx=dx/len,ty=dy/len;for(let j=0;j<count;j++){const d=base+j*spacing,X=a+d*tx,Y=b+d*ty;if(X<ox-4||X>ox+sz+4||Y<oy-4||Y>oy+sz+4)continue;fn(X,Y,tx,ty,ix+j+1)}ix+=count;
     }
   }
   each('green',(p)=>{g.save();g.clip(p);g.fillStyle='#c2c9a9';g.fillRect(ox,oy,sz,sz);
     g.fillStyle=pattern(g,'green');g.fillRect(ox,oy,sz,sz);g.restore()});
   // Render mapped centre lines first; they must not conceal the polygon's
   // bank, water tone or reflections where the two datasets coincide.
   each('water',(p,linear)=>{if(linear){g.strokeStyle='#79a79f';g.lineWidth=3.7;g.stroke(p)}});
   each('water',(p,linear,b,i,d)=>{if(linear)return;g.save();{
       g.fillStyle='#9bb9af';g.strokeStyle='#929180';g.lineWidth=.45;g.fill(p,'evenodd');g.stroke(p);g.clip(p,'evenodd');
       const hue=g.createLinearGradient(230,290,730,932);hue.addColorStop(0,'#84b6aa');hue.addColorStop(1,'#5f948e');g.fillStyle=hue;g.fillRect(ox,oy,sz,sz);
       g.fillStyle=pattern(g,'water');g.fillRect(ox,oy,sz,sz);
       for(const [w,c] of [[2.2,'rgba(62,95,84,.09)'],[1.15,'rgba(60,86,76,.18)'],[.62,'#aaa58e'],[.26,'#ded5b8']]){g.strokeStyle=c;g.lineWidth=w;g.stroke(p)}
       if(px>2)sampleLine(d,.91,(x,y,tx,ty,j)=>{
         const nx=-ty,ny=tx;
         stroke(g,[[x-nx*.4,y-ny*.4],[x+nx*.4,y+ny*.4]],'#8a8977',.075);
         if(j%3===0)for(const n of [-1,1]){
           const X=x+nx*.61*n,Y=y+ny*.61*n;
           stroke(g,[[X-.27,Y],[X+.12+((j*7)%5)*.10,Y-.02]],'rgba(222,224,193,.50)',.085)}
       });
     }g.restore()});
   each('road',(p,major,b,i,d)=>{const w=major?5.17:2.29;g.strokeStyle='#c5bda8';g.lineWidth=w+.31;g.stroke(p);g.strokeStyle='#e8e0cd';g.lineWidth=w;g.stroke(p);
     if(px<=2)return; // these joints would be <0.15 pixels on the district view
     const step=major?1.02:.86,half=w*.47;
     sampleLine(d,step,(x,y,tx,ty,j)=>{const nx=-ty,ny=tx,P=(u,v)=>[x+tx*u+nx*v,y+ty*u+ny*v];
       for(let row=0;row<(major?3:2);row++){const yy=-half+row*(2*half/(major?3:2)),hh=2*half/(major?3:2),off=row%2*step*.5;
         g.fillStyle=['rgba(255,250,224,.23)','rgba(135,132,110,.095)','rgba(250,243,216,.18)','rgba(167,165,137,.07)'][(j+row*3+i)%4];
         const pts=[P(off,yy),P(off+step*.96,yy),P(off+step*.96,yy+hh),P(off,yy+hh)];
         g.beginPath();pts.forEach(([xx,YY],l)=>l?g.lineTo(xx,YY):g.moveTo(xx,YY));g.closePath();g.fill();
         stroke(g,[pts[0],pts[3]],'rgba(122,123,105,.35)',.065);if(row)stroke(g,[pts[0],pts[1]],'rgba(137,134,112,.26)',.062)}
     })});
   each('building',(p,k,b,i,d)=>{
     g.save();g.translate(.22,.4);g.fillStyle='#aaa997';g.fill(p);g.restore();g.save();
     const roofs=px>2?['#929e91','#a3a998','#9ea79a','#89978c','#a9ac98']:['#b2b6a4','#bbbdab','#b6b9aa','#aab2a3','#bfc0ae'];
     g.fillStyle=roofs[i%5];g.fill(p);g.strokeStyle='#778479';g.lineWidth=.115;g.stroke(p);g.clip(p);
     const v=(d.match(/-?\d*\.?\d+/g)||[]).map(Number);let vx=1,vy=0,best=0;
     for(let n=2;n<v.length;n+=2){const X=v[n]-v[n-2],Y=v[n+1]-v[n-1],l=Math.hypot(X,Y);if(l>best){best=l;vx=X/l;vy=Y/l}}
     const x=(b[0]+b[2])/2,y=(b[1]+b[3])/2,l=Math.hypot(b[2]-b[0],b[3]-b[1]);
     g.translate(x,y);g.transform(vx,vy,-vy,vx,0,0);g.fillStyle='rgba(229,226,195,.28)';g.fillRect(-l,-l,2*l,l);
     g.fillStyle='rgba(65,81,74,.12)';g.fillRect(-l,0,2*l,l);
     if(px>2)for(let a=-l;a<l;a+=.33)stroke(g,[[a,-l],[a,l]],'rgba(73,92,81,.31)',.06);
     stroke(g,[[-l,.13],[l,.13]],'#737f72',.19);stroke(g,[[-l,0],[l,0]],'#d1ccb5',.18);g.restore();
     g.save();g.clip(p);g.strokeStyle='rgba(79,92,82,.54)';g.lineWidth=.28;g.stroke(p);g.restore()});
   each('bridge',(p,k)=>{g.lineWidth=k?2.54:1.65;g.strokeStyle='#a89e86';g.stroke(p);g.lineWidth=k?2.22:1.32;g.strokeStyle='#d0c6ae';g.stroke(p)});
   for(const [id,r] of Object.entries(window.eightWalkGeometry.stations)){
     const d=deckInfo(id,r);if(d.mx+d.L<ox||d.mx-d.L>ox+sz||d.my+d.L<oy||d.my-d.L>oy+sz)continue;
     g.save();g.translate(d.mx,d.my);g.rotate(d.angle);g.fillStyle='#b5aa92';g.fillRect(-d.L/2,-d.wide/2,d.L,d.wide);
     g.fillStyle='#d7cfb9';g.fillRect(-d.L/2,-d.wide*.4,d.L,d.wide*.8);
     for(let x=-d.L/2+.27;x<d.L/2;x+=.48)stroke(g,[[x,-d.wide*.38],[x,d.wide*.38]],'#bcb69f',.055);
     stroke(g,[[-d.L/2,-d.wide/2],[d.L/2,-d.wide/2]],'#f0e5c9',.14);g.restore();
   }
   const result={c,ox,oy,sz};tiles.set(key,result);
   if(tiles.size>(px>2?28:300)){const [old,o]=tiles.entries().next().value;tiles.delete(old);o.c.width=o.c.height=0}
   return result;
 }
 const decks=new Map();
 function deckInfo(id,r){if(decks.has(id))return decks.get(id);
   // H02's route deck describes just its crown. In the same OSM street
   // line, adjacent segments on either side continue onto the solid banks.
   // Keep the three measured consecutive parts and limit the elevation
   // inlay to the stretch actually spanning mapped water on this axis.
   const [a,b]=id==='H02'?[r.line[2],r.line[5]]:[r.deck[0],r.deck.at(-1)],dx=b[0]-a[0],dy=b[1]-a[1],isNS=Math.abs(dy)>Math.abs(dx);
   let inlay=[a,b];if(id==='H02'){let first=null,last=null;
     for(let i=0;i<=384;i++){const t=i/384,x=a[0]+t*dx,y=a[1]+t*dy;if(inWater(x,y)){first??=[x,y];last=[x,y]}}
     if(first&&last)inlay=[first,last]}
   const d={ends:[a,b],inlay,L:Math.hypot(dx,dy),angle:Math.atan2(dy,dx),mx:(a[0]+b[0])/2,my:(a[1]+b[1])/2,isNS,wide:id==='H01'?2.25:isNS?1.40:1.28};decks.set(id,d);return d}
 function inWater(x,y){return window.eightLocalOSM.water.some(([d,k,b])=>!k&&x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3]&&probe.isPointInPath(path(d),x,y,'evenodd'))}
 function visibleDeck(d,screen,scale,w,h) {
   const [a,b]=d.ends.map(point=>screen(...point)),dx=b[0]-a[0],dy=b[1]-a[1];
   let start=0,end=1;
   for(const [origin,delta,limit] of [[a[0],dx,w],[a[1],dy,h]]){
     if(Math.abs(delta)<.001){if(origin<0||origin>limit)return null;continue;}
     const near=-origin/delta,far=(limit-origin)/delta;
     start=Math.max(start,Math.min(near,far));end=Math.min(end,Math.max(near,far));
     if(start>=end)return null;
   }
   if((end-start)*Math.hypot(dx,dy)<7 || d.wide*scale<3)return null;
   return {a:[a[0]+start*dx,a[1]+start*dy],b:[a[0]+end*dx,a[1]+end*dy],width:d.wide*scale};
 }
 // The deck and its paving are already painted into the cartographic tile.
 // Only subtract that footprint from the local colour wash. At the angled
 // junction the two masks are successive clips, including any shared corner.
 function clipWashAtTwinDecks(g,q){
   for(const id of ['H02','H03']){
     const d=deckInfo(id,window.eightWalkGeometry.stations[id]);
     if(Math.hypot(q[0]-d.mx,q[1]-d.my)>14+Math.hypot(d.L,d.wide)/2+.08)continue;
     g.beginPath();
     g.rect(q[0]-15,q[1]-15,30,30);
     g.save();
     g.translate(d.mx,d.my);g.rotate(d.angle);
     g.rect(-d.L/2,-d.wide/2-.07,d.L,d.wide+.14);
     g.restore();
     g.clip('evenodd');
   }
 }
 function draw(g,opt){
   const {id,width:w,height:h}=opt,station=window.eightWalkGeometry?.stations?.[id];
   if(!station||!window.eightLocalOSM||!(w>0&&h>0))return null;
   const route=opt.variant==='tour'&&station.tour?{...station,...station.tour}:station;
   const line=opt.line||route.line,p=clamp(Number(opt.progress)||0),{q,vector,distance}=along(line,p);
   const {mx,my,isNS,ends:dd}=deckInfo(id,station);
   const xs=line.map(v=>v[0]),ys=line.map(v=>v[1]);
   const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
   const ratio=w/h;const range=Math.max(w<570?43:48,x1-x0+16,(y1-y0+13)*ratio);
   const overview=!!opt.overview,link=opt.phase==='link',cam=opt.camera,focus=1-smooth(3,15,Math.hypot(q[0]-mx,q[1]-my));
   const span=cam?.span>0?cam.span:range*(1-.10*focus),s=w/span;
   const cx=Number.isFinite(cam?.x)?cam.x:lerp((x1+x0)*.5,q[0],.28),cy=Number.isFinite(cam?.y)?cam.y:lerp((y0+y1)*.5,q[1],.34);
   const screen=(x,y)=>[(x-cx)*s+w/2,(y-cy)*s+h/2],foot=screen(...q);
   g.save();g.fillStyle='#e8e5d7';g.fillRect(0,0,w,h);g.translate(w/2,h/2);g.scale(s,s);g.translate(-cx,-cy);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='medium';
   // Two raster resolutions of the *same* cartography. Richness, colors and
   // texture phase are geography-driven, never station-, camera- or mode-driven.
   const px=s>=4?12:2,fx=(cx-w/(2*s))/SIZE,lx=(cx+w/(2*s))/SIZE,fy=(cy-h/(2*s))/SIZE,ly=(cy+h/(2*s))/SIZE;
   for(let ty=Math.floor(fy);ty<ly;ty++)for(let tx=Math.floor(fx);tx<lx;tx++){
     const v=tile(tx,ty,px);g.drawImage(v.c,v.ox,v.oy,v.sz,v.sz);
   }
   // The changing wash follows *existing* river polygons and streets around
   // the walker. Do not create a tributary from a street name or warp photos
   // of an unregistered facade. The colour is an interpretive reading layer.
   const halo=g.createRadialGradient(q[0],q[1],.4,q[0],q[1],13.8);
   halo.addColorStop(0,'rgba(74,128,119,.40)');halo.addColorStop(.53,'rgba(74,128,119,.23)');halo.addColorStop(1,'rgba(74,128,119,0)');
   const light=g.createRadialGradient(q[0],q[1],.25,q[0],q[1],10.5);
   light.addColorStop(0,'rgba(208,178,127,.39)');light.addColorStop(.62,'rgba(208,178,127,.16)');light.addColorStop(1,'rgba(208,178,127,0)');
   g.save();g.beginPath();g.arc(...q,14,0,Math.PI*2);g.clip();
   if(!overview && px>2)clipWashAtTwinDecks(g,q);
   g.fillStyle=halo;
   const local=([,,b])=>b[0]<=q[0]+15&&b[1]<=q[1]+15&&b[2]>=q[0]-15&&b[3]>=q[1]-15;
   for(const [d,k] of window.eightLocalOSM.water.filter(local)){if(!k)g.fill(path(d),'evenodd')}
   for(const [d,k] of window.eightLocalOSM.road.filter(local)){g.strokeStyle=light;g.lineWidth=k?4.65:1.94;g.lineCap='round';g.stroke(path(d))}
   g.restore();
   // Illuminate the actual crossing, not a plausible-looking photo cutout.
   // The small transverse joints/edges are symbolic. Deck form is deliberately
   // planar; records of a bridge do not validate a particular arch elevation.
   // Local lighting and photographic material share the same position-based
   // falloff in walk and link phases, so a change in segment cannot pop them.
   const nearest=[];
   for(const [key,r] of Object.entries(window.eightWalkGeometry.stations)){
     const d=deckInfo(key,r),f=1-smooth(3,15,Math.hypot(q[0]-d.mx,q[1]-d.my));if(!f||overview)continue;
     nearest.push({key,r,d,f});g.save();g.translate(d.mx,d.my);g.rotate(d.angle);g.globalAlpha=.57*f;
     stroke(g,[[-d.L/2,d.wide/2],[d.L/2,d.wide/2]],'#956b4e',.13);g.restore()
   }g.restore();
   const archiveView={q,screen,foot,width:w,height:h,scale:s,reducedMotion:opt.reducedMotion};
   let stoneSample=false,twinInlay=false;
   if(opt.photosEnabled!==false)for(const {key,r,d,f} of nearest){
     const t=key===id?p:null,args={id:key,progress:t,focus:f,deck:d.inlay.map(pt=>screen(...pt)),widthPx:d.wide*s,photosEnabled:true};
     for(const [layer,isTwin] of [[window.eightPhotoDetails?.draw,false],[window.eightTwinInlay?.draw,true]]){
       if(!layer)continue;g.save();try{const on=!!layer(g,args);if(isTwin)twinInlay||=on;else stoneSample||=on}finally{g.restore()}
     }
   }
   const selectedDeck=deckInfo(id,station);
   let archInlay;
   g.save();
   try {
     // Grade only the photographic masonry already masked in the map layer.
     // The dialog loads the full-colour photograph directly.
     if(id==='H02'&&!overview&&opt.photosEnabled!==false){
       g.filter='sepia(22%) saturate(92%) brightness(111%)';
     }
     archInlay=window.eightRiverView?.drawBridgeFace(g,{
     id,p,phase:opt.phase,overview,enabled:opt.photosEnabled!==false,
       banks:selectedDeck.inlay.map(pt=>screen(...pt)),deckWidth:selectedDeck.wide*s
     });
   } finally {g.restore();}
   if (!overview && opt.photosEnabled!==false && opt.registerBridge) {
     const entry=nearest.find(item=>item.key==='H07');
     if (entry) {
       const d=entry.d;
       const face=window.eightRiverView?.drawSujunFace(g,{
         banks:d.inlay.map(pt=>screen(...pt)),deckWidth:d.wide*s,
         distance:Math.hypot(q[0]-d.mx,q[1]-d.my)
       });
       if(face)archInlay=face;
     }
   }
   const placeArchiveDate=opt.registerBridge && archInlay?.visible && archInlay.strength>.34
     ? opt.registerBridge(archInlay,archiveView) : opt.drawArchive?.(g,archiveView);
   g.save();const vX=vector[0],vY=vector[1],S=Math.abs(vY)>Math.abs(vX),im=sprites[S?'south':'east'];
   const H=overview?(w<570?18:23):clamp(s*2.15,w<570?25:34,w<570?42:54),A=Math.sin(distance*3.2)*smooth(0,.035,p)*(1-smooth(.97,1,p));
   g.translate(...foot);g.fillStyle='rgba(42,58,51,.27)';g.beginPath();g.ellipse(1,1,H*.17,H*.047,-.16,0,Math.PI*2);g.fill();
   g.translate(0,-Math.abs(A)*H*.016);if(!S&&vX<0)g.scale(-1,1);g.rotate(A*.022);
   if(im){const W=H*im.naturalWidth/im.naturalHeight;g.imageSmoothingEnabled=false;g.drawImage(im,-W/2,-H,W,H)}
   else {g.fillStyle='#5c6657';g.fillRect(-H*.1,-H*.7,H*.2,H*.67);g.fillStyle='#a49167';g.beginPath();g.arc(0,-H*.78,H*.19,0,7);g.fill()}
   g.restore();
   const used=[[foot[0]-16,foot[1]-H-3,foot[0]+16,foot[1]+6]],labels=[];
   if(archInlay?.visible){
     const ring=[...archInlay.banks,...Object.values(archInlay.targets)];
     const xx=ring.map(pt=>pt[0]),yy=ring.map(pt=>pt[1]);
     used.push([Math.min(...xx)-4,Math.min(...yy)+2,Math.max(...xx)+4,Math.max(...yy)+4]);
   }
   const bridgeBoxes=new Map();
   function label(str,anchor,dx,dy,kind,bridgeId){if(!str)return;g.save();const font=kind==='bridge'?17:13;g.font=(kind==='bridge'?'600 ':'')+font+'px SimSun,serif';
    const ww=g.measureText(str).width,px=anchor[0]+dx,py=anchor[1]+dy;
    const box=[px-ww/2-4,py-font/2-2,px+ww/2+4,py+font/2+2];
    if(box[0]>=4&&box[1]>=3&&box[2]<=w-4&&box[3]<=h-10&&!used.some(z=>z[0]<box[2]&&z[2]>box[0]&&z[1]<box[3]&&z[3]>box[1])){
      used.push(box);labels.push(str);if(bridgeId)bridgeBoxes.set(bridgeId,box);
      g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=3.8;g.strokeStyle='#edead9';g.strokeText(str,px,py);g.fillStyle=kind==='bridge'?'#764632':'#515f50';g.fillText(str,px,py);
    }g.restore();}
   const bridge=screen(mx,my);
   const pairMarks=opt.pair ? window.eightJunctionMap.draw(g,{pair:opt.pair,screen,foot,walkerHeight:H,width:w,height:h,used,labels,inWater}) : [];
   for(const mark of pairMarks){
     const key=opt.pair.find(k=>window.eightWalkGeometry.stations[k].name.split('（')[0]===mark.name);
     if(key)bridgeBoxes.set(key,mark.box);
   }
   if(!overview){for(const [key,r] of [[id,station],...Object.entries(window.eightWalkGeometry.stations).filter(([k])=>k!==id)]){
     if(labels.includes(r.name.split('（')[0]))continue;
     const d=deckInfo(key,r), anchor=screen(d.mx,d.my), title=r.name.split('（')[0], before=labels.length;
     label(title,anchor,0,-H-(key===id && archInlay?.visible ? 28 : 13),'bridge',key);
     if(key===id && labels.length===before){
       for(const [dx,dy] of [[-50,-25],[52,-27],[-32,24],[34,25],[0,36]]){
         label(title,anchor,dx,dy,'bridge',key);
         if(labels.length>before)break;
       }
     }
   }
   // For an E-W bridge look up/down its canal; for H05 look east into the
   // side channel. Reject displaced anchors (e.g. a label landing on a roof).
   const sx=isNS?1:0,sy=isNS?-.18:-1;
   if(!opt.pair)for(const step of (isNS?[8.5,6.7,10.5]:[8.5,6.7,10.5,-8.8])){
     const x=mx+step*(sx+(isNS?0:-.19)),y=my+step*sy;
     if(inWater(x,y)){const n=labels.length;label(station.river||window.eightGuide.stations.find(z=>z.id===id)?.river,screen(x,y),0,0,'water');if(labels.length>n)break}
   }
   if(!link&&!opt.pair){label(opt.start||route.start,screen(...line[0]),0,20);if((opt.start||route.start)!==(opt.end||route.end))label(opt.end||route.end,screen(...line.at(-1)),0,20);}
   }
   if(typeof placeArchiveDate==='function')placeArchiveDate(used);
   g.save();g.font='10px system-ui,sans-serif';g.textAlign='right';g.textBaseline='bottom';g.lineWidth=2.6;g.strokeStyle='rgba(241,239,224,.82)';g.strokeText('© OpenStreetMap contributors',w-5,h-3);g.fillStyle='#4e6358';g.fillText('© OpenStreetMap contributors',w-5,h-3);g.restore();
   const bridgeTargets=[];
   if(!overview)for(const [key,r] of Object.entries(window.eightWalkGeometry.stations)){
     const box=bridgeBoxes.get(key)||null,deck=visibleDeck(deckInfo(key,r),screen,s,w,h);
     if(box||deck)bridgeTargets.push({id:key,name:r.name,box,deck});
   }
   return {pairMarks,bridgeTargets,foot,worldFoot:q,deck:dd,bridge,progress:p,heading:Math.atan2(vY,vX),crossing:isNS?'north-south':'east-west',focus,span,camera:{x:cx,y:cy,span},labels,variant:opt.variant||'direct',overview,stoneSample,twinInlay,archInlay,photoVisible:Boolean(archInlay?.visible),registeredPhoto:false,basemap:sourceId};
 }
 window.eightScenes={ready,draw,sourceId,credit:'© OpenStreetMap contributors · 北向上；屋面、铺地为制图示意',source:'pingjiang-modern.svg + visitor-compare sw-routes'};
})();
