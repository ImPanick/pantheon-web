// SPDX-License-Identifier: MIT
// One request arrives on a desktop. Trace the interfaces that can be moved
// to separate hosts. No network activity and no hidden animation loop.
const TAU = 2 * Math.PI;
const ease = (a,b,u) => {
  const t = Math.max(0,Math.min(1,(u-a)/(b-a)));
  return t*t*(3-2*t);
};
const ice="#8acaff", blue="#396796", gold="#ffc064", cream="#fff1bb", ink="#090e19";
export function render(canvas, t, small) {
  const c=canvas.getContext("2d");
  const w=small?680:1200,h=small?550:510;
  const mid=w/2, floor=small?370:336;
  c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  c.clearRect(0,0,w,h);
  c.lineJoin=c.lineCap="round";
  function line(points,stroke=blue,width=1,fill) {
    c.beginPath();
    for(const p of points) c.lineTo(...p);
    if(fill){ c.closePath(); c.fillStyle=fill; c.fill(); }
    c.strokeStyle=stroke;
    c.lineWidth=width;
    c.stroke();
  }
  function dot(x,y,r,color=gold) {
    c.beginPath(); c.arc(x,y,r,0,TAU); c.fillStyle=color; c.fill();
  }
  function ring(x,y,r,sy,color) {
    c.beginPath(); c.ellipse(x,y,r,r*sy,0,0,TAU); c.strokeStyle=color; c.lineWidth=1.1; c.stroke();
  }
  function light(x,y,r) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,"#ffffea"); g.addColorStop(.12,"#ffca71cf"); g.addColorStop(.42,"#ff9e362e"); g.addColorStop(1,"#ff9e3600");
    dot(x,y,r,g);
  }
  function label(x,y,s,sub=false) {
    c.textAlign="center"; c.font=(sub?"400 ":"500 ")+(small?(sub?22:25):(sub?17:21))+"px Geist,sans-serif";
    c.fillStyle=sub?"#b8c7dc":"#fff4df"; c.fillText(s,x,y);
  }
  function shelf(x,y,r,ht,side,hot) {
    const k=r*.34;
    const tone=hot?gold:ice;
    line([[x-r,y],[x,y-k],[x+r,y],[x,y+k]],tone,1.3,"#182f47");
    for(let i=1;i<18;i++){
      const u=i/18;
      line([[x-r+u*r,y-k*u],[x+u*r,y+k-k*u]],"#4273a5",.65);
    }
    for(const s of [-1,1]){
      line([[x+s*r,y],[x,y+k],[x,y+k+ht],[x+s*r,y+ht]],tone,1.25,s===side?"#0d1624":"#101e30");
      if(s===side){
        for(let i=1;i<=3;i++)dot(x+s*i*8,y+k+ht*.46-k*8*i/r,2,i===1?cream:tone);
        line([[x+s*r*.53,y+.47*k+ht*.5],[x+s*r*.9,y+.1*k+ht*.5]],tone,2);
      } else for(let i=1;i<19;i++){
        const X=x+s*r*i/19,Y=y+k*(1-i/19);
        line([[X,Y+3],[X,Y+ht-3]],"#4275ac",1);
      }
    }
  }
  function rack(x,y,r,side,n,stage) {
    if(!stage)return;
    c.save();
    c.translate(x,y);
    c.globalAlpha=stage;
    for(let i=0;i<6;i++)ring(0,0,r*1.12+i*6,.35,i===4?"#5689b0":"#213c58");
    for(let i=0;i<n;i++){
      const u=ease(.08+i*.075,.62+i*.075,stage);
      if(!u)continue;
      c.globalAlpha=u;
      shelf(0,-r*.36-21-i*28-(1-u)*40,r,21,side,i===n-1);
    }
    c.restore();
  }
  function desktop(alpha) {
    if(!alpha)return;
    c.save(); c.globalAlpha=alpha; c.translate(mid,floor-18);
    for(let i=0;i<9;i++)ring(0,7,112+i*8,.29,i===2?ice:"#274268");
    line([[-63,0],[-20,-13],[62,-1],[4,12]],ice,2,"#182c44");
    line([[-17,-33],[17,-29],[17,-1],[-17,-4]],ice,1.5,ink);
    c.transform(1,.12,0,1,0,0);
    for (let i=10;i>=0;i--)line([[-120+i,-183-i],[120+i,-183-i],[120+i,-32-i],[-120+i,-32-i]],i?blue:ice,1.8,ink);
    line([[-110,-173],[110,-173],[110,-45],[-110,-45]],blue,1.2,"#101e2f");
    for(let i=0;i<17;i++)ring(45,-130,i*1.24,1,gold);
    for(let i=0;i<42;i++){
      const pts=[];
      for(let j=0;j<=88;j++){
        const x=j*2.5-110;
        pts.push([x,-70-i*.78+Math.cos(x*.045-i*.044)*18+Math.sin(x*.066)*6]);
      }
      line(pts,i%7?blue:ice,.85);
    }
    dot(0,-38,2,cream);
    c.restore();
  }
  let seed=44;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  const split=ease(.28,.78,t);
  for(let i=0;i<540;i++){
    const x=random()*w, y=random()*(floor+40);
    const outside=Math.abs(mid-x)>w*.23;
    c.globalAlpha=(outside?.3+split*.7:1)*random()*.63;
    dot(x,y,.25+random()*1.07,i%7?ice:gold);
  }
  c.globalAlpha=1;
  const outer=small?110:192, r=small?63:84;
  const landing=ease(.02,.25,t), pulse=ease(.23,.53,t);
  const glow=landing*(1-pulse);
  const expansion=ease(.37,.64,t);
  const transform=ease(.36,.57,t);
  const hit=floor-203;
  const dropY=18+(hit-18)*landing;
  if(!transform){
    c.globalAlpha=1-pulse;
    line([[mid,dropY-72],[mid,dropY]],gold,1);
    line([[mid,dropY-35],[mid-8,dropY-2],[mid+8,dropY-2]],gold,1,cream);
    dot(mid,dropY,8,cream);
    light(mid,dropY,40);
    c.globalAlpha=1;
  }
  if(pulse && pulse<1) {
    c.globalAlpha=1-pulse;
    for(let i=1;i<=4;i++)ring(mid,hit,(200+i*11)*pulse,.61,gold);
    c.globalAlpha=1;
  }
  for(const side of [-1,1]){
    const edge=side<0?outer:w-outer;
    const v=ease(.32,.7,t);
    for(let i=-11;i<=11;i++){
      const pts=[];
      for(let j=0;j<=60;j++){
        const u=j*v/60;
        const x=mid+(edge-mid)*u;
        const y=floor-80+125*Math.sin(Math.PI*u*.83)+i*2*Math.sin(Math.PI*u)+Math.sin(u*TAU+i*.1)*i*2;
        pts.push([x,y]);
      }
      if(v>0){
        line(pts,i%4?"#5a89b894":gold,i%4?.8:1.5);
        if(i===0&&v<1)light(...pts[60],27);
      }
    }
    const u=ease(.53,.93,t);
    rack(edge,floor,r,side*-1,side===1?5:4,u);
    if(u){
      c.globalAlpha=ease(.69,.92,t);
      label(edge,floor+96,side<0?"Model server":"Workstation");
      label(edge,floor+130,side<0?"Inference API":"Ubuntu VM",true);
      c.globalAlpha=1;
    }
  }
  desktop(1-transform);
  if(glow) {
    c.save(); c.globalCompositeOperation="lighter"; c.globalAlpha=glow;
    light(mid,hit+45,200); light(mid,hit+105,126);
    c.restore();
  }
  rack(mid,floor,r,1,5,expansion);
  c.globalAlpha=1-ease(.36,.45,t);
  label(mid,floor+96,"One computer");
  label(mid,floor+130,"Local access",true);
  c.globalAlpha=ease(.5,.6,t);
  label(mid,floor+96,"Pantheon");
  label(mid,floor+130,"App + SQLite",true);
  c.globalAlpha=ease(.61,.92,t);
  const end=floor-r*.7-158;
  line([[mid,65],[mid,end]],ice,1.7);
  dot(mid,end,4,cream); dot(mid,65,4,gold);
  label(mid,42,"Browser via HTTPS");
  const head=65+(end-65)*ease(.77,1,t);
  light(mid,head,27);
  c.globalAlpha=1;
}

