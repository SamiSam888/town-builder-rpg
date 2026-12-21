import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {touchLayout,cameraZoom,joystickVector,inventoryTap,mobileMethods} from '../src/mobile.js';

assert(!touchLayout(null,false,false));
assert(touchLayout(null,true,false));
assert(touchLayout(null,false,true));
assert(touchLayout('portrait',false,false));
assert(touchLayout('landscape',false,false));
for(const [w,h] of [[390,844],[844,390],[320,568],[667,375]]){
 const outside=cameraZoom(w,h),inside=cameraZoom(w,h,true);
 assert(outside>=.75&&outside<=1.18);
 assert(inside>=.54&&inside<=1.5);
 assert(500*inside<=w+1,'interior width fits phone');
 assert(390*inside<=h+1,'interior height fits phone');
}
assert.deepEqual(joystickVector(3,2,40),{x:0,y:0});
assert.deepEqual(joystickVector(100,0,40),{x:1,y:0});
const diagonal=joystickVector(40,40,40);
assert(Math.abs(Math.hypot(diagonal.x,diagonal.y)-1)<1e-6);
assert(joystickVector(-20,0,40).x<0);
const slots=[0,null,14,2];
let t=inventoryTap(slots,null,2);
assert.equal(t.pick,2);
t=inventoryTap(slots,t.pick,1);
assert(t.swapped);assert.deepEqual(slots,[0,14,null,2]);assert.equal(t.pick,null);
assert.equal(inventoryTap(slots,null,2).pick,null);
assert.equal(inventoryTap(slots,1,1).pick,null);
assert.deepEqual(inventoryTap(slots,1,-1),{pick:1,swapped:false});
let placement;
const scene={...mobileMethods,mobilePlacementTarget:{x:39,y:21},placeFarmAt:w=>placement=w,farmGhost:{clear(){}},updateFarmGhost(){}};
scene.confirmMobilePlacement();
assert.deepEqual(placement,{x:1264,y:688});assert.equal(scene.mobilePlacementTarget,null);
scene.mobileVector={x:.8,y:.2};scene.mobileUse=true;scene.resetTouchInput();assert(!scene.mobileUse);assert.deepEqual(scene.mobileVector,{x:0,y:0});

const manifest=JSON.parse(fs.readFileSync('public/manifest.webmanifest','utf8'));
assert.equal(manifest.start_url,'./');assert.equal(manifest.scope,'./');assert.equal(manifest.display,'standalone');assert.equal(manifest.orientation,'any');
for(const icon of manifest.icons){const p=fs.readFileSync('public/'+icon.src);assert.equal(p.subarray(1,4).toString(),'PNG');const [w,h]=icon.sizes.split('x').map(Number);assert.equal(p.readUInt32BE(16),w);assert.equal(p.readUInt32BE(20),h);}

const handlers={},stored=new Map(),removed=[],precache=[];
const caches={open:async()=>({addAll:async paths=>{precache.push(...paths);for(const path of paths)stored.set(path,{ok:true,path});}}),keys:async()=>['hearthwood-pwa-old','unrelated'],delete:async k=>removed.push(k),match:async req=>stored.get(typeof req==='string'?req:req.url)};
let online=true,claimed=false;
const source=fs.readFileSync('scripts/sw-template.js','utf8').replace('__VERSION__','test').replace('__PRECACHE__',JSON.stringify(['./index.html','./assets/game.js']));
vm.runInNewContext(source,{URL,Response,caches,fetch:async req=>{if(!online)throw Error('offline');return {ok:true,network:true};},self:{registration:{scope:'https://example.com/town-builder-rpg/'},skipWaiting:async()=>{},clients:{claim:async()=>{claimed=true;}},addEventListener:(event,fn)=>handlers[event]=fn}});
let result;handlers.install({waitUntil:p=>result=p});await result;
assert(precache.includes('https://example.com/town-builder-rpg/index.html'));
handlers.activate({waitUntil:p=>result=p});await result;assert.deepEqual(removed,['hearthwood-pwa-old']);assert(claimed);
handlers.fetch({request:{method:'GET',url:'https://example.com/town-builder-rpg/',mode:'navigate'},respondWith:p=>result=p});assert((await result).network);
online=false;handlers.fetch({request:{method:'GET',url:'https://example.com/town-builder-rpg/?mobile=portrait',mode:'navigate'},respondWith:p=>result=p});assert.equal((await result).path,'https://example.com/town-builder-rpg/index.html');
handlers.fetch({request:{method:'GET',url:'https://example.com/town-builder-rpg/assets/game.js'},respondWith:p=>result=p});assert.equal((await result).path,'https://example.com/town-builder-rpg/assets/game.js');
console.log('Mobile rules: dual orientation camera, diagonal joystick, inventory selection, placement confirmation, install manifest/icons and offline cache lifecycle passed.');

