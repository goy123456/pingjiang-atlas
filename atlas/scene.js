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
 const ready=Promise.all(['east','south'].map(k=>new Promise(resolve=>{
   const im=new Image();
   im.onload=()=>{
     // Ink the small figure once so the coat stays legible on pale paving.
     const sprite=document.createElement('canvas');
     sprite.width=im.naturalWidth;sprite.height=im.naturalHeight;
     const brush=sprite.getContext('2d');
     brush.filter='contrast(1.23) saturate(1.14) brightness(.9)';
     brush.drawImage(im,0,0);sprites[k]=sprite;resolve(true);
   };
   im.onerror=()=>resolve(false);im.src=media+k+'.png';
 })));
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
 // Small washes and broken brush lines are fixed in map space. A pan across
 // a tile boundary must keep the same fibres, wave crests and pigment.
 function randomStream(seed){
   return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 }
 function wash(g,x,y,rx,ry,color){
   g.save();g.translate(x,y);g.scale(rx,ry);
   const stain=g.createRadialGradient(0,0,0,0,0,1);
   stain.addColorStop(0,color);stain.addColorStop(1,color.slice(0,7)+'00');
   g.fillStyle=stain;g.fillRect(-1,-1,2,2);g.restore();
 }
 function roofPattern(g){
   // Stamp one repeating row of tiles instead of stroking every joint while
   // the walker enters a new block. The transform follows each roof ridge.
   if(!patternCanvases.has('roof')){
     const row=document.createElement('canvas');
     row.width=11;row.height=21;
     const brush=row.getContext('2d');
     brush.fillStyle='#33474ad4';brush.fillRect(0,0,3,21);
     brush.fillStyle='#e4e4cf75';brush.fillRect(3,0,2,21);
     brush.fillStyle='#2d41405e';brush.fillRect(0,0,11,2);
     patternCanvases.set('roof',row);
   }
   const texture=g.createPattern(patternCanvases.get('roof'),'repeat');
   texture.setTransform(new DOMMatrix().scale(1/32));
   return texture;
 }
 function pattern(g,kind){
   const size=36,scale=15;let pat=patternCanvases.get(kind);
   if(!pat){pat=document.createElement('canvas');pat.width=pat.height=size*scale;
     const z=pat.getContext('2d');z.scale(scale,scale);let seed={paper:7181,green:6602,water:9213}[kind];
     const rnd=randomStream(seed);
     function repeat(x,y,r,draw){
       const xs=[x],ys=[y];
       if(x<r)xs.push(x+size);if(x>size-r)xs.push(x-size);
       if(y<r)ys.push(y+size);if(y>size-r)ys.push(y-size);
       for(const a of xs)for(const b of ys)draw(a,b);
     }
     const water=kind==='water';
     const colors=water?['#1f635d55','#b4dec350','#f6e8af45','#336f7459']:['#c1a46b1d','#fffdee5c','#a8ac821b'];
     for(let i=0;i<165;i++){
       const rx=.7+rnd()*(water?3:5),ry=rx*(water?1.6:.83);
       repeat(rnd()*size,rnd()*size,Math.max(rx,ry),(x,y)=>wash(z,x,y,rx,ry,colors[i%colors.length]));
     }
     for(let i=0;i<5400;i++){
       const x=rnd()*size,y=rnd()*size;
       z.fillStyle=i%3?'#6a543412':'#fffbe63b';
       z.fillRect(x,y,.03+rnd()*.16,.034+rnd()*.07);
     }
     if(water){
       z.lineCap='round';
       for(let i=0;i<15;i++){
         const cx=rnd()*size,cy=rnd()*size;
         repeat(cx,cy,1.6,(x,y)=>{
           for(const r of [.48,.93,1.32]){
             z.beginPath();z.ellipse(x,y,r,r*.47,-.07,.22,2.73);
             z.strokeStyle='#f5f7d59c';z.lineWidth=.054;z.stroke();
             z.beginPath();z.ellipse(x,y,r,r*.47,-.07,3.65,5.95);
             z.strokeStyle='#f5f7d570';z.stroke();
           }
           z.beginPath();z.ellipse(x,y,.22,.082,-.45,0,Math.PI*2);
           z.fillStyle=i%2?'#dec27b':'#abc278';z.fill();
         });
       }
       for(let i=0;i<220;i++){
         const cx=rnd()*size,cy=rnd()*size;
         for(let j=0;j<4;j++){
           const length=.2+rnd()*(j?1.15:1.9),dy=(rnd()-.5)*.14;
           const ink=['#fffada9c','#e7f2d773','#32675850','#f6f5cc4a'][j];
           repeat((cx+rnd()*.9)%size,(cy+j*.14)%size,2,(x,y)=>{
             z.beginPath();z.moveTo(x,y);z.quadraticCurveTo(x+length*.42,y-.09,x+length,y+dy);
             z.quadraticCurveTo(x+length*.6,y+.08,x,y);z.fillStyle=ink;z.fill();
           });
         }
       }
     }
     if(kind==='green')for(let i=0;i<420;i++){
       const x=rnd()*size,y=rnd()*size;
       stroke(z,[[x,y],[x+.18,y-.16],[x+.41,y+.09]],'#9ba986',.1);
     }
     patternCanvases.set(kind,pat)}
   const fill=g.createPattern(pat,'repeat');fill.setTransform(new DOMMatrix().scale(1/scale));return fill;
 }
 // Botanical washes are decorative marks in the paper layer, below all
 // surveyed water, streets and roofs. They never act as location markers.
 const groveMarks=[
   [365,365,4.3],[369,368,2.2],[363,366,2.5],[387,378,4.1],[389,382,2.5],[371,383,3.1],
   [375,400,3.8],[387,410,3],[377,419,4.4],[387,445,4.5],[400,458,3.5],[387,479,3.7],
   [392,492,4],[387,494,2.8],[394,489,2.2],[412,492,3.6],[416,496,2.5],[394,511,3.9],
   [416,515,4.7],[413,520,2.4],[403,529,2.3],[418,542,3.8],[423,549,2.3],[403,557,4.2],
   [411,574,3.8],[428,578,3],[433,587,4.5],[431,590,2.9],[411,589,2.8],
   [413,606,3.7],[409,609,2.5],[413,610,2.1],[437,598,3.4],[436,616,3.6],[441,619,2.1],
   [419,628,4.2],[440,638,4.1],[423,650,2.8],[426,660,4.4],[422,661,2.6],[427,656,2.8],
   [450,672,4],[447,675,2.3],[434,689,3.5],[453,699,3.2],[441,718,4],[453,736,3.4],
   [459,757,3.4],[472,775,3.9],[474,779,2.8],[470,794,3.3],[448,794,2.2],[454,809,3.2],
   [480,827,4.5],[478,831,2.4],[448,832,3.4],[452,829,2.3],[484,845,4.8],[480,849,2.7]
 ];
 const brushTrees=new Map();
 function foliage(variant){
   if(brushTrees.has(variant))return brushTrees.get(variant);
   const sheet=document.createElement('canvas');sheet.width=sheet.height=192;
   const g=sheet.getContext('2d'),rnd=randomStream(1257+variant*1501);
   g.translate(96,96);g.scale(64,64);
   const tones=variant%3===0?['#64714e','#93995d','#c7b869']:['#365f53','#62866a','#acb583'];
   wash(g,.18,.22,1.24,1.13,'#4658404a');
   wash(g,0,0,1.32,1.22,tones[1]+'77');
   const fans=[];
   for(let i=0;i<13;i++){
     const direction=i*2.4+rnd()*.45,r=.19+Math.sqrt(i/13)*(.37+rnd()*.46);
     const x=Math.cos(direction)*r,y=Math.sin(direction)*r*.91;
     fans.push([x,y,direction]);
     wash(g,x,y,.51,.48,tones[1]+'82');
     stroke(g,[[.05,.09],[x*.46+.05,y*.61],[x,y]],'#4657458c',.022);
     stroke(g,[[x*.46+.05,y*.61],[x*.87-.13,y*.68]],'#46574569',.014);
   }
   for(const [x,y,angle] of fans){
     for(let j=0;j<45;j++){
       const a=rnd()*6.28,r=Math.sqrt(rnd())*.36;
       const u=x+Math.cos(a)*r,v=y+Math.sin(a)*r;
       const shade=clamp(Math.floor(1.25+rnd()*1.95-u*.7-v*.8-r*2),0,2);
       g.fillStyle=tones[shade]+(j%3?'7a':'b5');
       g.beginPath();g.ellipse(u,v,.021+rnd()*.082,.011+rnd()*.034,angle+a*.37,0,Math.PI*2);g.fill();
       if(j%5===0){
         g.beginPath();g.arc(u+.038,v-.025,.014,0,Math.PI*2);
         g.fillStyle='#fbf2c889';g.fill();
       }
     }
   }
   brushTrees.set(variant,sheet);
   return sheet;
 }
 function tile(tx,ty,px){
   const tiles=px>2?closeTiles:districtTiles,key=tx+':'+ty,stored=tiles.get(key);
   if(stored){tiles.delete(key);tiles.set(key,stored);return stored}
   // Adjacent tiles overlap by two raster pixels. Patterns, gradients, road
   // joints and roof palette never use the tile origin or the selected stop.
   const geom=window.eightLocalOSM,bleed=2/px,sz=SIZE+2*bleed,ox=tx*SIZE-bleed,oy=ty*SIZE-bleed;
   const c=document.createElement('canvas');c.width=c.height=sz*px;
   const g=c.getContext('2d');g.setTransform(px,0,0,px,-ox*px,-oy*px);
   g.fillStyle='#f1ebd9';g.fillRect(ox,oy,sz,sz);g.lineJoin='round';g.lineCap='round';
   const near=([,,b])=>b[0]<ox+sz+4&&b[1]<oy+sz+4&&b[2]>ox-4&&b[3]>oy-4;
   const each=(name,fn)=>geom[name].forEach((entry,i)=>{if(near(entry)){const [d,k,b]=entry;fn(path(d),k,b,i,d)}});
   const paper=pattern(g,'paper');
   g.fillStyle=paper;g.fillRect(ox,oy,sz,sz);
   if(px>2)groveMarks.forEach(([x,y,r],i)=>{
     const half=r*1.5;
     if(x+half<ox||y+half<oy||x-half>ox+sz||y-half>oy+sz)return;
     g.drawImage(foliage(i%9),x-half,y-half,2*half,2*half);
   });
   const pairs=d=>[...d.matchAll(/([ML])(-?[\d.]+),(-?[\d.]+)/g)].map(m=>[+m[2],+m[3],m[1]]);
   function sampleLine(d,spacing,fn){
     const pts=pairs(d);let phase=0,ix=0;
     for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[x,y,op]=pts[i];
       if(op==='M'){phase=0;continue}const dx=x-a,dy=y-b,len=Math.hypot(dx,dy);if(len<.01)continue;
       const count=Math.max(0,Math.ceil((len-phase)/spacing-1e-10)),base=phase;phase+=count*spacing-len;
       if(Math.max(a,x)<ox-4||Math.min(a,x)>ox+sz+4||Math.max(b,y)<oy-4||Math.min(b,y)>oy+sz+4){ix+=count;continue}
       const tx=dx/len,ty=dy/len;for(let j=0;j<count;j++){const d=base+j*spacing,X=a+d*tx,Y=b+d*ty;if(X<ox-4||X>ox+sz+4||Y<oy-4||Y>oy+sz+4)continue;fn(X,Y,tx,ty,ix+j+1,len-d)}ix+=count;
     }
   }
   each('green',(p)=>{g.save();g.clip(p);g.fillStyle='#c2c9a9';g.fillRect(ox,oy,sz,sz);
     g.fillStyle=pattern(g,'green');g.fillRect(ox,oy,sz,sz);g.restore()});
   // Render mapped centre lines first; they must not conceal the polygon's
   // bank, water tone or reflections where the two datasets coincide.
   each('water',(p,linear)=>{if(linear){g.strokeStyle='#79a79f';g.lineWidth=3.7;g.stroke(p)}});
   each('water',(p,linear,b,i,d)=>{if(linear)return;g.save();{
       g.fillStyle='#9bb9af';g.strokeStyle='#929180';g.lineWidth=.45;g.fill(p,'evenodd');g.stroke(p);g.clip(p,'evenodd');
       const hue=g.createLinearGradient(230,290,730,932);hue.addColorStop(0,'#87b7a7');hue.addColorStop(1,'#569790');g.fillStyle=hue;g.fillRect(ox,oy,sz,sz);
       g.fillStyle=pattern(g,'water');g.fillRect(ox,oy,sz,sz);
       for(const [w,c] of [[3.8,'#164d4712'],[2.65,'#174a4a1c'],[1.74,'#17433f30'],[1.14,'#233e3b63'],[.83,'#67695b'],[.57,'#beb69c'],[.22,'#f2e7c9']]){g.strokeStyle=c;g.lineWidth=w;g.stroke(p)}
       if(px>2)sampleLine(d,1.12,(x,y,tx,ty,j)=>{
         const nx=-ty,ny=tx;
         stroke(g,[[x-nx*.4,y-ny*.4],[x+nx*.4,y+ny*.4]],'#696b5c',.085);
         for(const n of [-1,1]){
           const X=x+nx*.48*n,Y=y+ny*.48*n;
           const tone=['#39594e8a','#476c5987','#9097639c','#455c4a63'][j%4];
           stroke(g,[[X,Y],[X+tx*.64,Y+ty*.64]],tone,.17);
           const reach=.23+.6*Math.abs(Math.sin(j*1.72));
           for(let k=0;k<3;k++){
             const a=X+tx*k*.3,b=Y+ty*k*.3;
             const r=reach*(1-k*.24);
             stroke(g,[[a,b],[a+nx*n*r,b+ny*n*r]],'#24534937',.14);
           }
           if(j%3===0)stroke(g,[[X-.27,Y],[X+.42,Y-.02]],'#e9e9c499',.07);
         }
       });
     }g.restore()});
   g.lineCap='butt';
   each('road',(p,major)=>{g.strokeStyle='#aaa58f';g.lineWidth=(major?5.17:2.29)+.24;g.stroke(p)});
   each('road',(p,major,b,i,d)=>{const w=major?5.17:2.29;g.strokeStyle='#e0d7bf';g.lineWidth=w;g.stroke(p);
     if(px<=2)return; // these joints would be <0.15 pixels on the district view
     const step=major?1.32:1.08,half=w*.47;
     const stones=['#d4cfbc','#e8e0c9','#e4ddc7','#dad6c4','#e3d7bd','#d8d1bd'];
     sampleLine(d,step,(x,y,tx,ty,j,remaining)=>{const nx=-ty,ny=tx,P=(u,v)=>[x+tx*u+nx*v,y+ty*u+ny*v];
       for(let row=0;row<(major?3:2);row++){const yy=-half+row*(2*half/(major?3:2)),hh=2*half/(major?3:2),off=row%2*step*.5;
         if(remaining<=off)continue;
         const end=Math.min(off+step*.98,remaining);
         const grain=randomStream(Math.imul(j,314159)+row*12347+i*723);
         g.fillStyle=stones[Math.floor(grain()*stones.length)];
         const pts=[P(off,yy),P(end,yy),P(end,yy+hh),P(off,yy+hh)];
         g.beginPath();pts.forEach(([xx,YY],l)=>l?g.lineTo(xx,YY):g.moveTo(xx,YY));g.closePath();g.fill();
         stroke(g,[pts[0],pts[3]],'#7f786268',.068);
         for(let k=0;k<4;k++){
           const [a,b]=P(off+grain()*(end-off),yy+grain()*hh);
           g.fillStyle=k%2?'#80755722':'#fffae473';g.fillRect(a,b,.08+grain()*.1,.055);
         }
         stroke(g,[P(off+.065,yy+.04),P(off+.065,yy+hh-.04)],'#fff9e5ad',.072);
         if(row)stroke(g,[pts[0],pts[1]],'#857f696b',.062)}
     })});
   if(px>2)each('road',(p,major)=>{
     g.lineWidth=major?5.05:2.17;
     g.globalAlpha=.55;g.strokeStyle=paper;g.stroke(p);g.globalAlpha=1;
   });
   g.lineCap='round';
   const roofTiles=px>2?roofPattern(g):null;
   each('building',(p,k,b,i,d)=>{
     g.save();g.translate(.34,.56);g.fillStyle='#74735c52';g.fill(p);
     g.translate(-.22,-.25);g.fillStyle='#fff8e6';g.fill(p);g.restore();g.save();
     const roofs=px>2?['#70817d','#788882','#667b79','#83918a','#888e80']:['#a3aea2','#adb6a7','#99aba2','#a3aea1','#aab0a0'];
     g.fillStyle=roofs[i%5];g.fill(p);g.strokeStyle='#778479';g.lineWidth=.115;g.stroke(p);g.clip(p);
     const v=(d.match(/-?\d*\.?\d+/g)||[]).map(Number);let vx=1,vy=0,best=0;
     for(let n=2;n<v.length;n+=2){const X=v[n]-v[n-2],Y=v[n+1]-v[n-1],l=Math.hypot(X,Y);if(l>best){best=l;vx=X/l;vy=Y/l}}
     const x=(b[0]+b[2])/2,y=(b[1]+b[3])/2,l=Math.hypot(b[2]-b[0],b[3]-b[1]);
     g.translate(x,y);g.transform(vx,vy,-vy,vx,0,0);g.fillStyle='rgba(229,226,195,.28)';g.fillRect(-l,-l,2*l,l);
     g.fillStyle='#233e4040';g.fillRect(-l,0,2*l,l);
     if(roofTiles){g.fillStyle=roofTiles;g.fillRect(-l,-l,2*l,2*l)}
     stroke(g,[[-l,.15],[l,.15]],'#344a46',.29);stroke(g,[[-l,0],[l,0]],'#c5c5ad',.19);g.restore();
     g.save();g.clip(p);g.strokeStyle='rgba(79,92,82,.54)';g.lineWidth=.28;g.stroke(p);g.restore()});
   g.lineCap='butt';
   each('bridge',(p,k)=>{g.lineWidth=k?2.54:1.65;g.strokeStyle='#847e68';g.stroke(p);g.lineWidth=k?2.22:1.32;g.strokeStyle='#e7dec8';g.stroke(p)});
   for(const [id,r] of Object.entries(window.eightWalkGeometry.stations)){
     const d=deckInfo(id,r);if(d.mx+d.L<ox||d.mx-d.L>ox+sz||d.my+d.L<oy||d.my-d.L>oy+sz)continue;
     g.save();g.translate(d.mx,d.my);g.rotate(d.angle);
     const half=d.wide/2,start=-d.L/2,end=d.L/2;
     // Keep cast shadows on the same (south-east) side regardless of traversal.
     const face=Math.cos(d.angle)-.6*Math.sin(d.angle)>0?1:-1;
     g.scale(1,face);
     // A short dressed threshold closes the join between a narrow deck and
     // the wider paving. Keep its edges separate from the photographic face.
     for(const endX of [start,end]){
       g.save();g.translate(endX,0);if(endX<0)g.scale(-1,1);
       const flare=Math.min(.28,half*.42);
       g.beginPath();g.moveTo(0,-half);g.lineTo(.61,-half-flare);
       g.lineTo(.61,half+flare);g.lineTo(0,half);g.closePath();
       g.fillStyle='#cfc6ae';g.fill();g.strokeStyle='#8f876e';g.lineWidth=.065;g.stroke();
       stroke(g,[[.48,-half-flare],[.48,half+flare]],'#fff5d6',.09);
       stroke(g,[[.23,-half-flare*.45],[.23,half+flare*.45]],'#968d74',.055);
       g.restore();
     }
     const shade=g.createLinearGradient(0,half,0,half+.95);
     shade.addColorStop(0,'#183d39a3');shade.addColorStop(1,'#20493b00');
     g.fillStyle=shade;g.fillRect(start,half,d.L,.95);
     g.fillStyle='#776c56';g.fillRect(start,-half,d.L,d.wide+.17);
     const blocks=Math.ceil(d.L/.73),unit=d.L/blocks;
     for(let j=0;j<blocks;j++){
       const x=start+j*unit;
       g.fillStyle=['#e6dcc3','#d1c5aa','#dbd2bb','#e2d6b8','#d4cbb5'][j%5];
       g.fillRect(x,-half+.12,unit-.035,d.wide-.24);
       stroke(g,[[x+.055,-half+.13],[x+.055,half-.14]],'#fff4d7',.058);
     }
     for(const edge of [-half,half]){
       stroke(g,[[start,edge],[end,edge]],'#786f5b',.27);
       stroke(g,[[start,edge-.045],[end,edge-.045]],'#fff4d7',.16);
       for(let j=0;j<=blocks;j++){
         if(j%2 && j<blocks)continue;
         const x=start+j*unit;
         g.fillStyle='#786d58';g.fillRect(x-.115,edge-.12,.24,.31);
         g.fillStyle='#f8efd8';g.fillRect(x-.11,edge-.16,.21,.2);
       }
     }
     g.restore();
   }
   const result={c,ox,oy,sz};tiles.set(key,result);
   if(tiles.size>(px>2?16:300)){const [old,o]=tiles.entries().next().value;tiles.delete(old);o.c.width=o.c.height=0}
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
   const px=s>=4?16:2,fx=(cx-w/(2*s))/SIZE,lx=(cx+w/(2*s))/SIZE,fy=(cy-h/(2*s))/SIZE,ly=(cy+h/(2*s))/SIZE;
   for(let ty=Math.floor(fy);ty<ly;ty++)for(let tx=Math.floor(fx);tx<lx;tx++){
     const v=tile(tx,ty,px);g.drawImage(v.c,v.ox,v.oy,v.sz,v.sz);
   }
   // Keep water below the masonry. Only a small warm reflection follows the feet.
   if(!overview)wash(g,q[0],q[1],2.2,1.65,'#e5ab4859');
   // Photographic material shares the same position-based falloff in walk
   // and link phases, so a change in segment cannot pop it.
   const nearest=[];
   for(const [key,r] of Object.entries(window.eightWalkGeometry.stations)){
     const d=deckInfo(key,r),f=1-smooth(3,15,Math.hypot(q[0]-d.mx,q[1]-d.my));if(!f||overview)continue;
     nearest.push({key,r,d,f});
   }g.restore();
   const archiveInk=[];
   const archiveView={q,screen,foot,width:w,height:h,scale:s,reducedMotion:opt.reducedMotion,photoStrength:opt.photoStrength,archiveInk};
   let stoneSample=false,twinInlay=false;
   if(opt.photosEnabled!==false)for(const {key,r,d,f} of nearest){
     const t=key===id?p:null,args={id:key,progress:t,focus:f,deck:d.inlay.map(pt=>screen(...pt)),widthPx:d.wide*s,photosEnabled:true};
     for(const [layer,isTwin] of [[window.eightPhotoDetails?.draw,false],[window.eightTwinInlay?.draw,true]]){
       if(!layer)continue;g.save();try{const on=!!layer(g,args);if(isTwin)twinInlay||=on;else stoneSample||=on}finally{g.restore()}
     }
   }
   let archInlay;
   if (!overview && opt.photosEnabled!==false && opt.registerBridge) {
     const entry=nearest.find(({key})=>key==='H02' || key==='H07');
     if(entry){
       const {key,d}=entry;
       const geometry={banks:d.inlay.map(pt=>screen(...pt)),deckWidth:d.wide*s};
       archInlay=key==='H02'
         ? window.eightRiverView?.drawHuxiangshiFace(g,{...archiveView,...geometry})
         : window.eightRiverView?.drawSujunFace(g,{...archiveView,...geometry,distance:Math.hypot(q[0]-d.mx,q[1]-d.my)});
     }
   }
   let placeArchiveDate;
   if(archInlay?.pending)opt.hideArchive?.();
   else if(archInlay?.visible)placeArchiveDate=opt.registerBridge(archInlay,archiveView);
   else placeArchiveDate=opt.drawArchive?.(g,archiveView);
   g.save();const vX=vector[0],vY=vector[1],S=Math.abs(vY)>Math.abs(vX),im=sprites[S?'south':'east'];
   const H=overview?(w<570?18:23):clamp(s*2.15,w<570?25:34,w<570?42:54),A=Math.sin(distance*3.2)*smooth(0,.035,p)*(1-smooth(.97,1,p));
   g.translate(...foot);g.fillStyle='rgba(42,58,51,.27)';g.beginPath();g.ellipse(1,1,H*.17,H*.047,-.16,0,Math.PI*2);g.fill();
   g.translate(0,-Math.abs(A)*H*.016);if(!S&&vX<0)g.scale(-1,1);g.rotate(A*.022);
   if(im){const W=H*im.width/im.height;g.imageSmoothingEnabled=false;g.drawImage(im,-W/2,-H,W,H)}
   else {g.fillStyle='#5c6657';g.fillRect(-H*.1,-H*.7,H*.2,H*.67);g.fillStyle='#a49167';g.beginPath();g.arc(0,-H*.78,H*.19,0,7);g.fill()}
   g.restore();
   const used=[[foot[0]-16,foot[1]-H-3,foot[0]+16,foot[1]+6],...archiveInk],labels=[];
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
   if(!link&&!opt.pair){
     const ends=[[opt.start||route.start,line[0]],[opt.end||route.end,line.at(-1)]];
     for(const [name,point] of ends){
       if(labels.includes(name))continue;
       const anchor=screen(...point);
       label(name,anchor,0,20);
       if(archiveInk.length && !labels.includes(name))label(name,anchor,0,-18);
     }
   }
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
 window.eightScenes={ready,draw,sourceId,credit:'步行地图北朝上，河街位置据 OpenStreetMap 绘制。树影、屋面和石板铺地为制图示意。',source:'pingjiang-modern.svg + visitor-compare sw-routes'};
})();
