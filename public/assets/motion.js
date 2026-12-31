// SPDX-License-Identifier: MIT
import { lightPlate, lightRacks, lightHorizon } from "./stars.js?v=43abb7dbd435";

// Both the overview and the Apollo article use one motion control per page.
const toggle = document.querySelector("#motion");
const preference = matchMedia("(prefers-reduced-motion: reduce)");
const scenes = new Map();
export const still = () => preference.matches || toggle.classList.contains("paused");

function sync(element, scene) {
  const playing = scene.visible && !document.hidden && !still();
  if (playing) {
    if (element.matches(".plate")) lightPlate(element);
    if (element.matches(".cluster canvas")) lightRacks(element.parentElement);
    if (element.matches(".closing")) lightHorizon(element);
  }
  element.classList.toggle("playing", playing);
  scene.update(playing);
}
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const scene = scenes.get(entry.target);
    scene.visible = entry.isIntersecting;
    sync(entry.target, scene);
  }
});
export function watch(element, update = () => {}) {
  scenes.set(element, {visible:false, update});
  observer.observe(element);
}
function syncAll() {
  toggle.hidden = preference.matches;
  scenes.forEach((scene, element) => sync(element, scene));
}
toggle.addEventListener("click", () => {
  const paused = toggle.classList.toggle("paused");
  document.documentElement.classList.toggle("paused", paused);
  toggle.setAttribute("aria-label", paused ? "Play motion" : "Pause motion");
  syncAll();
});
preference.addEventListener("change", syncAll);
document.addEventListener("visibilitychange", syncAll);
syncAll();

const map = document.querySelector(".map");
if (map) {
  // Keep Pause within reach when the atlas scrolls above the viewport.
  new IntersectionObserver(([entry]) => {
    toggle.classList.toggle("docked", entry.boundingClientRect.bottom < 0);
  }).observe(map);
}
document.querySelectorAll(".plate,.allocation svg,.infrastructure figure>svg,.pipeline,.lens,.lens-link,.closing")
  .forEach(element => watch(element));

// draw(ms) can return a long delay while the final composition is held.
// Count only visible time. A manual stop wins over subsequent intersections.
export function sequence(element, period, draw, rest) {
  let time = 0, last = 0, timer = 0, frame = 0, held = false;
  function stop() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    if (last) time = (time + performance.now() - last) % period;
    last = timer = frame = 0;
  }
  function tick() {
    const now = performance.now();
    if (last) time = (time + now - last) % period;
    last = now;
    const delay = draw(time) || 40;
    timer = setTimeout(() => { frame = requestAnimationFrame(tick); },
      Math.max(0, delay - (performance.now() - now) - 6));
  }
  function update(playing) {
    stop();
    if (still() || held) rest(held);
    else if (playing) frame = requestAnimationFrame(tick);
  }
  watch(element, update);
  return {
    hold() { held = true; stop(); },
    restart() {
      stop();
      time = 0;
      held = false;
      update(element.classList.contains("playing"));
    }
  };
}
