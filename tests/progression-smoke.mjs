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
assert.equal(normalized.character.name,'River Stone has');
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

const newcomer=game();
Object.assign(newcomer,{book:{open:false},inventoryPanel:{style:{}},journal(page,note){this.message=note;}});
assert.ok(newcomer.settlingTip().includes('hoe'));
newcomer.talkToNPC('Mara',[]);
const greeting=newcomer.message;
newcomer.talkToNPC('Mara',[]);
assert.equal(newcomer.story.friends.Mara,1);
assert.deepEqual(newcomer.story.activeRequests,{});
const choices=new Map();
newcomer.conversation(['Mara'],greeting,()=>({setAttribute(){}}),(label,act)=>choices.set(label,act));
choices.get('How can I help?')();
assert.equal(newcomer.story.activeRequests.Mara,true);
newcomer.day=2;
newcomer.talkToNPC('Mara',[]);
assert.ok(newcomer.message!==greeting);
assert.equal(newcomer.story.friends.Mara,2);
newcomer.talkToNPC('Elias',[]);
assert.ok(!newcomer.story.cottagePlan);
newcomer.day=4;
newcomer.talkToNPC('Elias',[]);
const resumed=game(JSON.parse(storage.getItem('hearthwood-farm-v1')));
assert.ok(resumed.story.cottagePlan);
assert.ok(resumed.story.activeRequests.Mara);
resumed.bag.carrot=3;
assert.ok(resumed.completeRequest('Mara'));
assert.ok(!resumed.story.activeRequests.Mara);
const sprite={x:0,y:0,setVisible(on){this.visible=on;},play(key){this.animation=key;}};
resumed.player.x=180;resumed.dayMinute=540;
resumed.residents=[{sprite,hint:{setVisible(){}},start:6,end:18,left:-20,right:20,wait:0,dir:1}];
resumed.moveResidents(50);
assert.ok(sprite.x>0);
assert.equal(sprite.animation,'walk-base-right');
resumed.dayMinute=1080;
resumed.moveResidents(50);
assert.equal(sprite.visible,false);
console.log('resident and onboarding checks passed');

const ui=game();
const nodes=[];
class Element {
  constructor(){this.style={};this.classList={toggle:(_,on)=>this.talking=on};}
  setAttribute(){}
  focus(){}
  showModal(){this.open=true;}
  replaceChildren(){nodes.length=0;}
  append(el){nodes.push(el);el.isConnected=true;}
}
const doc={createElement:()=>new Element()};
const SceneUI=new Function('Phaser','localStorage','document',moduleSource+';return WorldScene')(Phaser,storage,doc);
Object.setPrototypeOf(ui,SceneUI.prototype);
Object.assign(ui,{book:new Element(),input:{keyboard:{}},inventoryPanel:{style:{}}});
const visible=()=>nodes.map(el=>el.textContent).join(' ');
ui.journal();
assert.ok(!visible().includes('Restore carpentry'));
assert.ok(visible().includes('All pages'));
ui.book.open=false;
ui.talkToNPC('Mara',[]);
assert.ok(ui.book.talking);
assert.ok(!visible().includes('Skills'));
nodes.find(el=>el.textContent==='How can I help?').onclick();
assert.ok(visible().includes('Three carrots'));
ui.journal();
assert.ok(!ui.book.talking);
assert.ok(visible().includes('Market basket'));
assert.ok(!visible().includes('River survey'));
ui.story.cottagePlan=true;
ui.journal();
assert.ok(visible().includes('Honey oak'));
console.log('dialogue and journal screen checks passed');

function welcomeScene(reducedMotion){
  const scene=game();
  Object.setPrototypeOf(scene,SceneUI.prototype);
  const sprite={setOrigin(){return this;},setScale(){return this;},setTint(){return this;},setDepth(){return this;},play(key){this.anim=key;},destroy(){this.dead=true;}};
  const book=new Element();
  book.classList.add=()=>{};
  book.replaceChildren=(...items)=>nodes.splice(0,nodes.length,...items);
  book.close=()=>{book.open=false;};
  scene.character.name='Willow';
  scene.settings.reducedMotion=reducedMotion;
  Object.assign(scene,{book,player:{x:1,y:1,setDepth(){}},playerArt:{play(){}},input:{keyboard:{}},
    cameras:{main:{centerOn(){}}},add:{sprite:()=>sprite},tweens:{killTweensOf(){},add(t){scene.motion=t;}}});
  scene.farmWelcome();
  assert.ok(book.open);
  assert.ok(visible().includes('Willow'));
  assert.equal(scene.input.enabled,false);
  return scene;
}
const intro=welcomeScene(false);
assert.equal(intro.motion.duration,1500);
nodes[2].onclick();
assert.ok(visible().includes('overnight'));
nodes[2].onclick();
assert.ok(visible().includes('20 radish seeds'));
nodes[2].onclick();
assert.ok(visible().includes('Start farming'));
nodes[2].onclick();
assert.equal(intro.book.open,false);
assert.equal(intro.inventoryLayout[intro.selected],2);
assert.equal(intro.bag.seeds,20);
const returning=game(JSON.parse(storage.getItem('hearthwood-farm-v1')));
assert.ok(returning.story.welcomed);
assert.ok(returning.story.firstPlant);
const skipped=welcomeScene(true);
assert.equal(skipped.motion,undefined);
nodes[3].onclick();
assert.ok(skipped.story.welcomed);
assert.ok(!skipped.story.firstPlant);
assert.equal(skipped.book.open,false);
console.log('farm welcome and skip checks passed');
