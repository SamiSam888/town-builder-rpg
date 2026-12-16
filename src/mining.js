
export class Mining {
  metals(){return ['copper','iron','silver','cobalt','adamantite'];}
  seam(){
    const floor=this.story.depth+1;
    const tier=Math.min(this.story.rank,[1,12,28,50,80].filter(n=>floor>=n).length-1);
    const stride=[2,2,3,3,4][tier];
    const start=[1,12,28,50,80][tier];
    return {tier,key:this.metals()[tier],wait:(stride-(floor-start)%stride)%stride};
  }
  guardian(){
    const {tier,wait}=this.seam();
    if(wait||this.story.depth<3)return null;
    const name=['Cave bat','Moss slime','Quartz crab','Ember imp','Deep wisp'][tier];
    return {name,hp:3+tier*2,tier};
  }
  mineRegion(){
    return [
      {name:'Fern Hollow',floor:0x203d36,wall:0x38614b,light:0x9aca76},
      {name:'Copper Run',floor:0x493432,wall:0x865345,light:0xec995a},
      {name:'Glass Grotto',floor:0x2c2b4a,wall:0x534678,light:0xb29df9}
    ][Math.floor(this.story.depth/4)%3];
  }
  mineCondition(depth=this.story.depth){
    const floor=depth+1;
    return [
      {name:'Flooded Gallery',note:'Creek routes uncover 2 extra stone.',creek:2},
      {name:'Rootbound Passage',note:'A rootway offers wood and seeds from the farm above.',rootway:true},
      {name:'Unstable Shelf',note:'Rubble costs 1 more energy but holds 2 extra stone.',rubble:2,rubbleCost:1},
      {name:'Starlit Fault',note:'A small crystal geode is exposed on this floor.',geode:true}
    ][(floor-1)%4];
  }
  mineDiscovery(depth=this.story.depth){
    const floor=depth+1;
    if(floor%5)return null;
    const finds=[
      {title:'Buried supply crate',cost:3,loot:{seeds:3,torch:1},skill:'Mining'},
      {title:'Underground fishing pool',cost:4,loot:{fish:2},skill:'Fishing'},
      {title:'Abandoned miner camp',cost:4,loot:{wood:4,stone:3},skill:'Mining'}
    ];
    return {floor,...finds[(floor/5-1)%finds.length]};
  }
  claimMineDiscovery(){
    const find=this.mineDiscovery();
    if(!find||this.story.mineFinds[find.floor]||this.energy<find.cost)return null;
    this.playEffect('harvest');this.energy-=find.cost;
    for(const [key,n] of Object.entries(find.loot))this.bag[key]=(this.bag[key]||0)+n;
    this.story.mineFinds[find.floor]=this.day;
    this.gain(find.skill);this.saveFarm();this.refreshFarmUI();
    return find;
  }
  routes(){
    const cost=Math.max(2,6-this.level('Mining')-(this.perk('Mining')==='Delver'?1:0));
    const {key,tier,wait}=this.seam();
    const region=this.mineRegion().name,condition=this.mineCondition();
    const list=[['Creek',region==='Fern Hollow'?cost-1:cost,{stone:3+(condition.creek||0)}]];
    if(condition.rootway)list.push(['Rootway',cost+1,{wood:3,seeds:1}]);
    list.push(['Rubble',cost+2+(condition.rubbleCost||0),{stone:(region==='Copper Run'?7:5)+(condition.rubble||0)}]);
    if(!wait)list.push([this.guardian()?'Guarded':'Vein',cost+4+tier*2,{[key]:1}]);
    if((this.story.depth+1)%3===0||condition.geode)list.push(['Geode',cost+2,{crystal:(this.story.depth+1)%3===0?(region==='Glass Grotto'?3:2):1}]);
    return list;
  }
  enterVein(cost,loot){
    const enemy=this.guardian();
    if(!enemy||!loot[this.seam().key])return false;
    this.fight={...enemy,cost,loot,round:0,depth:this.story.depth};
    this.journal('Battle');
    return true;
  }
  battleMove(guard){
    const f=this.fight;
    if(!f||f.depth!==this.story.depth||this.energy<f.cost)return;
    const heavy=(f.round+f.tier)%3===1;
    const damage=guard?(heavy?3:0):2;
    const drain=guard?0:heavy?6+f.tier:1;
    this.playEffect(guard?'guard':'strike');f.hp-=damage;f.round++;
    if(f.hp<=0){
      this.fight=null;
      this.dig(f.cost,f.loot);
      const msg=f.name+' retreated! +1 '+Object.keys(f.loot)[0];
      if(this.insideHome&&this.currentRoom==='MINE LIFT'){
        this.book.close();this.leaveHome();this.enterHome('MINE LIFT');this.notice(msg);
      }else this.journal('Mines',msg);
      return;
    }
    this.energy=Math.max(0,this.energy-drain);this.saveFarm();this.refreshFarmUI();
    if(this.energy<f.cost){this.fight=null;this.journal('Mines','Too tired. The lift kept your floor.');return;}
    this.journal('Battle',guard?(heavy?'Counter! 3 damage.':'Blocked.'):('Hit for 2. Lost '+drain+' energy.'));
  }
  dig(cost,loot){
    if(this.energy<cost)return;
    this.playEffect('pick');this.energy-=cost;
    for(const [key,n] of Object.entries(loot))this.bag[key]=(this.bag[key]||0)+n;
    if(this.perk('Mining')==='Prospector')this.bag.stone++;
    this.story.depth++;this.gain('Mining');this.saveFarm();this.refreshFarmUI();
  }
}
