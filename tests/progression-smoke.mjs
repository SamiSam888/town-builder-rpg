import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as farm from '../src/farm-system.js';
import {farmMethods} from '../src/farm-ui.js';
import {mobileMethods} from '../src/mobile.js';

const source=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const moduleSource=source.slice(source.indexOf('const TILE'),source.indexOf('const config =')).replaceAll('import.meta','meta');
const values=new Map();
const storage={
  getItem:key=>values.get(key)??null,
  setItem:(key,value)=>values.set(key,value),
  removeItem:key=>values.delete(key),
  clear:()=>values.clear()
};
const Phaser={Scene:class{},Math:{Clamp:(value,min,max)=>Math.max(min,Math.min(max,value))}};
const imports={...farm,farmMethods,mobileMethods};
const api=new Function('Phaser','localStorage',...Object.keys(imports),moduleSource+';return {WorldScene,normalizeProfile,loadTitleProfile,saveTitleProfile}')(Phaser,storage,...Object.values(imports));
const {WorldScene,normalizeProfile,loadTitleProfile,saveTitleProfile}=api;

const normalized=normalizeProfile({
  character:{name:'  River Stone has a very long name  ',palette:'missing',accessory:'flower'},
  settings:{masterVolume:9,reducedMotion:true,weatherEffects:false,highContrast:true}
});
assert.equal(normalized.character.name,'River Stone has');
assert.equal(normalized.character.palette,'natural');
assert.equal(normalized.character.appearance,'boy','legacy profiles default to the title screen brown-haired farmer');
assert.equal(normalizeProfile({character:{appearance:'girl'}}).character.appearance,'girl');
assert.equal(normalized.character.accessory,'flower');
assert.equal(normalized.settings.masterVolume,1);
assert.equal(normalized.settings.weatherEffects,false);
saveTitleProfile(normalized);
assert.deepEqual(loadTitleProfile(),normalized);

function game(save={}){
  storage.clear();
  storage.setItem('hearthwood-farm-v1',JSON.stringify(save));
  const scene=new WorldScene();
  scene.initFarm();
  Object.assign(scene,{player:{x:0,y:0},refreshFarmUI(){},floatReward(){},notice(){},playEffect(){}});
  return scene;
}

const migrated=game({day:8,bag:{carrot:5},story:{xp:{Farming:10}}});
assert.deepEqual(migrated.story.perks,{});
assert.deepEqual(migrated.story.requests,{});
assert.equal(migrated.level('Farming'),3);
assert.equal(migrated.character.name,'Farmer');
assert.equal(migrated.settings.weatherEffects,true);
assert.deepEqual(migrated.story.mineFinds,{});

const mineNames=new Set([0,1,2,3].map(depth=>migrated.mineCondition(depth).name));
assert.equal(mineNames.size,4,'early mine floors rotate through four readable conditions');
migrated.story.depth=0;
assert.equal(migrated.routes().find(([name])=>name==='Creek')[2].stone,5,'flooded floors improve creek loot');
migrated.story.depth=1;
assert.ok(migrated.routes().some(([name])=>name==='Rootway'),'rootbound floors add a farming-connected route');
migrated.story.depth=2;
assert.equal(migrated.routes().find(([name])=>name==='Rubble')[2].stone,7,'unstable floors improve rubble loot');
migrated.story.depth=3;
assert.equal(migrated.routes().find(([name])=>name==='Geode')[2].crystal,1,'starlit floors expose a small geode');
migrated.story.depth=4;
migrated.energy=100;
const seeds=migrated.bag.seeds,torches=migrated.bag.torch;
const discovery=migrated.claimMineDiscovery();
assert.equal(discovery.title,'Buried supply crate');
assert.equal(migrated.bag.seeds,seeds+3);
assert.equal(migrated.bag.torch,torches+1);
assert.equal(migrated.claimMineDiscovery(),null,'floor discoveries cannot be claimed twice');
migrated.story.depth=0;

migrated.story.perks.Farming='Harvest Moon';
const crop={kind:'carrot',crop:true,age:3};
assert.equal(migrated.harvest(crop),'carrot');
assert.equal(migrated.bag.carrot,8,'Harvest Moon adds one crop at Farming level 3');

