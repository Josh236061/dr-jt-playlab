'use strict';

const duration = 24;
const lowWater = .22;
const liftHeight = .9;
const initial = { yaw: 37, pitch: 39 };
const stages = [
  { time: 0, title: 'Approach', note: 'The downstream gates are open. The launch enters at the lower water level.' },
  { time: 5, title: 'Seal chamber', note: 'The launch holds position while the downstream gates swing shut.' },
  { time: 8, title: 'Raise water', note: 'Chamber water rises. The launch floats up with it.' },
  { time: 14, title: 'Open upper gates', note: 'The chamber matches the upper reach. The gates swing open.' },
  { time: 17, title: 'Exit upstream', note: 'The launch departs on the upper water level.' },
  { time: 23, title: 'Passage complete', note: 'The launch has cleared the lock and is in the upper reach.' },
];
const ink = {
  soil:[67,65,61], strata:[102,86,68], nearstone:[143,130,109], farstone:[168,159,139],
  land:[88,106,76], moss:[106,124,88], sand:[160,139,109], lintel:[184,165,134],
  steel:[64,84,87], deep:[35,61,68], glass:[47,102,110], roof:[88,119,112],
  wood:[126,91,57], pale:[219,199,157], gate:[80,97,87], ember:[205,111,67],
  gold:[239,169,76], hull:[42,84,86], white:[228,219,190], water:[41,112,118],
  reflected:[73,149,152], crest:[137,185,173], foam:[213,225,199],
  fir:[49,88,71], spruce:[62,106,81], bark:[92,71,55],
};
const tau = Math.PI * 2;
const cap = (n,lo,hi) => Math.max(lo,Math.min(hi,n));
const smooth = n => n*n*(3-2*n);
const ease = (t,a,b) => smooth(cap((t-a)/(b-a),0,1));
const mix = (a,b,t) => a+(b-a)*t;
const add = (a,b) => [a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul = (a,k) => [a[0]*k,a[1]*k,a[2]*k];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const normalize = a => mul(a,1/(Math.hypot(...a)||1));
const sun = normalize([-.68,.81,.32]);
const identity = v => v;

function randomFrom(seed) {
  return () => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

function sampleAt(seconds) {
  const time=cap(seconds,0,duration);
  const lift=ease(time,8,14);
  const incoming=ease(time,0,5), departing=ease(time,17,23);
  const z=mix(5,.32,incoming)-5.29*departing;
  const wakes=Math.sin(Math.PI*incoming)+Math.sin(Math.PI*departing);
  const stage=stages.findLast(part=>time>=part.time);
  return {time,stage,z,lift,wakes,water:lowWater+lift*liftHeight,lower:1-ease(time,5,8),upper:ease(time,14,17)};
}

function surface(mesh,vertices,material,tint=1) {
  const normal=normalize(cross(sub(vertices[1],vertices[0]),sub(vertices[2],vertices[0])));
  const center=mul(vertices.reduce(add,[0,0,0]),1/vertices.length);
  const sunlight=Math.max(0,dot(normal,sun));
  const fill=.53+.18*Math.max(0,normal[1])+.46*sunlight;
  const rgb=ink[material].map((v,i)=>Math.round(cap(v*fill*tint*[1.085,1.015,.93][i],0,255)));
  mesh.push({vertices,normal,center,color:'rgb('+rgb.join(',')+')'});
}

function solid(mesh,x,y,z,w,h,d,material,tint=1,transform=identity) {
  const base=[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,0,d/2],[-w/2,0,d/2]];
  const p=base.map(v=>transform(add(v,[x,y,z])));
  const top=base.map(v=>transform(add(v,[x,y+h,z])));
  surface(mesh,top.slice().reverse(),material,tint);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    surface(mesh,[p[j],p[i],top[i],top[j]],material,tint);
  }
}

function tile(mesh,x,z,w,d,y,color,tint=1) {
  surface(mesh,[[x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2]],color,tint);
}

