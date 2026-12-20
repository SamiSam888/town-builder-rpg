// A self-contained, original animated farm panorama. It intentionally does not
// instantiate the game scene or touch the player's save.
const sprites=import.meta.glob([
  '../Cozy_Lands_Basic_v1.25/**/Buildings/house_0*.png',
  '../Cozy_Lands_Basic_v1.25/**/Objects/Nature/{tree,flower_b,grass_a,grass_b}.png',
  '../Cozy_Lands_Basic_v1.25/**/Objects/Object/{box_A_01,bridge,fence}.png',
  '../Cozy_Lands_Basic_v1.25/**/Crops/{radish_04,cabbage_06,potato_04,onion_04}.png',
  '../Cozy_Lands_Basic_v1.25/**/Characters/{boy/boy_walk,girl/girl_walk,girl/girl_water}.png',
  '../Cozy_Lands_Basic_v1.25/**/Animals/Chicken/{chicken_walk,chicken_idle01,chick_walk}.png',
],{eager:true,query:'?url',import:'default'});
const urls=Object.fromEntries(Object.entries(sprites).map(([path,url])=>[path.split('/').pop().replace('.png',''),url]));
const W=1280,H=360;
export const panoramaWidth=W;
export const panoramaHeight=H;
const wrap=(n,m)=>(n%m+m)%m;
export function panoramaCamera(seconds,width,still=false){
  // Portrait starts over the kitchen garden; wide screens reveal the entire
  // first homestead. Wrap seamlessly after passing the last orchard.
  const start=width<260?174:64;
  return wrap(start+(still?0:seconds*11),W);
}
export function farmActorPosition(seconds,actor){
  const t=wrap(seconds*actor.speed+actor.phase,2);
  const p=t<=1?t:2-t;
  return {x:actor.x+actor.dx*p,y:actor.y+actor.dy*p,forward:t<1};
}
function rng(seed){return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};}
function rect(c,color,x,y,w,h){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function ellipse(c,color,x,y,rx,ry){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
function pixelShape(c,color,x,y,w,h){
  rect(c,color,x+3,y,w-6,h);rect(c,color,x,y+3,w,h-6);
}
function image(c,assets,key,x,y,w,h,source){
  const im=assets[key];if(!im)return;
  if(source)c.drawImage(im,...source,Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  else c.drawImage(im,Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}
function tree(c,a,x,y,variant=0,big=false){
  const frames=[[97,0,13,48],[112,0,16,48],[128,0,16,48],[149,0,23,48],[176,0,16,48]];
  const s=frames[variant%frames.length],scale=big?1.55:1.2,w=Math.round(s[2]*scale),h=Math.round(48*scale);
  ellipse(c,'#496c3e88',x+4,y-1,w*.58,5);
  image(c,a,'tree',x-w/2,y-h,w,h,s);
}
function orchardTree(c,x,y,n){
  ellipse(c,'#496b3d88',x+6,y,21,7);
  rect(c,'#71462f',x-3,y-26,7,26); rect(c,'#a57440',x-2,y-24,3,23);
  // Stepped overlapping leaf clusters instead of rectangular canopies.
  const crown=(color,xx,yy,w,h)=>{rect(c,color,xx+6,yy,w-12,h);rect(c,color,xx+3,yy+3,w-6,h-6);rect(c,color,xx,yy+7,w,h-14);};
  crown('#345f43',x-22,y-51,44,37);crown('#4e8b4d',x-21,y-54,41,34);
  crown('#659d50',x-18,y-56,32,30);crown('#79ad5b',x-19,y-51,24,19);
  crown('#8db864',x-13,y-57,23,17);crown('#568f4d',x+1,y-47,18,24);
  for(let i=0;i<6;i++){const xx=x-15+((i*13+n*7)%29),yy=y-45+((i*11+n*3)%19);rect(c,'#a95a3f',xx,yy,4,4);rect(c,'#e7a15d',xx,yy,2,2);}
}
function house(c,a,x,y,type='house_01',size=1){
  ellipse(c,'#48694077',x+4,y+1,42*size,8*size);
  image(c,a,type,x-56*size,y-80*size,112*size,80*size);
  // Chimneys and window flower boxes make the homes feel occupied.
  rect(c,'#644337',x+26*size,y-77*size,9*size,14*size);rect(c,'#b67956',x+25*size,y-79*size,11*size,4*size);
  for(const side of [-1,1]){
    const xx=x+side*27*size-6;
    rect(c,'#563d2c',xx,y-23*size,12,11);rect(c,'#f9d691',xx+2,y-21*size,8,7);
    rect(c,'#b07847',xx-1,y-12*size,14,4);
    for(let j=0;j<3;j++){rect(c,'#588845',xx+j*4,y-15*size,3,4);rect(c,j===1?'#e8b35b':'#e68c75',xx+j*4,y-16*size,2,2);}
  }
}
function fence(c,x,y,w,h){
  for(const yy of [y,y+h]){
    rect(c,'#8b5a39',x,yy+1,w,3);rect(c,'#dbaf70',x,yy,w,2);
    rect(c,'#8b5a39',x,yy+8,w,3);rect(c,'#c6965c',x,yy+7,w,2);
    for(let xx=x;xx<=x+w;xx+=16){rect(c,'#7d5134',xx-2,yy-3,5,16);rect(c,'#d7ad71',xx-1,yy-3,3,14);rect(c,'#f1cb8a',xx-1,yy-3,3,2);}
  }
  for(const xx of [x,x+w])for(let yy=y+16;yy<y+h;yy+=16){
    rect(c,'#8b5a39',xx-1,yy-15,4,17);rect(c,'#d9ad70',xx,yy-15,2,16);
    rect(c,'#7d5134',xx-2,yy-3,5,14);rect(c,'#d7ad71',xx-1,yy-3,3,12);
  }
}
function patch(c,a,x,y,columns,rows,crop){
  const width=columns*18+8,height=rows*19+6;
  pixelShape(c,'#85633b',x-2,y+2,width+4,height+3);
  pixelShape(c,'#bb8953',x,y,width,height);
  for(let j=0;j<rows;j++){
    rect(c,'#98683f',x+3,y+4+j*19,width-6,16);
    rect(c,'#c5945c',x+5,y+5+j*19,width-10,2);
    for(let i=0;i<columns;i++){
      const xx=x+4+i*18,yy=y+5+j*19;
      rect(c,'#805831',xx+3,yy+13,12,2);
      const im=a[crop],sh=im?.height||16;
      image(c,a,crop,xx,yy-(sh===32?14:0),17,sh===32?32:16);
    }
  }
}
function hay(c,x,y){
  rect(c,'#926536',x,y+4,25,15);rect(c,'#d1a04c',x+1,y+1,24,15);rect(c,'#ebc46e',x+3,y,20,4);
  for(let i=0;i<6;i++)rect(c,i%2?'#b27d39':'#f3ce77',x+3+i*3,y+6,2,9);
  rect(c,'#996238',x+7,y+2,2,15);rect(c,'#996238',x+17,y+2,2,15);
}
function crate(c,a,x,y){image(c,a,'box_A_01',x,y,17,17);}
function makeLandscape(a){
  const map=document.createElement('canvas');map.width=W;map.height=H;
  const c=map.getContext('2d');c.imageSmoothingEnabled=false;
  const random=rng(90625);
  rect(c,'#9ebd64',0,0,W,H);
  // Small, softly varied pixel patches, not a flat noisy fill.
  for(let i=0;i<2100;i++){let x=random()*W,y=random()*H;rect(c,['#a6c46c','#94b55e','#acc776','#83a64f'][i%4],x,y,1+random()*3,1);}
  for(let x=0;x<W;x+=16){
    const y=24+Math.round(7*Math.sin(x/78));
    rect(c,'#719b57',x,0,16,y+15);
    rect(c,'#7ea85b',x,y,16,10);
    rect(c,'#8aaf5f',x,y+10,16,7);
  }
  // A continuous lane connects farm districts, and continues over the wrap.
  rect(c,'#a7814b',0,182,W,34);rect(c,'#d3b173',0,185,W,27);
  rect(c,'#e2c58a',0,187,W,2);
  for(let x=0;x<W;x+=17){rect(c,'#c39e62',x,190+(x*7%20),3+(x%7),1);}
  const spur=(x,y,h)=>{pixelShape(c,'#aa844d',x-2,y,28,h);pixelShape(c,'#d3b173',x,y,24,h);rect(c,'#e0be82',x+2,y+2,2,h-4);};
  spur(143,105,88);spur(560,98,94);spur(940,105,88);
  // The riverbank is continuous and the same at both seam edges.
  for(let x=0;x<W;x+=8){
    const y=302+Math.round(7*Math.sin(x*Math.PI*4/W)+4*Math.sin(x*Math.PI*10/W));
    rect(c,'#729a58',x,y-8,8,H-y+8);rect(c,'#a7ae72',x,y-4,8,H-y+4);
    rect(c,'#dec08b',x,y,8,H-y);rect(c,'#527f83',x,y+5,8,H-y-5);
    rect(c,'#6ba3a4',x,y+9,8,H-y-9);rect(c,'#80b5b2',x,y+11,8,2);
  }
  for(let i=0;i<140;i++){const x=random()*W,y=323+random()*36;rect(c,i%3?'#639c9e':'#9dc6ba',x,y,3+random()*9,1);}
  // Distant forest; clusters of varied height and depth.
  for(let i=0;i<92;i++){let x=12+i*14,y=33+random()*17;tree(c,a,x,y,i%5,i%4===0);}
  for(const [x,y,v] of [[24,106,3],[47,119,2],[215,115,3],[396,103,4],[435,75,0],[491,105,3],[688,118,3],[737,70,1],[841,110,3],[1032,104,4],[1182,113,3],[1248,100,2]])tree(c,a,x,y,v,true);
  // First homestead: cottage, productive kitchen garden, flower beds.
  house(c,a,154,124,'house_01',1.14);
  crate(c,a,196,121);crate(c,a,211,125);hay(c,97,124);
  patch(c,a,253,65,6,3,'radish_04');patch(c,a,253,126,6,2,'cabbage_06');
  patch(c,a,83,239,5,3,'potato_04');patch(c,a,194,240,5,3,'onion_04');
  // Orchard and chicken run, with rows of apple trees and a little coop.
  house(c,a,565,121,'house_02',1);
  fence(c,461,228,144,64);
  hay(c,466,233);hay(c,492,240);crate(c,a,570,234);
  for(let i=0;i<4;i++){orchardTree(c,663+i*44,148,i);orchardTree(c,666+i*44,285,i+6);}
  // Big barn, produce beds and market stall in the next district.
  house(c,a,950,128,'house_01',1.25);
  hay(c,998,120);hay(c,1009,132);crate(c,a,893,132);
  fence(c,1060,82,144,80);
  hay(c,1070,92);hay(c,1172,130);
  patch(c,a,868,237,6,3,'cabbage_06');patch(c,a,1020,237,5,3,'radish_04');
  // Wooden riverside dock and a tiny stall with canvas awning.
  rect(c,'#725238',746,278,41,68);rect(c,'#b98955',749,278,35,68);
  for(let y=280;y<344;y+=6){rect(c,'#dda976',750,y,33,1);rect(c,'#8d603e',750,y+5,33,1);}
  for(const x of [746,783])for(const y of [281,317,342]){rect(c,'#6d4b35',x,y-3,4,9);rect(c,'#ce9f62',x,y-3,3,3);}
  rect(c,'#754e36',797,151,51,28);rect(c,'#b78753',800,155,45,21);
  for(let j=0;j<6;j++){rect(c,j%2?'#ead8a7':'#ac5e45',795+j*9,132,9,17);rect(c,j%2?'#d4bd8d':'#8c4938',795+j*9,147,9,5);}
  rect(c,'#6a4933',799,150,3,29);rect(c,'#6a4933',842,150,3,29);
  for(let i=0;i<4;i++)crate(c,a,800+i*11,159);
  // Hedges/flower clusters around yards without obstructing movement lanes.
  for(const [x,y] of [[68,144],[83,148],[214,155],[228,151],[245,233],[311,226],[337,230],[399,257],[445,143],[623,237],[838,236],[851,246],[1018,149],[1230,230],[126,174],[584,168],[967,174]]){
    image(c,a,'grass_a',x-8,y-8,16,16,[0,0,16,16]);image(c,a,'flower_b',x,y-4,14,14,[(x%3)*16,0,16,16]);
  }
  for(let i=0;i<55;i++){const x=random()*W,y=52+random()*115;
    if((x>48&&x<386)||(x>445&&x<620)||(x>785&&x<1215))continue;
    image(c,a,'flower_b',x,y,12,12,[i%3*16,0,16,16]);
  }
  for(let x=18;x<W;x+=43){if(x>710&&x<810)continue;image(c,a,'grass_b',x,293,13,13,[0,0,16,16]);}
  return map;
}
const walkers=[
  {key:'boy_walk',x:75,y:201,dx:284,dy:0,speed:.11,phase:.4},
  {key:'girl_walk',x:420,y:201,dx:290,dy:0,speed:.09,phase:1.13},
  {key:'boy_walk',x:785,y:201,dx:315,dy:0,speed:.085,phase:.3},
  {key:'girl_walk',x:100,y:160,dx:0,dy:21,speed:.17,phase:.5},
  {key:'boy_walk',x:566,y:137,dx:0,dy:42,speed:.13,phase:.1},
  {key:'girl_walk',x:1207,y:201,dx:48,dy:0,speed:.17,phase:.6}
];
const hens=Array.from({length:12},(_,i)=>({key:i%3===0?'chick_walk':'chicken_walk',x:i<6?481+(i%3)*34:1079+(i%3)*39,y:i<6?252+Math.floor(i%6/3)*24:110+Math.floor(i%6/3)*31,dx:12+(i%3)*2,dy:i%2?6:-5,speed:.15+i*.013,phase:i*.39}));
function drawFarmer(c,a,key,x,y,row,frame,scale=1.45){
  ellipse(c,'#415d3d66',x,y-1,8,3);
  const w=48*scale;image(c,a,key,x-w/2,y-31*scale,w,w,[frame*48,row*48,48,48]);
}
function drawActors(c,a,t){
  const list=[];
  for(const p of walkers){const o=farmActorPosition(t,p);list.push({y:o.y,draw:()=>{
    const row=p.dx?(o.forward?6:4):(o.forward?2:0);
    drawFarmer(c,a,p.key,o.x,o.y,row,Math.floor(t*6+p.phase*3)%4);
  }});}
  for(const p of hens){
    const o=farmActorPosition(t,p);list.push({y:o.y,draw:()=>{
      ellipse(c,'#48694066',o.x,o.y,7,3);
      const im=a[p.key],frameSize=im?im.width/4:32,row=Math.min(2,Math.floor((im?.height||96)/frameSize)-1);
      const f=Math.floor(t*5+p.phase*3)%4,k=p.key;
      if(!o.forward){c.save();c.translate(Math.round(o.x*2),0);c.scale(-1,1);}
      image(c,a,k,o.x-16,o.y-28,32,32,[f*frameSize,row*frameSize,frameSize,frameSize]);
      if(!o.forward)c.restore();
    }});
  }
  for(const [x,y,phase] of [[242,115,0],[173,278,1.5],[849,272,2.8]]){
    const frame=Math.floor(t*4+phase)%12,row=6+Math.floor(frame/4),f=frame%4;
    list.push({y,draw:()=>drawFarmer(c,a,'girl_water',x,y,row,f)});
  }
  list.sort((a,b)=>a.y-b.y);for(const o of list)o.draw();
  // Smoke drifts from the occupied buildings; glints move with the river.
  for(const [x,y] of [[184,32],[591,42],[982,29]])for(let i=0;i<4;i++){
    const age=wrap(t*.32+i*.25,1),size=3+Math.floor(age*5);
    c.globalAlpha=(1-age)*.49;pixelShape(c,'#f4edcf',x+age*17,y-age*28,size+3,size+2);c.globalAlpha=1;
  }
  for(let i=0;i<40;i++){let x=wrap(i*37+t*6,W),y=321+i%4*9;
    const brightness=.45+.4*Math.sin(t*2+i*1.1);c.globalAlpha=brightness;rect(c,'#c1dfc8',x,y,3+i%5,1);c.globalAlpha=1;}
  // Butterflies and two small birds travel above the tilled rows.
  for(let i=0;i<13;i++){const x=wrap(25+i*100+Math.sin(t*.65+i)*15,W),y=222+(i%3)*12+Math.sin(t*1.4+i)*5,flap=Math.floor(t*7+i)%2;
    rect(c,'#f7e3a2',x-2,y-1,flap?2:3,2);rect(c,'#e9a66d',x+1,y-1,flap?2:3,2);rect(c,'#8b7042',x,y,1,2);
  }
}
async function loadSprites(){
  const entries=await Promise.all(Object.entries(urls).map(([key,url])=>new Promise(resolve=>{
    const im=new Image();im.onload=()=>resolve([key,im]);im.onerror=()=>resolve([key,null]);im.src=url;
  })));
  return Object.fromEntries(entries);
}
export function mountTitleFarm(overlay){
  const canvas=document.createElement('canvas');canvas.className='title-panorama';canvas.setAttribute('aria-hidden','true');overlay.prepend(canvas);
  const c=canvas.getContext('2d');if(!c)return ()=>{};
  let map,assets,frame=0,disposed=false,seconds=0,last=0,lastDraw=-Infinity,dirty=true;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const resize=()=>{const r=overlay.getBoundingClientRect();canvas.height=H;canvas.width=Math.max(1,Math.round(H*r.width/Math.max(1,r.height)));c.imageSmoothingEnabled=false;dirty=true;};
  const observer=new ResizeObserver(resize);observer.observe(overlay);resize();
  const settingsObserver=new MutationObserver(()=>{dirty=true;});settingsObserver.observe(document.body,{attributes:true,attributeFilter:['class']});
  const visibility=()=>{last=0;dirty=true;};document.addEventListener('visibilitychange',visibility);
  const motion=()=>{dirty=true;};media.addEventListener?.('change',motion);
  function tick(now){
    if(disposed)return;
    frame=requestAnimationFrame(tick);
    if(document.hidden||!map){last=0;return;}
    const still=media.matches||document.body.classList.contains('reduced-motion');
    if(last&&!still)seconds+=Math.min(.12,(now-last)/1000);last=now;
    if(!dirty&&(still||now-lastDraw<32))return;dirty=false;lastDraw=now;
    const x=Math.floor(panoramaCamera(seconds,canvas.width,still));
    // Draw wrapped tiles directly; no separate texture upload every frame.
    c.imageSmoothingEnabled=false;
    for(let left=-x;left<canvas.width;left+=W){
      c.drawImage(map,left,0);
      c.save();c.translate(left,0);drawActors(c,assets,still?0:seconds);c.restore();
    }
  }
  loadSprites().then(result=>{if(disposed)return;assets=result;map=makeLandscape(assets);dirty=true;});
  frame=requestAnimationFrame(tick);
  return ()=>{disposed=true;cancelAnimationFrame(frame);observer.disconnect();settingsObserver.disconnect();document.removeEventListener('visibilitychange',visibility);media.removeEventListener?.('change',motion);};
}
