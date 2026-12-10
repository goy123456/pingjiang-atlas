(() => {
  'use strict';
  const between = (a,b,t) => [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t];
  const move = (p,u,d) => [p[0]+u[0]*d,p[1]+u[1]*d];
  const overlap = (a,b) => a[0]<b[2] && a[2]>b[0] && a[1]<b[3] && a[3]>b[1];
  const pad = (r,n) => [r[0]-n,r[1]-n,r[2]+n,r[3]+n];
  const inside = (r,w,h) => r[0]>=4 && r[1]>=4 && r[2]<=w-4 && r[3]<=h-4;
  function onSegment(p,q,rect) {
    // Interval clipping catches a thin leader crossing a figure or a label
    // even when both endpoints lie outside that obstacle.
    let lo=0,hi=1;
    for(let j=0;j<2;j++) {
      const d=q[j]-p[j];
      if(Math.abs(d)<.001){if(p[j]<rect[j] || p[j]>rect[j+2])return false;continue;}
      const a=(rect[j]-p[j])/d, b=(rect[j+2]-p[j])/d;
      lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
      if(lo>hi)return false;
    }
    return true;
  }
  function deck(id,screen) {
    const st=window.eightWalkGeometry.stations[id];
    const ends=id==='H02'?[st.line[2],st.line[5]]:[st.deck[0],st.deck.at(-1)];
    const [a,b]=ends.map(pt=>screen(...pt));
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const u=[(b[0]-a[0])/len,(b[1]-a[1])/len];
    let n=[-u[1],u[0]];
    if(n[0]+n[1]<0)n=n.map(x=>-x);
    const eastWest=Math.abs(u[0])>=Math.abs(u[1]);
    const scale=len/Math.hypot(ends[1][0]-ends[0][0],ends[1][1]-ends[0][1]);
    const half=(eastWest?1.28:1.40)*scale/2;
    return {id,name:st.name,a,b,u,n,len,half,eastWest,scale,xy:st.xy};
  }
  function stroke(g,a,b,width,color) {
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();
  }
  function clippedDeckEdges(g,decks,foot,H,w,h) {
    // Add only the two longitudinal edges of the existing measured surface.
    // The actor has already been drawn. Exclude it before accenting the rails.
    g.save();g.beginPath();g.rect(0,0,w,h);g.rect(foot[0]-H*.25-2,foot[1]-H-3,H*.50+4,H+7);g.clip('evenodd');
    for(const d of decks) {
      const a=between(d.a,d.b,.035),b=between(d.a,d.b,.965);
      g.lineCap='butt';
      const dark=d.eastWest?'#82715a':'#767a69';
      stroke(g,move(a,d.n,d.half*.86),move(b,d.n,d.half*.86),Math.min(3,Math.max(1.2,d.half*.24)),dark);
      stroke(g,move(a,d.n,-d.half*.85),move(b,d.n,-d.half*.85),Math.min(2.1,Math.max(.9,d.half*.15)),'#f4e8cc');
    }
    g.restore();
  }
  function candidates(g,d,other,obstacles,w,h,compact) {
    const font=compact?15:17;
    g.font='600 '+font+'px "Songti SC",SimSun,serif';
    const tw=g.measureText(d.name).width,hh=font*.62,ww=tw/2+4;
    // The long bridge reads to the upper left, the branch crossing to the
    // lower right. Try the opposite quadrant if the walker or a control
    // occupies this side. End the leader on the actual edge at that chainage.
    const offsets=d.eastWest
      ? [[-.64,-1],[0,-1],[-1,-.55],[-.7,1],[-1,.45],[.65,-1],[0,1],[1,.45]]
      : [[.85,.95],[1,.25],[.9,-.63],[.15,1],[-.82,.95],[-1,.28],[-.9,-.65],[0,-1]];
    const fractions=d.eastWest?[.32,.48,.66,.18,.83]:[.64,.45,.78,.28,.88];
    const picks=[];
    const mid=between(d.a,d.b,.5),otherMid=between(other.a,other.b,.5);
    for(let j=0;j<offsets.length;j++){
      const [dx,dy]=offsets[j];
      for(let k=0;k<fractions.length;k++){
        const at=between(d.a,d.b,fractions[k]);
        const side=d.n[0]*dx+d.n[1]*dy<0?-1:1;
        const tip=move(at,d.n,side*d.half);
        if(!inside([tip[0],tip[1],tip[0],tip[1]],w,h))continue;
        for(const extension of [0,12,25]) {
          const center=[tip[0]+dx*(ww+17+extension),tip[1]+dy*(hh+16+extension)];
          const box=[center[0]-ww,center[1]-hh-2,center[0]+ww,center[1]+hh+2];
          if(!inside(box,w,h) || obstacles.some(r=>overlap(r,box)))continue;
          const dock=[Math.max(box[0],Math.min(box[2],tip[0])),Math.max(box[1],Math.min(box[3],tip[1]))];
          if(obstacles.some(r=>onSegment(tip,dock,r)))continue;
          // A name should not cover either bridge deck, nor point across the
          // other bridge. End-edge tests avoid a coarse shared bounding box.
          if(onSegment(d.a,d.b,pad(box,d.half)) || onSegment(other.a,other.b,pad(box,other.half)))continue;
          if(onSegment(tip,dock,[otherMid[0]-other.half,otherMid[1]-other.half,otherMid[0]+other.half,otherMid[1]+other.half]))continue;
          const score=j*8+k*2+extension*.3+Math.hypot(tip[0]-dock[0],tip[1]-dock[1])*.075+
            Math.hypot(mid[0]-tip[0],mid[1]-tip[1])*.05;
          picks.push({center,box,tip,dock,score,font,name:d.name});
        }
      }
    }
    picks.sort((a,b)=>a.score-b.score);
    return picks;
  }
  function intersect(a,b,c,d) {
    const orient=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
    return orient(a,b,c)*orient(a,b,d)<0 && orient(c,d,a)*orient(c,d,b)<0;
  }
  function inkName(g,item) {
    const {center,tip,dock,name,font}=item;
    g.lineCap='round';g.lineJoin='round';
    stroke(g,tip,dock,3.2,'rgba(246,242,226,.90)');
    stroke(g,tip,dock,1.18,'#745e47');
    g.font='600 '+font+'px "Songti SC",SimSun,serif';
    g.textBaseline='middle';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#f4efdf';g.strokeText(name,...center);
    g.fillStyle='#673c2b';g.fillText(name,...center);
  }
  const waterSamples=new WeakMap();
  function waterProbe(inWater) {
    if(!waterSamples.has(inWater))waterSamples.set(inWater,new Map());
    const cells=waterSamples.get(inWater);
    return p=>{
      // Re-use measured wet/dry results at 1/32 world unit (under a screen
      // pixel at the phone's junction scale) through nearby frames and zooms.
      const x=Math.round(p[0]*32),y=Math.round(p[1]*32),key=x*131072+y;
      if(!cells.has(key)){
        if(cells.size>16000)cells.clear();
        cells.set(key,inWater(x/32,y/32));
      }
      return cells.get(key);
    };
  }
  function channelName(g,name,world,vertical,screen,inWater,scale,obstacles,w,h,decks) {
    if(typeof inWater!=='function')return false;
    const font=w<550?12:13;
    g.font=font+'px "Songti SC",SimSun,serif';
    const run=vertical?font*name.length:g.measureText(name).width;
    const dir=vertical?[.19,1]:[1,name==='大柳枝河'?-.30:-.19];
    const unitLength=Math.hypot(...dir),u=dir.map(x=>x/unitLength);
    const normal=[-u[1],u[0]],probe=waterProbe(inWater);
    // Test the short stretches in the close framing before trying the longer
    // approaches. The canal bends, so sample offsets on both sides of its axis.
    const distances=vertical?[-3.5,4.2,-4.8,5.7,-2.6,3,-6.4,7.2,-8.2,9.8,-11,13]:[3.2,4.1,5.2,2.5,6.4,7.8,9.4,11.6,14.5,18];
    for(const dist of distances)for(const side of [0,-.42,.42,-.84,.84,-1.26,1.26,-1.70,1.70]) {
      const center=move(move(world,u,dist),normal,side);
      const xy=screen(...center),hw=(Math.abs(u[0])*run+Math.abs(normal[0])*font)/2+3,hh=(Math.abs(u[1])*run+Math.abs(normal[1])*font)/2+3;
      const box=[xy[0]-hw,xy[1]-hh,xy[0]+hw,xy[1]+hh];
      if(!inside(box,w,h) || obstacles.some(r=>overlap(r,box)))continue;
      if(decks.some(d=>onSegment(d.a,d.b,pad(box,d.half))))continue;
      const verified=[-.5,-.25,0,.25,.5].every(f=>{
        const p=move(center,u,f*run/scale);
        return [0,-.21,.21].every(offset=>probe(move(p,normal,offset)));
      });
      if(!verified)continue;
      g.save();g.translate(...xy);g.font=font+'px "Songti SC",SimSun,serif';g.textBaseline='middle';g.textAlign='center';
      g.fillStyle='#28524d';g.strokeStyle='rgba(208,228,215,.93)';g.lineWidth=2.8;g.lineJoin='round';
      if(vertical) {
        [...name].forEach((c,i)=>{const s=(i-(name.length-1)/2)*font;g.strokeText(c,u[0]*s,u[1]*s);g.fillText(c,u[0]*s,u[1]*s);});
      }else{
        g.rotate(Math.atan2(u[1],u[0]));g.strokeText(name,0,0);g.fillText(name,0,0);
      }
      g.restore();obstacles.push(box);return true;
    }
    return false;
  }
  function draw(g,{pair,screen,foot,walkerHeight,width:w,height:h,used,labels,inWater}) {
    if(!Array.isArray(pair)||pair.length!==2||!window.eightWalkGeometry?.stations)return [];
    const decks=pair.map(id=>deck(id,screen)),compact=w<550;
    const actor=[foot[0]-walkerHeight*.28-2,foot[1]-walkerHeight-5,foot[0]+walkerHeight*.28+2,foot[1]+6];
    const reserved=[actor,[3,3,65,43],[w-123,3,w-3,54],[w-153,h-19,w,h],...used];
    g.save();
    clippedDeckEdges(g,decks,foot,walkerHeight,w,h);
    const [a,b]=decks.map((d,i)=>candidates(g,d,decks[1-i],reserved,w,h,compact));
    let pairChoice=null,limit=Infinity;
    for(const first of a) {
      if(first.score>=limit)break;
      for(const second of b){
        const score=first.score+second.score;if(score>=limit)break;
        if(overlap(pad(first.box,3),second.box) || onSegment(first.tip,first.dock,second.box) || onSegment(second.tip,second.dock,first.box) ||
          intersect(first.tip,first.dock,second.tip,second.dock))continue;
        limit=score;pairChoice=[first,second];break;
      }
    }
    const chosen=pairChoice || (a[0]?[a[0]]:b[0]?[b[0]]:[]);
    for(const item of chosen){
      inkName(g,item);
      const bounds=pad(item.box,2);
      used.push(bounds);reserved.push(bounds);labels.push(item.name);
    }
    for(let i=0;i<decks.length;i++){
      const d=decks[i],name=i===0?'平江河':pair[1]==='H03'?'胡厢使河':'大柳枝河';
      const before=reserved.length;
      if(!labels.includes(name) && channelName(g,name,d.xy,i===0,screen,inWater,d.scale,reserved,w,h,decks)){
        labels.push(name);used.push(reserved[before]);
      }
    }
    g.restore();
    return chosen.map(({name,tip,dock,box})=>({name,tip,dock,box}));
  }
  window.eightJunctionMap=Object.freeze({draw});
})();
