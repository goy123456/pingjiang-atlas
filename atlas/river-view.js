(() => {
  'use strict';

  const huxiangshi = window.eightHistoricalFrames?.find(frame=>frame.registeredBridge==='H02');
  const adjacentBoat = window.eightHistoricalFrames?.find(frame=>frame.id==='twin-boats-2015');
  const image = new Image();
  const surface = (w, h) => Object.assign(document.createElement('canvas'), {width:w, height:h});
  const registered = surface(450, 240), masked = surface(450, 240);
  const originalRail = [[42,148],[91,136],[138,124],[168,117],[189,114],[214,114],
    [233,116],[263,122],[295,131],[335,142],[368,146]];
  const originalLip = [[144,197],[150,174],[158,161],[170,145],[177,137],[190,132],
    [209,131],[228,134],[239,138],[245,143],[258,160],[267,177],[272,197]];
  const left = 144, right = 272, crown = 209, rail = 111, span = right-left;
  const toesY = rail+.28*span;

  let prepared = false, lastStrength = -1;

  function ease(t) {
    const x=Math.max(0,Math.min(1,t));
    return x*x*(3-2*x);
  }
  function heightAt(points, x) {
    if(x<=points[0][0])return points[0][1];
    for (let i=1;i<points.length;i++) {
      const [a,b]=points[i-1], [c,d]=points[i];
      if(x<=c)return b+(d-b)*(x-a)/(c-a);
    }
    return points.at(-1)[1];
  }
  function fade(g, gradient, stops) {
    for(const [t,a] of stops)gradient.addColorStop(t,'rgba(0,0,0,'+a+')');
    g.fillStyle=gradient;
    g.fillRect(0,0,registered.width,registered.height);
  }
  // Match the coping, left and right springings and the crown of the near arch.
  // Each vertical strip stays vertical, including the riverfront houses.
  function prepare() {
    if(image.naturalWidth!==450 || image.naturalHeight!==305)return false;
    const g=registered.getContext('2d');
    for(let col=0;col<450;col++) {
      const sx=col+.5, top=heightAt(originalRail,sx);
      const knots=[[0,rail-top*.76],[top,rail]];
      if(sx>left && sx<right) {
        const u=(sx-crown)/(sx<crown?crown-left:right-crown);
        const height=.24*span*Math.sqrt(Math.max(0,1-u*u));
        knots.push([heightAt(originalLip,sx),toesY-height]);
      }
      knots.push([197,toesY],[305,toesY+108*.74]);
      for(let j=1;j<knots.length;j++) {
        const [a,b]=knots[j-1],[c,d]=knots[j];
        if(c>a && d>b)g.drawImage(image,col,a,1,c-a,col,b,1,d-b+.05);
      }
    }
    g.globalCompositeOperation='destination-in';
    fade(g,g.createLinearGradient(0,0,450,0),[[0,0],[.08,.40],[.20,1],[.79,1],[.93,.4],[1,0]]);
    fade(g,g.createLinearGradient(0,0,0,240),[[0,0],[.12,0],[.27,.65],[.39,1],[.70,1],[.88,.45],[.94,0],[1,0]]);
    prepared=true;
    return true;
  }
  const bridgeLoading=new Set();
  if(huxiangshi)bridgeLoading.add(huxiangshi.id);
  const huxiangshiReady = new Promise(resolve=>{
    if(!huxiangshi){resolve(false);return;}
    image.onload=()=>resolve(prepare());
    image.onerror=()=>resolve(false);
    image.src=huxiangshi.src;
  }).finally(()=>bridgeLoading.delete(huxiangshi?.id));

  function aperture(strength) {
    // Reuse the masked photo while the walker is paused or the opening is full.
    if(strength===lastStrength)return;
    lastStrength=strength;
    const g=masked.getContext('2d');
    g.save();
    g.clearRect(0,0,450,240);
    g.drawImage(registered,0,0);
    g.globalCompositeOperation='destination-in';
    g.translate(crown,rail+20);
    g.scale(59+211*strength,15+124*strength);
    const mask=g.createRadialGradient(0,0,0,0,0,1);
    for(const [t,a] of [[0,1],[.52,1],[.74,.84],[.91,.27],[1,0]])
      mask.addColorStop(t,'rgba(0,0,0,'+a+')');
    g.fillStyle=mask;g.fillRect(-6,-12,12,24);
    g.restore();
  }
  function drawHuxiangshiFace(ctx,{q,screen,banks,deckWidth,reducedMotion,photoStrength}) {
    if(!huxiangshi)return null;
    const distance=Math.hypot(q[0]-huxiangshi.xy[0],q[1]-huxiangshi.xy[1]);
    if(distance>=huxiangshi.radius)return null;
    // At the shared landing the boat belongs to the nearer waterway.
    if(adjacentBoat){
      const boatDistance=Math.hypot(q[0]-adjacentBoat.xy[0],q[1]-adjacentBoat.xy[1]);
      if(boatDistance<Math.min(distance,adjacentBoat.radius))return null;
    }
    const natural=reducedMotion?Number(distance<8):ease((huxiangshi.radius-distance)/7);
    if(natural<.025)return null;
    const [a,b]=banks;
    const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
    if(length<7 || dx<=0)return null;
    if(!prepared)return bridgeLoading.has(huxiangshi.id)?{pending:true}:null;
    const opacity=photoStrength?photoStrength(huxiangshi.id,natural):natural;
    if(opacity===null)return null;
    const deckPx=deckWidth;
    const nx=-dy/length,ny=dx/length;
    const ox=a[0]+nx*deckPx/2, oy=a[1]+ny*deckPx/2;
    const sx=dx/span,shear=dy/span,sy=length/span;
    const fx=ox-left*sx,fy=oy-left*shear-rail*sy;
    aperture(opacity);
    ctx.save();
    try {
      // Exclude the walkable surface, including the parts above solid ground.
      const road=window.eightWalkGeometry.stations.H02.line;
      const ends=[screen(...road[2]),screen(...road[5])];
      const cut=new Path2D();
      cut.rect(-20000,-20000,40000,40000);
      const [u,v]=ends,edge=deckPx/2+1;
      cut.moveTo(u[0]+nx*edge,u[1]+ny*edge);
      cut.lineTo(v[0]+nx*edge,v[1]+ny*edge);
      cut.lineTo(v[0]-nx*edge,v[1]-ny*edge);
      cut.lineTo(u[0]-nx*edge,u[1]-ny*edge);
      cut.closePath();
      ctx.clip(cut,'evenodd');
      ctx.globalAlpha*=opacity;
      ctx.transform(sx,shear,0,sy,fx,fy);
      ctx.drawImage(masked,0,0);
    } finally {ctx.restore();}
    const point=(x,y)=>[fx+sx*x,fy+shear*x+sy*y];
    const targets={left:point(left,toesY),crown:point(crown,toesY-.24*span),right:point(right,toesY)};
    const [cx,cy]=point(crown,rail);
    return {visible:true, loaded:true, frameId:huxiangshi.id, strength:opacity, banks, targets,
      span:length, deckWidth, bounds:[cx-length*.72,cy+length*.24,cx+length*.72,cy+length*.83]};
  }
  function smooth(from, to, value) {
    const t = Math.max(0,Math.min(1,(value-from)/(to-from)));
    return t*t*(3-2*t);
  }
  const sujunFrame = window.eightHistoricalFrames?.find(frame => frame.registeredBridge === 'H07');
  if(sujunFrame)bridgeLoading.add(sujunFrame.id);
  let sujunFace;
  const sujunReady = new Promise(resolve => {
    if (!sujunFrame?.thumb) { resolve(false); return; }
    const image = new Image();
    image.onload = () => { sujunFace = image; resolve(true); };
    image.onerror = () => resolve(false);
    image.src = new URL(sujunFrame.thumb, document.baseURI).href;
  }).finally(()=>bridgeLoading.delete(sujunFrame?.id));

  function drawSujunFace(g, {banks, deckWidth, distance,reducedMotion,photoStrength}) {
    if (!sujunFrame) return null;
    const radius = sujunFrame.radius ?? 8;
    const natural=reducedMotion?Number(distance<radius*.7):1-smooth(radius*.30,radius,distance);
    if (natural < .025) return null;
    const [west,east] = banks;
    const dx=east[0]-west[0], dy=east[1]-west[1], span=Math.hypot(dx,dy);
    if (span < 10) return null;
    if(!sujunFace)return bridgeLoading.has(sujunFrame.id)?{pending:true}:null;
    const strength=photoStrength?photoStrength(sujunFrame.id,natural):natural;
    // The cutout is the 567 × 307 crop at (140,195) in song songroov's
    // 960 × 540 photograph. Its inner arch meets the water at (64,250) and
    // (425,262); its crown is (238,108). Keep the source handedness.
    const scale=span/361, nx=-dy/span, ny=dx/span;
    const downX=nx*scale, downY=ny*scale;
    const acrossX=(dx-12*downX)/361, acrossY=(dy-12*downY)/361;
    const edge=deckWidth/2+.35;
    const faceDepth=edge+(250-22)*scale;
    const tx=west[0]+nx*faceDepth-64*acrossX-250*downX;
    const ty=west[1]+ny*faceDepth-64*acrossY-250*downY;
    const point=(u,v)=>[tx+u*acrossX+v*downX, ty+u*acrossY+v*downY];
    const targets={left:point(64,250),crown:point(238,108),right:point(425,262)};
    g.save();
    try {
      // Bound the entire photograph to the south half-plane so that the
      // walkable deck, even beyond either landing, stays clear at all zooms.
      const far=Math.max(g.canvas.width,g.canvas.height)*3;
      const x=west[0]+nx*edge, y=west[1]+ny*edge, ux=dx/span, uy=dy/span;
      g.beginPath();
      g.moveTo(x-ux*far,y-uy*far);g.lineTo(x+ux*far,y+uy*far);
      g.lineTo(x+ux*far+nx*far,y+uy*far+ny*far);
      g.lineTo(x-ux*far+nx*far,y-uy*far+ny*far);
      g.closePath();g.clip();
      g.transform(acrossX,acrossY,downX,downY,tx,ty);
      g.globalAlpha*=strength;
      g.drawImage(sujunFace,0,0,567,307);
    } finally {g.restore();}
    const corners=[point(0,22),point(567,22),point(567,307),point(0,307)];
    const xx=corners.map(p=>p[0]), yy=corners.map(p=>p[1]);
    return {visible:true,loaded:true,frameId:sujunFrame.id,strength,targets,banks,span,deckWidth,
      bounds:[Math.min(...xx),Math.min(...yy),Math.max(...xx),Math.max(...yy)]};
  }
  const ready=Promise.all([huxiangshiReady,sujunReady]).then(results=>results.some(Boolean));
  function loadingAt(q){
    for(const frame of [huxiangshi,sujunFrame]){
      if(frame && bridgeLoading.has(frame.id) && Math.hypot(q[0]-frame.xy[0],q[1]-frame.xy[1])<frame.radius*.45)return frame.id;
    }
    return null;
  }
  window.eightRiverView = Object.freeze({ready,drawHuxiangshiFace,drawSujunFace,loadingAt});
})();
