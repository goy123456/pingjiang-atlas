/* The map uses eight manually read positions recorded in pingjiang-bridge-matches.json.
   The names and present-day crossings follow the local gazetteer's entries 87–95.
   This is a new positional diagram. No pixels of an archival scan are embedded. */
(() => {
  "use strict";
  const gazetteer = "https://dfzb.suzhou.gov.cn/dfzb/szdq/201811/93f014f81a794a7292a8b29a427149d0.shtml";
  const museum = "https://museum.sinica.edu.tw/collection/5/item/390/";
  const points = [
    {id:"H01", song:"打急路桥", now:"保吉利桥", x:9695, y:6370, crossing:"白塔东路在这里横过平江河。"},
    {id:"H02", song:"胡厢使桥", now:"胡厢使桥", x:9710, y:6998, crossing:"从曹胡徐巷向东过平江河，就到平江路。唐家桥在东桥头南侧。"},
    {id:"H03", song:"唐家桥", now:"唐家桥", x:9792, y:7087, branch:"胡厢使河", crossing:"人在平江路上向南过桥，脚下是胡厢使河。胡厢使桥靠着它的北桥头。"},
    {id:"H04", song:"通利桥", now:"通利桥", x:9704, y:7198, crossing:"菉葭巷与东岸的平江路隔河相望，通利桥连起两岸。朱马交桥靠着东桥头。"},
    {id:"H05", song:"朱马交桥", now:"朱马交桥", x:9802, y:7308, branch:"大柳枝河", crossing:"大柳枝河从平江路下穿过。沿街向南过朱马交桥时，通利桥留在右后方。"},
    {id:"H06", song:"众安桥", now:"众安桥", x:9705, y:7398, crossing:"悬桥巷正对西桥头。由这里横过平江河，东桥头就接上平江路。"},
    {id:"H07", song:"苏军桥", now:"苏军桥（青石桥）", x:9716, y:7730, crossing:"西面是南石子街，东面正对卫道观前。现桥的石栏上题着“青石桥”。"},
    {id:"H08", song:"积庆桥", now:"积庆桥", x:9722, y:7995, crossing:"从大儒巷向东横过平江河，东桥头就是平江路。"}
  ];
  const svgns = "http://www.w3.org/2000/svg";
  function svgNode(tag, attributes, label) {
    const el = document.createElementNS(svgns, tag);
    for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
    if (label) el.textContent = label;
    return el;
  }
  function el(tag, label, className) {
    const node = document.createElement(tag);
    if (label) node.textContent = label;
    if (className) node.className = className;
    return node;
  }
  function position(station) {
    return [Math.round(135 + (station.x - 9695) * .39), Math.round(22 + (station.y - 6370) * .124)];
  }
  function diagram(selected) {
    const svg = svgNode("svg", {viewBox:"0 0 304 245",role:"img","aria-label":"八桥由北向南的相对位置。唐家桥与朱马交桥位于主河东侧。"+(selected?"当前为"+selected.song:"")});
    const main = points.filter(p => !p.branch);
    const coords = main.map(position);
    const mainLine = [[coords[0][0],5], ...coords, [coords.at(-1)[0],239]];
    const riverPath = svgNode("polyline",{points:mainLine.map(x=>x.join(",")).join(" "),fill:"none",stroke:"#abc4b9","stroke-width":"8","stroke-linejoin":"round"});
    svg.append(riverPath);
    svg.append(svgNode("text",{x:"288",y:"18","text-anchor":"end",fill:"#596a5f","font-size":"10"},"↑ 北"));
    for (const point of points) {
      const [x, y] = position(point);
      const chosen = point === selected;
      const textOnRight = Boolean(point.branch);
      const textX = textOnRight ? x + 15 : x - 16;
      if (point.branch) {
        const i = main.findIndex(p => p.y > point.y);
        const previous = main[i-1], next = main[i];
        const startX = position(previous)[0] + (point.y - previous.y) / (next.y - previous.y) * (position(next)[0] - position(previous)[0]);
        svg.append(svgNode("path",{d:"M "+startX+" "+y+" H 289",fill:"none",stroke:"#abc4b9","stroke-width":"5"}));
      }
      if (chosen) {
        svg.append(svgNode("circle",{cx:x,cy:y,r:"9.5",fill:"#f9f6ed",stroke:"#985334","stroke-width":"1.7"}));
      }
      const bridge = svgNode("g",{transform:"translate("+x+" "+y+")"+(point.branch?" rotate(90)":"")});
      bridge.append(svgNode("rect",{x:"-7",y:"-2.8",width:"14",height:"5.6",rx:"0.5",fill:chosen?"#864426":"#f5eee0",stroke:chosen?"#864426":"#4d6058","stroke-width":"1.3"}));
      svg.append(bridge);
      svg.append(svgNode("text",{x:textX,y:y+4,"text-anchor":textOnRight?"start":"end",fill:chosen?"#7e3e25":"#344a41","font-size":chosen?"14":"12.5","font-weight":chosen?"700":"450",stroke:"#f7f4e9","stroke-width":"3.5","paint-order":"stroke", "stroke-linejoin":"round"}, point.song));
    }
    return svg;
  }
  function sourceLink(text, url) {
    const anchor = el("a", text);
    anchor.href = url;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    return anchor;
  }
  function create(stationId) {
    const point = points.find(p => p.id === stationId);
    if (stationId && !point) throw new RangeError("Unknown bridge: " + stationId);
    const root = el("section", "", "eight-history");
    root.setAttribute("aria-label", point ? "宋图桥位 · " + point.now : "宋图所载八桥");
    const localStyle = el("style");
    localStyle.textContent = `
      .eight-history{color:#293f36;min-width:0}
      .eight-history .eh-names{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 10px;margin:0 0 7px}
      .eight-history .eh-label,.eight-history figcaption{font:500 12px/1.55 system-ui,sans-serif;color:#58665b}
      .eight-history .eh-name{font:600 clamp(19px,2vw,25px)/1.3 "Songti SC",SimSun,serif;letter-spacing:.04em}
      .eight-history .eh-now{font:500 13px/1.6 system-ui,sans-serif}
      .eight-history .eh-cross{font-size:14px;line-height:1.65;margin:0 0 10px}
      .eight-history figure{margin:0;padding:7px 10px 5px;border:1px solid #d7d5c5;background:#f7f4e9}
      .eight-history figure svg{display:block;width:100%;height:auto;max-height:250px;font-family:"Songti SC",SimSun,serif}
      .eight-history figcaption{padding:5px 0 1px;border-top:1px solid #dcdbce}
      .eight-history .eh-sources{display:flex;flex-wrap:wrap;gap:0 15px;margin-top:4px}
      .eight-history .eh-sources a{display:inline-flex;align-items:center;min-height:32px;font:500 13px/1.5 system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px;color:#365d50}
      .eight-history a:focus-visible{outline:2px solid #704529;outline-offset:2px}
    `;
    const names = el("div", "", "eh-names");
    if(point)names.append(el("span","宋图桥名","eh-label"),el("strong",point.song,"eh-name"),el("span","今名 · "+point.now,"eh-now"));
    else names.append(el("strong","宋图所载八桥","eh-name"));
    const figure = el("figure");
    figure.append(diagram(point),el("figcaption","桥位示意 · 依古图桥位转绘，横向间距已放大。"));
    const sources = el("div","","eh-sources");
    sources.append(sourceLink("地方志 · 桥名与今址",gazetteer),sourceLink("馆藏 ·《平江图》拓本",museum));
    root.append(localStyle,names,el("p",point?point.crossing:"自北向南读桥名。打急路桥对应今天的保吉利桥。","eh-cross"),figure,sources);
    return root;
  }
  window.EightHistory = Object.freeze({create});
})();
