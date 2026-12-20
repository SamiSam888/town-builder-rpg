import assert from 'node:assert/strict';
import {CROPS,ITEMS,BUILDINGS,MACHINES,LANDSCAPE,ANIMALS,PROCESS,MILESTONES,initExpansion,seedFor,cropReady,cropFrame,growCrop,affordable,pay,footprint,buildingAt,placementError,makeBuilding,beginProcessing,collectProcessing,buyAnimal,feedAnimal,petAnimal,nightAnimals,irrigated,milestoneProgress,chooseFish} from '../src/farm-system.js';

const f=initExpansion(),bag={wood:100,stone:100,copper:10,iron:5,hay:10,milk:2,sunflower:2};
assert.equal(Object.keys(CROPS).length,14);
assert.equal(seedFor('radish'),'seeds');
assert.equal(seedFor('tomato'),'tomatoSeed');
for(const [kind,c] of Object.entries(CROPS)){
  const p={kind,crop:true,age:0,wet:true};
  for(let n=0;n<c.days;n++){assert(!cropReady(p));growCrop(p,true,c.seasons[0]);}
  assert(cropReady(p));assert.equal(cropFrame(p),3);assert.equal(p.wet,false);
  if(c.seasons.length<4){const dormant={kind,crop:true,age:1};growCrop(dormant,true,[0,1,2,3].find(x=>!c.seasons.includes(x)));assert.equal(dormant.age,1);}
}
assert.equal(footprint(10,12,5,4).length,20);
assert.equal(placementError(f,'shed',10,12,()=>true,[9,12],bag,1000),'');
assert.match(placementError(f,'shed',10,12,()=>true,[10,12],bag,1000),/footprint/);
assert.match(placementError(f,'shed',10,12,()=>false,[9,12],bag,1000),/unoccupied/);
assert.match(placementError(f,'barn',10,12,()=>true,[9,12],bag,100),/materials or gold/);
assert(affordable(bag,1000,BUILDINGS.shed));pay(bag,BUILDINGS.shed);assert.equal(bag.wood,70);
const shed=makeBuilding(f,'shed',10,12,4);
assert.equal(shed.ready,5);assert.equal(buildingAt(f,14,15),shed);assert(!buildingAt(f,15,15));
assert.match(placementError(f,'coop',12,14,()=>true,[8,8],bag,1000),/unoccupied/);
const barn=makeBuilding(f,'barn',20,25,4);
assert(!buyAnimal(f,barn,'cow',5,'Poppy'));assert(!buyAnimal(f,barn,'chicken',6,'Poppy'));
const cow=buyAnimal(f,barn,'cow',6,'Poppy'),sheep=buyAnimal(f,barn,'sheep',6,'Cloud');
assert(cow&&sheep);
assert(feedAnimal(cow,bag,6));assert(!feedAnimal(cow,bag,6));assert(petAnimal(cow,6));assert(!petAnimal(cow,6));
nightAnimals(f,bag,6);assert.equal(cow.product,1);assert.equal(sheep.product,0);
const silo=makeBuilding(f,'silo',40,30,6);assert.equal(silo.ready,7);
nightAnimals(f,bag,7);assert.equal(cow.product,2);assert.equal(sheep.product,1);
const churn={type:'churn'};
assert(beginProcessing(churn,'milk',bag,7));assert.equal(bag.milk,1);assert(!beginProcessing(churn,'milk',bag,7));
assert(!collectProcessing(churn,bag,7));assert(collectProcessing(churn,bag,8));assert.equal(bag.cheese,1);assert(!collectProcessing(churn,bag,8));
assert(!beginProcessing(churn,'sunflower',bag,8));
f.objects['30,30']={type:'sprinkler'};f.objects['40,40']={type:'advancedSprinkler'};
assert(irrigated(f,31,31));assert(!irrigated(f,32,32));assert(irrigated(f,42,42));assert(!irrigated(f,43,43));
assert.equal(milestoneProgress(f,MILESTONES.find(m=>m.key==='buildings'),4),0);
assert.equal(milestoneProgress(f,MILESTONES.find(m=>m.key==='buildings'),7),3);
assert.equal(chooseFish(3,'Rain',0.98),'oyster');assert.equal(chooseFish(3,'Clear',0.8),'char');assert.equal(chooseFish(0,'Clear',0,true),'carp');
const reloaded=initExpansion(JSON.parse(JSON.stringify(f)));
assert.equal(reloaded.animals[0].name,'Poppy');assert.equal(reloaded.animals[0].product,2);assert.equal(reloaded.buildings.length,3);
assert.deepEqual(reloaded.objects,f.objects);
for(const name of Object.keys(PROCESS))assert(MACHINES[name]);
for(const key of Object.keys(ITEMS))assert(ITEMS[key].price>0);
console.log('Farm rules: crops, seasons, currencies, construction, machines, livestock, irrigation, fishing, save persistence passed.');
