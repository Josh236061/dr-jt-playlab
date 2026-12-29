'use strict';

const TAU = Math.PI * 2;
const defaults = { yaw: 32, pitch: 27, scale: 1 };
const mat = {
  earth: [75,81,84], shale: [82,89,95], fracture: [119,112,103], moss: [77,94,79],
  grass: [103,116,85], gravel: [123,119,99], rock: [134,133,123], trunk: [85,59,47],
  pine: [39,89,79], needles: [48,110,87], concrete: [186,178,154], plaster: [211,202,173],
  shadowStone: [141,144,141], steel: [58,73,76], black: [42,52,55],
  copper: [163,104,66], brightCopper: [209,137,83], patina: [99,131,117],
  gold: [230,158,79], glass: [49,87,91], lens: [71,157,167], ivory: [196,207,197],
  snow: [184,192,190],
};
const lights = {
  day: { sky: ['#344b50','#687779','#b2997b'], haze: '#efbc84', sun: [-.73,.69,.48], cool: [.94,1.01,1.08], warm: [1.12,1.025,.89], day: true },
  night: { sky: ['#162035','#31425c','#82717b'], haze: '#7777ac', sun: [-.42,.73,-.65], cool: [.74,.89,1.1], warm: [.83,.97,1.15], day: false },
};
const inclinations = [0,.25,.50,.76,1.00,1.21,1.40,Math.PI / 2];
const domeRadius = 1.38;
const domeBase = 1.91;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const deg = value => value * Math.PI / 180;
const sub = (a,b) => a.map((x,i) => x-b[i]);
const add = (a,b) => a.map((x,i) => x+b[i]);
const mul = (a,k) => a.map(x => x*k);
const dot = (a,b) => a.reduce((n,x,i) => n+x*b[i],0);
const cross = ([x,y,z],[a,b,c]) => [y*c-z*b,z*a-x*c,x*b-y*a];
const unit = a => mul(a,1/(Math.hypot(...a) || 1));
const point = (a,r,y,x=0,z=0) => [x+Math.sin(a)*r,y,z+Math.cos(a)*r];

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return seed / 4294967296;
  };
}

function face(mesh, vertices, ink, tint=1) {
  const normal = unit(cross(sub(vertices[1],vertices[0]),sub(vertices[2],vertices[0])));
  const center = mul(vertices.reduce((a,p) => add(a,p),[0,0,0]),1/vertices.length);
  mesh.push({vertices,normal,center,ink,tint});
}

function box(mesh, x,y,z, w,h,d, ink) {
  const p = [[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]];
  const roof = p.map(vertex => add(vertex,[0,h,0]));
  face(mesh,roof.slice().reverse(),ink);
  for (let i=0;i<4;i++) {
    const j=(i+1)%4;
    face(mesh,[p[j],p[i],roof[i],roof[j]],ink, .96+(i%2)*.04);
  }
}

function barrel(mesh, center, elevation, radius, upper, height, count, ink, rotation=0) {
  const [x,z]=center;
  const bottom = Array.from({length:count},(_,i)=>point(rotation+TAU*i/count,radius,elevation,x,z));
  const top = Array.from({length:count},(_,i)=>point(rotation+TAU*i/count,upper,elevation+height,x,z));
  for(let i=0;i<count;i++){
    const j=(i+1)%count;
    face(mesh,[bottom[i],bottom[j],top[j],top[i]],ink,.94+.11*(i%3)/2);
  }
  if(upper > .001)face(mesh,top,ink,1.02);
}

function pipe(mesh, a,b, radius, ends, ink, count=10) {
  const axis=unit(sub(b,a));
  const horizontal=unit(cross(axis,Math.abs(axis[1])>.95?[1,0,0]:[0,1,0]));
  const vertical=cross(axis,horizontal);
  const ring=(center,r)=>Array.from({length:count},(_,i)=>{
    const angle=i*TAU/count;
    return add(center,add(mul(horizontal,r*Math.cos(angle)),mul(vertical,r*Math.sin(angle))));
  });
  const start=ring(a,radius), end=ring(b,radius);
  for(let i=0;i<count;i++){
    const j=(i+1)%count;
    face(mesh,[start[i],start[j],end[j],end[i]],ink);
  }
  if(ends){face(mesh,start.slice().reverse(),ends[0]);face(mesh,end,ends[1]);}
}