function taper(mesh,x,y,z,r,tip,height,n,material,rotation=0) {
  const ring=(level,radius)=>Array.from({length:n},(_,i)=>{
    const a=rotation+i*tau/n;
    return [x+Math.sin(a)*radius,level,z+Math.cos(a)*radius];
  });
  const lower=ring(y,r), upper=ring(y+height,tip);
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    surface(mesh,tip===0?[lower[i],lower[j],upper[j]]:[lower[i],lower[j],upper[j],upper[i]],material,.9+.16*(i%3)/2);
  }
  if(tip)surface(mesh,upper,material);
}

const channel=1.31;
const lockReach=2.56;
const edge=6.25;

function world() {
  const scene=[],r=randomFrom(1317);
  for(const side of [-1,1]){
    // Stacked exposed earth and dressed stone carry the raised towpath.
    for(let i=0;i<18;i++){
      const z=(i-8.5)*.7;
      const bank=3.45+.28*Math.cos(z*.67)+.21*Math.sin(z*1.57+side);
      const width=bank-channel;
      const x=side*(channel+width/2);
      solid(scene,x,-1.0,z,width,.33,.699,'soil',.8+r()*.27);
      solid(scene,x,-.67,z,width,.19,.699,'strata',.84+r()*.22);
      solid(scene,x,-.48,z,width,1.76,.699,'nearstone',.82+r()*.22);
      tile(scene,x,z,width,.7,1.288,i%4?'land':'moss',.84+r()*.23);

      // Pavers and cobbled capstones are sized to the masonry courses.
      for(let course=0;course<5;course++){
        const y=-.23+course*.291;
        for(let j=0;j<2;j++){
          solid(scene,side*(channel-.018),y,z-.175+.35*j+(course%2?.08:0),.045,.264,.327,course%2?'nearstone':'farstone',.82+r()*.26);
        }
      }
      solid(scene,side*1.46,1.286,z,.295,.135,.684,'lintel',.87+r()*.21);
      for(let j=0;j<2;j++){
        tile(scene,side*(1.8+j*.46),z,.43,.685,1.299,'sand',.85+r()*.27);
      }
    }

    for(const z of [-5.82,-4.98,-3.87,-1.72,-.83,.12,1.13,3.7,4.86,5.79]){
      const x=side*(2.64+r()*.41);
      const h=.35+r()*.46;
      taper(scene,x,1.288,z,.045,.028,h*.58,6,'bark');
      for(let i=0;i<3;i++){
        taper(scene,x,1.39+h*(.23+.24*i),z,(.32-i*.063)*h,0,h*.63,7,i===1?'spruce':'fir',r());
      }
    }

    for(const z of [-3.72,-2.56,2.56,3.72,5.01]){
      taper(scene,side*1.67,1.29,z,.07,.053,.24,8,'steel');
      taper(scene,side*1.67,1.53,z,.083,.083,.046,8,'gold');
    }
    for(const z of [-lockReach,lockReach]){
      solid(scene,side*1.47,1.28,z,.34,.25,.43,'farstone');
      solid(scene,side*1.47,1.53,z,.38,.08,.47,'lintel');
      taper(scene,side*1.49,1.61,z,.083,.083,.21,8,'steel');
      taper(scene,side*1.49,1.82,z,.096,.031,.07,8,'gold');
    }
  }

  for(let i=0;i<36;i++){
    const side=i%2?1:-1, x=side*(2.54+r()*.61), z=(r()-.5)*11.6;
    const w=.06+r()*.085;
    taper(scene,x,1.288,z,w,w*.58,.04+r()*.063,5,i%3?'moss':'farstone',r());
  }

  // Lockkeeper's cottage, glazed cabin, chimney and inset door.
  solid(scene,-2.82,1.29,-.79,.81,.55,1.08,'pale');
  const west=-3.28,east=-2.36,front=-.15,back=-1.43,ridge=-2.82,bottom=1.84,top=2.15;
  surface(scene,[[west,bottom,front],[ridge,top,front],[ridge,top,back],[west,bottom,back]],'roof',.88);
  surface(scene,[[ridge,top,back],[ridge,top,front],[east,bottom,front],[east,bottom,back]],'roof',1.12);
  surface(scene,[[west,bottom,front],[east,bottom,front],[ridge,top,front]],'wood');
  surface(scene,[[east,bottom,back],[west,bottom,back],[ridge,top,back]],'wood');
  solid(scene,-2.99,1.94,-1.02,.148,.27,.16,'nearstone');
  solid(scene,-2.85,1.29,-.24,.23,.35,.067,'wood');
  solid(scene,-2.45,1.55,-.8,.067,.17,.39,'steel');
  solid(scene,-2.41,1.59,-.8,.012,.09,.27,'glass');
  solid(scene,-2.398,1.59,-.80,.008,.09,.026,'pale');

  // Raised service platform and a short railing on the opposite bank.
  solid(scene,2.26,1.30,-.77,.84,.055,1.25,'wood');
  for(let i=0;i<4;i++)solid(scene,2.6,1.35,-1.28+i*.33,.048,.26,.05,'steel');
  solid(scene,2.6,1.58,-.785,.044,.055,1.05,'steel');
  solid(scene,2.16,1.35,-.84,.21,.22,.20,'ember');

  // Only the exposed end sections of the channel floor face the camera.
  // The submerged top is omitted so the sorted water surface stays continuous.
  for(const side of [-1,1]){
    const z=side*edge;
    const edges=[[-channel,-.96,z],[channel,-.96,z],[channel,-.14,z],[-channel,-.14,z]];
    surface(scene,side>0?edges:edges.reverse(),'soil');
  }
  return scene;
}

