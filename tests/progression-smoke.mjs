import fs from 'node:fs';
import assert from 'node:assert/strict';

const source=fs.readFileSync(new URL('../src/main.js',import.meta.url),'utf8');
const classSource=source.slice(source.indexOf('class WorldScene'),source.indexOf('const config =')).replaceAll('import.meta','meta');
const storage={value:'',getItem(){return this.value;},setItem(_key,value){this.value=value;}};
const Phaser={Scene:class{},Math:{Clamp:(value,min,max)=>Math.max(min,Math.min(max,value))}};
const WorldScene=new Function('Phaser','localStorage',classSource+';return WorldScene')(Phaser,storage);

function game(save={}){
  storage.value=JSON.stringify(save);
  const scene=new WorldScene();
  scene.initFarm();
  Object.assign(scene,{player:{x:0,y:0},refreshFarmUI(){},floatReward(){},notice(){}});
  return scene;
}

const migrated=game({day:8,bag:{carrot:5},story:{xp:{Farming:10}}});
assert.deepEqual(migrated.story.perks,{});
assert.deepEqual(migrated.story.requests,{});
assert.equal(migrated.level('Farming'),3);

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

migrated.saveFarm();
const reloaded=game(JSON.parse(storage.value));
assert.equal(reloaded.story.perks.Farming,'Harvest Moon');
assert.equal(reloaded.story.requests.Mara,8);
assert.equal(reloaded.story.friends.Mara,2);
assert.equal(reloaded.story.depth,1);
console.log('progression smoke test passed');
