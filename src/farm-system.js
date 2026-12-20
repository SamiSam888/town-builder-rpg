// Hearthwood's original, data-driven farm expansion.
// Pure rules here are shared by the game and regression tests.
export const SEASONS = ['Spring','Summer','Autumn','Winter'];
export const CROPS = {
  radish: {name:'Radish',seed:'seeds',days:3,price:15,cost:3,seasons:[0,1,2,3],shape:'root',color:'#c94068'},
  carrot: {name:'Carrot',seed:'carrotSeed',days:3,price:21,cost:6,seasons:[0,1,2,3],shape:'root',color:'#f18a34'},
  turnip: {name:'Turnip',seed:'turnipSeed',days:3,price:26,cost:8,seasons:[0,1,2,3],shape:'root',color:'#be94cf'},
  lettuce: {name:'Lettuce',days:3,price:24,cost:7,seasons:[0,2],shape:'leaf',color:'#92c75c'},
  pea: {name:'Snap pea',days:5,price:22,cost:18,seasons:[0],regrow:2,shape:'vine',color:'#a6d35f'},
  strawberry: {name:'Strawberry',days:6,price:32,cost:24,seasons:[0,1],regrow:3,shape:'berry',color:'#e94d54'},
  tomato: {name:'Tomato',days:6,price:36,cost:22,seasons:[1],regrow:3,shape:'vine',color:'#e65b3c'},
  pepper: {name:'Sweet pepper',days:5,price:33,cost:17,seasons:[1],regrow:3,shape:'vine',color:'#eead4d'},
  sunflower: {name:'Sunflower',days:5,price:58,cost:15,seasons:[1,2],shape:'flower',color:'#f4c64a'},
  corn: {name:'Sweet corn',days:7,price:38,cost:28,seasons:[1,2],regrow:3,shape:'stalk',color:'#f4dc70'},
  squash: {name:'Winter squash',days:7,price:90,cost:25,seasons:[2],shape:'fruit',color:'#dc8b3c'},
  beet: {name:'Beet',days:4,price:39,cost:12,seasons:[2,3],shape:'root',color:'#a74363'},
  kale: {name:'Kale',days:4,price:34,cost:10,seasons:[2,3],shape:'leaf',color:'#5f9c8b'},
  snowberry: {name:'Snowberry',days:6,price:54,cost:22,seasons:[3],regrow:3,shape:'berry',color:'#acbbea'}
};
export const seedFor = kind => CROPS[kind]?.seed || kind+'Seed';
export const cropReady = p => !!p?.crop && p.age >= (CROPS[p.kind]?.days || 3);
export const cropFrame = p => Math.min(3,Math.floor((p.age||0)*3/(CROPS[p.kind]?.days || 3)));
export function growCrop(p, watered, season) {
  const c = CROPS[p.kind] || CROPS.radish;
  if (p.crop && watered && c.seasons.includes(season)) {
    p.age = Math.min(c.days, (p.age||0)+1);
  }
  p.wet=false;
}
export const ITEMS = {
  hay:{name:'Hay',price:3,color:'#e6bf61'}, compost:{name:'Rich compost',price:8,color:'#8e6544'},
  egg:{name:'Egg',price:20,color:'#f3e5be'}, milk:{name:'Milk',price:42,color:'#e5ebee'},
  wool:{name:'Wool',price:50,color:'#eee0cf'}, cheese:{name:'Farm cheese',price:100,color:'#f0c55e'},
  jam:{name:'Fruit preserves',price:86,color:'#c76086'}, pickles:{name:'Garden pickles',price:65,color:'#80ad67'},
  cloth:{name:'Woven cloth',price:118,color:'#d1a3df'}, oil:{name:'Golden oil',price:110,color:'#e7bc50'},
  bait:{name:'River bait',price:3,color:'#c08b71'}, perch:{name:'Golden perch',price:34,color:'#e9cb6b'},
  trout:{name:'Brook trout',price:48,color:'#9abcae'}, carp:{name:'Mirror carp',price:27,color:'#d2ad87'},
  pike:{name:'Northern pike',price:65,color:'#8fab76'}, char:{name:'Frost char',price:80,color:'#9fabd5'},
  oyster:{name:'Pearl mussel',price:95,color:'#cdb8d7'}
};
for (const [key,c] of Object.entries(CROPS)) if(!['radish','carrot','turnip'].includes(key)){
  ITEMS[key]={name:c.name,price:c.price,color:c.color,crop:true};
  // All seed varieties share the existing dynamic seed slot; they remain visible in seed catalog.
}
export const SUPPLIES = {
  hay:{cost:{wood:1,stone:1},count:5}, compost:{cost:{wood:1,radish:1},count:3},
  bait:{cost:{wood:1,fish:1},count:6}, torch:{cost:{wood:2,stone:1},count:3}
};
export const BUILDINGS = {
  shed:{name:'Workshop shed',w:5,h:4,cost:{wood:30,stone:12},gold:200,days:1,description:'A dedicated storage room for every material.'},
  coop:{name:'Henhouse',w:4,h:3,cost:{wood:26,stone:10},gold:250,days:1,animal:'chicken',capacity:4,description:'Raise up to four hens for daily eggs.'},
  barn:{name:'Livestock barn',w:6,h:4,cost:{wood:50,stone:24},gold:650,days:2,animal:'cow',capacity:4,description:'Keep cows and sheep; care for them to earn milk and wool.'},
  silo:{name:'Hay silo',w:2,h:3,cost:{wood:16,stone:22,copper:2},gold:180,days:1,description:'Auto-feeds livestock overnight using hay in your bag.'},
  pond:{name:'Fishing pond',w:5,h:4,cost:{wood:12,stone:30},gold:300,days:1,description:'A private fishing spot on your farm.'}
};
export const MACHINES = {
  sprinkler:{name:'Brass sprinkler',cost:{copper:3,stone:5},description:'Waters the eight surrounding tilled tiles each morning.'},
  advancedSprinkler:{name:'Rotary sprinkler',cost:{iron:3,copper:3,stone:8},description:'Waters a 5 × 5 square every morning.'},
  preserve:{name:'Preserving crock',cost:{wood:7,stone:5},description:'Turns vegetables into pickles and berries into preserves overnight.'},
  churn:{name:'Cheese churn',cost:{wood:8,copper:2},description:'Turns milk into farm cheese overnight.'},
  loom:{name:'Hand loom',cost:{wood:12,iron:1},description:'Turns wool into woven cloth overnight.'},
  press:{name:'Oil press',cost:{wood:10,stone:6,copper:1},description:'Presses sunflower heads into oil overnight.'}
};
export const PROCESS = {
  preserve:Object.fromEntries(Object.keys(CROPS).filter(k=>k!=='sunflower').map(k=>[k,['strawberry','snowberry','tomato'].includes(k)?'jam':'pickles'])),
  churn:{milk:'cheese'},loom:{wool:'cloth'},press:{sunflower:'oil'}
};
export const LANDSCAPE = {
  fence:{name:'Cedar fence',cost:{wood:1},solid:true,description:'Connects to adjoining fence posts.'},
  stoneFence:{name:'Stone wall',cost:{stone:2},solid:true,description:'A low connected stone boundary.'},
  gate:{name:'Garden gate',cost:{wood:2},solid:true,description:'Click to swing open or shut.'},
  planter:{name:'Flower planter',cost:{wood:2,stone:1},description:'A bright flower box.'},
  bench:{name:'Garden bench',cost:{wood:4},description:'A cedar seat by the garden.'},
  lantern:{name:'Garden lantern',cost:{wood:2,copper:1,torch:1},description:'A glowing lantern for paths.'},
  barrel:{name:'Rain barrel',cost:{wood:4,stone:2},description:'Rustic water storage decoration.'},
  trellis:{name:'Flower trellis',cost:{wood:4},description:'A flowering arch.'},
  paving:{name:'Cobblestone path',cost:{stone:1},description:'Connected stone paving.'},
  mulch:{name:'Woodchip path',cost:{wood:1},description:'Warm timber-chip paths.'},
  grass:{name:'Restore meadow',cost:{},description:'Clear unplanted tilled soil without destroying crops.'}
};
export const ANIMALS = {
  chicken:{name:'Hen',cost:120,output:'egg',interval:1,tint:0xffe9bf},
  cow:{name:'Cow',cost:360,output:'milk',interval:1,tint:0xf3e8d7},
  sheep:{name:'Sheep',cost:280,output:'wool',interval:2,tint:0xdad3e5}
};
export function initExpansion(raw={}){
  raw=raw||{};
  return {buildings:[],objects:{},animals:[],storage:{},stats:{harvest:0,shipped:0,processed:0,fish:0,animals:0},claims:{},nextId:1,...raw,
    stats:{harvest:0,shipped:0,processed:0,fish:0,animals:0,...raw.stats}};
}
export const affordable = (bag,money,def) => money >= (def.gold||0) && Object.entries(def.cost||{}).every(([k,n])=>(bag[k]||0)>=n);
export function pay(bag,def){ for(const [k,n] of Object.entries(def.cost||{})) bag[k]-=n; }
export function footprint(x,y,w=1,h=1){
  return Array.from({length:w*h},(_,i)=>[x+i%w,y+Math.floor(i/w)]);
}
export function buildingAt(farm,x,y){
  return farm.buildings.find(b=>x>=b.x&&x<b.x+BUILDINGS[b.type].w&&y>=b.y&&y<b.y+BUILDINGS[b.type].h);
}
export function placementError(farm,type,x,y,isClear,playerTile,bag,money){
  const def=BUILDINGS[type]||MACHINES[type]||LANDSCAPE[type];
  if(!def)return 'Unknown blueprint.';
  if(!affordable(bag,money,def))return 'Not enough materials or gold.';
  for(const [a,b] of footprint(x,y,def.w,def.h)){
    if(!isClear(a,b,type)||buildingAt(farm,a,b)||farm.objects[a+','+b])return 'Choose a clear, unoccupied farm tile.';
    if(playerTile&&playerTile[0]===a&&playerTile[1]===b&&(def.w||def.solid||MACHINES[type]))return 'Move clear of the footprint.';
  }
  return '';
}
export function makeBuilding(farm,type,x,y,day){
  const item={id:farm.nextId++,type,x,y,ready:day+BUILDINGS[type].days,storage:{}};
  farm.buildings.push(item);return item;
}
export function beginProcessing(obj,input,bag,day){
  const output=PROCESS[obj.type]?.[input];
  if(!output||obj.work||!(bag[input]>0))return false;
  bag[input]--;obj.work={input,output,ready:day+1};return true;
}
export function collectProcessing(obj,bag,day){
  if(!obj.work||obj.work.ready>day)return false;
  bag[obj.work.output]=(bag[obj.work.output]||0)+1;obj.work=null;return true;
}
export function buyAnimal(farm,building,type,day,name){
  const def=BUILDINGS[building.type];
  if(!def?.animal||building.ready>day||(type!==def.animal&&!(building.type==='barn'&&type==='sheep'))||farm.animals.filter(a=>a.home===building.id).length>=def.capacity)return null;
  const animal={id:farm.nextId++,home:building.id,type,name:String(name||ANIMALS[type].name).trim().slice(0,18)||ANIMALS[type].name,bond:0,fed:0,pet:0,product:0,next:day+1};
  farm.animals.push(animal);return animal;
}
export function feedAnimal(a,bag,day){
  if(a.fed===day||!(bag.hay>0))return false;
  bag.hay--;a.fed=day;return true;
}
export function petAnimal(a,day){if(a.pet===day)return false;a.pet=day;a.bond=Math.min(10,a.bond+1);return true;}
export function nightAnimals(farm,bag,day){
  const auto=farm.buildings.some(b=>b.type==='silo'&&b.ready<=day);
  for(const a of farm.animals){
    if(auto)feedAnimal(a,bag,day);
    if(a.fed===day&&day+1>=a.next){a.product=Math.min(5,a.product+(a.bond>=8?2:1));a.next=day+1+ANIMALS[a.type].interval;}
    if(a.fed!==day)a.bond=Math.max(0,a.bond-1);
  }
}
export function irrigated(farm,x,y){
  return Object.entries(farm.objects).some(([key,o])=>{
    if(!['sprinkler','advancedSprinkler'].includes(o.type))return false;
    const [a,b]=key.split(',').map(Number);const r=o.type==='sprinkler'?1:2;
    return Math.max(Math.abs(a-x),Math.abs(b-y))<=r;
  });
}
export const MILESTONES = [
  {key:'harvest',title:'First harvest',target:10,reward:120,description:'Harvest ten crops.'},
  {key:'shipped',title:'A working farm',target:25,reward:250,description:'Ship 25 items overnight.'},
  {key:'buildings',title:'Homestead',target:2,reward:350,description:'Finish two farm buildings.'},
  {key:'animals',title:'Happy herd',target:8,reward:300,description:'Collect eight animal products.'},
  {key:'processed',title:'Artisan pantry',target:10,reward:450,description:'Collect ten processed goods.'},
  {key:'fish',title:'River keeper',target:12,reward:250,description:'Land twelve catches.'}
];
export function milestoneProgress(farm,m,day){
  return m.key==='buildings'?farm.buildings.filter(b=>b.ready<=day).length:farm.stats[m.key]||0;
}
export function chooseFish(season,weather,roll,pond=false){
  const pool=pond?['carp','fish','perch']:['fish','fish','carp','perch','trout',season===3?'char':'pike',weather==='Rain'?'oyster':'perch'];
  return pool[Math.min(pool.length-1,Math.floor(roll*pool.length))];
}
