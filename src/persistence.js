import Phaser from 'phaser';
import { normalizeProfile, loadTitleProfile, applyPageSettings } from './title.js';

export class Persistence {
  initFarm(){
    this.resources=new Map();this.plotViews=new Map();this.damage=new Map();
    let save={};try{save=JSON.parse(localStorage.getItem('hearthwood-farm-v1')||'{}')||{};}catch{}
    const launch=(typeof window!=='undefined'&&window.hearthwoodLaunch?.profile)||loadTitleProfile();
    const farmProfile=normalizeProfile({character:save.character||launch.character,settings:{...(save.settings||{}),...launch.settings}});
    this.character=farmProfile.character;this.settings=farmProfile.settings;applyPageSettings(this.settings);
    this.story={rank:0,tiles:{},storage:{},seed:"radish",depth:0,friends:{},gifts:{},talk:{},xp:{},perks:{},requests:{},mineFinds:{},...save.story};
    this.story.perks=this.story.perks||{};this.story.requests=this.story.requests||{};this.story.friends=this.story.friends||{};this.story.xp=this.story.xp||{};this.story.mineFinds=this.story.mineFinds||{};
    this.story.activeRequests=this.story.activeRequests||{};
    this.story.talk=this.story.talk||{};this.story.gifts=this.story.gifts||{};
    this.damage=new Map(save.damage||[]);this.removed=new Set(save.removed||[]);this.plots=new Map(save.plots||[]);
    this.money=Math.max(0,Number(save.money)||0);this.sellItems={4:{key:'seeds',name:'Radish seeds',price:3},6:{key:'wood',name:'Wood',price:2},7:{key:'stone',name:'Stone',price:3},8:{key:'radish',name:'Radish',price:15},
      9:{key:'carrot',name:'Carrot',price:21},10:{key:'turnip',name:'Turnip',price:26},
      11:{key:'carrotSeed',name:'Carrot seeds',price:6},12:{key:'turnipSeed',name:'Turnip seeds',price:8},...Object.fromEntries(this.extraItems().map((key,i)=>[13+i,{key,name:key[0].toUpperCase()+key.slice(1),price:[3,16,30,7,16,32,55,95][i]}]))};
    this.shipped=Object.fromEntries(Object.values(this.sellItems).map(item=>[item.key,Math.max(0,Number(save.shipped?.[item.key])||0)]));this.pendingReport=save.pendingReport||null;this.bag={iron:0,silver:0,cobalt:0,adamantite:0,fish:0,copper:0,crystal:0,torch:0,carrot:0,turnip:0,carrotSeed:0,turnipSeed:0,seeds:20,wood:0,stone:0,radish:0,...save.bag};this.day=save.day||1;this.dayMinute=Number.isFinite(save.dayMinute)?Phaser.Math.Clamp(save.dayMinute,0,1439):360;this.energy=save.energy??100;this.selected=0;this.sitting=false;this.inventoryLayout=Array.isArray(save.inventoryLayout)&&save.inventoryLayout.length===36?save.inventoryLayout:[0,1,2,3,4,null,6,7,8,...Array(27).fill(null)];
    this.syncInventoryLayout();
    this.tools=[['🪓','Axe'],['⛏','Pickaxe'],['⚒','Hoe'],['💧','Watering can'],['🌱','Radish seeds'],['','Empty']];
  }
  extraItems(){return ['torch','fish','crystal','copper','iron','silver','cobalt','adamantite'];}
  syncInventoryLayout(){
    const counts={4:this.bag[this.seedKey()],6:this.bag.wood,7:this.bag.stone,8:this.bag.radish,9:this.bag.carrot,10:this.bag.turnip,...Object.fromEntries(this.extraItems().map((key,i)=>[13+i,this.bag[key]]))};
    const seen=new Set();
    this.inventoryLayout=this.inventoryLayout.map(id=>{if(id==null||seen.has(id)||!(id>=0&&id<=3||counts[id]>0))return null;seen.add(id);return id;});
    for(const id of [0,1,2,3,4,6,7,8,9,10,...this.extraItems().map((_,i)=>13+i)])if(!seen.has(id)&&(id<4||counts[id]>0)){const slot=this.inventoryLayout.indexOf(null);if(slot>=0)this.inventoryLayout[slot]=id;}
  }
  saveFarm(){this.syncInventoryLayout();try{localStorage.setItem('hearthwood-farm-v1',JSON.stringify({character:this.character,settings:this.settings,damage:[...this.damage],story:this.story,removed:[...this.removed],plots:[...this.plots],bag:this.bag,money:this.money,shipped:this.shipped,pendingReport:this.pendingReport,inventoryLayout:this.inventoryLayout,day:this.day,dayMinute:this.dayMinute,energy:this.energy}));}catch{}}
}