migrated.story.perks.Friendship='Good Neighbor';
const money=migrated.money;
assert.equal(migrated.completeRequest('Mara'),true);
assert.equal(migrated.bag.carrot,5);
assert.equal(migrated.money-money,75,'Good Neighbor adds 25% request gold');
assert.equal(migrated.story.friends.Mara,2);
assert.equal(migrated.renown(),1);
assert.equal(migrated.completeRequest('Mara'),false,'requests cannot be claimed twice');

migrated.story.perks.Mining='Prospector';
migrated.energy=100;
const stone=migrated.bag.stone;
migrated.dig(5,{copper:1});
assert.equal(migrated.bag.stone,stone+1);
assert.equal(migrated.bag.copper,1);

migrated.character={...migrated.character,name:'Juniper',appearance:'girl',palette:'river',accessory:'cap',tint:0xcad8e6};
migrated.settings={...migrated.settings,reducedMotion:true};
migrated.saveFarm();
const persisted=JSON.parse(storage.getItem('hearthwood-farm-v1'));
assert.equal(persisted.character.name,'Juniper');
assert.equal(persisted.settings.reducedMotion,true);

const reloaded=game(persisted);
assert.equal(reloaded.story.perks.Farming,'Harvest Moon');
assert.equal(reloaded.story.requests.Mara,8);
assert.equal(reloaded.story.friends.Mara,2);
assert.equal(reloaded.story.depth,1);
assert.equal(reloaded.character.name,'Juniper');
assert.equal(reloaded.character.appearance,'girl');
assert.equal(reloaded.settings.reducedMotion,true);
console.log('progression and title profile smoke tests passed');

// Exercise game-level integration, not only the isolated economy rules.
const richer=game({day:31,money:900,bag:{wood:100,stone:100,copper:10,hay:6,tomatoSeed:5,milk:2},story:{seed:'tomato'},plots:[['20,44',{kind:'tomato',crop:true,age:6,wet:true,fertilized:true}]]});
const tomato=richer.plots.get('20,44');
assert.equal(richer.harvest(tomato),'tomato');
assert.equal(richer.bag.tomato,2);
assert.equal(tomato.crop,true,'a perennial remains planted after harvest');
assert.equal(tomato.age,3,'regrowth takes three watered days');
assert.equal(tomato.fertilized,false);
assert.equal(richer.saleFor(4).key,'tomatoSeed');
assert.equal(richer.inventoryLayout.length,63);
assert.equal(richer.story.farm.stats.harvest,2);
Object.assign(richer,{insideHome:false,player:{x:18*32,y:45*32},terrain:()=> 'farm',redrawFarmBuildings(){},drawFarmObject(){},repaintFenceNeighbors(){},cancelFarmPlacement(){this.farmPlacement=null;}});
richer.removed.add('18,42'); // no naturally generated resource blocks this test.
richer.farmPlacement='fence';
assert.equal(richer.placeFarmAt({x:18*32+16,y:42*32+16}),true);
assert.equal(richer.story.farm.objects['18,42'].type,'fence');
assert.equal(richer.bag.wood,99);
richer.farmPlacement='remove';richer.placeFarmAt({x:18*32+16,y:42*32+16});
assert.equal(richer.story.farm.objects['18,42'],undefined);
const stable=farm.makeBuilding(richer.story.farm,'barn',18,38,29);
const animal=farm.buyAnimal(richer.story.farm,stable,'cow',31,'Daisy');
farm.feedAnimal(animal,richer.bag,31);
richer.story.farm.objects['21,44']={type:'sprinkler'};
richer.shipped.tomato=2;
richer.insideHome=true;richer.currentRoom='YOUR HOUSE';richer.sleeping=true;richer.showEarningsReport=()=>{};
richer.nextDay();
assert.equal(richer.day,32);
assert.equal(tomato.age,4);
assert.equal(tomato.wet,true,'sprinklers water crops at dawn');
assert.equal(animal.product,1);
assert.equal(richer.story.farm.stats.shipped,2);
assert.equal(richer.pendingReport.total,72);
assert.equal(richer.shipped.tomato,0);
const persistedExpanded=JSON.parse(storage.getItem('hearthwood-farm-v1'));
const reopened=game(persistedExpanded);
assert.equal(reopened.story.farm.animals[0].name,'Daisy');
assert.equal(reopened.story.farm.buildings[0].type,'barn');
assert.equal(reopened.plots.get('20,44').age,4);
assert.equal(reopened.bag.tomatoSeed,5);
console.log('Farm scene integration: regrowth, sale mapping, placement, construction, nightly shipping, livestock and save migration passed.');
