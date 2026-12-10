/* H02 river view. Michael Edward Meadows, Land 14 (2025) 778, figure 4, CC BY 4.0.
   H02 arch view. Kevin A. McGill, 4 January 2012, CC BY-SA 2.0, detail of
   "A stone arch bridge in Pingjiang Road, Suzhou". The photographic detail is
   shared under the same license. Neither camera view is a registered map layer. */
(() => {
  "use strict";

  const aspect = 1.76;
  const plates = {};
  let distantBridgeY = 0;
  function loadPlate(name, filename) {
    const photo = new Image();
    return new Promise(resolve => {
      photo.onload = () => {
        const buffer = document.createElement("canvas");
        buffer.width = 706;
        buffer.height = Math.round(buffer.width / aspect);
        const g = buffer.getContext("2d");
        if (!g) { resolve(false); return; }
        // The approach uses both riverbanks. The arch view includes both
        // springings, the crown, the bridge deck and a little reflected water.
        const river = name === "river";
        const sourceWidth = photo.naturalWidth * (river ? 1 : .54);
        const sourceHeight = sourceWidth / aspect;
        const left = river ? 0 : .018 * photo.naturalWidth;
        const top = river ? (photo.naturalHeight - sourceHeight) * .54 : .405 * photo.naturalHeight;
        g.drawImage(photo, left, top, sourceWidth, sourceHeight, 0, 0, buffer.width, buffer.height);
        if (river) distantBridgeY = (photo.naturalHeight * .516 - top) / sourceHeight;
        g.globalCompositeOperation = "destination-in";
        function feather(edge) {
          edge.addColorStop(0, "transparent");
          edge.addColorStop(.065, "rgba(0,0,0,.8)");
          edge.addColorStop(.15, "#000");
          edge.addColorStop(.85, "#000");
          edge.addColorStop(.955, "rgba(0,0,0,.88)");
          edge.addColorStop(1, "transparent");
          g.fillStyle = edge;
          g.fillRect(0, 0, buffer.width, buffer.height);
        }
        feather(g.createLinearGradient(0, 0, buffer.width, 0));
        feather(g.createLinearGradient(0, 0, 0, buffer.height));
        // A second, elliptical mask removes the four rectangular corners. The
        // clear centre preserves the masonry/arch detail in the photograph.
        g.scale(buffer.width / 2, buffer.height / 2);
        const oval = g.createRadialGradient(1, 1, .66, 1, 1, 1.22);
        oval.addColorStop(0, "#000");
        oval.addColorStop(.50, "rgba(0,0,0,.92)");
        oval.addColorStop(1, "transparent");
        g.fillStyle = oval;
        g.fillRect(0, 0, 2, 2);
        plates[name] = buffer;
        resolve(true);
      };
      photo.onerror = () => resolve(false);
      photo.src = new URL("media/" + filename, document.baseURI).href;
    });
  }
  const ready = Promise.all([
    loadPlate("river", "pingjiang-river.webp"),
    loadPlate("arch", "huxiangshi-2012.webp")
  ]).then(results => results.some(Boolean));

  function smooth(from, to, value) {
    const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
    return t * t * (3 - 2 * t);
  }

  function caption(g, text, x, y, align, size) {
    g.textAlign = align;
    g.textBaseline = "middle";
    g.font = "600 " + size + 'px "Microsoft YaHei", system-ui, sans-serif';
    g.lineJoin = "round";
    g.lineWidth = 3.4;
    g.strokeStyle = "#faf7e9";
    g.strokeText(text, x, y);
    g.fillStyle = "#293d34";
    g.fillText(text, x, y);
  }

  function draw(g, {width, height, id, p, phase, overview, view, enabled}) {
    if (id !== "H02" || !enabled || overview || phase !== "walk" || !view?.foot) return false;
    const river = p < .665;
    const plate = river ? plates.river : plates.arch;
    if (!plate) return false;
    // Drop back to base cartography between pictures. Their viewpoints differ.
    const strength = river
      ? smooth(.42, .505, p) * (1 - smooth(.618, .665, p))
      : smooth(.665, .752, p) * (1 - smooth(.90, 1, p));
    if (strength < .005) return false;
    const small = width < 500;
    const w = Math.min(354, width * (small ? .59 : .42), (height / 2 - 39) * aspect);
    if (w < 104) return false;
    const h = w / aspect;
    const [footX, footY] = view.foot;
    const rightMargin = small ? 7 : 14;
    const x = width - w - rightMargin;
    // Keep OSM attribution, the sprite and its actual landing visible. During
    // a camera transition the foot can cross the usual location of the view.
    let y = height - h - 26;
    const footInColumn = footX + 24 > x && footX - 24 < x + w;
    if (footInColumn && footY + 12 >= y && footY - 60 < y + h + 10) {
      y = 55;
      if (footY + 12 >= y && footY - 60 < y + h + 10) return false;
    }
    g.save();
    try {
      g.globalAlpha *= strength;
      g.drawImage(plate, x, y, w, h);
      if (!river) {
        caption(g, "桥拱 · 2012", x + w * .92, y + h + 4, "right", small ? 12 : 14);
        return true;
      }
      const bx = x + w * .447, by = y + h * distantBridgeY;
      const tx = x + w * .12, ty = y + h * .19;
      g.beginPath();
      g.moveTo(bx - 1, by - 4);
      g.lineTo(x + w * .31, ty + 10);
      g.lineTo(tx, ty + 10);
      g.strokeStyle = "#4b5042";
      g.lineWidth = 2.6;
      g.stroke();
      g.strokeStyle = "#fff9e6";
      g.lineWidth = 1.1;
      g.stroke();
      g.beginPath();
      g.arc(bx, by, small ? 3.5 : 4.5, 0, Math.PI * 2);
      g.lineWidth = 1.5;
      g.stroke();
      caption(g, "远处的胡厢使桥", tx, ty, "left", small ? 10.5 : 12);
      caption(g, "沿河实拍 · 右岸是平江路", x + w * .95, y + h + 4, "right", small ? 11 : 13);
    } finally { g.restore(); }
    return true;
  }

  window.eightRiverView = Object.freeze({ready, draw});
})();
