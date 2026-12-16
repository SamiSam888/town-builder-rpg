import Phaser from 'phaser';

export class Farming {
  toolArea(x,y,tool){
    const rank=this.story.rank;
    if(!rank)return;
    const side=this.facing==='left'||this.facing==='right';
    const sign=this.facing==='left'||this.facing==='up'?-1:1;
    const [width,length]=[[1,1],[1,3],[3,2],[3,3],[5,3],[5,5]][rank];
    let count=1;
    for(let i=0;i<length;i++)for(let j=-Math.floor(width/2);j<=Math.floor(width/2);j++){
      if(!i&&!j)continue;
      const a=x+(side?sign*i:j),b=y+(side?j:sign*i),key=a+','+b;
      if(this.terrain(a,b)!=='farm'||this.resources.has(key)||this.story.tiles[key]||
         (a>=45&&a<=52&&b>=28&&b<=33)||this.inShed(a,b))continue;
      const p=this.plots.get(key);
      if(tool===2&&!p)this.plots.set(key,{wet:false,crop:false,age:0});
      else if(tool===3&&p&&!p.wet)p.wet=true;
      else continue;
      const chunk=this.chunks.get(Math.floor(a/16)+','+Math.floor(b/16));
      if(chunk)for(const o of chunk)if(o.scene&&o.decoKey===key)o.destroy();
      this.drawPlot(a,b);count++;
    }
    this.notice((tool===2?'Tilled ':'Watered ')+count+' tiles.');
  }
  inShed(x,y){
    const pos=this.story.shed;
    return pos&&Math.abs(pos[0]-x)<=2&&y>=pos[1]-4&&y<pos[1];
  }

  // Original Hearthwood pixel patterns. All growth frames share a soil baseline.
  makeRoots(){
    for(const kind of ['carrot','turnip'])for(let age=0;age<4;age++){
      const texture=this.textures.createCanvas(kind+'-'+age,16,24);
      const ctx=texture.context,orange=kind==='carrot';
      const colors=['','#233f31','#478337','#a4ca4f',orange?'#813c21':'#573b68',
        orange?'#da5724':'#995da2',orange?'#ff942e':'#f2dcca',orange?'#ffd66a':'#fff7de'];
      const stamp=(rows,y)=>{
        rows.forEach((row,j)=>{
          const start=Math.floor((16-row.length)/2);
          [...row].forEach((v,x)=>{if(+v){ctx.fillStyle=colors[v];ctx.fillRect(start+x,y+j,1,1);}});
        });
      };
      const leaves=orange?
        ['00000110000','00101221010','01211321221','10221321210','01221212201','00121212110','00012121000','00001210000']:
        ['000011100000','011013210110','132113211321','123212112321','012211122210','001121221100','000012210000'];
      if(age===0)stamp(orange?['01001','03212','00120']:['11011','23132','01210'],17);
      else if(age===1)stamp(leaves.slice(-5),15);
      else{
        const root=age===2?(orange?['04440','47664','04540','00400']:['044440','475554','046640','004400']):
          (orange?['0444440','4766654','4765554','0466654','0456540','0046540','0045400','0004000']:
          ['0044444400','0457755540','4575555554','4566666664','4677666654','0466666540','0044444400','0000400000']);
        const top=21-root.length;
        stamp(leaves.slice(age===2?2:0),top-leaves.length+(age===2?2:0)+1);
        stamp(root,top);
      }
      texture.refresh();
    }
  }
  saleFor(id){
    if(id===4)return this.sellItems[{radish:4,carrot:11,turnip:12}[this.story.seed]];
    return this.sellItems[id];
  }
  seedKey(){return this.story.seed==='radish'?'seeds':this.story.seed+'Seed';}
  harvest(p){
    this.playEffect('harvest');const kind=p.kind||'radish';
    if(kind==='carrot'&&p.crop&&p.age>=3&&this.firstChapter()==='growing')this.story.soilTrial.count++;
    this.bag[kind]+=1+Math.min(2,Math.floor(this.level('Farming')/3))+(this.perk('Farming')==='Harvest Moon'?1:0);
    if(kind==='radish')this.bag.seeds++;
    if(this.perk('Farming')==='Seedkeeper')this.bag[kind==='radish'?'seeds':kind+'Seed']++;
    this.gain('Farming');p.crop=false;p.age=0;
    return kind;
  }

