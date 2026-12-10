(() => {
  'use strict';

  // Each row pairs a point on the original photograph with a point on the
  // street plate: [photo u, photo v, map x, map y]. They are scenic joins.
  const reaches = {
    lujia: {
      // The private gallery belongs in the lane west of Tongli Bridge.
      // The sill meets masonry at both ends. Let the northern paving edge
      // continue from the far shoe into the actual lane mouth by the river.
      seam: [[.269,.697,407.95,598.680],[.432,.701,411.038,597.940],
        [.591,.695,414.050,597.218],[.743,.692,416.930,596.527]],
      foreground: [.07,.57], mouth: [416.93,596.53,.24,1.6],
      height: .97, focus: [.25,.44,.77,.72], dates: [.50,.35,.64]
    },
    gujia: {
      // The north lip of the small western inlet meets Pingjiang River here.
      // The photographed masonry/water boundary follows this mapped edge.
      // The low step under the bent figure juts into the water; the run of
      // masonry beyond it meets the curve at the inlet's actual mouth.
      seam: [[.044,.744,419.50,675.221],[.122,.730,420.612,675.120],
        [.200,.758,421.724,675.339],[.310,.730,423.292,674.703],
        [.570,.667,426.999,674.029],[.830,.620,430.705,673.395],
        [.965,.588,432.630,672.435]],
      foreground: [.12,.94], mouth: [432.63,672.44,.13,1.65],
      height: .97, focus: [.13,.39,.88,.75], dates: [.46,.29,.68]
    },
    daru: {
      // The stone uprights recede towards the bridge. Their feet follow the
      // northern paving edge, leaving the foreground of today's lane open.
      seam: [[.036,.861,455.01,837.541],[.150,.788,457.668,837.088],
        [.292,.735,460.979,836.525],[.425,.675,464.081,835.997],
        [.503,.642,465.900,835.687]],
      foreground: [.07,.66], mouth: [464.95,835.69,.139,1.46],
      height: .96, focus: [.052,.54,.49,.82], dates: [.29,.17,.40]
    }
  };

  // Each column follows the façade, stonework or timber that survives in this
  // photograph. Outer foliage, walls and reflections have wider, softer margins.
  // Column samples are [x, upper extent, feature, lower extent]. Row samples
  // give [y, left extent, right extent] so no straight paper edge is exposed.
  const edges = {
    lujia: {
      columns:[[0,.41,.72,.88],[.13,.31,.72,.87],[.23,.23,.70,.85],
        [.272,.21,.696,.84],[.39,.15,.70,.91],[.47,.14,.70,.94],
        [.56,.28,.70,.91],[.64,.31,.698,.84],[.74,.18,.696,.82],
        [.81,.09,.70,.87],[.91,.19,.71,.83],[1,.34,.70,.80]],
      rows:[[0,.19,.78],[.22,.12,.89],[.38,.10,.91],[.57,.03,.95],
        [.70,.01,.95],[.82,.04,.94],[1,.21,.76]],
      side:.16, top:.24, bottom:.115, background:.42, reflection:.145,
      origin:.64
    },
    gujia: {
      columns:[[0,.28,.74,.86],[.11,.22,.734,.89],[.20,.20,.759,.94],
        [.30,.155,.731,.88],[.43,.105,.70,.83],[.635,.073,.66,.81],
        [.695,.181,.645,.793],[.79,.162,.624,.777],[.94,.141,.594,.75],
        [1,.132,.58,.72]],
      rows:[[0,.23,.81],[.22,.09,.97],[.39,.035,.98],[.57,.015,.97],
        [.71,-.01,.95],[.82,.015,.89],[1,.14,.76]],
      side:.13, top:.075, bottom:.095, background:1, reflection:.072,
      origin:.23,
      // Upper edge of the photographed stone quay, above the waterline.
      coping:[[0,.573],[.13,.566],[.20,.579],[.31,.565],[.46,.556],
        [.60,.536],[.76,.518],[.9,.507],[1,.493]]
    },
    daru: {
      columns:[[0,.30,.88,.99],[.035,.28,.86,.995],[.14,.265,.792,.98],
        [.29,.31,.735,.95],[.43,.26,.675,.90],[.51,.14,.64,.865],
        [.62,.22,.61,.84],[.70,.24,.58,.79],[.76,.12,.58,.77],
        [.86,.195,.57,.76],[1,.28,.59,.78]],
      rows:[[0,.34,.70],[.20,.21,.73],[.37,.14,.77],[.51,.085,.82],
        [.68,.025,.76],[.81,-.02,.67],[.94,.04,.54],[1,.12,.50]],
      side:.16, top:.19, bottom:.135, background:.51, reflection:.15,
      origin:.32,
      // Tops of the posts and the lower panels between them, measured on
      // the 540 × 375 print. The registration above follows their feet.
      railTop:[[0,286],[14,283],[18,267],[32,266],[35,280],[57,275],
        [60,257],[71,256],[74,269],[94,262],[96,248],[105,247],
        [108,258],[128,250],[131,240],[139,239],[142,248],[169,244],
        [172,236],[179,236],[181,243],[189,241],[192,232],[200,231],
        [203,239],[208,237],[211,229],[216,228],[218,234],[221,232],
        [223,226],[228,226],[230,231],[236,225],[244,236],[259,235],
        [272,238],[540,232]].map(([x,y])=>[x/540,y/375])
    }
  };

  function ease(t){
    const n=Math.max(0,Math.min(1,t));
    return n*n*(3-2*n);
  }

  function sampleProfile(points,at,column){
    const last=points.length-1;
    for(let i=1;i<=last;i++){
      const [a,b]=[points[i-1],points[i]];
      if(at>b[0])continue;
      const t=(at-a[0])/(b[0]-a[0]);
      return a[column]+(b[column]-a[column])*t;
    }
    return points[last][column];
  }

  const arrivals=new WeakMap();
  function registration(site,plate) {
    const first=site.seam[0],last=site.seam.at(-1),du=last[0]-first[0];
    const width=(last[2]-first[2])/du,height=width*plate.height/plate.width*site.height;
    const skew=(last[3]-first[3]-(last[1]-first[1])*height)/du;
    const left=first[2]-first[0]*width,top=first[3]-first[1]*height-first[0]*skew;
    function column(u) {
      let i=1;
      while(i<site.seam.length-1 && site.seam[i][0]<u)i++;
      const [a,b]=[site.seam[i-1],site.seam[i]],t=(u-a[0])/(b[0]-a[0]);
      const v=a[1]+t*(b[1]-a[1]),bank=a[3]+t*(b[3]-a[3]);
      const offset=(bank-top-u*skew)/height-v;
      return {v,bank,offset,x:left+u*width};
    }
    return {width,height,skew,left,top,column};
  }
  function prepare(image,key) {
    const edge=edges[key],site=reaches[key],plate=document.createElement('canvas');
    const w=plate.width=image.naturalWidth,h=plate.height=image.naturalHeight;
    const geometry=registration(site,plate);
    const contact=Array.from({length:w},(_,x)=>geometry.column((x+.5)/w));
    const [front,fadeEnd]=site.foreground,[mx,my,bankSlope,mouthFade]=site.mouth;
    const mask=document.createElement('canvas');mask.width=w;mask.height=h;
    const m=mask.getContext('2d'),matte=m.createImageData(w,h);
    const cols=Array.from({length:w},(_,x)=>
      [1,2,3].map(c=>sampleProfile(edge.columns,(x+.5)/w,c)));
    const railTops=edge.railTop && contact.map((_,x)=>sampleProfile(edge.railTop,(x+.5)/w,1));
    for(let y=0;y<h;y++){
      const v=(y+.5)/h,left=sampleProfile(edge.rows,v,1),right=sampleProfile(edge.rows,v,2);
      for(let x=0;x<w;x++){
        const u=(x+.5)/w,[top,seam,bottom]=cols[x];
        const sides=ease((u-left)/edge.side)*ease((right-u)/edge.side);
        const skirt=ease((v-top)/edge.top)*ease((bottom-v)/edge.bottom);
        // Keep the contact line sharp. Distant buildings recede into map paper,
        // and progressively more mapped water shows through the reflections.
        const above=edge.background+(1-edge.background)*ease((v-seam+.37)/.30);
        const below=1-.86*ease((v-seam-.012)/edge.reflection);
        // Restore the mapped foreground where the pavement or open water
        // continues under the contact. The east bank also stays in front.
        const c=contact[x],depth=(v-c.v)*geometry.height,worldY=c.bank+depth;
        let foreground=1-ease((depth-front)/(fadeEnd-front));
        const atMouth=1-ease((c.x-mx-(worldY-my)*bankSlope)/mouthFade);
        let subject=sides*skirt*above;
        if(railTops){
          const stone=ease((v-railTops[x]+.009)/.020);
          const ends=ease((u-.006)/.028)*ease((.493-u)/.085);
          const backdrop=subject*(.46+.22*ease((v-railTops[x]+.20)/.20));
          subject=backdrop+(1-backdrop)*stone*ends;
          // The dark water beneath the nearest foot ends at today's paving.
          const westToe=ease((.125-u)/.065);
          foreground*=1-westToe*ease((depth+.12)/.41);
        }
        matte.data[(y*w+x)*4+3]=Math.round(255*subject*below*foreground*atMouth);
      }
    }
    m.putImageData(matte,0,0);
    const cut=document.createElement('canvas');cut.width=w;cut.height=h;
    const cg=cut.getContext('2d');
    cg.drawImage(image,0,0);cg.globalCompositeOperation='destination-in';cg.drawImage(mask,0,0);
    // Register the individual shoes, treads or railing feet once at native
    // resolution. Each column remains upright as the shore changes slope.
    const g=plate.getContext('2d');
    for(let x=0;x<w;x++){
      const shift=Math.round(contact[x].offset*h);
      g.drawImage(cut,x,0,1,h,x,shift,1,h);
    }
    // Precompute where each part of the subject develops. Only this small
    // opacity field is resampled as the walker moves; the photograph stays sharp.
    const mw=144,mh=Math.round(mw*h/w),field=new Uint8Array(mw*mh);
    const lowerWindows=edge.coping ? new Uint8Array(mw*mh) : null;
    const westArrival=edge.railTop ? new Uint8Array(mw*mh) : null;
    for(let x=0;x<mw;x++){
      const u=(x+.5)/mw,seam=sampleProfile(edge.columns,u,2),offset=geometry.column(u).offset;
      const along=Math.abs(u-edge.origin)/Math.max(edge.origin,1-edge.origin);
      const coping=edge.coping && sampleProfile(edge.coping,u,1);
      const roof=sampleProfile(edge.columns,u,1);
      const railTop=edge.railTop && sampleProfile(edge.railTop,u,1);
      const distanceFromWest=ease((u-.04)/.41);
      for(let y=0;y<mh;y++){
        const v=(y+.5)/mh-offset;
        let arrival;
        if(edge.coping){
          // Develop the protruding step along the bank. The walls take over
          // from their base upwards; the same field closes in reverse on exit.
          const stone=.055+.39*along+.21*ease((seam-v)/(seam-coping));
          const wall=.58+.23*ease((coping-v)/(coping-roof))+.07*along;
          const rise=ease((coping-v+.012)/.07);
          arrival=stone+(wall-stone)*rise+.12*ease((v-seam)/.12);
          // On this façade the modern ridge crosses the lower row of windows.
          const row=ease((v-.265)/.075)*ease((coping+.015-v)/.055);
          lowerWindows[y*mw+x]=Math.round(255*row*ease((u-.13)/.09)*ease((.65-u)/.09));
        }else if(westArrival){
          // On approach the eastern feet appear first. Once past the rail,
          // the nearest western posts outlast the rooms and trees behind them.
          const stone=ease((v-railTop+.012)/.032);
          const rise=ease((seam-v)/Math.max(.03,seam-railTop));
          const heightAbove=ease((railTop-v)/Math.max(.06,railTop-roof));
          const stoneDelay=.045+.10*rise;
          const backdropDelay=.53+.18*heightAbove;
          const delay=stone*stoneDelay+(1-stone)*backdropDelay;
          const spread=stone*.39+(1-stone)*.105;
          arrival=delay+spread*(1-distanceFromWest);
          const retreat=delay+(spread+.22*stone)*distanceFromWest+.045*(1-stone);
          westArrival[y*mw+x]=Math.round(255*Math.min(.82,retreat));
        }else{
          const across=Math.abs(v-seam)/(v<seam ? .65 : .38);
          arrival=Math.min(.80,.37*along+.54*across);
        }
        field[y*mw+x]=Math.round(255*arrival);
      }
    }
    arrivals.set(plate,{field,mask:m.createImageData(mw,mh),geometry,lowerWindows,westArrival});
    return plate;
  }

  const reveal=document.createElement('canvas'),aperture=document.createElement('canvas');
  const opacityTable=new Uint8Array(256),backingTable=new Uint8Array(256);
  let lastPlate,lastLevel,lastWest;
  function develop(plate,strength,w,reducedMotion,west) {
    if(reducedMotion || strength>=.98)return plate;
    const level=Math.round(strength*128);
    const dw=Math.min(plate.width,Math.max(1,Math.ceil(w*1.5)));
    const dh=Math.max(1,Math.round(dw*plate.height/plate.width));
    if(lastPlate===plate && lastLevel===level && lastWest===west && reveal.width===dw && reveal.height===dh)return reveal;
    lastPlate=plate;lastLevel=level;lastWest=west;
    const {field,mask,lowerWindows,westArrival}=arrivals.get(plate),{width,height}=mask;
    if(aperture.width!==width)aperture.width=width;
    if(aperture.height!==height)aperture.height=height;
    const m=aperture.getContext('2d');
    const lead=lowerWindows || westArrival ? 0 : .08;
    const feather=lowerWindows ? .115 : westArrival ? .16 : .24;
    for(let i=0;i<256;i++)opacityTable[i]=Math.round(255*ease((level/128-i/255+lead)/feather));
    for(let i=0;i<field.length;i++){
      const delay=west ? Math.round(field[i]+(westArrival[i]-field[i])*west) : field[i];
      mask.data[i*4+3]=opacityTable[delay];
    }
    m.putImageData(mask,0,0);
    if(reveal.width!==dw)reveal.width=dw;
    if(reveal.height!==dh)reveal.height=dh;
    const g=reveal.getContext('2d');
    g.save();g.clearRect(0,0,dw,dh);g.drawImage(plate,0,0,dw,dh);
    g.globalCompositeOperation='destination-in';g.drawImage(aperture,0,0,dw,dh);
    if(lowerWindows && strength>.46){
      // Let a soft sample of the same plaster and panes cover the roof ink just
      // before their sharp details appear. On retreat the details recede first.
      for(let i=0;i<256;i++){
        const detail=opacityTable[i]/255;
        const cover=ease((level/128-i/255+.058)/.082);
        backingTable[i]=detail===1 ? 0 : Math.round(255*Math.max(0,(cover-detail)/(1-detail)));
      }
      for(let i=0;i<field.length;i++)mask.data[i*4+3]=backingTable[field[i]]*lowerWindows[i]/255;
      m.putImageData(mask,0,0);
      m.save();m.globalCompositeOperation='source-in';m.filter='blur(1.8px)';
      m.drawImage(plate,0,0,width,height);m.restore();
      g.globalCompositeOperation='destination-over';g.drawImage(aperture,0,0,dw,dh);
    }
    g.restore();
    return reveal;
  }

  function draw(g,plate,key,{screen,scale,width,height,foot,reducedMotion},strength) {
    const site=reaches[key];
    const {geometry}=arrivals.get(plate);
    const [left,top]=screen(geometry.left,geometry.top);
    const w=geometry.width*scale,h=geometry.height*scale,skew=geometry.skew*scale;
    const pixel=(a,b)=>[left+a*w,top+b*h+a*skew];
    const [u0,v0,u1,v1]=site.focus;
    const corners=[pixel(u0,v0),pixel(u1,v0),pixel(u0,v1),pixel(u1,v1)];
    const x0=Math.max(4,Math.min(...corners.map(p=>p[0]))),
          x1=Math.min(width-4,Math.max(...corners.map(p=>p[0]))),
          y0=Math.max(4,Math.min(...corners.map(p=>p[1]))),
          y1=Math.min(height-18,Math.max(...corners.map(p=>p[1])));
    if(x1<=x0 || y1<=y0)return null;
    const [fx,fy]=foot;
    const walkerHeight=Math.max(width<570?25:34,Math.min(width<570?42:54,scale*2.15));
    const west=key==='daru' ? Math.round(32*ease((.34-(fx-left)/w)/.18))/32 : 0;
    const bitmap=develop(plate,strength,w,reducedMotion,west);
    // Once the historic masonry is visible, its windows should occlude the
    // roof on the modern map. Reveal it spatially instead of double-exposing it.
    const opacity=key==='gujia' ? ease((strength-.025)/.58) : strength;
    g.save();g.globalAlpha*=opacity;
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
    area.dates=site.dates.map(a=>{
      const c=geometry.column(a),[x,y]=pixel(a,c.v+c.offset);
      return [x,y+site.foreground[1]*scale+10];
    })
      .filter(([x,y])=>x>=30 && x<=width-30 && y>=12 && y<=height-13);
    return area;
  }
  const mapJoins=Object.fromEntries(Object.entries(reaches).map(([key,site])=>
    [key,site.seam.map(p=>[p[2],p[3]])]));
  const empty=[];
  const joins=key=>mapJoins[key] || empty;
  window.eightWatersideFrames={prepare,draw,joins};
})();
