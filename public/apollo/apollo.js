// SPDX-License-Identifier: MIT
// A local walkthrough. There is no task, provider or approval endpoint here.
const orb = document.querySelector("#orb");
const lens = orb.parentElement;
const launch = document.querySelector(".try-request");
const guide = document.querySelector("#request-guide");
const request = document.querySelector("#request");
const close = request.querySelector(".dismiss");
const title = document.querySelector("#request-title");
const originalTitle = title.textContent;
const moods = document.querySelectorAll(".moods button");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const descriptions = {
  idle: orb.alt, listening: "Listening · green waveform", thinking: "Thinking · three violet dots",
  speaking: "Speaking · blue waveform", needs: "Needs you · amber exclamation mark"
};
let state = "idle", lastPulse = -Infinity;
const effects = new Set();

function stop() {
  for (const effect of effects) effect.cancel();
  effects.clear();
}
function play(element, frames, duration) {
  if (!element.animate || reduced.matches || document.hidden ||
      document.documentElement.classList.contains("paused")) return;
  const effect = element.animate(frames, duration);
  effects.add(effect);
  effect.onfinish = () => effects.delete(effect);
}
reduced.addEventListener("change", stop);
document.addEventListener("visibilitychange", stop);
document.querySelector("#motion")?.addEventListener("click", stop);

function greet(control, art) {
  function tilt() {
    if (art === lens && state !== "idle") return;
    stop();
    play(art, [
      {transform:"none", easing:"ease-out"},
      {transform:"rotate(8deg) scale(1.045)", offset:.38, easing:"ease-in-out"},
      {transform:"none"}
    ], 530);
  }
  control.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse") tilt();
  });
  control.addEventListener("focus", () => {
    if (control.matches(":focus-visible")) tilt();
  });
}
greet(launch, lens);
const link = document.querySelector(".lens-link");
if (link) greet(link, link.querySelector("img"));

function alertOnce() {
  if (performance.now() - lastPulse < 15000) return;
  lastPulse = performance.now();
  play(lens, [
    {transform:"scale(1)", easing:"ease-out"},
    {transform:"scale(1.095)", offset:.29, easing:"ease-in-out"},
    {transform:"scale(.985)", offset:.72, easing:"ease-out"},
    {transform:"scale(1)"}
  ], 960);
  play(lens.querySelector(".halo"), [
    {opacity:0, transform:"scale(.94)", easing:"ease-out"},
    {opacity:1, transform:"scale(1.19) rotate(26deg)", offset:.29, easing:"ease-out"},
    {opacity:0, transform:"scale(1.49) rotate(68deg)"}
  ], 1120);
}

function showGuide(open) {
  guide.hidden = !open;
  launch.setAttribute("aria-controls", "request-guide");
  launch.setAttribute("aria-expanded", String(open));
  launch.textContent = state !== "needs" ? "Try a request" : open ? "Needs you" : "Needs you · Show guide";
  title.textContent = state === "needs" ? "Example question · Awaiting your answer" : originalTitle;
  close.hidden = true;
  request.classList.remove("guided");
}
function select(next) {
  if (next !== state) {
    stop();
    state = next;
    orb.src = new URL("../assets/img/lens-" + state + ".webp", import.meta.url);
    orb.alt = descriptions[state];
    if (state === "needs") {
      orb.decode().then(() => {
        if (!guide.hidden && state === "needs") alertOnce();
      }).catch(() => {}); // The text guide works even if the image fails.
    }
  }
  moods.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.mood === state)));
  showGuide(state === "needs");
}

launch.addEventListener("click", () => {
  if (guide.hidden && close.hidden) select("needs");
  else dismiss();
});
guide.querySelector(".show-request").addEventListener("click", () => {
  stop();
  guide.hidden = true;
  launch.setAttribute("aria-controls", "request");
  request.classList.add("guided");
  close.hidden = false;
  request.focus();
});
function dismiss() {
  stop();
  showGuide(false);
  launch.focus();
}
document.querySelectorAll(".dismiss").forEach(button => button.addEventListener("click", dismiss));
orb.closest("section").addEventListener("keydown", event => {
  if (event.key === "Escape" && (!guide.hidden || !close.hidden)) dismiss();
});
moods.forEach(button => button.addEventListener("click", () => {
  select(button.dataset.mood);
  if (state === "needs") guide.querySelector(".show-request").focus();
}));
if (moods.length) moods[0].parentElement.hidden = false;
launch.hidden = false;