function summit(mesh,random) {
  const count=24;
  const top=[], rim=[], mid=[], base=[];
  for(let i=0;i<count;i++){
    const angle=i*TAU/count;
    const rough=1+.08*Math.sin(angle*3+.6)+.11*Math.cos(angle*5);
    top.push(point(angle,2.25+random()*.24,.02+random()*.16));
    rim.push(point(angle,(3.65+random()*.31)*rough,-.15+random()*.4,0,.13));
    mid.push(point(angle,(3.49+random()*.18)*rough,-.78+random()*.25,.02,.08));
    base.push(point(angle,(3.22+random()*.23)*rough,-1.28+random()*.15,-.05,.11));
  }
  for(let i=0;i<count;i++){
    const j=(i+1)%count;
    face(mesh,[[0,.11,0],top[i],top[j]],i%3===0?'gravel':'grass',.92+random()*.19);
    face(mesh,[top[i],rim[i],rim[j]],i%3===1?'grass':'moss',.84+random()*.32);
    face(mesh,[rim[j],top[j],top[i]],i%4===1?'gravel':'moss',.89+random()*.26);
    const shelfA=add(mid[i],[.05,.15,.09]),shelfB=add(mid[j],[.05,.12,.09]);
    face(mesh,[rim[j],rim[i],shelfB],'shale',.84+random()*.39);
    face(mesh,[shelfA,shelfB,rim[i]],i%3===1?'rock':'earth',.89+random()*.29);
    face(mesh,[shelfB,shelfA,mid[i],mid[j]],i%5===0?'fracture':'shale',.83+random()*.22);
    face(mesh,[mid[j],mid[i],base[i]],'earth',.77+random()*.21);
    face(mesh,[mid[j],base[i],base[j]],'shale',.76+random()*.23);
  }

  // A winding path across the grass to the front steps.
  const path=[[.02,.24,2.0],[.25,.23,2.38],[.48,.24,2.75],[.50,.24,3.17],[.75,.23,3.54]];
  for(let i=0;i<path.length-1;i++){
    const a=path[i],b=path[i+1],width=.18+i*.02;
    face(mesh,[add(a,[-width,0,0]),add(b,[-width,0,0]),add(b,[width,0,0]),add(a,[width,0,0])],'gravel',1.07);
  }

  // Irregular boulders sit at the rim of the foothill.
  for(let i=0;i<39;i++){
    const a=random()*TAU, r=2.08+random()*1.3;
    if(Math.abs(a)<.29||a>TAU-.1)continue;
    const [x,,z]=point(a,r,0);
    const size=.045+random()**1.8*.23;
    barrel(mesh,[x,z],.08,size,size*.52,.06+size*.82,5,i%6===0?'snow':i%3===0?'fracture':'rock',random());
  }

  for(let i=0;i<96;i++){
    const a=random()*TAU,r=1.97+random()*1.4;
    if(a<.28||a>TAU-.16)continue;
    const [x,,z]=point(a,r,0);
    const h=.022+random()*.088;
    const s=.023+random()*.034;
    face(mesh,[[x-s,.18,z],[x+s,.18,z+.018],[x+.046,.18+h,z-.026]],i%4?'grass':'gravel',.77+random()*.54);
    face(mesh,[[x+s,.18,z],[x-s,.18,z+.018],[x+.006,.18+h*.78,z+.033]],i%3?'moss':'grass',.79+random()*.42);
  }

  const trees=[[-2.46,1.64,1.01],[-3.04,.98,.81],[-2.77,.63,1.15],[-2.31,.32,.74],[-3.15,-.64,.74],[-2.62,-1.42,1.15],[-1.93,-2.35,1.23],[-.83,-2.72,.87],[.35,-2.83,1.14],[2.34,-1.66,1.15],[2.89,-1.05,1.03],[2.56,-.57,.86],[2.66,1.67,.79],[2.31,2.04,.64],[1.85,2.49,.67],[-1.71,2.52,.6]];
  trees.forEach(([x,z,s],index)=>{
    barrel(mesh,[x,z],.1,.043*s,.031*s,.51*s,5,'trunk');
    for(let i=0;i<4;i++){
      const y=.36+i*.161;
      const spread=.33-i*.062;
      barrel(mesh,[x+(index%3-1)*.026*i,z],.1+y*s,spread*s,0,(.37-i*.019)*s,7,i%2?'needles':'pine',.61*i+index);
    }
  });
}