function gates(mesh,z,openness) {
  for(const side of [-1,1]){
    const angle=openness*1.48;
    const c=Math.cos(angle),s=Math.sin(angle)*Math.sign(z);
    const transform=([x,y,l])=>[side*(channel-x*c+l*s),y,z+x*s+l*c];
    solid(mesh,.64,-.13,0,1.28,1.56,.127,'gate',.95,transform);
    for(const y of [.06,.45,.86,1.25])solid(mesh,.64,y,.08,1.28,.054,.064,'wood',1.12,transform);
    for(const x of [.07,.48,.89,1.23])solid(mesh,x,-.06,.077,.05,1.46,.071,'steel',1,transform);
    solid(mesh,.64,1.43,0,1.31,.065,.18,'wood',1.22,transform);
    for(const x of [.05,.46,.85,1.22])solid(mesh,x,1.50,0,.035,.16,.042,'steel',1,transform);
    solid(mesh,.64,1.67,0,1.29,.025,.032,'gold',1,transform);
  }
}

function waterMesh(mesh,state) {
  const pieces = [
    [-edge,-lockReach,lowWater+liftHeight],
    [-lockReach,lockReach,state.water],
    [lockReach,edge,lowWater],
  ];
  const r=randomFrom(534);
  for(const [from,to,y] of pieces){
    const count=Math.ceil((to-from)/.41);
    for(let i=0;i<count;i++){
      const z=mix(from,to,(i+.5)/count);
      const depth=(to-from)/count;
      for(let j=0;j<7;j++){
        const width=2*channel/7,x=mix(-channel,channel,(j+.5)/7);
        const tint=.97+.075*Math.cos(z*2.62+x*.7-state.time*2.4)+.06*r();
        tile(mesh,x,z,width+.005,depth+.005,y,'water',tint);
      }
    }
    for(let i=0;i<54;i++){
      const z=from+(to-from)*(.025+r()*.95);
      const x=(r()-.5)*2.34;
      const w=.06+r()**2*.25;
      const brightness=.75+.31*Math.sin(z*3+x*2-state.time*2.8)+r()*.13;
      tile(mesh,x+Math.sin(z*3-state.time*2)*.036,z,w,.011+r()*.016,y+.006,i%3?'reflected':'crest',brightness);
    }
  }
}