// The title panorama uses an independent, deterministic camera and actor
// movement. Strip the Vite-only URL map to exercise the rendering methods in Node.
const titleSource=fs.readFileSync('src/title-farm.js','utf8');
const previewSource=titleSource.slice(titleSource.indexOf('const W=')).replaceAll('export ','');
let painted=0;
const canvasContext={
  fillRect(...args){assert(args.every(Number.isFinite));painted++;},
  drawImage(im,...args){assert(args.every(Number.isFinite));painted++;},
  beginPath(){},ellipse(...args){assert(args.every(Number.isFinite));},fill(){},
  save(){},restore(){},translate(){},scale(){}
};
const fakeDoc={createElement:()=>({getContext:()=>canvasContext})};
const preview=new Function('document',previewSource+';return {panoramaCamera,farmActorPosition,makeLandscape,drawActors,panoramaWidth,panoramaHeight}')(fakeDoc);
assert.equal(preview.panoramaCamera(0,165),174);
assert.equal(preview.panoramaCamera(0,640),64);
assert.equal(preview.panoramaCamera(10,640),174);
assert.equal(preview.panoramaCamera(preview.panoramaWidth/11,640),64);
assert.equal(preview.panoramaCamera(80,165,true),174);
const actor={x:100,y:200,dx:40,dy:0,speed:1,phase:0};
assert.equal(preview.farmActorPosition(.5,actor).x,120);
assert.equal(preview.farmActorPosition(1.5,actor).x,120);
assert.equal(preview.farmActorPosition(1.5,actor).forward,false);
const art=Object.fromEntries(['tree','house_01','house_02','box_A_01','radish_04','cabbage_06','potato_04','onion_04','grass_a','grass_b','flower_b','boy_walk','girl_walk','girl_water','chicken_walk','chick_walk'].map(k=>[k,{width:k.includes('walk')?128:112,height:k.includes('walk')?96:32}]));
const pano=preview.makeLandscape(art);assert.equal(pano.width,1280);assert.equal(pano.height,360);
for(const time of [0,1.2,9.5,50,116])preview.drawActors(canvasContext,art,time);
assert(painted>2000);
console.log('Title panorama: camera loop, portrait framing, reduced motion, farm actor paths and scene drawing passed.');

// Actual installed Cozy sprite frame layout and animation keys.
const {cozyPlan,cozyAnimation,cozyTexture,cozySourceFrame,cozyAssetMap,installCozyCharacters}=await import('../src/character-art.js');
assert.deepEqual(cozySourceFrame('down',7),{x:144,y:144,w:48,h:48});
assert.deepEqual(cozySourceFrame('right',11,3),{x:144,y:528,w:48,h:48});
assert.equal(cozyAnimation('unknown','idle-base-down'),'cozy-boy-idle-base-down');
const root=fs.readdirSync('Cozy_Lands_Basic_v1.25')[0];
const base='Cozy_Lands_Basic_v1.25/'+root+'/';
const charPaths=Object.fromEntries(['boy_idle','boy_walk','girl_idle','girl_walk','girl_chop','girl_mine','girl_hoe','girl_water'].map(key=>[key,base+'Characters/'+key.split('_')[0]+'/'+key+'.png']));
for(const [i,name] of ['axe','pickaxe','hoe','kettle'].entries())charPaths['held-'+i]=base+'Items/Tool/'+name+'.png';
charPaths['held-4']=base+'Items/Seeds/radish.png';charPaths['held-5']=base+'Items/Products/radish.png';
const imgs=Object.fromEntries(Object.entries(charPaths).map(([key,path])=>{const b=fs.readFileSync(path);return [key,{width:b.readUInt32BE(16),height:b.readUInt32BE(20)}];}));
assert.equal(Object.keys(cozyAssetMap(Object.fromEntries(Object.values(charPaths).map(path=>[path,path])))).length,8);
const framesByTexture=new Map(),animationKeys=new Set();
const cozyCtx={save(){},restore(){},translate(){},rotate(){},scale(){},beginPath(){},rect(){},clip(){},fillRect(){},
 drawImage(img,...args){
  assert(img,'every animation references an existing art asset');assert(args.every(Number.isFinite));
  if(args.length===8){const [x,y,w,h]=args;assert(x>=0&&y>=0&&x+w<=img.width&&y+h<=img.height,'atlas source is in bounds');}
 }
};
installCozyCharacters({textures:{
 get(key){assert(imgs[key],key);return {getSourceImage:()=>imgs[key]};},
 createCanvas(key,width,height){const names=new Set();framesByTexture.set(key,names);return {context:cozyCtx,add(name,idx,x,y,w,h){assert(!names.has(name));names.add(name);assert(x+w<=width&&y+h<=height);},refresh(){}};}
},anims:{exists:key=>animationKeys.has(key),create(a){assert(!animationKeys.has(a.key));animationKeys.add(a.key);for(const f of a.frames)assert(framesByTexture.get(f.key).has(f.frame));}}});
for(const style of ['boy','girl']){
 const plan=cozyPlan(style);assert.equal(framesByTexture.get(cozyTexture(style)).size,plan.frames.length);
 for(const d of ['up','down','left','right'])for(const k of ['idle-base','walk-axe','run-hoe','action-axe','action-pickaxe','action-hoe','action-water','action-sword','action-plant','action-harvest','sit'])assert(animationKeys.has(cozyAnimation(style,k+'-'+d)));
}
console.log('Cozy Lands characters: both appearances, four directions, all equipped locomotion and action frames, sprite atlas source bounds and animation registrations passed.');