function building(mesh) {
  barrel(mesh,[0,0],.13,1.87,1.87,.16,20,'shadowStone');
  barrel(mesh,[0,0],.29,1.81,1.81,.12,20,'concrete');
  barrel(mesh,[0,0],.41,1.37,1.37,.16,32,'shadowStone');
  barrel(mesh,[0,0],.57,1.32,1.32,1.22,32,'plaster');
  for(const y of [.76,1.52,1.72])barrel(mesh,[0,0],y,1.335,1.335,.03,32,'concrete');
  barrel(mesh,[0,0],1.79,1.43,1.43,.13,32,'copper');
  barrel(mesh,[0,0],1.89,1.44,1.44,.038,32,'brightCopper');
  for(let i=0;i<12;i++){
    const a=i*TAU/12;
    const window=(r, y0,y1,w,ink)=>{
      face(mesh,[point(a-w,r,y0),point(a+w,r,y0),point(a+w,r,y1),point(a-w,r,y1)],ink);
    };
    if(i===0){
      window(1.343,.42,1.26,.18,'steel');
      window(1.353,.44,1.19,.13,'black');
      window(1.365,.92,1.12,.09,'gold');
      window(1.368,.57,.59,.092,'brightCopper');
    }else{
      window(1.347,.97,1.44,.109,'steel');
      window(1.352,1.01,1.405,.071,'glass');
      window(1.359,1.045,1.36,.046,'gold');
      window(1.366,1.19,1.205,.064,'steel');
    }
  }
  for(let i=0;i<4;i++){
    box(mesh,0,.15,i===0?1.91:1.91-i*.14,.76+i*.025,.053+i*.049,.21,'concrete');
  }
  for(let i=0;i<18;i++){
    const a=i*TAU/18;
    if(i===0)continue;
    const b=(i+1)*TAU/18;
    const post=point(a,1.71,.41);
    pipe(mesh,post,add(post,[0,.27,0]),.019,null,'steel',5);
    if(i!==17)for(const y of [.56,.66])pipe(mesh,point(a,1.71,y),point(b,1.71,y),.015,null,'steel',5);
  }
  // A service hut is tucked beside the main tower.
  box(mesh,1.59,.18,-1.40,.73,.55,.81,'concrete');
  box(mesh,1.59,.73,-1.40,.87,.075,.93,'patina');
  box(mesh,1.57,.31,-.986,.38,.29,.023,'steel');
  box(mesh,1.57,.34,-.971,.24,.17,.018,'glass');
}

const shellPoint = (a,tilt,r=domeRadius) => point(a,r*Math.cos(tilt),domeBase+r*Math.sin(tilt));
const slitHalf=3*TAU/48;

function dome(mesh,open) {
  const slices=48;
  for(let i=0;i<slices;i++){
    const a=(i-24)*TAU/slices;
    const b=a+TAU/slices;
    const slot=i>=21&&i<27;
    if(slot&&open>.001)continue;
    for(let j=0;j<inclinations.length-1;j++){
      const lo=inclinations[j],hi=inclinations[j+1], cap=j===inclinations.length-2;
      const ink=slot?'brightCopper':i%8===3?'patina':'copper';
      const vertices=[shellPoint(a,lo),shellPoint(b,lo),shellPoint(b,hi)];
      if(!cap)vertices.push(shellPoint(a,hi));
      face(mesh,vertices,ink, .93+.13*(i%4)/3);
    }
  }
  // Shutters slide out over the dome's two shoulders.
  if(open>.001){
    for(const side of [-1,1]){
      for(let i=0;i<3;i++){
        const step=slitHalf/3;
        const offset=side*open*slitHalf;
        const a=offset+(side<0?-slitHalf:0)+step*i;
        for(let j=0;j<inclinations.length-1;j++){
          const lo=inclinations[j],hi=inclinations[j+1];
          const vertices=[shellPoint(a,lo,1.413),shellPoint(a+step,lo,1.413),shellPoint(a+step,hi,1.413)];
          if(j!==inclinations.length-2)vertices.push(shellPoint(a,hi,1.413));
          face(mesh,vertices,'brightCopper',.9+i*.055);
        }
      }
    }
  }
  const rails=[-3,-2,-1,1,2,3].map(i=>i*Math.PI/4);
  rails.push(-slitHalf*(1+open),slitHalf*(1+open));
  for(const a of rails){
    for(let j=0;j<inclinations.length-1;j++){
      const lo=inclinations[j],hi=inclinations[j+1];
      pipe(mesh,shellPoint(a,lo,1.392),shellPoint(a,hi,1.392),.016,null,'brightCopper',4);
    }
  }
}

