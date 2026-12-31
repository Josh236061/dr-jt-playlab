'use strict';

const width=840, height=510;
const formats={
  '332': {levels:[7,7,3],bits:8},
  '565': {levels:[31,63,31],bits:16},
  '888': {levels:[255,255,255],bits:24},
};
const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const cap=(n,a,b)=>Math.max(a,Math.min(b,n));
const mix=(a,b,r)=>a+(b-a)*r;
const lerp=(a,b,r)=>[mix(a[0],b[0],r),mix(a[1],b[1],r)];
const rgbText=values=>values.join(', ');
function randomFrom(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

function path(ctx,points){
  ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
}

function poly(ctx,points,fill){
  path(ctx,points);ctx.closePath();ctx.fillStyle=fill;ctx.fill();
}

function stroke(ctx,points,color,weight=1,alpha=1){
  path(ctx,points);ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.globalAlpha=alpha;ctx.stroke();ctx.globalAlpha=1;
}

function gradient(ctx,x1,y1,x2,y2,colors){
  const ink=ctx.createLinearGradient(x1,y1,x2,y2);
  colors.forEach((c,i)=>ink.addColorStop(i/(colors.length-1),c));
  return ink;
}

function glow(ctx,x,y,r,colors){
  const aura=ctx.createRadialGradient(x,y,0,x,y,r);
  colors.forEach((c,i)=>aura.addColorStop(i/(colors.length-1),c));
  ctx.fillStyle=aura;ctx.fillRect(x-r,y-r,r*2,r*2);
}

const front=[[263,197],[677,232],[677,357],[263,382]];
const end=[[116,250],[263,197],[263,382],[116,352]];

function wall(ctx,corners,cols,rows,colors,seed){
  const choose=randomFrom(seed);
  const [a,b,c,d]=corners;
  const grid=(u,v)=>lerp(lerp(a,b,u),lerp(d,c,u),v);
  poly(ctx,corners,colors[0]);
  for(let y=0;y<rows;y++){
    for(let x=0;x<cols;x++){
      const corners=[grid((x+.032)/cols,(y+.025)/rows),grid((x+.968)/cols,(y+.025)/rows),
        grid((x+.968)/cols,(y+.975)/rows),grid((x+.032)/cols,(y+.975)/rows)];
      const [top,,bott]=corners;
      const palette=colors[1+Math.floor(choose()*(colors.length-1))];
      poly(ctx,corners,gradient(ctx,top[0],top[1],bott[0],bott[1],palette));
      if(y===0&&x%3!==2){
        const tilt=x%2===0?.24:.34;
        const gleam=[grid((x+.19)/cols,(y+.03)/rows),grid((x+.36)/cols,(y+.03)/rows),
          grid((x+.72)/cols,(y+tilt)/rows),grid((x+.59)/cols,(y+tilt)/rows)];
        poly(ctx,gleam,'#f4c5a43d');
      }
    }
  }
  for(let i=0;i<=cols;i++)stroke(ctx,[grid(i/cols,0),grid(i/cols,1)],i%2?'#555357':'#6e645f',1.4);
  for(let i=0;i<=rows;i++)stroke(ctx,[grid(0,i/rows),grid(1,i/rows)],i%2?'#35343e':'#60565c',1.45);
}

function glasshouse(ctx){
  const roof=[[187,174],[397,112],[775,169],[677,232],[263,197],[116,250]];
  poly(ctx,roof,'#3c3f50');
  wall(ctx,[[397,112],[775,169],[677,232],[263,197]],11,3,[
    '#55515a',['#535366','#9d6f6d'],['#58576a','#a57e75'],['#646176','#aa807a'],['#454d65','#865a64'],
  ],821);
  poly(ctx,[[187,174],[397,112],[263,197],[116,250]],gradient(ctx,181,174,269,248,['#55596d','#7b6872','#434356']));
  wall(ctx,end,5,4,[
    '#33303c',['#4b4251','#ca7d5c'],['#554650','#db9969'],['#5b4d58','#d28a60'],['#5b5364','#a46d5e'],
  ],217);
  wall(ctx,front,12,4,[
    '#2b2d3b',['#695162','#f4a46f'],['#79585a','#e7af79'],['#6d4c61','#df9165'],
    ['#4e4d63','#ba7e68'],['#7d5d64','#d5a083'],
  ],831);
  // Steel frames, diagonal bracing, sill and brick plinth.
  for(const [a,b] of [[roof[1],roof[2]],[roof[2],roof[3]],[front[0],front[1]],[end[0],end[1]]]){
    stroke(ctx,[a,b],'#272f3f',5);stroke(ctx,[a,b],'#b28b77',1.1);
  }
  const floor=[[114,347],[264,378],[677,350],[680,367],[265,395],[111,358]];
  poly(ctx,floor,gradient(ctx,0,349,0,395,['#2d3343','#6a4e55','#393447']));
  const rnd=randomFrom(337);
  for(let i=0;i<56;i++){
    const t=rnd(),x=mix(264,677,t),y=mix(383,355,t)+rnd()*9;
    stroke(ctx,[[x,y],[x+2+rnd()*8,y-.9]],i%3?'#aa786b':'#292b3b',.6,.49);
  }
  for(let i=0;i<4;i++){
    const s=276+i*104;
    stroke(ctx,[[s,201+i*8],[s,382-i*7]],'#2d3948',5);
    stroke(ctx,[[s+2,202+i*8],[s+2,380-i*7]],'#c08f77',.8,.75);
  }
  for(let i=0;i<3;i++){
    const x=341+i*104,y=272+i*3;
    stroke(ctx,[[x-17,y+16],[x,y],[x+17,y+16]],'#443a4b',1.7);
    poly(ctx,[[x-10,y+15],[x+10,y+15],[x+14,y+22],[x-14,y+22]],'#463b46');
    glow(ctx,x,y+25,27,['#ffe0a38c','#ffd19326','#ffe0a300']);
  }
  // Entrance doors and their lit hardware.
  poly(ctx,[[553,283],[604,282],[604,356],[553,360]],'#303445');
  poly(ctx,[[557,287],[600,286],[600,354],[557,356]],gradient(ctx,0,286,0,354,['#47495b','#886557','#bc895f']));
  stroke(ctx,[[579,286],[579,355]],'#3b3547',2.6);
  stroke(ctx,[[575,324],[575,331]],'#f6c38c',2);
  stroke(ctx,[[583,324],[583,331]],'#f6c38c',2);
  poly(ctx,[[549,358],[607,354],[631,362],[558,368]],'#ac7970');
  poly(ctx,[[556,369],[632,362],[637,367],[559,374]],'#654c59');
}

function foliage(ctx,x,y,scale,seed){
  const rnd=randomFrom(seed);
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  for(let i=0;i<76;i++){
    const a=rnd()*Math.PI*2, radius=rnd()**.64;
    const px=Math.cos(a)*radius*36,py=-Math.abs(Math.sin(a))*radius*47+3-rnd()*9;
    const w=2+rnd()*8;
    poly(ctx,[[px-w,py],[px+w*.16,py-3-rnd()*4],[px+w,py-1],[px+w*.26,py+2]],
      ['#153e43','#27605d','#39706b','#457e6c','#597b6b','#274c57'][i%6]);
    if(i%7===0)stroke(ctx,[[px-w*.5,py],[px+w*.26,py-2]],'#a59878',.68,.68);
  }
  ctx.restore();
}

function drawArtwork(ctx){
  ctx.lineCap='round';
  ctx.fillStyle=gradient(ctx,0,0,124,302,['#253151','#574769','#886074','#d3937e','#edac88']);
  ctx.fillRect(0,0,width,height);
  glow(ctx,122,159,175,['#ffe2a199','#f8a58c4d','#efa59100']);
  const rnd=randomFrom(381);
  for(let i=0;i<93;i++){
    const x=rnd()*width,y=15+rnd()*204,len=6+rnd()*100;
    const ink=gradient(ctx,x-len,y,x+len,y,['#f1bbba00','#ecaea47b','#f1bbba00']);
    ctx.beginPath();ctx.ellipse(x,y,len,.55+rnd()**2*4,-.036,0,Math.PI*2);
    ctx.fillStyle=ink;ctx.fill();
  }
  poly(ctx,[[0,220],[53,177],[91,181],[119,169],[178,203],[236,213],[298,230],
    [369,223],[432,201],[485,214],[547,192],[623,223],[687,205],[755,195],[840,215],[840,355],[0,355]],
    gradient(ctx,0,173,0,355,['#624f70','#75677e','#44455c']));
  poly(ctx,[[0,247],[53,223],[78,229],[99,215],[140,240],[200,223],[267,246],[355,239],
    [461,256],[539,230],[596,249],[663,238],[727,221],[840,249],[840,379],[0,391]],
    gradient(ctx,0,217,0,391,['#535167','#535466','#333947']));
  for(let i=0;i<72;i++){
    const x=rnd()*width,y=273+rnd()*22-scaleHills(x);
    const h=4+rnd()**1.5*31;
    poly(ctx,[[x-h*.15,y],[x-1,y-h],[x+h*.17,y]],i%3?'#354753':'#40525b');
  }
  const stone=gradient(ctx,0,272,93,510,['#354351','#4b5361','#475264','#293b4e']);
  poly(ctx,[[0,320],[840,280],[840,510],[0,510]],stone);

  // Reflection pools and perspective seams in the wet courtyard.
  const pool=[[226,363],[677,345],[837,481],[162,510],[65,473]];
  poly(ctx,pool,gradient(ctx,205,350,299,510,['#986d6d','#795d72','#526476','#374356']));
  glow(ctx,486,410,145,['#fab07669','#f1a87521','#e7a87a00']);
  glow(ctx,331,434,122,['#d899a15c','#d194a026','#b6a3b000']);
  for(let i=0;i<27;i++){
    const near=i/26,y=352+near**1.75*158;
    stroke(ctx,[[0,y+26*near],[840,y-15]],i%3?'#a78e8c':'#253c4b',.61+near*.65,.12+near*.25);
  }
  for(let i=0;i<16;i++)stroke(ctx,[[377+(i-7)*31,319],[390+(i-7)*109,510]],'#8c8889',.62,.17);
  for(let i=0;i<550;i++){
    const y=353+rnd()**.8*157,x=72+rnd()*742;
    const d=(y-353)/157, stretch=(2+rnd()**2*45)*(.32+d*.89);
    if(x>674+d*132||x<226-d*150)continue;
    const shade=x<272||x>670?'#aeb8bc':i%3?'#f6bd97':'#f9d5ba';
    stroke(ctx,[[x,y],[x+stretch,y-.45]],shade,.55+rnd()*1.25,(1-d)*(.07+rnd()*.29)+.05);
  }

  glasshouse(ctx);
  // Landscape framing, simple bollards and amber walkway lights.
  for(const [x,y,s] of [[58,356,.7],[98,378,.77],[37,402,1.13],[712,368,.86],[771,363,.8],[808,357,.73],[794,437,1.14],[745,466,1.24],[125,469,1.16],[65,517,1.7],[817,510,1.51]]){
    foliage(ctx,x,y,s,Math.round(x*932+y*37));
  }
  for(const [x,y,s] of [[193,405,.76],[705,392,.79],[239,457,.96],[663,441,1],[303,512,1.25]]){
    glow(ctx,x,y-15*s,20*s,['#f7b9867a','#ffb87819','#ffb87800']);
    stroke(ctx,[[x,y],[x,y-20*s]],'#303345',4.4*s);
    stroke(ctx,[[x-2*s,y-18*s],[x+2*s,y-18*s]],'#ffd5a0',2.2*s);
  }
}

function scaleHills(x){
  return 14*Math.cos(x/102)**2;
}

function quantize(value,max,threshold){
  return cap(Math.floor(value*max/255+threshold),0,max);
}

function encodePixel(rgb,format,threshold=.5){
  const {levels}=formats[format];
  const code=levels.map((maximum,i)=>quantize(rgb[i],maximum,threshold));
  const display=levels.map((maximum,i)=>Math.round(code[i]*255/maximum));
  const packed=((code[0]*(levels[1]+1)+code[1])*(levels[2]+1))+code[2];
  return {display,packed};
}

function convert(input,output,w,h,format,ordered){
  const level=formats[format].levels;
  if(format==='888'){output.set(input);return;}
  const recode=level.map(max=>Array.from({length:16},(_,rank)=>{
    const threshold=ordered?(rank+.5)/16:.5;
    return Uint8Array.from({length:256},(_,value)=>Math.round(quantize(value,max,threshold)*255/max));
  }));
  for(let y=0;y<h;y++){
    for(let x=0;x<w;x++){
      const rank=bayer[(y%4)*4+(x%4)],i=(y*w+x)*4;
      output[i]=recode[0][rank][input[i]];
      output[i+1]=recode[1][rank][input[i+1]];
      output[i+2]=recode[2][rank][input[i+2]];
      output[i+3]=input[i+3];
    }
  }
}

function run(){
  const get=id=>document.getElementById(id);
  const canvas=get('image'),ctx=canvas.getContext('2d',{alpha:false});
  const format=get('format'),dither=get('dither'),split=get('split');
  if(!ctx){
    const e=get('error');e.hidden=false;e.textContent='This browser could not open the image canvas.';
    for(const control of [format,dither,split])control.disabled=true;
    return;
  }
  drawArtwork(ctx);
  const original=ctx.getImageData(0,0,width,height);
  const cooked=ctx.createImageData(width,height);
  let x=430,y=215,frame=null,dirty=true;
  function draw(){
    frame=null;
    const bits=formats[format.value].bits;
    const ordered=dither.value==='ordered'&&bits!==24;
    if(dirty){
      convert(original.data,cooked.data,width,height,format.value,ordered);
      get('colors').textContent=(2**bits).toLocaleString('en-US');
      get('storage').textContent=Math.round(width*height*bits/8192).toLocaleString('en-US')+' KiB';
      dither.disabled=bits===24;
      dirty=false;
    }
    const line=Math.round(width*Number(split.value)/100);
    ctx.putImageData(cooked,0,0);
    if(line>0)ctx.putImageData(original,0,0,0,0,line,height);
    if(line>0&&line<width){
      stroke(ctx,[[line,0],[line,height]],'#1a1b2c',4);
      stroke(ctx,[[line,0],[line,height]],'#fdf1dc',1.55);
    }
    stroke(ctx,[[x-10,y],[x+10,y]],'#171625',3);
    stroke(ctx,[[x,y-10],[x,y+10]],'#171625',3);
    stroke(ctx,[[x-10,y],[x+10,y]],'#fcf2df',1);
    stroke(ctx,[[x,y-10],[x,y+10]],'#fcf2df',1);
    const at=(y*width+x)*4;
    const rgb=Array.from(original.data.slice(at,at+3));
    const processed=Array.from(cooked.data.slice(at,at+3));
    const threshold=ordered?(bayer[(y%4)*4+(x%4)]+.5)/16:.5;
    const {packed}=encodePixel(rgb,format.value,threshold);
    get('position').textContent=x+', '+y;
    get('original').textContent=rgbText(rgb);get('converted').textContent=rgbText(processed);
    get('original-swatch').style.backgroundColor='rgb('+rgbText(rgb)+')';
    get('output-swatch').style.backgroundColor='rgb('+rgbText(processed)+')';
    get('packed').textContent='0x'+packed.toString(16).toUpperCase().padStart(bits/4,'0');
    get('split-label').value=split.value+'%';
  }
  function queue(){
    if(frame===null)frame=requestAnimationFrame(draw);
  }
  function recalc(){dirty=true;queue();}
  format.addEventListener('change',recalc);dither.addEventListener('change',recalc);
  split.addEventListener('input',queue);
  canvas.addEventListener('click',event=>{
    const r=canvas.getBoundingClientRect();
    x=cap(Math.floor((event.clientX-r.left)*width/r.width),0,width-1);
    y=cap(Math.floor((event.clientY-r.top)*height/r.height),0,height-1);
    queue();
  });
  const shifts={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  canvas.addEventListener('keydown',event=>{
    if(!Object.hasOwn(shifts,event.key))return;
    event.preventDefault();
    const [dx,dy]=shifts[event.key],step=event.shiftKey?10:1;
    x=cap(x+dx*step,0,width-1);y=cap(y+dy*step,0,height-1);
    queue();
  });
  queue();
}

if(typeof document!=='undefined')run();
