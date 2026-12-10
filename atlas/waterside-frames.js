(() => {
  'use strict';

  // Two observed features in the photograph and a short reach of the mapped
  // bank or lane. These are visual joins, not historical camera positions.
  const reaches = {
    lujia: {
      // The private gallery belongs in the lane west of Tongli Bridge.
      // Keep it on the south side of that lane, clear of the existing crossing.
      seam: [[.29,.70,407.3,601.16],[.74,.69,413.7,599.63]],
      height: .92, origin: [.57,.64], focus: [.17,.39,.82,.82],
      outline: [[-.06,.12],[.12,.12],[.21,.21],[.29,.05],[.44,.06],[.57,.17],
        [.60,.32],[.52,.49],[.64,.40],[.70,.33],[.72,.26],[.77,.22],[.84,.13],
        [.89,.11],[.93,.14],[1.06,.24],[1.06,.92],[.85,.95],[.75,.79],
        [.63,.78],[.62,.91],[.44,.96],[.30,.91],[.28,.79],[.12,.87],[-.06,.90]],
      bottom: [.81,.99]
    },
    gujia: {
      // The north lip of the small western inlet meets Pingjiang River here.
      // The photographed masonry/water boundary follows this mapped edge.
      seam: [[.10,.80,420.64,675.04],[.83,.63,431.41,673.28]],
      height: 1, origin: [.33,.67], focus: [.10,.32,.87,.80],
      outline: [[-.05,.32],[.13,.33],[.13,.215],[.28,.181],[.29,.15],
        [.36,.115],[.62,.068],[.655,.12],[.695,.178],[.757,.161],[.98,.132],
        [1.05,.15],[1.05,.79],[.77,.83],[.56,.81],[.48,.89],[.27,.95],[-.05,.99]],
      bottom: [.81,.99]
    },
    daru: {
      // The stone towpath recedes along Daru Lane. Both joins lie west of
      // Jiqing Bridge, on the north edge of the present lane.
      seam: [[.09,.838,452.63,839.14],[.53,.646,460.1,837.87]],
      height: .94, origin: [.39,.68], focus: [.12,.38,.89,.79],
      outline: [[-.06,.30],[.045,.287],[.105,.312],[.14,.292],[.19,.31],
        [.214,.287],[.29,.324],[.38,.374],[.44,.335],[.45,.24],[.53,.15],
        [.63,.22],[.67,.31],[.72,.25],[.72,.04],[.81,.03],[.815,.17],
        [.96,.16],[1.05,.12],[1.06,.88],[.84,.85],[.73,.84],[.60,.95],
        [.45,.95],[.35,.91],[.23,.93],[.08,.98],[-.06,.98]],
      bottom: [.86,1]
    }
  };

  function gradient(g,x1,y1,x2,y2,stops,w,h) {
    const fade=g.createLinearGradient(x1,y1,x2,y2);
    for(const [at,opacity] of stops)fade.addColorStop(at,'rgba(0,0,0,'+opacity+')');
    g.fillStyle=fade;g.fillRect(0,0,w,h);
  }

  function prepare(image,key) {
    const site=reaches[key], plate=document.createElement('canvas');
    const w=plate.width=image.naturalWidth, h=plate.height=image.naturalHeight;
    const mask=document.createElement('canvas');mask.width=w;mask.height=h;
    const m=mask.getContext('2d');
    m.filter='blur('+Math.max(1.4,w*.007)+'px)';
    m.beginPath();
    for(const [i,[x,y]] of site.outline.entries()){
      if(i===0)m.moveTo(x*w,y*h);else m.lineTo(x*w,y*h);
    }
    m.closePath();m.fill();
    const g=plate.getContext('2d');
    g.drawImage(image,0,0);
    g.globalCompositeOperation='destination-in';
    g.drawImage(mask,0,0);
    gradient(g,0,0,w,0,[[0,0],[.06,.32],[.18,1],[.82,1],[.94,.34],[1,0]],w,h);
    gradient(g,0,0,0,h,[[0,0],[.10,.33],[.28,1],[site.bottom[0],1],[site.bottom[1],0]],w,h);
    return plate;
  }

  const reveal=document.createElement('canvas');
  function develop(plate,site,strength,walker,w,h,reducedMotion) {
    const [u,v,walkerHeight]=walker;
    const nearby=u>-.04 && u<1.04 && v>-.04 && v<1.04+walkerHeight/h;
    if(!nearby && (strength>=.9 || reducedMotion))return plate;
    const dw=Math.min(plate.width,Math.max(1,Math.ceil(w*1.5)));
    const dh=Math.max(1,Math.round(dw*plate.height/plate.width));
    if(reveal.width!==dw)reveal.width=dw;
    if(reveal.height!==dh)reveal.height=dh;
    const ctx=reveal.getContext('2d');
    ctx.save();ctx.clearRect(0,0,dw,dh);ctx.drawImage(plate,0,0,dw,dh);
    if(strength<.9 && !reducedMotion){
      const [ox,oy]=site.origin;
      const far=Math.hypot(Math.max(ox,1-ox)*dw,Math.max(oy,1-oy)*dh);
      const reach=far*(.19+strength*1.36);
      const mask=ctx.createRadialGradient(ox*dw,oy*dh,Math.max(0,reach-far*.33),ox*dw,oy*dh,reach);
      mask.addColorStop(0,'black');mask.addColorStop(1,'transparent');
      ctx.globalCompositeOperation='destination-in';ctx.fillStyle=mask;ctx.fillRect(0,0,dw,dh);
    }
    if(nearby){
      // Let map ink show through immediately behind the walker's silhouette.
      ctx.globalCompositeOperation='destination-out';
      ctx.translate(u*dw,(v-walkerHeight*.45/h)*dh);
      ctx.scale(Math.max(8,walkerHeight*.35)*dw/w,walkerHeight*.77*dh/h);
      const clear=ctx.createRadialGradient(0,0,0,0,0,1);
      clear.addColorStop(0,'rgba(0,0,0,.83)');clear.addColorStop(.40,'rgba(0,0,0,.63)');clear.addColorStop(1,'transparent');
      ctx.fillStyle=clear;ctx.fillRect(-1,-1,2,2);
    }
    ctx.restore();return reveal;
  }

  function draw(g,plate,key,{screen,scale,width,height,foot,reducedMotion},strength) {
    const site=reaches[key];
    const [[u,v,x,y],[u2,v2,x2,y2]]=site.seam;
    const [ax,ay]=screen(x,y),[bx,by]=screen(x2,y2);
    const w=(bx-ax)/(u2-u);
    const h=w*plate.height/plate.width*site.height;
    // Keep every photographed vertical upright. Only the ground-line slope
    // changes, so the steps, gallery railing and towpath meet their own reach.
    const skew=(by-ay-(v2-v)*h)/(u2-u);
    const left=ax-u*w,top=ay-v*h-u*skew;
    const pixel=(a,b)=>[left+a*w,top+b*h+a*skew];
    const [u0,v0,u1,v1]=site.focus;
    const corners=[pixel(u0,v0),pixel(u1,v0),pixel(u0,v1),pixel(u1,v1)];
    const x0=Math.max(4,Math.min(...corners.map(p=>p[0]))),
          x1=Math.min(width-4,Math.max(...corners.map(p=>p[0]))),
          y0=Math.max(4,Math.min(...corners.map(p=>p[1]))),
          y1=Math.min(height-18,Math.max(...corners.map(p=>p[1])));
    if(x1<=x0 || y1<=y0)return null;
    const [fx,fy]=foot;
    const uFoot=(fx-left)/w,vFoot=(fy-top-uFoot*skew)/h;
    const walkerHeight=Math.max(width<570?25:34,Math.min(width<570?42:54,scale*2.15));
    const bitmap=develop(plate,site,strength,[uFoot,vFoot,walkerHeight],w,h,reducedMotion);
    g.save();g.globalAlpha*=strength;
    g.transform(w/plate.width,skew/plate.width,0,h/plate.height,left,top);
    g.drawImage(bitmap,0,0,plate.width,plate.height);g.restore();

    // Keep the picture in place even when the walker crosses its elevation.
    // Select the largest clear part of the subject for the transparent button.
    const head=fy-Math.max(42,walkerHeight+7);
    const choices=[];
    function add(l,t,r,b){if(r>l && b>t)choices.push({x:l,y:t,w:r-l,h:b-t});}
    if(fx+18<x0 || fx-18>x1 || fy+8<y0 || head>y1+14)add(x0,y0,x1,y1);
    else {
      add(x0,y0,Math.min(x1,fx-18),y1);
      add(Math.max(x0,fx+18),y0,x1,y1);
      add(x0,y0,x1,Math.min(y1,head-15));
      add(x0,Math.max(y0,fy+9),x1,y1);
    }
    choices.sort((a,b)=>b.w*b.h-a.w*a.h);
    const area=choices[0];
    if(!area)return null;
    area.dates=[.53,.27,.74].map(a=>pixel(a,1.02))
      .filter(([x,y])=>x>=30 && x<=width-30 && y>=12 && y<=height-13);
    return area;
  }
  window.eightWatersideFrames={prepare,draw};
})();