function telescope(mesh) {
  barrel(mesh,[0,.12],1.84,.43,.36,.35,12,'steel');
  box(mesh,-.37,2.11,.02,.12,.42,.38,'copper');
  box(mesh,.37,2.11,.02,.12,.42,.38,'copper');
  pipe(mesh,[-.4,2.4,.14],[.4,2.4,.14],.138,['black','black'],'steel',12);
  const rear=[0,2.08,-.55],front=[0,2.70,.78],axis=unit(sub(front,rear));
  pipe(mesh,rear,front,.26,['steel','lens'],'ivory',18);
  pipe(mesh,add(rear,mul(axis,.13)),add(rear,mul(axis,.29)),.279,null,'steel',18);
  pipe(mesh,add(front,mul(axis,-.16)),add(front,mul(axis,.018)),.288,['steel','steel'],'steel',18);
  pipe(mesh,front,add(front,mul(axis,.025)),.235,['glass','lens'],'lens',18);
  pipe(mesh,add(front,mul(axis,.021)),add(front,mul(axis,.027)),.153,['glass','glass'],'glass',16);
}

function makeScene() {
  const model=[];
  summit(model,seeded(611));
  building(model);
  telescope(model);
  return model;
}

function camera(yaw,pitch,scale,width,height) {
  const tilt=deg(pitch), az=deg(yaw);
  const direction=[Math.sin(az)*Math.cos(tilt),Math.sin(tilt),Math.cos(az)*Math.cos(tilt)];
  const right=[Math.cos(az),0,-Math.sin(az)];
  const up=cross(direction,right);
  const target=[0,.44,0];
  const eye=add(target,mul(direction,13.3));
  const zoom=Math.min(width/1000,height/650)*1080*scale;
  return {eye,direction,project(p){
    const delta=sub(p,target), depth=dot(delta,direction);
    const scale=zoom/(13.3-depth);
    return [width/2+dot(delta,right)*scale,height*.495-dot(delta,up)*scale,depth];
  }};
}

function backdrop(ctx,w,h,light) {
  const sky=ctx.createLinearGradient(0,0,w*.24,h);
  light.sky.forEach((color,i)=>sky.addColorStop(i/2,color));
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
  const glow=ctx.createRadialGradient(w*.22,h*.18,0,w*.22,h*.18,w*.69);
  glow.addColorStop(0,light.haze+'68');glow.addColorStop(1,light.haze+'00');
  ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  if(!light.day){
    const random=seeded(81);
    for(let i=0;i<83;i++){
      const x=random()*w,y=random()*h*.66,r=(.35+random()**4*1.16)*w/1000;
      ctx.fillStyle=i%3?'#d1dff269':'#fff0d6b5';
      ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
    }
  }
  ctx.save();
  ctx.translate(w*.51,h*.822);ctx.scale(w*.426,h*.177);
  const shadow=ctx.createRadialGradient(0,0,.12,0,0,1);
  shadow.addColorStop(0,light.day?'#2b302dbd':'#0a111dc9');
  shadow.addColorStop(.6,light.day?'#29302e83':'#0b131f8e');
  shadow.addColorStop(1,'#11191b00');
  ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
}

