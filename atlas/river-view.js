/* Kevin A. McGill, 4 January 2012, "A stone arch bridge in Pingjiang Road,
   Suzhou", CC BY-SA 2.0. Both masked details retain CC BY-SA 2.0.
   Source coordinates refer to the full 1913 × 1380 photograph. */
(() => {
  "use strict";
  const source = {width:1913,height:1380,x:241,y:719,w:570,h:300};
  const left = [298,1009], crown = [529,787], right = [744,1014];
  const axisSpan = right[0] - left[0];
  const tilt = (right[1] - left[1]) / axisSpan;
  const crownRise = left[1] + tilt * (crown[0] - left[0]) - crown[1];
  const setting={x:22,y:425,w:1068,h:955};
  let stone = null, riverside = null;

  function prepareRiverside(img,sx,sy) {
    const {x,y,w,h}=setting, sheet=document.createElement('canvas');
    sheet.width=w;sheet.height=h;
    const ctx=sheet.getContext('2d');
    ctx.drawImage(img,x*sx,y*sy,w*sx,h*sy,0,0,w,h);
    // Hold the near arch, its reflection and both shores at full detail.
    // The bank and the willow disappear gradually into the plan at the edges.
    ctx.globalCompositeOperation='destination-in';
    for(const grad of [ctx.createLinearGradient(0,0,w,0),ctx.createLinearGradient(0,0,0,h)]){
      for(const [t,a] of [[0,0],[.07,.09],[.18,.63],[.29,1],[.72,1],[.88,.56],[1,0]])
        grad.addColorStop(t,'rgba(0,0,0,'+a+')');
      ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    }
    ctx.scale(w,h);
    const feather=ctx.createRadialGradient(.48,.54,.30,.48,.54,.62);
    feather.addColorStop(0,'#000');feather.addColorStop(.55,'rgba(0,0,0,.96)');
    feather.addColorStop(1,'transparent');ctx.fillStyle=feather;ctx.fillRect(0,0,1,1);
    return sheet;
  }

  const huxiangshiReady = new Promise(resolve => {
    const img = new Image();
    img.onload = () => {
      const sheet = document.createElement("canvas");
      const mask = document.createElement("canvas");
      sheet.width = mask.width = source.w;
      sheet.height = mask.height = source.h;
      const paint = sheet.getContext("2d"), m = mask.getContext("2d");
      if (!paint || !m) { resolve(false); return; }
      const sx = img.naturalWidth / source.width, sy = img.naturalHeight / source.height;
      paint.drawImage(img, source.x*sx, source.y*sy, source.w*sx, source.h*sy, 0,0,source.w,source.h);
      // Follow the stones directly below the parapet. Return along the true
      // opening, removing the reflected white wall, historic water and foliage.
      m.translate(-source.x, -source.y);
      m.filter = "blur(1.6px)";
      m.beginPath();
      m.moveTo(252,806);
      m.bezierCurveTo(300,788,382,759,461,749);
      m.bezierCurveTo(504,741,578,738,635,740);
      m.bezierCurveTo(692,746,753,761,791,774);
      m.lineTo(788,1014);
      m.lineTo(744,1014);
      m.bezierCurveTo(738,914,653,792,538,788);
      m.bezierCurveTo(428,781,315,893,298,1009);
      m.lineTo(264,1009);
      m.bezierCurveTo(270,947,271,893,253,858);
      m.closePath();
      m.fill();
      paint.globalCompositeOperation = "destination-in";
      paint.drawImage(mask,0,0);
      stone = sheet;
      riverside=prepareRiverside(img,sx,sy);
      resolve(true);
    };
    img.onerror = () => resolve(false);
    img.src = new URL("media/huxiangshi-2012.webp", document.baseURI).href;
  });

  function smooth(from, to, value) {
    const t = Math.max(0,Math.min(1,(value-from)/(to-from)));
    return t*t*(3-2*t);
  }
  const sujunFrame = window.eightHistoricalFrames?.find(frame => frame.registeredBridge === 'H07');
  let sujunFace;
  const sujunReady = new Promise(resolve => {
    if (!sujunFrame?.thumb) { resolve(false); return; }
    const image = new Image();
    image.onload = () => { sujunFace = image; resolve(true); };
    image.onerror = () => resolve(false);
    image.src = new URL(sujunFrame.thumb, document.baseURI).href;
  });

  function drawSujunFace(g, {banks, deckWidth, distance}) {
    if (!sujunFace) return null;
    const radius = sujunFrame.radius ?? 8;
    const strength = 1 - smooth(radius * .30, radius, distance);
    if (strength < .025) return null;
    const [west,east] = banks;
    const dx=east[0]-west[0], dy=east[1]-west[1], span=Math.hypot(dx,dy);
    if (span < 10) return null;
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
  function drawBridgeFace(g, {id, p, phase, overview, enabled, banks, deckWidth}) {
    if (id !== "H02" || phase !== "walk" || overview) return null;
    const [a,b] = banks;
    const dx=b[0]-a[0], dy=b[1]-a[1], length=Math.hypot(dx,dy);
    if (!(length>10)) return null;
    const nx=-dy/length, ny=dx/length, edge=deckWidth/2;
    const strength=smooth(.38,.70,p)*(1-smooth(.89,1,p));
    const visible=Boolean(enabled && stone && strength>.005);
    const exposure=smooth(.18,.96,strength);
    const rise=.24+.20*exposure, toe=.04+rise;
    const x0=a[0]+nx*edge,y0=a[1]+ny*edge;
    const target=(along,below)=>[x0+along*dx,y0+along*dy+below*length];
    const targets={left:target(0,toe),crown:target((crown[0]-left[0])/axisSpan,.04),right:target(1,toe)};
    const state={visible,loaded:Boolean(stone),strength,exposure,targets,banks,span:length,deckWidth};
    if (!visible) return state;
    // Map the line between the two photographed springings onto the water
    // span. Keep the walls vertical, and preserve the full photograph's arch
    // rise closely once the walker is on the bridge.
    const kx=dx/axisSpan, ky=rise*length/crownRise, shear=dy/axisSpan-tilt*ky;
    g.save();
    try {
      const cut=new Path2D(),bound=2*Math.max(g.canvas.width,g.canvas.height)+1;
      cut.rect(-bound,-bound,2*bound,2*bound);
      // The walking surface stays clear even beyond the two mapped banks.
      for(const [i,[along,side]] of [[-.18,1],[1.67,1],[1.67,-1],[-.18,-1]].entries()){
        const x=a[0]+along*dx+side*(edge+.4)*nx;
        const y=a[1]+along*dy+side*(edge+.4)*ny;
        if(i===0)cut.moveTo(x,y);else cut.lineTo(x,y);
      }
      cut.closePath();g.clip(cut,'evenodd');
      g.transform(kx,shear,0,ky,x0-kx*left[0],y0+toe*length-shear*left[0]-ky*left[1]);
      g.imageSmoothingEnabled=true;
      // Draw the surroundings in the source colours. Only the original narrow
      // masonry detail inherits the site's warm finish at the edges of a walk.
      if(exposure>0){
        g.save();g.filter='none';g.globalAlpha*=strength*exposure;
        g.drawImage(riverside,setting.x,setting.y);g.restore();
      }
      if(exposure<1){
        g.globalAlpha*=strength*(1-exposure);
        g.drawImage(stone,source.x,source.y);
      }
    } finally { g.restore(); }
    return state;
  }
  // Older controllers query the visibility after rendering. Layer ordering
  // is owned by scene.js, before drawing the walker and labels.
  const ready=Promise.all([huxiangshiReady,sujunReady]).then(results=>results.some(Boolean));
  window.eightRiverView = Object.freeze({ready,drawBridgeFace,drawSujunFace,draw:(_g,{view})=>Boolean(view?.photoVisible)});
})();
