// SPDX-License-Identifier: MIT
// An illustrated section through the Pantheon dome, viewed from its oculus.
// The eight junctions follow the links in index.html. No usage or model data.
const host = document.querySelector("#scene");
const toggle = document.querySelector("#motion");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let visible = false, paused = false, failed = false, loading = false;
let view, frame = 0, timer = 0, last = 0, elapsed = 0, dirty = true;
const pointer = { x: 0, y: 0 };
let active = -1;

function stop() {
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  frame = timer = last = 0;
}

function fallback() {
  stop();
  host.classList.remove("live");
  toggle.hidden = motion.matches;
}

function fail() {
  failed = true;
  fallback();
}

function tick(now) {
  frame = 0;
  if (last) elapsed += Math.min(0.1, (now - last) / 1000);
  last = now;
  if (dirty) view.resize();
  dirty = false;
  view.draw(elapsed);
  if (failed) return;
  host.classList.add("live");
  toggle.hidden = false;
  // No polling offscreen or on pause. Budget up to 30fps, 20 on small screens.
  if (!paused && elapsed < 4.6) {
    const interval = host.clientWidth < 540 ? 50 : 1000 / 30;
    timer = setTimeout(() => {
      timer = 0;
      frame = requestAnimationFrame(tick);
    }, Math.max(0, interval - (performance.now() - now) - 5));
  }
}

async function sync() {
  toggle.hidden = motion.matches;
  if (failed || motion.matches) return fallback();
  if (document.hidden || !visible) return stop();
  if (loading) return;
  if (!view) {
    loading = true;
    try {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("webgl2", { antialias: true, powerPreference: "low-power" });
      if (!context) return fail();
      canvas.addEventListener("webglcontextlost", fail);
      view = build(await import("./vendor/three.module.min.js"), canvas, context);
      host.append(canvas);
    } catch {
      return fail();
    } finally {
      loading = false;
    }
    return sync();
  }
  if (!frame && !timer) frame = requestAnimationFrame(tick);
}

toggle.addEventListener("click", () => {
  paused = !paused;
  document.documentElement.classList.toggle("paused",paused);
  if(!paused) elapsed=0;
  toggle.setAttribute("aria-label", paused ? "Play motion" : "Pause motion");
  toggle.classList.toggle("paused", paused);
  stop();
  sync();
});
motion.addEventListener("change", sync);
document.addEventListener("visibilitychange", sync);
new ResizeObserver(() => { dirty = true; sync(); }).observe(host);
const map = host.parentElement;
map.addEventListener("pointermove", e => {
  if (!view || motion.matches || paused || e.pointerType !== "mouse") return;
  const rect = map.getBoundingClientRect();
  pointer.x = (e.clientX - rect.left) / rect.width - .5;
  pointer.y = (e.clientY - rect.top) / rect.height - .5;
  if(elapsed>=4.6) sync();
});
map.addEventListener("pointerleave", () => { pointer.x = pointer.y = 0; if(!paused) sync(); });
map.querySelectorAll("a").forEach((link, index) => {
  for (const event of ["focus", "mouseenter"]) link.addEventListener(event, () => { active = index; if(!paused) sync(); });
  for (const event of ["blur", "mouseleave"]) link.addEventListener(event, () => { active = -1; if(!paused) sync(); });
});
function observe() {
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(host);
}
if ("requestIdleCallback" in window) requestIdleCallback(observe, { timeout: 1000 });
else setTimeout(observe, 150);