const host=document.querySelector(".deployment");
if(host) {
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const figure=host.querySelector("figure");
  const canvas=host.querySelector("canvas");
  const button=host.querySelector("button");
  const label=host.querySelector(".layout-state");
  let active=false,started=false,running=false,frame=0,t=0,last=0;
  function size(){
    const small=canvas.clientWidth<650;
    const pixels=Math.min(2,devicePixelRatio,1500/canvas.clientWidth);
    const width=Math.round(canvas.clientWidth*pixels);
    if(!width)return;
    if(canvas.width!==width){
      canvas.width=width;
      canvas.height=Math.round(width*(small?550/680:510/1200));
    }
    render(canvas,t,small);
  }
  function stop(){
    cancelAnimationFrame(frame);
    last=frame=0;
  }
  function paint(now){
    frame=0;
    if(last&&now-last<33) { frame=requestAnimationFrame(paint); return; }
    if(last)t=Math.min(1,t+Math.min(now-last,130)/4400);
    last=now;
    size();
    if(t<1)frame=requestAnimationFrame(paint);
    else finish(1);
  }
  function finish(value){
    stop();
    running=false;
    started=true;
    t=value;
    size();
    label.textContent=value?"Example team deployment":"Single-host setup";
    button.textContent=value?"Show one computer":"Show team deployment";
  }
  function update(){
    if(motion.matches||document.querySelector("#motion.paused")){
      if(!started||running)finish(1);
      return;
    }
    if(document.hidden||!active)return stop();
    if(!started){
      started=running=true;
      button.textContent="Skip transition";
      label.textContent="Separating services";
    }
    if(running&&!frame)frame=requestAnimationFrame(paint);
  }
  if(canvas.getContext("2d")){
    label.textContent="Single-host setup";
    canvas.hidden=false;
    button.hidden=false;
    figure.querySelector("picture").hidden=true;
    new ResizeObserver(size).observe(canvas);
    button.addEventListener("click",()=>{
      if(running)finish(1);
      else if(t)finish(0);
      else if(motion.matches||document.querySelector("#motion.paused"))finish(1);
      else { started=false; active=true; update(); }
    });
    document.addEventListener("visibilitychange",update);
    motion.addEventListener("change",update);
    document.querySelector("#motion").addEventListener("click",()=>queueMicrotask(update));
    new IntersectionObserver(([entry])=>{
      active=entry.isIntersecting && entry.intersectionRatio>=.35;
      update();
    },{threshold:[0,.35]}).observe(canvas);
    document.fonts.ready.then(size);
    size();
  }
}