  drawPlot(x,y){
    const key=x+','+y,p=this.plots.get(key);if(!p)return;
    let g=this.plotViews.get(key);if(!g||!g.scene){g=this.add.graphics().setDepth(-80);g.plotKey=key;this.plotViews.set(key,g);const chunk=this.chunks.get(Math.floor(x/16)+','+Math.floor(y/16));if(chunk)chunk.push(g);}
    g.clear();const px=x*32,py=y*32;
    g.fillStyle(p.wet?0x50382a:0x89603e);g.fillRoundedRect(px+1,py+1,30,30,3);
    g.fillStyle(p.wet?0x79523a:0xb08655);for(let i=0;i<3;i++)g.fillRect(px+4,py+6+i*8,24,2);
    let crop=g.cropSprite;
    if(p.crop){
      const key=(p.kind==='turnip'||p.kind==='carrot'?p.kind:'radish')+'-'+p.age;
      if(!crop||!crop.scene){
        crop=this.add.image(px+16,py+32,key).setOrigin(.5,1).setScale(2).setDepth(-79);
        g.cropSprite=crop;
        this.chunks.get(Math.floor(x/16)+','+Math.floor(y/16))?.push(crop);
      }else crop.setTexture(key);
    }
    else if(crop&&crop.scene){crop.destroy();g.cropSprite=null;}
  }
  targetAt(w){
    const tx=Math.floor(w.x/32),ty=Math.floor(w.y/32);
    let best=null;
    if(this.inventoryLayout[this.selected]===0||this.inventoryLayout[this.selected]===1){
      for(const [key,r] of this.resources){
        if(!r.sprite.scene||r.kind!==(this.inventoryLayout[this.selected]===0?'tree':'rock'))continue;
        const s=r.sprite,b=s.getBounds();if(!b.contains(w.x,w.y))continue;
        const px=Math.floor((w.x-b.x)/b.width*s.frame.width),py=Math.floor((w.y-b.y)/b.height*s.frame.height);
        if(this.textures.getPixelAlpha(px,py,s.texture.key,s.frame.name)<16)continue;
        if(!best||s.depth>best.r.sprite.depth)best={key,r};
      }
    }
    const key=best?.key||tx+','+ty,[x,y]=key.split(',').map(Number);
    const r=this.resources.get(key);
    return {x,y,key,r,hitX:r?.body.x??x*32+16,hitY:r?.body.y??y*32+16};
  }
  useToolAtFacing(){
    const offsets={down:[0,48],up:[0,-48],left:[-48,0],right:[48,0]};
    const [dx,dy]=offsets[this.facing]||[0,48];
    this.useTool(null,{x:this.player.x+dx,y:this.player.y+dy});
  }
  useTool(pointer,worldOverride){
    if(this.pendingReport||this.insideHome||this.shippingPanel?.style.display==='block')return;
    const w=worldOverride||this.cameras.main.getWorldPoint(pointer.x,pointer.y);
    if(!worldOverride){const target=this.interactionAt(w);if(target){if(target.shipping)this.openShipping();else if(target.building)this.enterHome(target.label);return;}}
    const {x,y,key,r,hitX,hitY}=this.targetAt(w);
    if(Phaser.Math.Distance.Between(this.player.x,this.player.y+18,hitX,hitY)>80)return this.notice('Move closer.');
    if(this.time.now<(this.toolReady||0))return;this.toolReady=this.time.now+420;
    const p=this.plots.get(key),tool=this.inventoryLayout[this.selected]??5;
    if(p?.crop&&p.age>=3&&!r){
      this.sitting=false;this.swingUntil=this.time.now+420;this.swingTool=5;this.picking=true;
      const dx=hitX-this.player.x,dy=hitY-this.player.y-18;this.facing=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');
      this.time.delayedCall(210,()=>{if(!p.crop||p.age<3)return;const kind=this.harvest(p);this.drawPlot(x,y);this.saveFarm();this.refreshFarmUI();this.notice(kind==='carrot'&&this.story.soilTrial&&!this.story.cottagePlan?'Carrots · '+this.story.soilTrial.count+'/20':'Harvested '+kind);this.floatReward(hitX,hitY,'+'+kind);});
      return;
    }
    this.picking=false;if(tool>=5)return;if(r&&((r.kind==='tree'&&tool!==0)||(r.kind==='rock'&&tool!==1)))return this.notice(r.kind==='tree'?'Use your axe.':'Use your pickaxe.');
    const cost=[2,2,1,1,0][tool];if(this.energy<cost)return this.notice('Too tired. Return home to rest.');
    if(!r){
      if(this.terrain(x,y)!=='farm')return this.notice('Choose a farm tile.');
      if(x>=45&&x<=51&&y>=28&&y<=32)return this.notice('Keep the farmhouse clear.');
      if(this.inShed(x,y))return this.notice('Keep the shed clear.');if(this.story.tiles[key])return this.notice('Lift decoration in Craft.');if(tool===2&&p)return this.notice('Already tilled.');
      if(tool===3&&(!p||p.wet))return this.notice(p?'Already watered.':'Till the soil first.');
      if(tool===4&&(!p||p.crop||!this.bag[this.seedKey()]))return this.notice(!this.bag[this.seedKey()]?'No seeds left.':'Choose empty tilled soil.');
      if(tool<2)return this.notice('Nothing to clear here.');
    }
    this.sitting=false;this.swingUntil=this.time.now+420;this.swingTool=tool;
    const dx=hitX-this.player.x,dy=hitY-this.player.y-18;this.facing=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');
    this.time.delayedCall(150,()=>this.toolEffect(hitX,hitY,tool));

    if(r){
      if((r.kind==='tree'&&tool!==0)||(r.kind==='rock'&&tool!==1))return this.notice(r.kind==='tree'?'Use your axe.':'Use your pickaxe.');
      this.energy-=cost;r.hp-=[1,2,3,4,6,8][this.story.rank];this.damage.set(key,r.hp);
      if(r.hp>0){this.saveFarm();this.refreshFarmUI();this.tweens.add({targets:r.sprite,angle:3,duration:65,yoyo:true,repeat:1,onComplete:()=>{if(r.sprite.scene)r.sprite.setAngle(0);}});this.notice(Math.ceil(r.hp/[1,2,3,4,6,8][this.story.rank])+' hits left');return;}
      this.removed.add(key);this.damage.delete(key);this.resources.delete(key);this.solidGroup.remove(r.body,false,false);r.body.destroy();r.sprite.destroy();
      const item=r.kind==='tree'?'wood':'stone',amount=r.kind==='tree'?5+Math.min(4,this.level('Forestry')-1)+(this.perk('Forestry')==='Lumberjack'?2:0):3;this.gain(r.kind==='tree'?'Forestry':'Mining');this.bag[item]+=amount;
      let found='';if(r.kind==='tree'&&this.perk('Forestry')==='Forager'&&(this.day+x+y)%3===0){this.bag.seeds++;found=', +1 seed';}
      this.notice('+'+amount+' '+item+found);this.floatReward(hitX,hitY,'+'+amount+' '+item);
    }else if(this.terrain(x,y)!=='farm'){return this.notice('Choose a farm tile.');}
    else if(x>=45&&x<=51&&y>=28&&y<=32){return this.notice('Keep the farmhouse clear.');}
    else if(tool===2){if(p)return this.notice('Already tilled.');this.plots.set(key,{wet:false,crop:false,age:0});this.notice('Soil tilled.');}
    else if(tool===4){if(!p||p.crop)return this.notice('Choose empty tilled soil.');if(!this.bag[this.seedKey()])return this.notice('No seeds left.');this.bag[this.seedKey()]--;p.kind=this.story.seed;p.crop=true;p.age=0;this.notice(p.kind+' planted.');}
    else if(tool===3){if(!p)return this.notice('Till the soil first.');p.wet=true;this.notice('Watered.');}
    else if(tool===5){if(!p?.crop||p.age<3)return this.notice('Not ready to harvest.');const kind=this.harvest(p);this.notice('Harvested '+kind);}
    else return this.notice('Nothing to clear here.');
    if(!r)this.energy-=cost;
    if(tool===2||tool===3)this.toolArea(x,y,tool);
    if(this.plots.has(key)){const chunk=this.chunks.get(Math.floor(x/16)+','+Math.floor(y/16));if(chunk)for(const o of chunk)if(o.scene&&o.decoKey===key)o.destroy();}
    this.drawPlot(x,y);this.saveFarm();this.refreshFarmUI();
  }
  floatReward(x,y,label){
    const t=this.add.text(x,y-18,label,{fontFamily:'Silkscreen, monospace',fontSize:'12px',color:'#fff0b8',stroke:'#25352a',strokeThickness:3}).setOrigin(.5).setDepth(11001);
    this.tweens.add({targets:t,y:y-52,alpha:0,duration:900,ease:'Quad.easeOut',onComplete:()=>t.destroy()});
  }
  toolEffect(x,y,tool){
    this.playEffect(['axe','pick','hoe','water','plant'][tool]);
    const g=this.add.graphics().setDepth(11000);
    const color=tool===3?0x8ed5e4:tool===0?0xc49a64:tool===1?0xb9c0ae:0xe4c38a;
    
    for(let i=0;i<6;i++){g.fillStyle(color);g.fillRect(Math.cos(i*1.05)*13,Math.sin(i*1.05)*13,3,3);}
    g.setPosition(x,y);this.tweens.add({targets:g,alpha:0,scale:1.6,duration:260,onComplete:()=>g.destroy()});
  }

  nextDay(rest=true){
    if(!this.insideHome||this.currentRoom!=='YOUR HOUSE'||!this.sleeping||this.pendingReport)return;
    const items=Object.entries(this.sellItems).filter(([id,item])=>this.shipped[item.key]>0).map(([id,item])=>({id:Number(id),name:item.name,qty:this.shipped[item.key],price:item.price}));
    const total=items.reduce((sum,item)=>sum+item.qty*item.price,0);
    this.playEffect(total?'coin':'sleep');this.money+=total;for(const key of Object.keys(this.shipped))this.shipped[key]=0;this.pendingReport={day:this.day,items,total};
    this.dayMinute=rest?360:0;if(rest)this.energy=100;this.day++;for(const [key,p] of this.plots){if(p.crop&&(p.wet||this.weather(this.day-1)==='Rain'))p.age=Math.min(3,p.age+1);p.wet=false;if(this.plotViews.has(key))this.drawPlot(...key.split(',').map(Number));}
    this.saveFarm();this.refreshFarmUI();this.notice(this.day===6&&this.firstChapter()==='invited'?'Mara wants to talk · Open Journal (J)':'A new day begins. Water your crops!');this.showEarningsReport();
  }

}
