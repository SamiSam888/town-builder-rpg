import fs from 'node:fs';
import assert from 'node:assert/strict';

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
const api=new Function('Phaser','localStorage',moduleSource+';return {WorldScene,normalizeProfile,loadTitleProfile,saveTitleProfile}')(Phaser,storage);
const {WorldScene,normalizeProfile,loadTitleProfile,saveTitleProfile}=api;

const normalized=normalizeProfile({
  character:{name:'  River Stone has a very long name  ',palette:'missing',accessory:'flower'},
  settings:{masterVolume:9,reducedMotion:true,weatherEffects:false,highContrast:true}
});
assert.equal(normalized.character.name,'River Stone has ');
assert.equal(normalized.character.palette,'natural');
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
  Object.assign(scene,{player:{x:0,y:0},refreshFarmUI(){},floatReward(){},notice(){}});
  return scene;
}

const migrated=game({day:8,bag:{carrot:5},story:{xp:{Farming:10}}});
assert.deepEqual(migrated.story.perks,{});
assert.deepEqual(migrated.story.requests,{});
assert.equal(migrated.level('Farming'),3);
assert.equal(migrated.character.name,'Farmer');
assert.equal(migrated.settings.weatherEffects,true);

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

migrated.character={...migrated.character,name:'Juniper',palette:'river',accessory:'cap',tint:0xcad8e6};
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
assert.equal(reloaded.settings.reducedMotion,true);
console.log('progression and title profile smoke tests passed');
