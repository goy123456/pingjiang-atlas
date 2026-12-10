(() => {
  'use strict';
  const rounded = value => Math.round(value*10)/10;

  function labelShape(box) {
    const [left,top,right,bottom]=box;
    return {x:(left+right)/2,y:(top+bottom)/2,w:right-left+4,h:Math.max(26,bottom-top+3),angle:0};
  }
  function deckShape(deck) {
    const {a,b,width}=deck,dx=b[0]-a[0],dy=b[1]-a[1];
    // Stay on the measured bridge. The larger text target serves touch users
    // where two bridge ends meet at right angles.
    return {x:(a[0]+b[0])/2,y:(a[1]+b[1])/2,w:Math.hypot(dx,dy),h:width,angle:Math.atan2(dy,dx)*180/Math.PI};
  }
  function position(element,shape) {
    if(!shape){if(!element.hidden)element.hidden=true;return;}
    const style='width:'+rounded(shape.w)+'px;height:'+rounded(shape.h)+'px;transform:translate('+
      rounded(shape.x-shape.w/2)+'px,'+rounded(shape.y-shape.h/2)+'px) rotate('+rounded(shape.angle)+'deg)';
    if(element.lastMapPosition!==style){
      element.style.cssText=style;
      element.lastMapPosition=style;
    }
    if(element.hidden)element.hidden=false;
  }
  function create(root,onChoose) {
    const items=new Map();
    let active=null;
    for(const [id,station] of Object.entries(window.eightWalkGeometry.stations)){
      const button=document.createElement('button'),extra=document.createElement('span');
      button.type='button';button.className='map-bridge-hit';
      button.setAttribute('aria-label','查看'+station.name.split('（')[0]);
      extra.className='map-deck-hit';extra.setAttribute('aria-hidden','true');
      button.dataset.mapBridge=extra.dataset.mapBridge=id;
      button.hidden=extra.hidden=true;
      root.append(button,extra);items.set(id,{button,extra});
    }
    root.addEventListener('click',event=>{
      const hit=event.target.closest('[data-map-bridge]');
      if(!hit || !root.contains(hit) || root.hidden || hit.hidden || hit.dataset.mapBridge===active)return;
      onChoose(hit.dataset.mapBridge);
    });
    function update(view,{currentId,hidden=false}) {
      active=currentId;
      const hide=Boolean(hidden || !view || view.overview || !view.bridgeTargets?.length);
      if(root.hidden!==hide)root.hidden=hide;
      if(hide)return;
      const targets=new Map(view.bridgeTargets.map(t=>[t.id,t]));
      for(const [id,{button,extra}] of items){
        const target=targets.get(id);
        if(!target){position(button,null);position(extra,null);continue;}
        const selected=id===active;
        if(button.getAttribute('aria-disabled')!==String(selected)){
          button.setAttribute('aria-disabled',String(selected));
          if(selected)button.setAttribute('aria-current','location');else button.removeAttribute('aria-current');
        }
        // One keyboard stop per bridge. Its second painted surface forwards
        // the same action without adding a duplicate to the accessibility tree.
        const deck=target.deck && deckShape(target.deck);
        position(button,target.box ? labelShape(target.box) : deck);
        position(extra,target.box ? deck : null);
      }
    }
    return {update};
  }
  window.eightMapLinks=Object.freeze({create});
})();