function boat(mesh,state) {
  const z=state.z, bob=.012*Math.sin(state.time*3.9+.4);
  const y=state.water+bob;
  const hull=[[-.33,.7],[.33,.7],[.41,.44],[.36,-.72],[.23,-.95],[0,-1.13],[-.23,-.95],[-.36,-.72],[-.41,.44]];
  // Reversed winding gives the hull's raised deck an upward normal.
  const ring=(level,width)=>hull.map(([x,d])=>[x*width,y+level,z+d]);
  const keel=ring(.018,.72), stripe=ring(.108,1), upper=ring(.235,1.06);
  for(let i=0;i<hull.length;i++){
    const j=(i+1)%hull.length;
    surface(mesh,[keel[i],keel[j],stripe[j],stripe[i]],'ember');
    surface(mesh,[stripe[i],stripe[j],upper[j],upper[i]],'hull');
  }
  surface(mesh,upper,'wood',1.27);
  for(let i=0;i<8;i++){
    const offset=.54-i*.184;
    tile(mesh,0,z+offset,.53-i*.008,.011,y+.243,'pale',.7);
  }
  solid(mesh,0,y+.235,z+.13,.55,.36,.62,'white');
  solid(mesh,0,y+.595,z+.127,.66,.08,.73,'hull');
  solid(mesh,0,y+.42,z-.189,.425,.115,.023,'steel');
  solid(mesh,0,y+.437,z-.207,.369,.08,.015,'glass',1.23);
  solid(mesh,0,y+.437,z-.217,.027,.08,.01,'pale');
  for(const side of [-1,1]){
    solid(mesh,side*.279,y+.416,z+.135,.027,.114,.47,'steel');
    solid(mesh,side*.295,y+.437,z+.135,.013,.077,.387,'glass',1.28);
    solid(mesh,side*.307,y+.436,z+.13,.012,.086,.031,'pale');
    taper(mesh,side*.29,y+.18,z+.49,.047,.049,.12,7,'deep');
    taper(mesh,side*.29,y+.18,z-.40,.047,.048,.12,7,'deep');
  }
  taper(mesh,.11,y+.67,z+.36,.045,.036,.184,8,'ember');
  taper(mesh,.11,y+.845,z+.36,.051,.051,.025,8,'deep');
  taper(mesh,0,y+.225,z-.69,.025,.021,.33,6,'pale');
  taper(mesh,0,y+.548,z-.69,.057,.045,.063,8,'gold');

  if(state.wakes>.02){
    for(let i=0;i<22;i++){
      const tail=z+.74+i*.066;
      if(tail>edge)continue;
      const x=.19+i*.021;
      const level=(tail>lockReach?lowWater:tail< -lockReach?lowWater+liftHeight:state.water)+.009;
      const shimmer=.59+.33*state.wakes+.09*Math.sin(i+state.time*9);
      tile(mesh,x,tail,.083+i*.006,.019,level,'foam',shimmer);
      tile(mesh,-x,tail+.018,.09+i*.005,.016,level,'crest',shimmer);
    }
  }
}

function lens(view,w,h) {
  const yaw=view.yaw*Math.PI/180,pitch=view.pitch*Math.PI/180;
  const forward=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
  const right=[Math.cos(yaw),0,-Math.sin(yaw)],up=cross(forward,right);
  const center=[0,.02,0];
  const eye=add(center,mul(forward,19.7));
  const zoom=Math.min(w/1000,h/650)*1035;
  return {eye,forward,project(p){
    const d=sub(p,center), z=dot(d,forward), mag=zoom/(19.7-z);
    return [w*.5+dot(d,right)*mag,h*.46-dot(d,up)*mag];
  }};
}

function background(ctx,w,h) {
  const colors=ctx.createLinearGradient(0,0,w*.32,h);
  colors.addColorStop(0,'#263e45');colors.addColorStop(.55,'#547477');colors.addColorStop(1,'#d7ad7d');
  ctx.fillStyle=colors;ctx.fillRect(0,0,w,h);
  const glow=ctx.createRadialGradient(w*.12,h*.1,0,w*.12,h*.1,w*.8);
  glow.addColorStop(0,'#f7bd7a7a');glow.addColorStop(1,'#f4b87300');
  ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  ctx.save();
  ctx.translate(w*.51,h*.79);ctx.scale(w*.465,h*.24);
  const shadow=ctx.createRadialGradient(0,0,.18,0,0,1);
  shadow.addColorStop(0,'#111b1cb0');shadow.addColorStop(.58,'#1c25257d');shadow.addColorStop(1,'#1f282800');
  ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
}

