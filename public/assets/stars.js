// SPDX-License-Identifier: MIT
// Share the original drawing coordinates with the highlights. No image
// sampling, extra animation loop or random choices during playback.
export function randomFrom(seed) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}

export function plateStars(random, emit) {
  for (let i = 0; i < 940; i++) {
    const a = random() * 2 * Math.PI, r = random() ** .58;
    const x = 400 + 393 * r * Math.cos(a), y = 280 + 277 * r * Math.sin(a);
    emit(x, y, .38 + random() ** 3 * 1.25, random() >= .8, (1 - r*r) * .8, i);
  }
}

const racks = new Map();
export function rackStars(small) {
  if (!racks.has(small)) {
    const random = randomFrom(44);
    racks.set(small, Array.from({length:540}, (_, i) => ({
      x:random() * (small ? 680 : 1200), y:random() * (small ? 410 : 376),
      alpha:random() * .63, size:.25 + random() * 1.07, warm:i % 7 === 0
    })));
  }
  return racks.get(small);
}

export function atlasStars(emit) {
  // State of the poster's seed after drawing its shell and crown.
  const random = randomFrom(768052661);
  for (let i = 0; i < 2400; i++) {
    const r = 76 + random() * 277, a = random() * 2 * Math.PI;
    const z = (2 * random() - 1) * 120;
    const alpha = random() * Math.min(1, (351 - r) / 100);
    emit(r * Math.cos(a), r * Math.sin(a), z, i % 3 === 0, alpha, 1 + 2 * random() ** 3, i);
  }
}

// Each group contains scattered points in two colours. Only group opacity
// changes, so the browser can reuse the paths throughout an idle interval.
function sky(width, height, points, offset = 0) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "starlight");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("aria-hidden", "true");
  const groups = Array.from({length:8}, () => ["", ""]);
  points.forEach(([x, y, warm], i) => {
    const group = groups[(i + offset) % groups.length];
    group[Number(warm)] += `M${x.toFixed(1)} ${y.toFixed(1)}h.01`;
  });
  for (const colors of groups) {
    const group = document.createElementNS(svg.namespaceURI, "g");
    colors.forEach((d, i) => {
      if (!d) return;
      const path = document.createElementNS(svg.namespaceURI, "path");
      path.setAttribute("d", d);
      path.setAttribute("stroke", i ? "#ffce85" : "#b3dcff");
      group.append(path);
    });
    svg.append(group);
  }
  return svg;
}

let plate;
export function lightPlate(element) {
  if (element.querySelector(".starlight")) return;
  if (!plate) {
    plate = [];
    plateStars(randomFrom(3291), (x, y, size, warm, alpha, i) => {
      if (i % 6 === 0 && alpha > .08) plate.push([x, y, warm]);
    });
  }
  const phase = [...document.querySelectorAll(".plate")].indexOf(element);
  element.prepend(sky(800, 560, plate, phase));
}

export function lightRacks(cluster) {
  if (cluster.querySelector(".starlight")) return;
  for (const small of [false, true]) {
    const points = rackStars(small).filter((_, i) => i % 6 === 0).map(s => [s.x, s.y, s.warm]);
    const svg = sky(small ? 680 : 1200, small ? 550 : 510, points);
    svg.classList.add(small ? "small" : "wide");
    cluster.prepend(svg);
  }
}

export function lightPoster(host) {
  const points = [];
  atlasStars((x, y, z, warm, alpha, size, i) => {
    if (i % 7 === 0 && alpha > .06) points.push([400 + x, 340 - y, warm]);
  });
  host.append(sky(800, 680, points));
}

export function lightHorizon(element) {
  if (element.querySelector(".starlight")) return;
  // Every seventh circle of horizon.svg's mirrored wing. Offset the
  // opposite half by one group to avoid pairs flashing in unison.
  const wing = [
    [186.5,206.9,0],[459.8,197.9,1],[115.0,124.9,1],[87.5,91.1,0],[346.1,167.5,1],
    [441.6,284.7,1],[685.7,113.2,1],[308.1,226.8,0],[274.4,246.0,1],[81.3,38.8,1],
    [152.5,253.5,0],[251.3,58.3,0],[196.5,128.2,0],[596.8,61.0,1],[432.2,231.7,0],
    [173.6,133.1,1],[386.1,91.2,1],[40.2,66.4,1],[54.3,171.4,1],[137.2,85.9,0],
    [692.0,291.6,1],[150.3,128.1,1],[214.7,221.5,1],[338.1,77.0,0],[262.2,63.0,1],
    [379.9,61.7,1],[711.7,158.2,0],[79.4,29.7,1],[67.2,76.4,1],[605.1,300.1,0],
    [631.8,65.3,0],[694.9,197.3,1],[138.7,118.7,1],[579.3,204.0,0],[112.2,104.3,0],
    [415.4,138.4,0],[96.8,68.5,0],[74.9,44.0,0],[553.9,142.5,0],[418.1,258.7,0],
    [552.7,207.9,1],[158.5,300.6,1],[187.6,48.6,1],[633.6,161.8,0],[429.4,287.6,0],
    [421.2,127.2,1],[533.0,184.8,1],[504.1,191.2,0],[638.8,179.5,1],[104.7,272.8,0],
    [45.7,242.0,0],[716.5,106.5,1],[41.3,256.6,0],[616.7,207.0,0],[197.6,198.7,0],
    [341.1,122.5,0],[357.1,205.2,0],[393.3,51.7,1],[475.8,85.5,0],[226.9,233.5,0],
    [592.0,212.7,1],[414.4,238.3,1],[94.6,160.4,1]
  ];
  const field = sky(1440, 320, wing.concat(wing.map(([x,y,warm]) => [1440-x,y,warm])));
  field.setAttribute("preserveAspectRatio", "xMidYMax slice");
  element.append(field);
}
