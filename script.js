const svg = d3.select("#svg");
const banner = document.getElementById("banner");

// helps dragging (especially on touchpads/mobile)
svg.style("touch-action", "none");

function mulberry32(a){return function(){let t=a+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;}}
const rand = mulberry32(42);

const n = 20, margin = 18;

function greyTone(){
  const g = Math.floor(70 + rand() * 130);
  return `rgb(${g},${g},${g})`;
}

function renderWhenSized() {
  const width = banner.clientWidth;
  const height = banner.clientHeight;

  // If CodePen hasn’t laid out the iframe yet, wait a moment and retry
  if (!width || !height) {
    setTimeout(renderWhenSized, 60);
    return;
  }

  svg.attr("width", width).attr("height", height);
  svg.selectAll("*").remove();

  const nodes = d3.range(n).map(i => ({
    id: i,
    r: 5 + Math.floor(rand() * 4),   // smaller nodes
    fill: greyTone(),
    x: margin + rand() * (width - 2 * margin),
    y: margin + rand() * (height - 2 * margin),
  }));

  // connected spanning structure + a few extra edges
  const links = [];
  const order = d3.shuffle(d3.range(n), rand);
  for (let i = 1; i < n; i++) {
    links.push({ source: order[i], target: order[Math.floor(rand() * i)] });
  }
  for (let k = 0; k < 10; k++) {
    let a = Math.floor(rand() * n);
    let b = Math.floor(rand() * n);
    if (a === b) b = (b + 1) % n;
    links.push({ source: a, target: b });
  }

  const link = svg.append("g")
    .selectAll("line")
    .data(links)
    .join("line")
    .attr("stroke", "#5D854F")
    .attr("stroke-width", 3)
    .style("pointer-events", "none"); // important: don’t steal drag events

  const node = svg.append("g")
    .selectAll("circle")
    .data(nodes)
    .join("circle")
    .attr("r", d => d.r)
    .attr("fill", d => d.fill)
    .attr("stroke", "#2a2a2a")
    .attr("stroke-width", 2);

  const sim = d3.forceSimulation(nodes)
    .force("link", d3.forceLink(links).id(d => d.id).distance(120).strength(0.25))
    .force("charge", d3.forceManyBody().strength(-420))
    // stronger “banner centering”
    .force("x", d3.forceX(width / 2).strength(0.10))
    .force("y", d3.forceY(height / 2).strength(0.35))
    .force("collide", d3.forceCollide().radius(d => d.r + 7).iterations(2))
    .alpha(1);

  node.call(
    d3.drag()
      .on("start", (event, d) => {
        if (!event.active) sim.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
      })
      .on("drag", (event, d) => {
        d.fx = event.x;
        d.fy = event.y;
      })
      .on("end", (event, d) => {
        if (!event.active) sim.alphaTarget(0);
        // stays pinned (fx/fy remain set)
      })
  );

  sim.on("tick", () => {
    // keep inside the banner bounds
    for (const d of nodes) {
      d.x = Math.max(d.r + 2, Math.min(width - d.r - 2, d.x));
      d.y = Math.max(d.r + 2, Math.min(height - d.r - 2, d.y));
    }

    link
      .attr("x1", d => d.source.x)
      .attr("y1", d => d.source.y)
      .attr("x2", d => d.target.x)
      .attr("y2", d => d.target.y);

    node
      .attr("cx", d => d.x)
      .attr("cy", d => d.y);
  });

  // Re-render on resize so it stays well-formed in the banner
  window.addEventListener("resize", () => {
    // simple reload of the pen’s JS: easiest reliable approach in CodePen
    location.reload();
  }, { once: true });
}

renderWhenSized();