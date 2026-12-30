// SPDX-License-Identifier: MIT
// Illustrated instruments for Pantheon. Positions use an 800 by 560 drawing plane.
// The same drawing functions produce the no-JS plates and the interactive states.
const { PI, sin, cos, pow, exp } = Math;
const turn = 2 * PI;
const gold = "#ffc068", hot = "#ff943e", pale = "#fff0c5", ice = "#88c5ff";
const blue = "#4585da", steel = "#304d73", ink = "#080d17", slate = "#101d32";
const range = (n, f) => Array.from({length:n}, (_, i) => f(i, i / n));
const mix = (a,b,t) => a + (b-a)*t;

export function draw(canvas, name, mode = 0) {
  const c = canvas.getContext("2d");
  c.setTransform(canvas.width / 800, 0, 0, canvas.height / 560, 0, 0);
  c.clearRect(0, 0, 800, 560);
  c.lineJoin = c.lineCap = "round";
  let seed = 3291;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const jitter = () => random() * 2 - 1;

  function path(points, color, width = 1, opacity = 1, fill) {
    c.beginPath();
    for (const p of points) c.lineTo(...p);
    if (fill) {
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    }
    if (color) {
      c.lineWidth = width;
      c.globalAlpha = opacity;
      c.strokeStyle = color;
      c.stroke();
      c.globalAlpha = 1;
    }
  }
  function dot(x, y, r, color, opacity = 1) {
    c.beginPath();
    c.arc(x, y, r, 0, turn);
    c.fillStyle = color;
    c.globalAlpha = opacity;
    c.fill();
    c.globalAlpha = 1;
  }
  function star(x,y,r,color = gold) {
    dot(x,y,r*2.5,color,.085);
    dot(x,y,r,color,.76);
    dot(x,y,r*.47,pale);
    if (r > 3) {
      path([[x-r*4,y],[x+r*4,y]],color,1,.65);
      path([[x,y-r*3],[x,y+r*3]],color,1,.65);
    }
  }
  function trace(f, color, width = 1, opacity = 1, n = 100, fill) {
    path(range(n+1, i => f(i/n)),color,width,opacity,fill);
  }
  function oval(x,y,rx,ry,color = steel,opacity = .7, tilt = 0, fill) {
    c.save();
    c.translate(x,y);
    c.rotate(tilt);
    trace(t=>[rx*cos(t*turn),ry*sin(t*turn)],color,1,opacity,144,fill);
    c.restore();
  }
  function ticks(x,y,r,ry,count,color,span = 1, offset = 0) {
    range(count, (i,u) => {
      const a = (offset + u*span)*turn, l = i%10 ? .012 : .055;
      path([[x+r*cos(a),y+ry*sin(a)],[x+r*(1+l)*cos(a),y+ry*(1+l)*sin(a)]],color,1.2,i%10 ? .45 : .92);
    });
  }
  function field() {
    range(940, () => {
      const a = random()*turn, r = random() ** .58;
      const x = 400 + 393*r*cos(a), y = 280 + 277*r*sin(a);
      dot(x,y,.38 + random()**3*1.25,random()<.8 ? ice : gold,(1-r*r)*.8);
    });
    for (let i=0; i<10; i++) star(135+random()*520,74+random()*406,1+random()*1.8,i%3 ? ice : gold);
  }

  // Parametric latitude lines and seeded point lights on a tilted sphere.
  function planet(x,y,r,warm = false, tilt = -.34) {
    const col = warm ? gold : ice, rim = warm ? hot : blue;
    c.save();
    c.translate(x,y);
    c.rotate(tilt);
    dot(0,0,r,warm ? "#1c120e" : ink);
    function project(a,b) {
      const z = cos(a)*cos(b);
      return [r*sin(a)*cos(b), r*(sin(b)*.952 - z*.306)];
    }
    range(35, (i,u) => trace(t=>project((t-.5)*PI,(u-.5)*PI),col,1,.18+.32*u,64));
    range(24, (i,u) => trace(t=>project((u-.5)*PI,(t-.5)*PI),rim,1,.48,60));
    range(Math.floor(19*r),()=>{
      const a = jitter()*1.57, b = jitter()*1.56;
      dot(...project(a,b),.36+random()*1.18,random()>.7 ? pale : col,random()*.8);
    });
    oval(0,0,r,r,col,1);
    oval(0,0,r+4,r+4,rim,.44);
    c.restore();
  }

  // A contour landscape carried between the large display and the phone.
  function landscape(w,h,shift) {
    c.save();
    c.beginPath();
    c.rect(0,0,w,h);
    c.clip();
    const sunX = w*(.66-shift*.3), sunY = h*.35, r = Math.min(w,h)*.157;
    range(340,()=>dot(random()*w,random()*h,.4+random(),ice,random()));
    for (let i=0;i<7;i++) oval(sunX,sunY,r+7+i*8,r+7+i*8,gold,.42/(1+i*.3));
    for(let i=-r;i<r;i+=2) {
      const dx = Math.sqrt(r*r-i*i);
      path([[sunX-dx,sunY+i],[sunX+dx,sunY+i]],i<0?pale:gold,1.7,(1-i/r)*.46+.16);
    }
    range(68,(i,v)=>{
      function ridge(t) {
        const a=t+v*.19, b=v*7;
        const peak = exp(-((a-.29)**2)*36) + .72*exp(-((a-.98)**2)*56);
        return [t*w,h*(.52 + .57*v - .32*peak*(1-v)
          + .05*sin(a*10+b) + .035*cos(a*22-b) + .016*sin(40*a+b*2))];
      }
      const points = range(131,k=>ridge(k/130));
      path([...points,[w,h],[0,h]],null,1,1,ink);
      path(points,i<24?ice:i<51?blue:gold,1.18,.86);
      if (i%3===0) dot(...ridge(random()),1.8,pale);
    });
    c.restore();
  }

  function monitor() {
    // Three planes of a desk, drawn in an axonometric projection.
    const metal = mode ? gold : ice;
    const desk = (x,y,z=0) => [385+x*.94-y*.63,392+x*.228+y*.55-z];
    for(let i=-8;i<=8;i++) {
      path([desk(35*i,-110),desk(35*i,190)],blue,.8,.18);
      path([desk(-300,17*i+33),desk(300,17*i+33)],blue,.8,.18);
    }
    const plate = (x,y,w,h,z,col,fill) => path([desk(x,y,z),desk(x+w,y,z),desk(x+w,y+h,z),desk(x,y+h,z)],col,1.3,.94,fill);
    plate(-94,-48,188,100,0,blue,slate);
    plate(-94,-48,188,100,6,ice,ink);
    range(16,i=>plate(-37,-12,74,24,i*4,steel,slate));
    c.save();
    c.transform(.94,.228,0,1,...desk(-231,0,303));
    for(let i=15;i>=0;i--) {
      const x=i*.92, y=-i*.7;
      path([[x,y],[x+462,y],[x+462,y+270],[x,y+270]],i===15?ice:steel,1,.8,ink);
    }
    path([[0,0],[462,0],[462,270],[0,270]],metal,1.8,.95,slate);
    path([[11,10],[451,10],[451,249],[11,249]],steel,2,1,ink);
    star(231,259,2,gold);
    c.translate(11,10);
    landscape(440,239,mode);
    c.restore();
    plate(-153,80,297,102,1,steel,slate);
    plate(-153,80,297,102,8,blue,ink);
    for(let j=0;j<5;j++) for(let i=0;i<15;i++) {
      if(j===4 && i>3 && i<10) continue;
      const on = mode && (i===6 && j===2 || i===13 && j===3);
      plate(-147+i*19,86+j*18,j===4 && i===3?130:16,14,13,on?pale:ice,on?gold:slate);
    }
    const x=mode?294:502, y=mode?195:280;
    c.save(); c.translate(x,y); c.rotate(mode?-.35:-.16);
    const pointer=[[0,0],[16,97],[35,71],[61,114],[78,103],[53,62],[86,59]];
    path(pointer,pale,2,.96,mode?"#5e9cd8":"#ffae47");
    path([[0,0],[35,71],[16,97]],pale,1,1,mode?ice:gold);
    path([[0,0],[53,62],[86,59]],pale,1,.94,pale);
    c.restore();
    const route=t=>[x+49+182*t,y+95+129*t+sin(6*t)*48];
    for(let i=0;i<24;i++) trace(t=>[route(t)[0],route(t)[1]+jitter()*2+i*1.14],mode?ice:gold,.86,.48,60);
  }

  function specialists() {
    const orbit = (a,r,tilt) => {
      const x=r*cos(a), y=r*.48*sin(a);
      return [400+x*cos(tilt)-y*sin(tilt),276+x*sin(tilt)+y*cos(tilt)];
    };
    oval(400,276,214,214,steel);
    ticks(400,276,217,217,180,ice);
    const moons = [[3.3,293,.28],[.32,291,.22],[2,270,-.67],[5.36,239,-.56]];
    moons.forEach(([a,r,b],i)=>{
      oval(400,276,r,r*.48,i===mode ? gold:blue,.8,b);
      const p=orbit(a,r,b);
      const selected=i===mode;
      range(selected?30:8, (j,u)=>{
        const phi = turn*u;
        trace(t=>[mix(400,p[0],t)+sin(t*PI)*cos(phi)*26,mix(276,p[1],t)+sin(t*PI)*sin(phi)*46],selected?gold:ice,.85,selected ? .5:.32);
      });
      const rr=selected?52:30;
      planet(...p,rr,selected,b);
      if (selected) ticks(...p,rr+12,rr+12,60,gold);
      star(...orbit(a+.42,r,b),4,selected?gold:ice);
    });
    planet(400,276,83,false,.38);
    for(let i=0;i<14;i++) trace(t=>orbit(t*PI,126+i*.9,-.33),i%3?gold:pale,1,.44);
  }

  function device() {
    c.save();
    c.translate(400,274);
    c.rotate(mode ? .17:-.19);
    const w = mode ? 425 : 215, h = mode ? 216 : 424;
    const frame=(x,y,W,H,r,fill,col)=>{
      c.beginPath();
      c.roundRect(x,y,W,H,r);
      c.fillStyle=fill; c.fill(); c.lineWidth=1.6; c.strokeStyle=col; c.stroke();
    };
    for(let j=9;j>0;j--) {
      const pad=j*13;
      c.globalAlpha=.42/j;
      frame(-w/2-pad,-h/2-pad*.33,w+pad*2,h+.66*pad,42,ink,ice);
    }
    c.globalAlpha=1;
    c.translate(-w/2,-h/2);
    for(let i=15;i>=0;i--) frame(i,i*.6,w,h,31,slate,i%6===0?ice:steel);
    frame(8,8,w-16,h-16,25,ink,gold);
    c.save();
    c.clip();
    c.translate(8,8); landscape(w-16,h-16,mode);
    c.restore();
    dot(mode?22:w/2,mode?h/2:22,6,steel);
    dot(mode?22:w/2,mode?h/2:22,4,ink);
    c.restore();
    for(let k=0;k<2;k++) {
      const a = PI*(k+.024);
      trace(t=>[400+263*cos(a+t*1.04),280+236*sin(a+t*1.04)],gold,1.7,.86);
      star(400+263*cos(a),280+236*sin(a),4);
    }
  }

  function pages() {
    const pos=(u,v,k)=>[415+350*(u-.5)-218*(v-.5)+k*17,
      196+121*(u-.5)+187*(v-.5)+k*74-83*pow(u,4)*(1-v)+17*sin(v*turn+u*3)];
    for(let k=3;k>=0;k--) {
      const border=[];
      range(60,(_,u)=>border.push(pos(u,0,k)));
      range(60,(_,v)=>border.push(pos(1,v,k)));
      range(60,(_,u)=>border.push(pos(1-u,1,k)));
      range(60,(_,v)=>border.push(pos(0,1-v,k)));
      path(border,k?blue:gold,1.6,.94,k?ink:slate);
      range(45,(_,v)=>trace(u=>pos(u,v,k),k?ice:blue,.7,.27,48));
      range(21,(_,u)=>trace(v=>pos(u,v,k),ice,.55,.21,48));
      if(k===0) {
        for(let i=0;i<13;i++) {
          if(i===2 || i===7) continue;
          const len = i===0 ? .48:(.64+random()*.18);
          trace(t=>pos(.085+len*t,.13+i*.06,k),i===0||i===8?gold:ice,i===0?6:2.7,.93,40);
        }
      }
    }
    // A nib above the copy, or a bound edition with a ribbon.
    if(mode) {
      const p=(a,b)=>pos(a,b,0);
      path([p(.7,0),p(.82,0),p(.82,1),[425,360],[418,400],p(.7,1)],pale,1,1,"#df8831");
      star(...p(.76,.4),6);
    } else {
      c.save();c.translate(406,255);c.rotate(.82);
      path([[0,0],[-29,-83],[-19,-123],[19,-123],[29,-83]],pale,1.6,1,gold);
      path([[-19,-123],[-21,-298],[21,-298],[19,-123]],gold,2,1,slate);
      range(9,i=>path([[-19+i*4.6,-122],[-19+i*4.6,-297]],ice,1,.55));
      path([[-23,-122],[23,-122]],gold,8);
      path([[0,0],[0,-65]],ink,2);
      dot(0,-65,5,ink); c.restore();
    }
  }

  // An elevated route crossing a series of junctions. The highlighted branch
  // and its destination both change when the reader chooses a failure.
  function workflow() {
    function beacon(x,y,r,warm,symbol) {
      const col=warm?gold:ice;
      for(let i=0;i<6;i++) oval(x,y+81-i*4,r*1.13,r*.41,i%2?steel:col,.68,0,ink);
      range(19,(_,t)=>path([[x+r*cos(t*turn),y+61+r*.36*sin(t*turn)],[x+r*.58*cos(t*turn),y+10]],col,.75,.43));
      oval(x,y,r,r,col,.92,0,ink);
      oval(x,y,r*.87,r*.87,col,.46);
      ticks(x,y,r+4,r+4,40,col);
      c.save();c.translate(x,y);
      if(symbol==="start") path([[-7,-14],[13,0],[-7,14]],col,2,1,col);
      if(symbol==="fork") path([[0,22],[0,4],[-15,-10],[-15,-23],[ -15,-10],[0,4],[15,-10],[15,-23]],col,4);
      if(symbol==="pass") path([[-17,0],[-4,13],[18,-13]],col,5);
      if(symbol==="fail") {
        path([[0,-16],[0,3]],col,5);
        dot(0,15,3,col);
      }
      c.restore();
    }
    function wire(x,y,X,Y,warm) {
      range(44,(_,u)=>{
        const f=t=>[mix(x,X,t),mix(y,Y,t*t*(3-2*t))+sin(t*turn+u*turn)*18+u*26];
        trace(f,warm?gold:ice,1,warm ? .58:.26,70);
        if(random()>.42) star(...f(random()),random()*2.8,warm?gold:ice);
      });
    }
    wire(102,245,341,245,true);
    wire(341,245,628,112,!mode);
    wire(341,245,628,368,mode);
    beacon(102,256,39,true,"start");
    beacon(341,256,58,true,"fork");
    beacon(628,123,mode?40:54,!mode,"pass");
    beacon(628,379,mode?54:40,mode,"fail");
  }

  function server(x,y,r,warm) {
    const col = warm?gold:ice;
    const p=(a,b,h)=>[x+(a-b)*r,y+(a+b)*r*.42-h];
    for(let i=0;i<4;i++) {
      const h=i*r*.38;
      path([p(0,1,h),p(0,1,h+r*.31),p(1,1,h+r*.31),p(1,1,h)],col,1,.98,ink);
      path([p(1,0,h),p(1,0,h+r*.31),p(1,1,h+r*.31),p(1,1,h)],col,1,.98,slate);
      path([p(0,0,h+r*.31),p(0,1,h+r*.31),p(1,1,h+r*.31),p(1,0,h+r*.31)],col,1.35,.98,"#14243a");
      range(16,(_,u)=>path([p(u,1,h+.08*r),p(u,1,h+.23*r)],col,1.3,.58));
      range(4,(j,u)=>dot(...p(1,.21+u*.46,h+.15*r),r*.035,j%2?col:pale));
    }
  }

  function endpoint() {
    const left=192, right=612;
    const target = mode?right:left;
    range(42,(i,u)=>{
      const f=t=>[mix(395,target,t)+sin(t*PI)*cos(u*turn)*95,
        413-207*t+sin(t*turn)*45+sin(u*turn)*19];
      trace(f,i%3?gold:pale,.94,.54);
      star(...f(random()),random()*2.7);
    });
    for(let j=0;j<4;j++) oval(left,302,138+j*9,47+j*3,mode?blue:gold,.55);
    server(left,248,87,!mode);
    planet(right,190,89,mode);
    range(9,i=>oval(right,190,132+i*2,46+i*.7,mode?gold:ice,.62,-.48));
    for(let j=4;j>=0;j--) {
      const y=448-j*14;
      oval(395,y,110,34,ice,1,0,ink);
      range(50,(_,u)=>dot(395+100*cos(turn*u),y+27*sin(turn*u),1.35,j%2?ice:gold,.8));
    }
    star(395,390,6);
  }

  function boundary() {
    const cx=400, cy=286;
    for(let j=0;j<5;j++) oval(cx,393,206+14*j,72+6*j,ice,.48);
    server(cx,340,100,false);
    // Both hemispheres are projected separately to leave the interior legible.
    const p=(a,b)=>[cx+207*sin(a)*cos(b),cy+190*sin(b)-60*cos(a)*cos(b)];
    for(let j=-6;j<6;j++) {
      for(let i=0;i<18;i++) {
        const a=(i-9)*PI/18, b=j*PI/12;
        const one=p(a,b), next=p(a+PI/18,b), top=p(a,b+PI/12);
        const gap=mode && i>12 && j>=-2 && j<2;
        if (!gap) {
          path([next,one,top,next],gold,.95,.28);
          dot(...one,1.65,gold,.75);
        }
      }
    }
    oval(cx,cy,207,200,gold,.8);
    ticks(cx,cy,220,213,180,gold,mode ? .81:1,.09);
    for(let j=0;j<3;j++) {
      const x=j===0?80:713, y=148+j*112;
      const open=mode && j===1;
      const end=open?440:(j===0?176:628);
      range(16,(_,u)=>trace(t=>[mix(x,end,t),y+sin(t*PI)*((j-1)*-34+u*18)],open?gold:ice,1,.56,36));
      planet(x,y,29,open);
      star(end,y,5,open?gold:ice);
    }
  }

  function network() {
    const origin = [154,270];
    for(const side of [-1,1]) {
      const y=270+side*120;
      const selected=(side>0)===Boolean(mode);
      const target=side<0?551:351;
      const color=selected?gold:blue;
      const center=[552,y];
      const line=t=>[mix(origin[0],target,t),mix(origin[1],y,t*t*(3-2*t))];
      range(32,(_,u)=> trace(t=>{
        const [x,h]=line(t);
        return [x,h+sin(t*turn+u*turn)*20];
      },color,1,selected ? .62:.24));
      if(side>0) {
        for(let i=-1;i<=1;i++) path([[354+i*8,y-46],[354+i*8,y+46]],color,2);
        star(355,y,6,color);
      }
      const hosts=range(6,(_,u)=>[552+137*cos(u*turn),y+81*sin(u*turn)]);
      range(7,i=>oval(...center,148+3*i,91+3*i,color,.45));
      for(const host of hosts) {
        for(const peer of hosts) path([host,peer],color,1,.47);
        planet(...host,16,selected && side<0);
      }
      planet(...center,36,selected && side<0);
    }
    planet(...origin,78,false);
    ticks(...origin,92,92,120,ice);
  }

  function apollo() {
    const r=mode===4?112:89;
    range(360,(i,u)=>{
      const a=u*turn;
      const b=r+39+random()*54+20*cos(18*a+mode);
      const p=(l,t)=>[400+l*cos(t),280+l*sin(t)];
      path([p(r+12,a),p(b,a+.12)],i%5?gold:pale,1,.51);
      if(i%6===0) star(...p(b,a+.12),random()*2.3);
    });
    range(42,(i,u)=>oval(400,280,275-u*135,90+u*41,i%4?blue:ice,.5,sin(u*turn+mode)*.48));
    planet(400,280,r,true,mode*.9);
    for(let i=0;i<mode+1;i++) oval(400,280,r+11+i*7,r+11+i*7,pale,.82);
    if(mode===4) star(400,280,16);
  }

  function code() {
    // Two folded brackets enclose the original and proposed strands.
    for(const direction of [-1,1]) {
      const x = a=>400+direction*a;
      for(let i=0;i<48;i++) {
        const h=169-i*.58, d=i*.85;
        path([[x(142+d),280-h],[x(286+d),280],[x(142+d),280+h]],i%12?ice:pale,1,.7);
      }
    }
    const wave=(t,a)=>[400+103*sin(t*turn*1.65+a),76+t*400];
    range(42,(_,u)=>path([wave(u,0),wave(u,PI)],steel,1,.96));
    for (const angle of [0,PI]) {
      range(26,(i,u)=>trace(t=>wave(t,angle+u*.27),angle?gold:ice,1,.72));
      range(20,(_,u)=>star(...wave(u,angle+.14),2.8,angle?gold:ice));
    }
  }

  field();
  const scenes = { monitor, specialists, device, pages, workflow, endpoint, boundary, network, apollo, code };
  scenes[name]();
}
