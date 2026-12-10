(() => {
  'use strict';

  function create(button, frames, onOpen, onResize) {
    const all = new Map(frames.map(frame => ['archive-'+frame.id, frame]));
    const image = button.querySelector('img');
    let shown = null;
    image.addEventListener('error',() => { image.hidden = true; });
    image.addEventListener('load',() => {
      button.classList.toggle('portrait-preview',image.naturalHeight>image.naturalWidth);
      onResize();
    });

    function nearby(xy) {
      if (!xy) return [];
      return frames.map(frame => {
        const distance = Math.hypot(xy[0]-frame.xy[0], xy[1]-frame.xy[1]);
        return {frame, distance, radius:frame.radius ?? 12};
      }).filter(hit => hit.distance < hit.radius).sort((a,b) => a.distance-b.distance);
    }

    function show(view, width, height, reducedMotion) {
      const hit = view && !view.overview && nearby(view.worldFoot)[0];
      if (!hit) { button.hidden = true; return; }
      const t = Math.min(1,(1-hit.distance/hit.radius)/.65);
      const opacity = reducedMotion ? Number(t >= .36) : t*t*(3-2*t);
      button.hidden = opacity < .015;
      if (button.hidden) return;
      const frame = hit.frame;
      if (shown !== frame) {
        shown = frame;
        image.hidden = false;
        image.src = frame.thumb || frame.src;
        button.querySelector('.archive-date').textContent = '旧影 · '+frame.date;
        button.querySelector('strong').textContent = frame.title;
        button.setAttribute('aria-label','放大旧影，'+frame.date+'，'+frame.title);
        button.dataset.frame = frame.id;
      }
      const alpha = String(Math.round(opacity*100)/100);
      if (button.style.opacity !== alpha) button.style.opacity = alpha;
      button.disabled = opacity < .3;
      // Leave the walker and the bridge-name targets accessible at a tight turn.
      const cardWidth = button.offsetWidth, cardHeight = button.offsetHeight;
      const left = 10, right = left+cardWidth+5, top = height-cardHeight-24;
      const coversWalker = view.foot[0] < right+15 && view.foot[1] > top-5;
      const coversName = x => view.bridgeTargets.some(({box}) =>
        box && box[0]<x+cardWidth+5 && box[2]>x-5 && box[3]>top);
      const useRight = coversWalker || (coversName(left) && !coversName(width-cardWidth-left) &&
        !(view.foot[0]>width-right-15 && view.foot[1]>top-5));
      button.classList.toggle('on-right',useRight);
    }

    button.onclick = () => { if (shown) onOpen('archive-'+shown.id); };
    return {show,nearby,lookup:key => all.get(key)};
  }
  window.eightNearbyHistory = {create};
})();