function build(THREE, canvas, context) {
  const renderer = new THREE.WebGLRenderer({ canvas, context });
  renderer.setClearColor(0x06080e);
  renderer.debug.onShaderError = fail;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-400, 400, 340, -340, 1, 2000);
  camera.position.z = 900;
  const uniforms = {
    clock: { value: 0 }, scale: { value: 1 }, route: { value: -1 },
    tilt: { value: new THREE.Vector2() },
  };

  // Fixed seed so the poster and interactive drawing share the same geometry.
  let seed = 1618;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const noise = () => random() * 2 - 1;
  const tau = 2 * Math.PI;
  const xyz = (x, y, z) => new THREE.Vector3(x, y, z);
  const polar = (a, r, z) => xyz(Math.cos(a) * r, Math.sin(a) * r, z);
  const points = [], lines = [];
  const ice = [.46, .71, 1], sun = [1, .52, .14], pearl = [1, .83, .53];
  function vertex(out, p, rgb, opacity, size, phase = -1, group = -2) {
    out.push(p.x, p.y, p.z, ...rgb, opacity, size, phase, group);
  }
  function join(a, b, rgb, opacity, phase = -1, end = phase, group) {
    vertex(lines, a, rgb, opacity, 0, phase, group);
    vertex(lines, b, rgb, opacity, 0, end, group);
  }
  function star(p, size, rgb, group) {
    vertex(points, p, rgb, 1, size, -1, group);
    vertex(points, p, rgb, .17, size * 4, -1, group);
  }

  // A curved, broken shell of small triangular facets. Density varies by latitude.
  const shell = [];
  for (let i = 0; i < 1120; i++) {
    const a = random() * tau, t = random() * 1.38 + .19;
    const r = (237 + 22 * noise()) * Math.sin(t);
    const p = polar(a, r, 198 * Math.cos(t) - 110 + noise() * 17);
    p.y += p.z * .28;
    p.x -= p.z * .12;
    const rgb = r < 103 ? sun : ice;
    const brightness = .3 + .7 * random();
    vertex(points, p, rgb, brightness, 1.3 + random() * 2.1);
    if (i % 17 === 0) star(p, 3 + random() * 4, i % 3 ? ice : pearl);
    for (const q of shell) {
      const d = p.distanceToSquared(q);
      if (d < 2000) join(p, q, rgb, (.055 + .32 * (1 - d / 2000)) * brightness);
    }
    shell.push(p);
  }

  // Fibres wind from the oculus through the shell. Wider bundles carry more
  // light. Phase follows distance along each fibre, independent of frame rate.
  const ports = [[-147,235],[137,235],[282,91],[282,-91],[140,-234],[-150,-234],[-282,-91],[-282,91]];
  ports.forEach(([x,y], group) => {
    const angle = Math.atan2(y,x);
    const tip = xyz(x,y,0);
    star(tip, 11, pearl, group);
    for (let strand = 0; strand < 68; strand++) {
      const spread = strand < 28 ? .16 : .66;
      const bend = angle + noise() * spread;
      const z = noise() * 120;
      const curve = new THREE.CubicBezierCurve3(
        polar(bend + 1.16, 49 + noise() * 14, 45 + noise() * 19),
        polar(bend + .5, 118 + noise() * 44, z + 70),
        polar(bend - .64, 204 + noise() * 86, z - 40),
        strand < 36 ? tip : polar(bend - .48, 192 + 80 * random(), z)
      );
      const phase = random() * 5;
      const weight = .055 + random() ** 3 * .24;
      let prev = curve.v0;
      for (let j = 1; j <= 36; j++) {
        const u = j / 36, p = curve.getPoint(u);
        const rgb = u < .25 || strand < 19 ? sun : ice;
        join(prev, p, rgb, weight, phase + u - 1/36, phase + u, group);
        if (random() < .24) vertex(points, p, rgb, random(), random() * 2.6 + .8, phase + u, group);
        prev = p;
      }
    }
  });

  // The open crown: loops of gold thread, with a dark centre.
  for (let i = 0; i < 138; i++) {
    const a = tau * random(), radius = 43 + random() ** 2 * 64, z = noise() * 36;
    let prev;
    for (let j = 0; j <= 55; j++) {
      const u = j / 55, theta = a + u * 4;
      const p = polar(theta, radius + 13 * Math.sin(2 * theta + a), 40 + z * Math.sin(theta));
      p.y *= .86;
      p.y += 9;
      p.x -= 4;
      if (prev) join(prev, p, sun, .12 * (1 - .7 * u), a + u - 1/55, a + u);
      if (random() < .21) vertex(points, p, pearl, random(), random() * 3 + 1);
      prev = p;
    }
  }
  for (let i = 0; i < 2400; i++) {
    const r = 76 + random() * 277;
    const p = polar(random() * tau, r, noise() * 120);
    vertex(points, p, i % 3 ? ice : sun, random() * Math.min(1, (351 - r) / 100), 1 + 2 * random() ** 3);
  }

  for (let k = 0; k < 5; k++) {
    let prev;
    for (let i = 0; i <= 90; i++) {
      const p = polar(tau * i / 90, 20 + 3 * k, 16);
      p.y *= .86;
      p.x -= 4;
      p.y += 9;
      if (prev) join(prev, p, sun, .23, (i-1)/90 + k/4, i/90 + k/4);
      prev = p;
    }
  }

  // Two draw calls. Fade the rotation out towards the fixed link endpoints.
  function layer(data, dots) {
    const geometry = new THREE.BufferGeometry();
    const buffer = new THREE.InterleavedBuffer(new Float32Array(data), 10);
    for (const [name, size, offset] of [["position",3,0],["tint",4,3],["params",3,7]]) {
      geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(buffer, size, offset));
    }
    const material = new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute vec4 tint;
        attribute vec3 params;
        uniform float clock, scale, route;
        uniform vec2 tilt;
        varying vec4 vColor;
        void main(){
          vec3 p = position;
          float inner = 1. - smoothstep(98., 265., length(p.xy));
          float a = .09 * sin(clock * .21) * inner;
          p.xy = mat2(cos(a),sin(a),-sin(a),cos(a)) * p.xy;
          p.xy += p.z * tilt * .34;
          float pulse = params.y < 0. ? 0. : smoothstep(.93, 1., fract(params.y - clock * .21));
          float selected = float(params.z == route);
          vec3 c = mix(tint.rgb, vec3(1.,.72,.34), max(pulse, selected));
          vColor = vec4(c, tint.a * (1. + 3. * pulse + 2. * selected));
          if (params.x == 0.) vColor.a *= clamp(scale, .52, 1.45);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
          gl_PointSize = max(1., params.x * scale * (1. + pulse * .8));
        }`,
      fragmentShader: `
        varying vec4 vColor;
        void main(){
          gl_FragColor = vColor;
          ${dots ? "gl_FragColor.a *= 1. - smoothstep(.06,.5,length(gl_PointCoord - .5));" : ""}
        }`,
    });
    scene.add(dots ? new THREE.Points(geometry, material) : new THREE.LineSegments(geometry, material));
  }
  layer(lines, false);
  layer(points, true);
  return {
    resize() {
      const width = Math.min(1440, Math.round(host.clientWidth * Math.min(2, devicePixelRatio)));
      renderer.setSize(width, Math.round(width * .85), false);
      uniforms.scale.value = width / 800;
    },
    draw(time) {
      uniforms.clock.value = Math.min(time,4.6);
      uniforms.route.value = active;
      uniforms.tilt.value.lerp(pointer, time >= 4.6 ? 1 : .11);
      renderer.render(scene, camera);
    },
  };
}

// Each optional example uses one shared drawing surface only on request.
// Its explanatory copy remains available even when WebGL is disabled.
let sheet;
for (const example of document.querySelectorAll(".demo figure")) {
  const button = example.querySelector("button");
  const image = example.querySelector("img");
  const caption = example.querySelector("span");
  const start = [image.src, button.textContent, caption.textContent];
  caption.setAttribute("role", "status");
  let changed = false;
  button.addEventListener("click", async () => {
    if (button.getAttribute("aria-busy") === "true") return;
    button.setAttribute("aria-busy", "true");
    try {
      if (!changed) {
        const { draw } = await import("./plates.js?v=83ceb212bb13");
        if (!sheet) {
          sheet = document.createElement("canvas");
          sheet.width = 1000;
          sheet.height = 700;
        }
        draw(sheet, button.dataset.scene, 1);
        image.src = sheet.toDataURL("image/webp", .9);
        button.textContent = button.dataset.back;
        caption.textContent = example.querySelector("template").content.textContent;
      } else {
        [image.src, button.textContent, caption.textContent] = start;
      }
      changed = !changed;
    } catch {
      button.hidden = true;
    } finally {
      button.removeAttribute("aria-busy");
    }
  });
  button.hidden = false;
}

// Each person writes a separate part of the same calculation. Text and
// cursors have fixed final positions in the SVG, including without JS.
const figure=document.querySelector(".editing");
const replay=figure.querySelector("button");
const writers=Array.from(figure.querySelectorAll(".writer"),(node,i)=>{
  const row=figure.querySelectorAll("text")[i+1];
  return { node,row,text:row.textContent,y:196+i*81 };
});
let progress=0, lastEdit=0, editing=0, inView=false;
function edit(t) {
  writers.forEach(({node,row,text,y},i)=>{
    const u=Math.max(0,Math.min(1,(t-i*.17)/.66));
    const n=Math.round(text.length*u);
    row.textContent=text.slice(0,n);
    node.setAttribute("transform","translate("+(125+n*15.6)+" "+y+")");
  });
}
function type(now) {
  if(lastEdit)progress=Math.min(1,progress+Math.min(now-lastEdit,100)/3100);
  lastEdit=now;
  edit(progress);
  if(progress<1)editing=requestAnimationFrame(type);
  else {editing=0; replay.textContent="Replay edits";}
}
function updateEdits(){
  cancelAnimationFrame(editing);
  lastEdit=editing=0;
  if(motion.matches||paused) {
    progress=1;
    edit(1);
    replay.hidden=true;
    return;
  }
  replay.hidden=false;
  if(inView && !document.hidden && progress<1){
    replay.textContent="Show final edit";
    editing=requestAnimationFrame(type);
  } else replay.textContent="Replay edits";
}
new IntersectionObserver(([entry])=>{
  inView=entry.isIntersecting&&entry.intersectionRatio>=.45;
  updateEdits();
},{threshold:[0,.45]}).observe(figure);
document.addEventListener("visibilitychange",updateEdits);
motion.addEventListener("change",updateEdits);
toggle.addEventListener("click",updateEdits);
replay.addEventListener("click",()=>{
  progress=editing?1:0;
  edit(progress);
  updateEdits();
});

const allocation=document.querySelector(".allocation");
const change=allocation.querySelector("button");
change.hidden=false;
change.addEventListener("click",()=>{
  const less=allocation.classList.toggle("constrained");
  change.textContent=less?"Try more memory":"Try less memory";
  allocation.querySelector("span").textContent=less
    ?"Illustration · Unload the first model to fit the second."
    :"Illustration · Both models fit.";
});

// Inspecting service health doesn't use a host login. A proposed host
// change illustrates the two additional gates, without contacting a host.
const bench = document.querySelector(".infrastructure figure");
const plan = bench.querySelector("button");
plan.hidden = false;
plan.addEventListener("click", () => {
  const change = bench.classList.toggle("change");
  plan.textContent = change ? "Show a health check" : "Show a change plan";
  bench.querySelector("span").textContent = change
    ? "Example plan · Request access, approve a restart, then check the store again."
    : "Example check · Read the store’s health page and report its status.";
});
