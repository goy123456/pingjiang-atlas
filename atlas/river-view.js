/* Kevin A. McGill, 4 January 2012, "A stone arch bridge in Pingjiang Road,
   Suzhou", CC BY-SA 2.0. The cropped, masked detail retains CC BY-SA 2.0.
   Source coordinates refer to the full 1913 × 1380 photograph. */
(() => {
  "use strict";
  const source = {width:1913,height:1380,x:241,y:719,w:570,h:300};
  const left = [298,1009], crown = [529,787], right = [744,1014];
  const axisSpan = right[0] - left[0];
  const tilt = (right[1] - left[1]) / axisSpan;
  const crownRise = left[1] + tilt * (crown[0] - left[0]) - crown[1];
  let stone = null;

  const ready = new Promise(resolve => {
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
      resolve(true);
    };
    img.onerror = () => resolve(false);
    img.src = new URL("media/huxiangshi-2012.webp", document.baseURI).href;
  });

  function smooth(from, to, value) {
    const t = Math.max(0,Math.min(1,(value-from)/(to-from)));
    return t*t*(3-2*t);
  }
  function drawBridgeFace(g, {id, p, phase, overview, enabled, banks, deckWidth}) {
    if (id !== "H02" || phase !== "walk" || overview) return null;
    const [a,b] = banks;
    const dx=b[0]-a[0], dy=b[1]-a[1], length=Math.hypot(dx,dy);
    if (!(length>10)) return null;
    const nx=-dy/length, ny=dx/length, edge=deckWidth/2;
    // A short, oblique elevation attached to the south edge of the plan-view
    // deck. Measured bank ends govern the span. Depth is cartographic.
    const local = (along,below) => [
      a[0]+along*dx+(edge+below*length)*nx,
      a[1]+along*dy+(edge+below*length)*ny
    ];
    const strength=smooth(.38,.70,p)*(1-smooth(.89,1,p));
    const visible=Boolean(enabled && stone && strength>.005);
    const targets={left:local(0,.28), crown:local((crown[0]-left[0])/axisSpan,.04), right:local(1,.28)};
    const state={visible,loaded:Boolean(stone),strength,targets,banks,span:length,deckWidth};
    if (!visible) return state;
    const kx=length/axisSpan, ky=.24*length/crownRise;
    g.save();
    try {
      g.globalAlpha *= strength;
      g.translate(a[0]+nx*edge,a[1]+ny*edge);
      g.rotate(Math.atan2(dy,dx));
      // The travel surface and banks remain legible even on tight viewports.
      g.beginPath();
      g.rect(-.13*length,-.35,1.26*length,.34*length+1);
      g.clip();
      g.transform(kx, -ky*tilt, 0, ky, -kx*left[0], .28*length-ky*(left[1]-tilt*left[0]));
      g.imageSmoothingEnabled=true;
      g.drawImage(stone,source.x,source.y);
    } finally { g.restore(); }
    return state;
  }
  // Older controllers query the visibility after rendering. Layer ordering
  // is owned by scene.js, before drawing the walker and labels.
  window.eightRiverView = Object.freeze({ready,drawBridgeFace,draw:(_g,{view})=>Boolean(view?.photoVisible)});
})();