function renderModel(ctx,model,state) {
  const {width,height}=ctx.canvas;
  const light=lights[state.light];
  const view=camera(state.yaw,state.pitch,state.scale,width,height);
  backdrop(ctx,width,height,light);
  const shell=[];
  dome(shell,state.open);
  const surfaces=[];
  const sun=unit(light.sun);
  for(const f of model.concat(shell)){
    if(dot(f.normal,sub(view.eye,f.center)) <= .001)continue;
    const forward=clamp(dot(f.normal,sun),0,1);
    const ambient=(light.day?.58:.43)+Math.max(0,f.normal[1])*.17;
    const direct=forward*(light.day?.46:.50);
    const gold = f.ink==='gold';
    const color=mat[f.ink].map((c,i)=>{
      if(gold&&!light.day)return [255,175,86][i];
      const fill = c*f.tint*(ambient*light.cool[i]+direct*light.warm[i]);
      const skyReflect = (f.ink==='lens' || f.ink==='glass') ? [3,11,14][i] : 0;
      return Math.round(clamp(fill+skyReflect,0,255));
    });
    const points=f.vertices.map(view.project);
    const depth=dot(f.center,view.direction);
    surfaces.push({points,depth,color:'rgb('+color.join(',')+')'});
  }
  surfaces.sort((a,b)=>a.depth-b.depth);
  ctx.lineJoin='round';
  for(const f of surfaces){
    ctx.beginPath();
    f.points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.closePath();
    ctx.fillStyle=f.color;ctx.fill();
    ctx.lineWidth=.48*width/1000;ctx.strokeStyle=f.color;ctx.stroke();
  }
}

function launch() {
  const get=id=>document.getElementById(id);
  const canvas=get('scene'),ctx=canvas.getContext('2d',{alpha:false});
  const lighting=get('lighting'),zoom=get('zoom'),panel=get('dome'),reset=get('reset');
  if(!ctx){
    const error=get('scene-error');error.hidden=false;error.textContent='This browser could not open the 3D canvas.';
    for(const control of [lighting,zoom,panel,reset])control.disabled=true;
    return;
  }
  const model=makeScene(), state={...defaults, light:lighting.value, open:0};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let target=0, frame=null, previous, drag=null;
  function update(){
    if(frame===null)frame=requestAnimationFrame(draw);
  }
  function draw(now){
    frame=null;
    if(state.open!==target){
      const elapsed=previous===undefined?0:Math.min(now-previous,40);
      const gap=target-state.open;
      if(reduced.matches||Math.abs(gap)<=elapsed/530){
        state.open=target;previous=undefined;
      }else{
        state.open+=Math.sign(gap)*elapsed/530;previous=now;update();
      }
    }else previous=undefined;
    renderModel(ctx,model,state);
    const bearing=(Math.round(state.yaw)%360+360)%360;
    get('view').textContent='Azimuth '+bearing+'° · Elevation '+Math.round(state.pitch)+'°';
  }
  function orbit(x,y){
    state.yaw=(state.yaw+x)%360;
    state.pitch=clamp(state.pitch+y,9,63);
    update();
  }
  function resetCamera(){
    Object.assign(state,defaults);
    zoom.value='100';
    update();
  }
  canvas.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY};
    canvas.setPointerCapture(event.pointerId);
    canvas.focus({preventScroll:true});
  });
  canvas.addEventListener('pointermove',event=>{
    if(!drag||event.pointerId!==drag.id)return;
    orbit((drag.x-event.clientX)*.51,(event.clientY-drag.y)*.37);
    drag.x=event.clientX;drag.y=event.clientY;
  });
  function endDrag(event){if(drag?.id===event.pointerId)drag=null;}
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,endDrag);
  const arrows={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,6],ArrowDown:[0,-6]};
  for(const button of document.querySelectorAll('[data-orbit]')){
    button.addEventListener('click',()=>orbit(...arrows[button.dataset.orbit]));
  }
  canvas.addEventListener('keydown',event=>{
    if(event.key==='Home'){event.preventDefault();resetCamera();}
    else if(arrows[event.key]){event.preventDefault();orbit(...arrows[event.key]);}
  });
  lighting.addEventListener('change',()=>{state.light=lighting.value;update();});
  panel.addEventListener('click',()=>{
    target=1-target;
    panel.textContent=target?'Close dome':'Open dome';
    update();
  });
  zoom.addEventListener('input',()=>{state.scale=Number(zoom.value)/100;update();});
  reset.addEventListener('click',resetCamera);
  update();
}

if(typeof document!=='undefined')launch();