function render(ctx,terrain,state,view) {
  const {width,height}=ctx.canvas;
  const camera=lens(view,width,height);
  const moving=[];
  waterMesh(moving,state);
  gates(moving,lockReach,state.lower);gates(moving,-lockReach,state.upper);
  boat(moving,state);
  background(ctx,width,height);
  const visible=[];
  for(const face of terrain.concat(moving)){
    if(dot(face.normal,sub(camera.eye,face.center))<=.0001)continue;
    visible.push({face,depth:dot(face.center,camera.forward)});
  }
  visible.sort((a,b)=>a.depth-b.depth);
  ctx.lineWidth=.51*width/1000;ctx.lineJoin='round';
  for(const {face} of visible){
    ctx.beginPath();
    face.vertices.forEach((v,i)=>{
      const [x,y]=camera.project(v);
      if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
    });
    ctx.closePath();ctx.fillStyle=face.color;ctx.fill();
    ctx.strokeStyle=face.color;ctx.stroke();
  }
}

function run() {
  const get=id=>document.getElementById(id);
  const canvas=get('scene'),ctx=canvas.getContext('2d',{alpha:false}),slider=get('timeline'),play=get('play');
  if(!ctx){
    const error=get('error');error.hidden=false;error.textContent='This browser could not start the canvas renderer.';
    for(const item of document.querySelectorAll('button,input'))item.disabled=true;
    return;
  }
  const terrain=world(),view={...initial};
  let time=0,playing=false,frame=null,previous,drag,currentStage;
  function request(){
    if(frame===null)frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=null;
    if(playing&&previous!==undefined&&now-previous<31){request();return;}
    if(playing){
      if(previous!==undefined)time=Math.min(duration,time+(now-previous)/1000);
      previous=now;
      if(time===duration){playing=false;previous=undefined;}
    }
    const state=sampleAt(time);
    render(ctx,terrain,state,view);
    if(currentStage!==state.stage){
      get('phase').textContent=state.stage.title;
      get('note').textContent=state.stage.note;
      currentStage=state.stage;
    }
    slider.value=(Math.round(time*10)/10).toFixed(1);
    get('clock').value=time.toFixed(1)+' s / 24 s';
    slider.setAttribute('aria-valuetext',time.toFixed(1)+' seconds, '+state.stage.title);
    get('level').textContent='Chamber lift '+Math.round(state.lift*100)+'%';
    get('camera').textContent='Azimuth '+((Math.round(view.yaw)%360+360)%360)+'° · Elevation '+Math.round(view.pitch)+'°';
    play.textContent=playing?'Pause':time===duration?'Replay':'Play passage';
    if(playing)request();
  }
  function seek(value){
    time=cap(value,0,duration);
    playing=false;previous=undefined;request();
  }
  function orbit(x,y){
    view.yaw=(view.yaw+x)%360;view.pitch=cap(view.pitch+y,20,69);request();
  }
  function reset(){Object.assign(view,initial);request();}
  play.addEventListener('click',()=>{
    if(playing)seek(time);
    else{if(time===duration)time=0;playing=true;previous=undefined;request();}
  });
  slider.addEventListener('input',()=>seek(Number(slider.value)));
  for(const button of document.querySelectorAll('[data-time]'))button.addEventListener('click',()=>seek(Number(button.dataset.time)));
  const headings={left:[-9,0],right:[9,0],up:[0,6],down:[0,-6]};
  for(const button of document.querySelectorAll('[data-orbit]'))button.addEventListener('click',()=>orbit(...headings[button.dataset.orbit]));
  get('reset').addEventListener('click',reset);
  canvas.addEventListener('keydown',event=>{
    if(event.key==='Home'){event.preventDefault();reset();return;}
    if(!event.key.startsWith('Arrow'))return;
    const step=headings[event.key.slice(5).toLowerCase()];
    if(step){event.preventDefault();orbit(...step);}
  });
  canvas.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY};
    canvas.setPointerCapture(drag.id);canvas.focus({preventScroll:true});
  });
  canvas.addEventListener('pointermove',event=>{
    if(!drag||event.pointerId!==drag.id)return;
    orbit((drag.x-event.clientX)*.48,(event.clientY-drag.y)*.34);
    drag.x=event.clientX;drag.y=event.clientY;
  });
  for(const action of ['pointerup','pointercancel','lostpointercapture']){
    canvas.addEventListener(action,event=>{if(drag?.id===event.pointerId)drag=null;});
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)seek(time);});
  request();
}

if(typeof document!=='undefined')run();
