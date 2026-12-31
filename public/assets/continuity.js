// SPDX-License-Identifier: MIT
// The SVGs have no viewBox. One unit is one layout pixel at every aspect
// ratio. Measure only on reflow, leaving forward and reverse playback to CSS.
const transfer = document.querySelector(".transfer");
const handoff = document.querySelector(".handoff");
const atlas = document.querySelector(".map");
const station = document.querySelector(".station figure");
const controls = station.querySelector("figcaption");
const editor = document.querySelector(".editing svg");
const stationTitle = document.querySelector("#station-heading");
const codeTitle = document.querySelector("#code-title");
const stacked = matchMedia("(max-width:900px)");

const center = rect => rect.left + rect.width / 2;
function curve(stage, x, y, endX, endY, bend) {
  const left = x - stage.left, right = endX - stage.left;
  const top = y - stage.top, bottom = endY - stage.top;
  const turn = top + (bottom - top) * bend;
  return `M${left} ${top} C${left} ${turn} ${right} ${turn} ${right} ${bottom}`;
}

function layout() {
  const first = transfer.getBoundingClientRect();
  if (!first.width) return; // Paused, reduced motion or no view timelines.
  const second = handoff.getBoundingClientRect();
  const map = atlas.getBoundingClientRect();
  const keyboard = controls.getBoundingClientRect();
  const monitor = (stacked.matches ? stationTitle : station).getBoundingClientRect();
  const target = (stacked.matches ? codeTitle : editor).getBoundingClientRect();

  // On a single column the headings come first. Land above their first
  // words instead of drawing through the paragraphs to reach the pictures.
  const entry = rect => stacked.matches
    ? rect.left + Math.min(130, rect.width * .31) : center(rect);
  const incoming = bend => curve(first, center(map), first.top + 10,
    entry(monitor), monitor.top - 12, bend);
  transfer.querySelectorAll(".wire").forEach((path, i) => {
    path.setAttribute("d", incoming(.26 + i * .12));
  });
  transfer.querySelectorAll(".lit,.pulse").forEach(path => path.setAttribute("d", incoming(.5)));

  // The top rule in the 720 × 460 editor drawing sits at y=43.
  const endY = stacked.matches ? target.top - 14 : target.top + target.height * 43 / 460 - 5;
  const spread = stacked.matches ? 24 : target.width * .105;
  const direction = stacked.matches ? 1 : -1;
  for (let i = -1; i <= 1; i++) {
    const line = curve(second, center(keyboard), keyboard.bottom + 16,
      entry(target) + spread * i, endY, .51 + direction * i * .095);
    handoff.querySelectorAll(`path:nth-child(${i + 2})`).forEach(path => path.setAttribute("d", line));
  }
}

const observer = new ResizeObserver(layout);
for (const box of [transfer, handoff, atlas, station, controls, editor, stationTitle, codeTitle,
  editor.parentElement, transfer.parentElement, handoff.parentElement,
  stationTitle.parentElement, codeTitle.parentElement]) observer.observe(box, { box: "border-box" });
stacked.addEventListener("change", layout);
