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
 // Slender branches overlap the water in a few open stretches. Keep the
 // roots fixed to the bank and the hanging leaves clear of the walker.
 const willows=[[368,371,.78],[365,412,.92],[378,457,1.14],[393,494,.8],
   [397,534,.93],[407,576,.91],[418,610,.91],[426,646,.98],[429.5,665.2,.8],
   [443,719,1.13],[452,767,.9],[456,803,1.1],[464,828,.85]];
 function willow(g,x,y,size,seed){
   const rnd=randomStream(seed*127+753);
   g.save();g.translate(x,y);g.scale(size,size);
   wash(g,.3,.14,2,.73,'#4a583d72');
   wash(g,.6,-2.6,4.4,3.8,'#7380496e');
   const trunk=[[-.35,.18],[.25,-1.19],[.16,-2.23],[.74,-3.43]];
   stroke(g,trunk,'#504e3f',.29);
   stroke(g,trunk.map(([u,v])=>[u-.07,v-.035]),'#b3a67f',.1);
   for(let i=0;i<10;i++){
     const dx=(i-4)*.61,dy=-3.35-rnd()*1.73+Math.abs(dx)*.26;
     const elbow=[.4+.43*dx,dy+.34];
     stroke(g,[[.2,-1.87-rnd()*.95],elbow,[dx,dy]],'#494c39ba',.086);
     wash(g,dx,dy+.34,1.43,1.36,'#6e884ba3');
     for(let j=0;j<4;j++){
       const foot=dx+rnd()*.68-.18,len=1.4+1.98*rnd(),sway=.2+rnd()*.31;
       const chain=[];
       for(let n=0;n<14;n++){
         const t=n/13,u=foot+Math.sin(t*4)*.15+sway*t,v=dy+t*len;
         chain.push([u,v]);
         g.fillStyle=['#486646b3','#768b4faa','#9ea955de','#567351bf'][Math.floor(rnd()*4)];
         g.beginPath();g.ellipse(u+(n%2 ? .062 : -.062),v,.048,.12+rnd()*.1,n%2?-.55:.27,0,Math.PI*2);g.fill();
       }
       stroke(g,chain,'#5862358c',.032);
     }
   }
   g.restore();
 }
 // Decorative elevations along the walk, distinct from the surveyed footprints
 // on the district map. Each group starts at its river end, in world units:
 // [x, y, frontage, roof depth, character]. Leave space at the four photo joins.
 const westBank=[
   [364,356,11,5],[367,364,8,4,'court'],[362,370,10,5,'hall'],
   [369,385,9,4.6,'shop'],[363,391,12,4],
   [363,421,10,4,'garden'],[371,433,9,5,'hall'],[376,442,8,5,'court'],
   [379,451,13,6,'shop'],[381,462,9,5,'wing'],[383,471,10,5,'garden'],
   [387,480,11,5],[392,489,8,5,'hall'],[387,497,11,4,'court'],
   [394,518,8,5,'shop'],[393,526,13,5,'wing'],[396,537,10,5,'garden'],
   [405,569,11,5,'hall'],[406,577,8,4],
   [413,586,12,5,'shop'],[405,599,10,4,'court'],[402,611,11,5],
   [419,619,11,5,'hall'],[421,627,10,4,'garden'],[424,637,10,5,'wing'],
   [425,646,9,5,'shop'],[428,656,11,5,'court'],[421,666,10,5],
   [414,675.6,9,3.5,'shop'],[441,720,10,4,'shop'],
   [451,804,9,4,'court'],[458,814,14,4,'gallery'],
   [461,825,10,5,'hall'],[452,838,12,4,'court'],[444,855,9,5,'shop']
 ];
 const eastBank=[
   [381,355,12,5],[383,365,10,6,'hall'],[385,379,11,5,'court'],
   [388,392,9,5,'shop'],[389,400,12,5,'wing'],[392,409,10,5,'garden'],
   [393,422,12,5,'hall'],[394,431,8,5,'wing'],[398,439,13,5,'gallery'],
   [398,449,12,4,'court'],[401,460,9,5,'garden'],[403,470,13,5,'hall'],
   [405,480,9,5,'court'],[407,491,12,5,'shop'],[410,513,11,5,'court'],
   [414,522,10,5,'wing'],[414,531,12,5,'shop'],[417,540,9,4,'garden'],
   [419,550,12,5,'hall'],[422,556,8,3,'court'],[424,569,11,5,'shop'],
   [426,579,9,5,'wing'],[430,589,13,5,'garden'],[429,601,9,5,'hall'],
   [433,623,11,5,'gallery'],[436,633,9,5,'wing'],[438,642,12,5,'court'],
   [441,654,10,5,'hall'],[445,675,11,5,'shop'],[447,686,8,5],
   [449,695,14,5,'garden'],[452,705,12,5,'wing'],[453,716,10,6,'hall'],
   [457,733,11,5,'court'],[459,743,13,5,'gallery'],[462,754,11,5,'garden'],
   [465,766,12,5,'wing'],[468,779,10,6,'hall'],[470,796,12,5,'shop'],
   [473,806,11,5,'garden'],[474,816,10,4,'wing'],[477,826,11,5,'hall'],
   [479,838,12,5,'shop'],[481,849,11,5,'court'],[483,858,10,4]
 ];
 function polygon(g,points,fill,ink,width=.055){
   g.beginPath();
   for(const [x,y] of points)g.lineTo(x,y);
   g.closePath();g.fillStyle=fill;g.fill();
   if(ink){g.strokeStyle=ink;g.lineWidth=width;g.stroke()}
 }
 function limeWall(g,x,y,w,h){
   const plaster=g.createLinearGradient(0,y,0,y+h);
   plaster.addColorStop(0,'#d3cdb9');plaster.addColorStop(.22,'#f2eddd');
   plaster.addColorStop(.76,'#fffbed');plaster.addColorStop(1,'#c8c4b3');
   g.fillStyle=plaster;g.fillRect(x,y,w,h);
   g.fillStyle='#837f70';g.fillRect(x,y,w,.17);
   g.fillStyle='#555b52';g.fillRect(x,y+h-.13,w,.13);
   const rnd=randomStream(Math.floor(w*147+h*7));
   for(let i=0;i<w*3;i++){
     const u=x+rnd()*(w-.25);
     g.fillStyle=i%2?'#78775d29':'#ada8833a';
     g.fillRect(u,y+.16,rnd()*.25,.05+rnd()*.38);
   }
 }
 function casement(g,x,y,w,h,door){
   g.fillStyle='#564b3e';g.fillRect(x-.07,y-.065,w+.14,h+.13);
   g.fillStyle=door?'#795d45':'#374b48';g.fillRect(x,y,w,h);
   const bars=door?3:5;
   for(let i=1;i<bars;i++){
     const u=x+w*i/bars;
     stroke(g,[[u,y],[u,y+h]],door?'#46392e':'#bcac8e',.052);
   }
   for(const v of [.28,.77])stroke(g,[[x,y+h*v],[x+w,y+h*v]],door?'#514136':'#b4a78e',.055);
   stroke(g,[[x-.13,y-.09],[x+w+.13,y-.09]],'#716653',.09);
 }
 function gardenWall(g,w){
   limeWall(g,0,0,w,1.72);
   g.fillStyle='#3e514a';g.beginPath();g.arc(w*.39,.77,.7,0,Math.PI*2);g.fill();
   g.strokeStyle='#8a8a79';g.lineWidth=.105;g.stroke();
   g.fillStyle='#acb49a';g.fillRect(w*.39-.33,.12,.66,.28);
   for(const x of [.13,.72,.87])casement(g,x*w-.32,.67,.64,.53,false);
   stroke(g,[[-.12,1.77],[w+.12,1.77]],'#465958',.2);
   stroke(g,[[-.16,1.89],[w+.16,1.89]],'#8a9386',.09);
 }
 // The foot of the image is also the edge of the lane. Turn the garden
 // wall down to that line, finishing on the first post of the old view.
 function laneEnd(g,x,y,dx,dy,rail){
   const span=Math.hypot(dx,dy);
   g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx));g.scale(1,-1);
   const h=rail ? .77 : 1.34;
   polygon(g,[[0,0],[.4,-.25],[span+.12,-.22],[span,0]],'#60564046');
   limeWall(g,0,0,span,h);
   for(let i=0;i<=3;i++){
     const u=span*i/3;
     g.fillStyle='#858576';g.fillRect(u-.13,.08,.26,h+.15);
     g.fillStyle='#dedac9';g.fillRect(u-.12,.11,.19,h+.13);
     stroke(g,[[u-.15,h+.24],[u+.14,h+.24]],'#75776e',.09);
   }
   stroke(g,[[0,h],[span,h]],rail?'#929081':'#475852',rail ? .15 : .22);
   g.restore();
 }
 // Soft stains follow tile courses. Use fixed coordinates so they don't
 // shimmer across the seams of the scrolling map.
 function patina(g,x,y,w,h,seed){
   const rnd=randomStream(7319+seed*517);
   for(let k=0;k<4;k++){
     const u=x+w*(.1+rnd()*.8),v=y+h*(.13+rnd()*.74);
     wash(g,u,v,.65+1.62*rnd(),.42+h*.24,k%2?'#c0b88262':'#172e3659');
     for(let j=0;j<14;j++){
       g.fillStyle=j%2?'#c5be8175':'#62713867';
       g.fillRect(u+(rnd()-.5)*1.95,v+(rnd()-.5)*.61,.05+rnd()*.17,.042+rnd()*.11);
     }
   }
 }
 function house(g,w,d,kind,seed,tiles){
   const tall=kind==='hall',shop=kind==='shop';
   const h=(tall?3.66:shop?2.52:2.16)+(seed%5-2)*.105;
   const eave=d*.34,peak=h+d*.6,back=h+d*.77;
   const ink='#43504a',wood='#664e3d',stone='#858472';
   const dark=['#51635f','#6e7569','#535956','#647877'][seed%4];
   wash(g,eave+w/2,0,w*.81,2.3,'#5f614f60');
   polygon(g,[[0,d*.72],[eave+.48,-.55],[eave+w+.8,-.46],[w+.54,d*.76]],'#4f533628');
   limeWall(g,eave,0,w,h);
   polygon(g,[[0,d*.77],[eave,0],[eave,h],[eave/2,peak],[0,back]],'#c5c5b7',stone);
   stroke(g,[[0,d*.77],[eave,0]],'#848173',.15);
   // A pale gable returns towards the water. Two small openings sit under the ridge.
   for(const u of [.42,.66]){
     const x=u*eave,y=h+(1-u)*d*.74-.58;
     polygon(g,[[x,y],[x+.19,y-.37],[x+.19,y+.08],[x,y+.45]],'#59635c');
   }
   const bays=Math.max(3,Math.round(w/(2.01+seed%4*.21))),pitch=w/bays;
   const entrance=seed%3===1?bays-1:seed%3===2?0:Math.floor(bays/2);
   for(let i=0;i<bays;i++){
     const x=eave+pitch*i,door=i===entrance;
     if(shop||door||i%3!==seed%3){
       const width=pitch*(shop ? .78 : door ? .58 : .51);
       casement(g,x+(pitch-width)/2,door ? .12 : .73,width,door?1.53:.81,door);
       if(door)for(let j=0;j<2;j++){
         const u=x+(pitch-width)/2-.16-j*.14;
         stroke(g,[[u,-j*.21],[x+pitch-(u-x),-j*.21]],j?'#b9b49e':'#87846d',.2);
       }
     }
     if(tall)casement(g,x+pitch*.17,2.31,pitch*.66,.87,false);
     if(shop||tall)stroke(g,[[x,.1],[x,h]],wood,.099);
   }
   if(tall){
     stroke(g,[[eave,2],[eave+w,2]],wood,.2);
     stroke(g,[[eave-.12,2.12],[eave+w+.12,2.12]],ink,.12);
   }
   // Both pitches share a raised ridge, with a narrow ink shadow under the tiles.
   const ridge=eave*.5;
   const far=[[-.17,back],[w+.17,back],[w+ridge+.25,peak],[ridge-.24,peak]];
   const near=[[ridge-.24,peak],[w+ridge+.25,peak],[w+eave+.31,h],[eave-.31,h]];
   polygon(g,far,'#89948b',ink);polygon(g,near,dark,ink);
   g.save();g.transform(1,0,-.285,1,0,0);
   for(const face of [far,near])polygon(g,face.map(([x,y])=>[x+.285*y,y]),tiles);
   g.restore();
   const shade=g.createLinearGradient(0,h,0,peak);
   shade.addColorStop(0,'#1d302bd1');shade.addColorStop(.28,'#3343332e');shade.addColorStop(1,'#ddd9bb47');
   polygon(g,near,shade);
   g.save();g.clip();patina(g,eave,h,w,peak-h,seed);g.restore();
   for(const [x,y,over] of [[ridge,peak,.32],[eave,h,.39]]){
     const ends=[[x-over,y+.18],[x+.45,y],[x+w-.45,y],[x+w+over,y+.18]];
     stroke(g,ends,ink,.19);stroke(g,ends.map(([u,v])=>[u,v+.08]),'#aeaf9c',.065);
   }
   stroke(g,[[0,back],[ridge-.18,peak+.09],[eave-.22,h+.09]],'#f1eddb',.14);
   if(tall||seed%3===1){
     // Stepped fire wall with individual tile caps above the end bay.
     const step=[[0,back],[.32,back],[.32,peak+.46],[ridge+.2,peak+.46],
                 [ridge+.2,peak-.5],[eave-.26,peak-.5],[eave-.26,h+.7],[eave+.12,h+.7]];
     polygon(g,[...step,[eave+.12,h-.03],[ridge-.19,peak-.12]],'#f6f1df','#817f6d');
     stroke(g,step,ink,.12);
   }
   if(shop){
     const x=eave+pitch*entrance+.22;
     stroke(g,[[x,h],[x,h-.7]],wood,.06);
     g.fillStyle='#aa5038';g.beginPath();g.ellipse(x,h-.54,.20,.29,0,0,Math.PI*2);g.fill();
     stroke(g,[[x,h-.84],[x,h-1.04]],'#924627',.065);
   }
 }
 // A short white gable faces the lane while the long ridge turns back
 // into the court. The rear room sits behind the end wall.
 function wing(g,w,d,seed,tiles){
   const a=3.7+seed%4*.47,h=2.1+seed%3*.28,rise=h+a*.32,depth=d*.94;
   g.save();g.translate(a-.85,1.32);house(g,w-a+1.4,d*.71,'rear',seed,tiles);g.restore();
   wash(g,a*.64,.1,a*1.12,1.65,'#67684f77');
   const end=[[0,h],[a*.5,rise],[a,h]];
   limeWall(g,0,0,a,h);
   polygon(g,end,'#f8f4e5');
   for(let k=0;k<2;k++){
     const [x,y]=end[k],[u,v]=end[k+1];
     const face=[[x,y],[u,v],[u+.4,v+depth],[x+.4,y+depth]];
     polygon(g,face,k?'#485956':'#808b7e','#44514a');
     g.save();g.transform(0,1,1,0,0,0);polygon(g,face.map(([a,b])=>[b,a]),tiles);g.restore();
   }
   stroke(g,[[a*.5,rise],[a*.5+.4,rise+depth]],'#dbcfae',.17);
   stroke(g,end,'#3d4742',.26);
   stroke(g,end.map(([u,v])=>[u,v-.16]),'#918e78',.085);
   casement(g,.41,.12,1.16,1.66,true);
   casement(g,a-1.53,.74,1.04,.77,false);
   stroke(g,[[a*.5-.28,h+.25],[a*.5+.28,h+.25]],'#58584a',.29);
 }
 function bamboo(g,x,y,seed){
   const rnd=randomStream(13501+seed*681);
   wash(g,x,y+2.3,2.85,3.6,'#6c814974');
   for(let i=0;i<8;i++){
     const lean=(i-3.5)*.51,high=2.5+2.7*rnd();
     stroke(g,[[x,y],[x+lean*.27,y+high*.47],[x+lean,y+high]],'#57653aca',.072);
     for(let j=0;j<17;j++){
       const s=.38+rnd()*.62,u=x+lean*s*s,v=y+high*s,dx=rnd()-.48;
       const tip=u+dx*(1.3+rnd());
       g.fillStyle=['#445e40cf','#657f46c9','#99a462dd'][(i+j)%3];
       g.beginPath();g.moveTo(u,v);g.quadraticCurveTo((u+tip)/2,v+.27,tip,v-.35-rnd()*.3);
       g.quadraticCurveTo((u+tip)/2,v+.04,u,v);g.fill();
     }
   }
 }
 // Join two returns to a shaded yard. Offset the rear edge so the enclosure
 // narrows at the lane instead of reading as a separate strip of white wall.
 function courtFloor(g,w,d,seed){
   const shift=1.2+(seed%4)*.38;
   const floor=[[0,0],[shift,d],[w+shift,d],[w,0]];
   polygon(g,floor,'#c4bea48c');
   g.save();g.clip();
   for(let k=0;k<d;k+=.6){
     const offset=shift*k/d;
     stroke(g,[[offset,k],[w+offset,k]],'#fbf6e65c',.07);
     for(let j=(Math.round(k/.6)%2)*.9;j<w;j+=1.8)
       stroke(g,[[j+offset,k],[j+offset+.6*shift/d,k+.6]],'#90886442',.065);
   }
   wash(g,w*.34,d*.7,w*.63,d,'#61715177');
   g.restore();
   for(const u of [0,w]){
     polygon(g,[[u,0],[u+shift,d],[u+shift,d+1.19],[u,1.62]],u?'#ebe5d2':'#b9b9a6','#868370');
     stroke(g,[[u,1.62],[u+shift,d+1.19]],'#4c5f58',.17);
   }
 }
 function garden(g,w,seed,tiles){
   const x=w*(seed%2 ? .28 : .69);
   const depth=3.3+(seed%3)*.83;
   // Shallow, broken stone landings are part of the garden threshold.
   for(let j=0;j<3;j++){
     const v=-j*.43,u=x-1.15-j*.17;
     polygon(g,[[u,v],[u+2.28,v],[u+2.12,v-.39],[u-.13,v-.39]],j===2?'#c8c0a783':'#d9d3bd','#877f6e6b');
   }
   courtFloor(g,w,depth,seed);
   g.save();g.translate(1.35,depth);g.globalAlpha=.76;
   if(seed%3===0)gardenWall(g,w);
   else house(g,w-.36,2.86,'rear',seed,tiles);
   g.restore();
   wash(g,w*.54,2,w*.75,4,'#84905763');
   bamboo(g,w-x,1.3,seed);
   const crown=4.9+seed%4;
   g.drawImage(foliage((seed+2)%9),x-crown*.58,1.1,crown,crown);
   limeWall(g,0,0,w,1.45);
   const crest=[];
   for(let j=0;j<=24;j++)crest.push([w*j/24,1.5+.47*Math.sin(j/24*Math.PI*2+.4)**2]);
   polygon(g,[[0,1.31],...crest,[w,1.31]],'#f3efde');
   stroke(g,crest,'#455751',.19);
   stroke(g,crest.map(([u,v])=>[u,v+.09]),'#929889',.08);
   for(const u of [w-x-.94,w-x+.67])casement(g,u-.33,.55,.66,.63,false);
   limeWall(g,x-1.22,0,2.44,2.26);
   casement(g,x-.75,.07,1.5,1.93,true);
   polygon(g,[[x-1.6,2.24],[x-1.19,2.92],[x+1.19,2.92],[x+1.6,2.24]],'#53625d');
   stroke(g,[[x-1.65,2.36],[x-1.34,2.24],[x+1.34,2.24],[x+1.65,2.36]],'#303f3c',.17);
 }
 function gallery(g,w,seed,tiles){
   g.save();g.translate(2,2.65);house(g,w*.64,4,'rear',seed,tiles);g.restore();
   wash(g,w*.49,.8,w*.88,2.14,'#625b3d70');
   const bays=seed%2?6:5;
   g.fillStyle='#656656';g.fillRect(0,.24,w,1.93);
   for(let j=0;j<bays;j++){
     const x=w*j/bays;
     g.fillStyle=j%3?'#948876':'#48584a';g.fillRect(x+.21,.48,w/bays-.42,1.38);
     stroke(g,[[x,.14],[x,2.21]],'#513c31',.17);
     stroke(g,[[x+.09,.14],[x+.09,2.21]],'#bb9572',.065);
     if(j!==1)for(const y of [.43,.81])stroke(g,[[x,y],[x+w/bays,y]],'#5e4434',.12);
   }
   limeWall(g,0,0,w,.26);
   const roof=[[-.26,2.21],[.56,3.65],[w-.56,3.65],[w+.26,2.21]];
   polygon(g,roof,'#50605b','#39453c');polygon(g,roof,tiles);
   stroke(g,[[-.39,2.38],[.4,2.13],[w-.3,2.13],[w+.39,2.38]],'#39443e',.22);
   stroke(g,[[.41,3.64],[w-.41,3.64]],'#acac96',.12);
 }
 function drawBanks(g,ox,oy,sz,tiles){
   for(const [side,bank] of [[-1,westBank],[1,eastBank]]){
     bank.forEach(([x,y,w,d,kind],i)=>{
       if(x<ox-38||x>ox+sz+38||y<oy-14||y>oy+sz+21)return;
       const seed=(x*17+Math.round(y*19))%97;
       const tilt=(y===599||y===838) ? .185 : .13+(seed%6)*.023;
       g.save();g.transform(side,-tilt*side,-.19,-1,x,y);
       // A side return connects the street facade, court and more distant roof.
       const reach=3.6+(i%4)*.93;
       wash(g,w*.76,1.5,w*1.38,5.3,'#a6986663');
       if(kind==='wing'||kind==='hall'){
         const rear=w+3+(seed%4),r=4.5+seed%4;
         wash(g,rear,3,r*1.8,6.5,'#79805269');
         g.drawImage(foliage(seed%9),rear-r*.58,.45,r,r);
         if(seed%2)bamboo(g,rear+2.1,.6,seed);
       }
       if(seed%5<3 && kind!=='wing'){
         g.save();g.translate(w+.1+(seed%4)*.47,1.4+(seed%3));g.globalAlpha=.39;
         house(g,6+(seed%7),d*.78,'rear',seed+1,tiles);g.restore();
         limeWall(g,w,0,reach,1.13);
         stroke(g,[[w,1.13],[w+reach,1.13]],'#51605a',.18);
         g.drawImage(foliage((i+5)%9),w+reach-2.9,-.2,5.7,5.7);
       }
       if(kind==='garden')garden(g,w+1.45,seed,tiles);
       else if(kind==='wing')wing(g,w,d,seed,tiles);
       else if(kind==='gallery')gallery(g,w,seed,tiles);
       else if(kind==='court'){
         courtFloor(g,w+1.7,2.68,seed);
         g.save();g.translate(.8,2.65);g.globalAlpha=.86;
         house(g,w-.6,d*.86,'rear',i,tiles);g.restore();
         if(seed%2)bamboo(g,w*.79,1,seed);
         gardenWall(g,w+1.7);
       }else house(g,w,d,kind,seed,tiles);
       g.restore();
     });
   }
   laneEnd(g,405,599,2.88,-.59,false);
   laneEnd(g,452,838,3.06,-.51,true);
 }
 // Set the sunlit facade inside each mapped outline. A long north-south
 // roof shows its gable end, so doors stay upright as the lane turns.
 function mappedEaves(g,v,x,y,vx,vy,i){
   let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
   for(let j=0;j<v.length;j+=2){
     const a=v[j]-x,b=v[j+1]-y,u=a*vx+b*vy,t=b*vx-a*vy;
     left=Math.min(left,u);right=Math.max(right,u);
     top=Math.min(top,t);bottom=Math.max(bottom,t);
   }
   const w=right-left,d=bottom-top;
   if(w<4||d<2.9)return;
   if(Math.abs(vy)>Math.abs(vx)){
     g.save();g.transform(0,-1,-1,0,right,bottom);
     const h=Math.min(2.1,w*.24),peak=h+Math.min(1.9,d*.31);
     const end=[[0,h],[d*.5,peak],[d,h]];
     polygon(g,[[0,0],...end,[d,0]],'#e6e1cf');
     limeWall(g,0,0,d,h);
     stroke(g,end,'#3b4943',.31);
     stroke(g,end.map(([a,b])=>[a,b+.1]),'#e1dece',.115);
     casement(g,d*.5-.48,.11,.96,h*.75,true);
     if(d>5)for(const f of [.19,.81])casement(g,d*f-.45,h*.27,.9,h*.45,false);
     stroke(g,[[d*.5-.24,h+.35],[d*.5+.24,h+.35]],'#62695e',.28);
     g.restore();return;
   }
   const height=Math.min(d*(.28+i%4*.046),2.65),bays=Math.max(2,Math.round(w/(2+i%3*.29)));
   g.save();g.translate(left,bottom);g.scale(1,-1);
   const slope=g.createLinearGradient(0,height,0,d);
   slope.addColorStop(0,'#243a35cc');slope.addColorStop(.43,'#3f504644');
   slope.addColorStop(1,'#e2d9b839');
   g.fillStyle=slope;g.fillRect(0,height,w,d-height);
   patina(g,0,height+.3,w,d-height-.4,i);
   limeWall(g,0,0,w,height);
   const pitch=w/bays;
   for(let j=0;j<bays;j++){
     const door=j===(i%3===0?1:i%3===1?bays-2:Math.floor(bays/2));
     if(door||j%4!==i%4)casement(g,(j+.19)*pitch,door ? .1 : height*.29,pitch*(door ? .6 : .44+i%4*.07),height*(door ? .72 : .42),door);
     if(i%3)stroke(g,[[j*pitch,.05],[j*pitch,height]],'#675946',.1);
   }
   stroke(g,[[0,height+.2],[.45,height],[w-.45,height],[w,height+.2]],'#344741',.22);
   for(const [a,dir] of [[0,1],[w,-1]]){
     const edge=[[a,height],[a+dir*.36,d*.55],[a,d]];
     stroke(g,edge,'#3e514b',.27);stroke(g,edge,'#d2ceba',.13);
   }
   // A raised party wall breaks long ranks of tiles. On alternating blocks
   // a transverse gable ends the row, with a short shadow on the adjoining roof.
   if(w>10 && d>3.2 && !(y>670&&y<675)){
     const u=pitch*Math.max(1,Math.floor(bays*(.28+i%4*.13)));
     polygon(g,[[u,0],[u+.93,height],[u+.68,d],[u,d]],'#34463857');
     stroke(g,[[u,0],[u,d]],'#e8e4d2',.29);
     stroke(g,[[u+.12,height],[u+.12,d]],'#474f47',.095);
     if(i%3!==0 && d>4.3){
       const span=Math.min(w*.41,4.65),x=i%2 ? .13 : w-span-.13;
       const tip=height+(d-height)*.56;
       polygon(g,[[x,height],[x+span/2,tip],[x+span,height]],'#f8f2e0','#737569');
       for(const side of [0,1]){
         const edge=x+side*span;
         polygon(g,[[edge,height],[x+span/2,tip],[x+span/2,d],[edge,d]],side?'#40514dba':'#a1ada184');
       }
       stroke(g,[[x,height],[x+span/2,tip],[x+span,height]],'#394845',.22);
       stroke(g,[[x+span/2,tip],[x+span/2,d]],'#e4e0c9',.13);
       stroke(g,[[x+span/2-.29,height+.32],[x+span/2+.29,height+.32]],'#555e51',.2);
     }
   }
   g.restore();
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
   const roofTiles=px>2?roofPattern(g):null;
   if(roofTiles)drawBanks(g,ox,oy,sz,roofTiles);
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
   each('building',(p,k,b,i,d)=>{
     g.save();g.translate(.34,.56);g.fillStyle='#74735c52';g.fill(p);
     g.translate(-.22,-.25);g.fillStyle='#fff8e6';g.fill(p);g.restore();g.save();
     const roofs=px>2?['#70817d','#788882','#667b79','#83918a','#888e80']:['#a3aea2','#adb6a7','#99aba2','#a3aea1','#aab0a0'];
     g.fillStyle=roofs[i%5];g.fill(p);g.strokeStyle='#778479';g.lineWidth=.115;g.stroke(p);g.clip(p);
     const v=(d.match(/-?\d*\.?\d+/g)||[]).map(Number);let vx=1,vy=0,best=0;
     for(let n=2;n<v.length;n+=2){const X=v[n]-v[n-2],Y=v[n+1]-v[n-1],l=Math.hypot(X,Y);if(l>best){best=l;vx=X/l;vy=Y/l}}
     const x=(b[0]+b[2])/2,y=(b[1]+b[3])/2,l=Math.hypot(b[2]-b[0],b[3]-b[1]);
     if(roofTiles&&(Math.abs(vx)>Math.abs(vy)?vx:vy)<0){vx=-vx;vy=-vy}
     g.translate(x,y);g.transform(vx,vy,-vy,vx,0,0);g.fillStyle='rgba(229,226,195,.28)';g.fillRect(-l,-l,2*l,l);
     g.fillStyle='#233e4040';g.fillRect(-l,0,2*l,l);
     if(roofTiles){g.fillStyle=roofTiles;g.fillRect(-l,-l,2*l,2*l)}
     stroke(g,[[-l,.15],[l,.15]],'#344a46',.29);stroke(g,[[-l,0],[l,0]],'#c5c5ad',.19);
     if(roofTiles)mappedEaves(g,v,x,y,vx,vy,i);
     g.restore();
     g.save();g.clip(p);g.strokeStyle='rgba(79,92,82,.54)';g.lineWidth=.28;g.stroke(p);g.restore()});
   if(roofTiles){
     // Clumps of garden trees cross the party walls where the lanes narrow.
     // Keep the image seams, towpaths and bridgeheads open.
     for(const [x,y,r] of [[358,413,4.3],[360,395,2.7],[383,413,2.7],[402,429,3.7],
         [404,455,2.9],[381,465,1.4],[414,515,2.7],[389,550,3.2],[428,573,2.6],
         [422,629,2.7],[447,646,3.8],[421,689,3.6],[431,703,2.8],[439,713,2],
         [461,701,3.5],[442,735,2.2],[436,744,3.1],[445,751,2.4],[432,758,3.2],
         [448,761,2.2],[473,745,3.9],[463,749,3.3],[470,770,2.7],[446,779,2.9],
         [443,800,2.3],[452,811,3.6],[482,815,2.6],[460,852,3.4]]){
       const half=r*1.5;
       if(x<ox-half||x>ox+sz+half||y<oy-half||y>oy+sz+half)continue;
       g.drawImage(foliage((x+y)%9),x-half,y-half,half*2,half*2);
     }
   }
   if(roofTiles)willows.forEach(([x,y,s],i)=>{
     if(x>ox-6&&x<ox+sz+6&&y>oy-3&&y<oy+sz+9)willow(g,x,y,s,i);
   });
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
 window.eightScenes={ready,draw,sourceId,credit:'步行地图北朝上，河街位置据 OpenStreetMap 绘制。沿岸院落、屋面、树影和铺地为水巷风貌示意，未逐栋考证。',source:'pingjiang-modern.svg + visitor-compare sw-routes'};
})();
