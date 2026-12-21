import {SEASONS,CROPS,ITEMS,BUILDINGS,MACHINES,LANDSCAPE,SUPPLIES,ANIMALS,PROCESS,MILESTONES,seedFor,affordable,pay,footprint,buildingAt,placementError,makeBuilding,beginProcessing,collectProcessing,buyAnimal,feedAnimal,petAnimal,milestoneProgress,chooseFish} from './farm-system.js';
const TILE=32;
const titleCase = s=>s[0].toUpperCase()+s.slice(1);
const name = k=>ITEMS[k]?.name||CROPS[k]?.name||titleCase(k);
const costText=(def,bag)=>[...Object.entries(def.cost||{}).map(([k,n])=>name(k)+' '+(bag[k]||0)+'/'+n),...(def.gold?[def.gold+' G']:[])].join(' · ')||'Free';
const objDef=k=>MACHINES[k]||LANDSCAPE[k];

// Separate rendering/UI methods keep the legacy town and mines intact.
export const farmMethods={
  createCropArt(){
    for(const [kind,c] of Object.entries(CROPS)){
      if(['radish','carrot','turnip'].includes(kind))continue;
      for(let stage=0;stage<4;stage++){
        const t=this.textures.createCanvas(kind+'-'+stage,16,24),g=t.context;
        const pixel=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
        const leaf=(x,y,flip=1)=>{pixel(x,y,4,2,'#284c37');pixel(x+flip,y-1,3,2,'#55944e');pixel(x+flip,y-1,2,1,'#97bf65');};
        const stem='#396743'; const dark='#304a3b'; const fruit=c.color;
        const base=22;
        pixel(5,21,7,2,'#473e2b');
        if(stage===0){pixel(7,18,2,4,stem);leaf(3,17);leaf(8,16);t.refresh();continue;}
        const height=stage===1?7:stage===2?11: c.shape==='stalk'||c.shape==='flower'?19:c.shape==='vine'?16:10;
        pixel(7,base-height,2,height,stem);
        for(let i=0;i<Math.max(2,stage+1);i++){const y=base-3-i*3;leaf(2+i%2,y,1);leaf(9-i%2,y-1,-1);}
        const produce=(x,y,w,h)=>{pixel(x+1,y,w-2,h,dark);pixel(x,y+1,w,h-2,dark);pixel(x+1,y+1,w-2,h-2,fruit);pixel(x+2,y+1,Math.max(1,w-4),1,'#fff3c9');};
        if(stage>=2){
          if(c.shape==='leaf'){for(const [x,y] of [[3,17],[7,15],[9,18],[5,19],[6,13]]){pixel(x,y,5,4,dark);pixel(x+1,y,4,3,fruit);pixel(x+2,y,2,1,'#b7d489');}}
          else if(c.shape==='fruit'){produce(2,15,13,8);pixel(6,13,4,3,stem);pixel(6,17,1,5,'#b87338');pixel(10,17,1,4,'#b87338');}
          else if(c.shape==='root'){produce(5,17,7,7);}
          else if(c.shape==='flower'){produce(3,2,11,10);pixel(6,5,5,4,'#6e4c31');pixel(7,6,2,2,'#b48139');}
          else if(c.shape==='stalk'){produce(4,9,5,10);produce(9,13,5,8);pixel(4,12,2,8,stem);}
          else {produce(3,14,5,5);if(stage===3){produce(9,10,5,6);produce(8,17,5,5);}}
        }
        t.refresh();
      }
    }
  },
  farmIcon(key){
    this.farmIconCache??={};if(this.farmIconCache[key])return this.farmIconCache[key];
    if(CROPS[key]){const src=this.textures.get(key+'-3').getSourceImage(),canvas=document.createElement('canvas');canvas.width=src.width;canvas.height=src.height;canvas.getContext('2d').drawImage(src,0,0);return this.farmIconCache[key]=canvas.toDataURL();}
    const cv=document.createElement('canvas');cv.width=cv.height=24;const g=cv.getContext('2d'),c=ITEMS[key]?.color||'#ae9973';
    const r=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
    if(['perch','trout','carp','pike','char','oyster'].includes(key)){
      r(4,9,14,7,'#293e40');r(5,8,11,9,c);r(16,6,5,13,c);r(5,10,2,2,'#242938');r(8,9,4,2,'#fff6d9');
    }else if(key==='egg'){r(9,4,7,3,c);r(6,7,13,11,c);r(9,18,7,3,c);r(8,8,3,6,'#fff8e8');}
    else if(key==='milk'||key==='oil'){r(9,3,7,4,'#6b776b');r(7,7,11,14,'#554d3d');r(8,8,9,12,c);r(9,9,2,9,'#ffffff99');}
    else if(['jam','pickles','compost'].includes(key)){r(5,6,14,15,'#574937');r(6,8,12,12,c);r(4,4,16,4,'#b49c76');r(8,11,8,5,'#f5e3bd');}
    else{r(4,8,16,13,'#473b33');r(5,7,14,12,c);r(6,8,11,2,'#ffffff88');r(8,11,1,7,'#59493955');r(15,11,1,7,'#59493955');}
    return this.farmIconCache[key]=cv.toDataURL();
  },
  initFarmExpansion(){
    const host=document.getElementById('game');
    this.farmViews=new Map();this.farmBuildings=new Map();
    this.farmGhost=this.add.graphics().setDepth(11999);
    this.farmToolbar=document.createElement('div');this.farmToolbar.className='farm-placement';this.farmToolbar.hidden=true;
    this.farmToolbar.innerHTML='<div><strong></strong><small></small></div><div class="placement-buttons"><button class="placement-confirm" type="button" hidden>Place</button><button class="placement-cancel" type="button">Cancel · Esc</button></div>';
    this.farmToolbar.querySelector('.placement-cancel').onclick=()=>this.cancelFarmPlacement();
    this.farmConfirm=this.farmToolbar.querySelector('.placement-confirm');this.farmConfirm.onclick=()=>this.confirmMobilePlacement();
    host.append(this.farmToolbar);
    const button=document.createElement('button');button.className='farm-open';button.textContent='Farm · B';button.onclick=()=>this.journal('Farm');host.append(button);
    this.input.keyboard.on('keydown-B',e=>{if(!e.repeat){this.cancelFarmPlacement();this.journal('Farm');}});
    this.input.keyboard.on('keydown-ESC',()=>this.cancelFarmPlacement());
    this.events.once('shutdown',()=>{this.farmToolbar.remove();button.remove();});
    this.redrawFarmBuildings();for(const k of Object.keys(this.story.farm.objects))this.drawFarmObject(k);
  },
  farmClear(x,y,type){
    const key=x+','+y;
    if(this.terrain(x,y)!=='farm'||this.resources.has(key)||this.story.tiles[key]||this.inShed(x,y))return false;
    // The old house, shipping crate and entrance route are reserved.
    if(x>=44&&x<=53&&y>=26&&y<=34)return false;
    const p=this.plots.get(key);
    if(type==='grass')return !!p&&!p.crop;
    if(p)return false;
    // Resources in unloaded chunks are also deterministic, so the preview cannot build on them.
    const n=((x*73856093 ^ y*19349663)>>>0)%101;
    if(!this.removed.has(key)&&Math.hypot(x-48,y-30)>5&&Math.hypot(x-52,y-35)>5&&(n%13===0||n%17===0))return false;
    return true;
  },
  farmPlacementError(type,x,y){
    if(this.insideHome)return 'Go outside to place this.';
    if(Math.hypot(this.player.x/32-x,this.player.y/32-y)>9)return 'Walk closer to the site.';
    if(type==='remove'){
      const b=buildingAt(this.story.farm,x,y),obj=this.story.farm.objects[x+','+y];
      if(!b&&!obj)return 'Select a farm object to remove.';
      if(b&&(this.story.farm.animals.some(a=>a.home===b.id)||Object.values(b.storage||{}).some(n=>n>0)))return 'Empty the building before removing it.';
      if(obj?.work)return 'Collect the machine’s output before removing it.';
      return '';
    }
    let def=BUILDINGS[type]||objDef(type);
    if(def?.w&&Math.hypot(this.player.x/32-(x+def.w/2),this.player.y/32-(y+def.h/2))>9)return 'Walk closer to the site.';
    return placementError(this.story.farm,type,x,y,(a,b,t)=>this.farmClear(a,b,t),[Math.floor(this.player.x/32),Math.floor((this.player.y+18)/32)],this.bag,this.money);
  },
  startFarmPlacement(type){
    if(this.insideHome){this.journal('Farm','Go outside to build.');return;}
    this.book.close();this.resetTouchInput();this.mobilePlacementTarget=null;this.farmPlacement=type;this.farmToolbar.hidden=false;this.farmConfirm.hidden=!this.touchMode;this.farmConfirm.disabled=true;
    this.farmToolbar.querySelector('strong').textContent=type==='remove'?'Remove / reclaim':(BUILDINGS[type]||objDef(type)).name;
    this.farmToolbar.querySelector('small').textContent=this.touchMode?'Tap a tile, then press Place':'Click a tile to place · Esc to cancel';this.farmToolbar.querySelector('.placement-cancel').textContent=this.touchMode?'Cancel':'Cancel · Esc';
    this.tileCursor?.setVisible(false);
  },
  cancelFarmPlacement(){
    this.farmPlacement=null;this.mobilePlacementTarget=null;this.farmGhost?.clear();if(this.farmToolbar)this.farmToolbar.hidden=true;
    if(!this.insideHome)this.tileCursor?.setVisible(true);
  },
  updateFarmGhost(){
    if(!this.farmPlacement)return;
    if(this.touchMode&&!this.mobilePlacementTarget){this.farmGhost.clear();this.farmConfirm.disabled=true;this.farmToolbar.querySelector('small').textContent='Tap a tile to preview placement';return;}
    const p=this.input.activePointer,w=this.cameras.main.getWorldPoint(p.x,p.y),x=this.touchMode?this.mobilePlacementTarget.x:Math.floor(w.x/32),y=this.touchMode?this.mobilePlacementTarget.y:Math.floor(w.y/32);
    const def=BUILDINGS[this.farmPlacement]||objDef(this.farmPlacement)||{};
    const b=this.farmPlacement==='remove'?buildingAt(this.story.farm,x,y):null;
    const [a,c,ww,hh]=b?[b.x,b.y,BUILDINGS[b.type].w,BUILDINGS[b.type].h]:[x,y,def.w||1,def.h||1];
    const error=this.farmPlacementError(this.farmPlacement,x,y),g=this.farmGhost,col=error?0xe27462:0x9befaa;
    g.clear();g.fillStyle(col,.24).fillRect(a*32,c*32,ww*32,hh*32);g.lineStyle(2,col,.95).strokeRect(a*32,c*32,ww*32,hh*32);
    for(let i=1;i<ww;i++)g.lineBetween((a+i)*32,c*32,(a+i)*32,(c+hh)*32);
    for(let j=1;j<hh;j++)g.lineBetween(a*32,(c+j)*32,(a+ww)*32,(c+j)*32);
    this.farmToolbar.querySelector('small').textContent=error||(this.touchMode?'Ready · press Place':'Ready · click to confirm placement');if(this.touchMode)this.farmConfirm.disabled=!!error;
  },
  placeFarmAt(w){
    if(!this.farmPlacement)return false;
    const x=Math.floor(w.x/32),y=Math.floor(w.y/32),key=x+','+y,type=this.farmPlacement,f=this.story.farm;
    const err=this.farmPlacementError(type,x,y);
    if(err){this.notice(err);return true;}
    if(type==='remove'){
      const b=buildingAt(f,x,y),obj=f.objects[key],def=b?BUILDINGS[b.type]:objDef(obj.type);
      if(b){f.buildings=f.buildings.filter(o=>o!==b);this.redrawFarmBuildings();}
      else{delete f.objects[key];this.drawFarmObject(key);this.repaintFenceNeighbors(x,y);}
      for(const [k,n] of Object.entries(def.cost||{}))this.bag[k]=(this.bag[k]||0)+Math.floor(n/2);
      this.notice('Removed · half materials reclaimed');
    }else{
      const def=BUILDINGS[type]||objDef(type);pay(this.bag,def);this.money-=def.gold||0;
      if(BUILDINGS[type]){makeBuilding(f,type,x,y,this.day);this.redrawFarmBuildings();this.notice(def.name+' · ready in '+def.days+' day'+(def.days===1?'':'s'));}
      else if(type==='grass'){
        const view=this.plotViews.get(key);view?.cropSprite?.destroy();view?.destroy();this.plotViews.delete(key);this.plots.delete(key);
        this.notice('Meadow restored');
      }else{
        f.objects[key]={type,open:false};this.drawFarmObject(key);this.repaintFenceNeighbors(x,y);
        this.notice(def.name+' placed');
      }
      this.gain('Crafting');
    }
    this.playEffect('craft');this.saveFarm();this.refreshFarmUI();
    if(BUILDINGS[type]||type==='grass')this.cancelFarmPlacement();
    return true;
  },
  clearFarmView(view){
    if(!view)return;
    for(const o of view){if(!o.scene)continue;if(o.body)this.solidGroup.remove(o,false,false);o.destroy();}
  },
  drawFarmObject(key){
    const old=this.farmViews.get(key);this.clearFarmView(old);this.farmViews.delete(key);
    const o=this.story.farm.objects[key];if(!o)return;
    const [x,y]=key.split(',').map(Number),px=x*32,py=y*32,g=this.add.graphics().setPosition(px,py).setDepth(py+28);
    const r=(a,b,w,h,c)=>g.fillStyle(c).fillRect(a,b,w,h);
    const view=[g],solid=()=>{const z=this.add.zone(px+16,py+16,30,26);this.solidGroup.add(z);z.body.updateFromGameObject();view.push(z);};
    const type=o.type;const shadow=()=>g.fillStyle(0x263a2b,.32).fillEllipse(16,26,29,9);
    if(['fence','stoneFence','gate'].includes(type)){
      const stone=type==='stoneFence',base=stone?0x677576:0x815039,light=stone?0xb6b9ad:0xc58b58,dark=0x493b32;
      const adjacent=(a,b)=>['fence','stoneFence','gate'].includes(this.story.farm.objects[(x+a)+','+(y+b)]?.type);
      const horizontal=adjacent(-1,0)||adjacent(1,0)||!adjacent(0,-1)&&!adjacent(0,1);
      shadow();
      if(o.open&&type==='gate'){r(2,3,5,23,dark);r(25,3,5,23,dark);r(4,0,5,15,light);r(5,0,17,4,base);}
      else{
        if(horizontal){r(0,8,32,5,dark);r(0,9,32,3,light);r(0,20,32,5,base);}
        if(!horizontal||adjacent(0,1)||adjacent(0,-1)){r(12,0,7,32,dark);r(13,0,4,32,base);}
        r(11,3,10,27,dark);r(12,4,8,23,base);r(13,4,3,22,light);r(10,1,12,5,light);
        if(type==='gate')r(20,12,4,4,0xe3bb65);
        solid();
      }
    }else if(['paving','mulch'].includes(type)){
      g.setDepth(-78);r(0,0,32,32,type==='paving'?0x706b61:0x9b784d);
      const colors=type==='paving'?[0x96998b,0xa8a799,0x858b81]:[0xbb8c59,0xc99b67,0x93714f];
      for(let j=0;j<4;j++)for(let i=0;i<4;i++){r(i*8+1,j*8+1,7,6,colors[(i+j*2+x+y)%3]);}
    }else if(['sprinkler','advancedSprinkler'].includes(type)){
      shadow();r(5,19,22,8,0x625e4c);r(7,18,18,6,0xa6ab9c);r(13,7,6,15,0x6f7373);r(6,7,20,5,type==='sprinkler'?0xc79a53:0xb6d7df);r(12,1,8,6,0x536b72);r(15,2,3,3,0xdce9e8);solid();
      if(this.weather()==='Rain'||this.dayMinute<420){g.fillStyle(0x8de2e5,.65).fillCircle(5,6,2).fillCircle(26,12,2).fillCircle(15,0,2);}
    }else if(MACHINES[type]){
      shadow();r(3,5,26,22,0x483b31);r(5,6,22,19,type==='loom'?0xb28b61:0x90603c);r(5,7,22,4,0xc6a471);r(7,14,18,3,0x604332);r(14,16,4,5,0xf0c16c);r(9,1,14,6,0x5b6256);r(11,1,10,3,0xb6b6a2);
      if(type==='loom'){for(let i=0;i<4;i++)r(8+i*5,8,2,14,0xe7c8a7);}
      if(type==='press')r(14,-4,3,15,0xc8c6b3);
      if(o.work){g.fillStyle(o.work.ready<=this.day?0xe5d36e:0x8acaea).fillCircle(26,2,4);}
      solid();
    }else{
      shadow();
      if(type==='planter'){r(1,14,30,14,0x633e30);r(3,14,26,9,0xb9784b);for(const [i,c] of [0xe88a9e,0xf4cf65,0xdd7191,0xa9d5df].entries()){r(4+i*7,5,5,14,0x4c814b);g.fillStyle(c).fillCircle(6+i*7,6,4);g.fillStyle(0xffe4a1).fillCircle(6+i*7,6,1);}}
      else if(type==='bench'){r(3,6,26,10,0x614431);r(4,7,24,6,0xc69865);r(1,17,30,7,0xb17d46);r(5,23,4,6,0x4d382d);r(23,23,4,6,0x4d382d);}
      else if(type==='lantern'){r(13,5,5,25,0x53392d);r(7,0,17,13,0x5a4b36);r(10,2,11,9,0xf7c568);r(12,3,7,6,0xffefac);r(6,-3,19,4,0x66523a);}
      else if(type==='barrel'){r(6,5,20,23,0x6c452c);r(8,5,16,20,0xa8784b);r(5,11,22,3,0x526867);r(5,21,22,3,0x526867);g.fillStyle(0x6ca7b5).fillEllipse(16,5,17,7);}
      else if(type==='trellis'){r(5,2,4,26,0x82593e);r(23,2,4,26,0x82593e);r(4,1,24,5,0xad8254);for(let i=0;i<4;i++){r(7+i%2*13,4+i*5,8,4,0x4c8c4e);g.fillStyle(0xe49cac).fillCircle(8+i%2*15,5+i*5,3);}}
    }
    this.farmViews.set(key,view);
  },
  repaintFenceNeighbors(x,y){for(const [a,b] of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]])if(['fence','stoneFence','gate'].includes(this.story.farm.objects[a+','+b]?.type))this.drawFarmObject(a+','+b);},
  redrawFarmBuildings(){
    for(const v of this.farmBuildings.values())this.clearFarmView(v);
    this.farmBuildings.clear();
    for(const b of this.story.farm.buildings){
      const d=BUILDINGS[b.type],x=b.x*32,y=b.y*32,w=d.w*32,h=d.h*32,ready=b.ready<=this.day;
      const g=this.add.graphics().setPosition(x,y).setDepth(y+h-3),view=[g];
      const r=(a,c,ww,hh,col)=>g.fillStyle(col).fillRect(a,c,ww,hh);
      g.fillStyle(0x263a2c,.25).fillEllipse(w/2,h-3,w+6,16);
      if(!ready){
        r(2,2,w-4,h-4,0xa78d62);g.lineStyle(3,0x694e35).strokeRect(3,3,w-6,h-6);
        for(let a=8;a<w-8;a+=18){r(a,12,4,h-24,0xbc8d59);r(a,10,9,6,0xe0b17b);}
        r(w/2-22,h/2-10,44,18,0x5f4833);r(w/2-18,h/2-7,36,12,0xd1a777);
      }else if(b.type==='pond'){
        g.setDepth(-76);g.fillStyle(0x544b3b).fillRoundedRect(0,0,w,h,18);g.fillStyle(0xa48d65).fillRoundedRect(4,4,w-8,h-8,15);g.fillStyle(0x508e97).fillRoundedRect(11,11,w-22,h-22,12);g.fillStyle(0x6ba7aa).fillRoundedRect(16,16,w-32,h-32,10);
        for(let i=0;i<9;i++){const a=17+(i*37)%(w-45),c=18+(i*19)%(h-36);r(a,c,12,2,0xa8d6c9);if(i%3===0){g.fillStyle(0x56834a).fillCircle(a+7,c+6,8);g.fillStyle(0xf0c0cb).fillCircle(a+6,c+4,3);}}
      }else if(b.type==='silo'){
        g.fillStyle(0x554737).fillRoundedRect(3,11,w-6,h-14,12);g.fillStyle(0x9e896b).fillRoundedRect(7,13,w-14,h-20,10);r(11,26,w-22,4,0x6e6d60);r(11,48,w-22,4,0x6e6d60);g.fillStyle(0x7b4539).fillEllipse(w/2,12,w-4,26);g.fillStyle(0xb96c49).fillEllipse(w/2,8,w-16,16);r(w/2-8,h-20,16,14,0x634932);
      }else{
        const roof=b.type==='barn'?0xa9503e:b.type==='coop'?0xaf8250:0x677d78,wall=b.type==='barn'?0xca8061:b.type==='coop'?0xe4c58f:0xbe986c;
        r(5,h*.36,w-10,h*.64-6,0x554432);r(8,h*.39,w-16,h*.61-10,wall);
        for(let i=12;i<w-9;i+=10)r(i,h*.42,1,h*.51,0x725a47);
        g.fillStyle(0x403b34).fillTriangle(-3,h*.4,w/2,-17,w+3,h*.4);
        g.fillStyle(roof).fillTriangle(2,h*.36,w/2,-12,w-2,h*.36);
        for(let i=1;i<6;i++){const c=-12+i*(h*.36+12)/6,a=w/2*(1-i/6);r(a,c,w-2*a,3,0x514b3c);}
        r(1,h*.36,w-2,6,0x514638);r(w/2-17,h-40,34,35,0x4b392d);r(w/2-14,h-37,28,31,0x8e633f);
        r(w/2-1,h-37,2,31,0x4e3d2b);r(w/2+7,h-23,3,4,0xe4c676);
        for(const a of [16,w-39]){r(a,h*.54,22,20,0x574638);r(a+3,h*.54+3,16,14,0x86b4b4);r(a+10,h*.54+3,2,14,0xe8d0a3);}
        r(0,h-7,w,5,0x7f6b56);
      }
      const z=this.add.zone(x+w/2,y+h/2,w-4,h-4);this.solidGroup.add(z);z.body.updateFromGameObject();view.push(z);
      this.farmBuildings.set(b.id,view);
    }
  },
  isFarmPondNear(){
    return !this.insideHome&&this.story.farm.buildings.some(b=>b.type==='pond'&&b.ready<=this.day&&
      this.player.x/32>=b.x-2&&this.player.x/32<=b.x+BUILDINGS.pond.w+2&&this.player.y/32>=b.y-2&&this.player.y/32<=b.y+BUILDINGS.pond.h+2);
  },
  useFarmAt(w){
    if(this.insideHome)return false;
    if(this.farmPlacement)return this.placeFarmAt(w);
    const x=Math.floor(w.x/32),y=Math.floor(w.y/32),key=x+','+y,f=this.story.farm;
    const b=buildingAt(f,x,y),o=f.objects[key];
    if(!b&&!o)return false;
    const def=b?BUILDINGS[b.type]:objDef(o.type);
    const near=b?Math.hypot(this.player.x/32-Math.max(b.x,Math.min(this.player.x/32,b.x+def.w)),this.player.y/32-Math.max(b.y,Math.min(this.player.y/32,b.y+def.h)))<2.5:Math.hypot(this.player.x-(x*32+16),this.player.y+18-(y*32+16))<96;
    if(!near){this.notice('Move closer.');return true;}
    if(b){if(b.ready>this.day){this.notice(def.name+' · ready in '+(b.ready-this.day)+' day(s)');return true;}
      if(b.type==='pond'){this.journal('Fish');return true;}
      if(b.type==='silo'){this.notice('Silo active · hay in your bag feeds livestock each night.');return true;}
      this.activeFarmBuilding=b.id;this.enterHome('FARM '+b.id);return true;
    }
    if(o.type==='gate'){
      if(o.open&&Math.floor(this.player.x/32)===x&&Math.floor((this.player.y+18)/32)===y){this.notice('Step clear before closing the gate.');return true;}
      o.open=!o.open;this.drawFarmObject(key);this.playEffect('door');this.saveFarm();return true;
    }
    if(PROCESS[o.type]){this.activeMachine=key;this.journal('Machine');return true;}
    if(MACHINES[o.type]){this.notice(objDef(o.type).description);return true;}
    return true;
  },

  totalFish(){return ['fish','perch','trout','carp','pike','char','oyster'].reduce((n,k)=>n+(this.bag[k]||0),0);},
  consumeFish(n){for(const k of ['fish','carp','perch','trout','pike','char','oyster']){const take=Math.min(n,this.bag[k]||0);this.bag[k]-=take;n-=take;if(!n)break;}},
  furnishFarmRoom(room,rect,block,label){
    const id=Number(room.split(' ')[1]),b=this.story.farm.buildings.find(o=>o.id===id);
    if(!b)return;
    const def=BUILDINGS[b.type];
    label(0,-91,def.name+(this.touchMode?' · Tap to manage':' · Space to manage'));
    const manage=()=>{this.activeFarmBuilding=id;this.journal('Building');};
    const plank=rect(0,-61,106,28,0x6a4731,10002).setInteractive({useHandCursor:true});rect(0,-65,97,16,0xa77b49,10003);
    plank.on('pointerdown',manage);
    if(b.type==='shed'){
      for(const x of [-155,155])for(const y of [-45,28]){
        rect(x,y,65,47,0x593e29,10002);rect(x,y-4,57,38,0xb27e4f,10003);rect(x,y,57,5,0x714931,10004);rect(x,y+1,7,8,0xf0ca72,10004);
        block(x,y,65,47);
      }
      label(0,-22,'Storage · click counter or press Space');
      return;
    }
    const animals=this.story.farm.animals.filter(a=>a.home===id);
    for(let i=0;i<4;i++){
      const x=i%2?115:-115,y=i<2?-22:51;
      rect(x,y,125,66,0x966c41,10001);rect(x,y,117,58,0xccac63,10001);
      for(let j=0;j<5;j++)rect(x-45+j*20,y-16+(j%3)*10,11,2,0xe4cc82,10002);
      rect(x,y-28,125,6,0x715031,10002);
      const a=animals[i];
      if(!a){label(x,y,'Empty stall');continue;}
      const g=this.add.graphics().setPosition(x-1000,y-1000).setDepth(10004);this.homeObjects.push(g);
      const r=(x,y,w,h,c)=>g.fillStyle(c).fillRect(x,y,w,h);
      g.fillStyle(0x674e34,.45).fillEllipse(0,19,49,12);
      if(a.type==='chicken'){
        const hen=this.add.sprite(x-1000,y-1000+18,'cozy-chicken','coop-0')
          .setOrigin(.5,.875).setScale(2).setDepth(10004);
        hen.play('cozy-chicken-idle');this.homeObjects.push(hen);
      }else{
        const sheep=a.type==='sheep',body=sheep?0xf0e7d8:0xeac9a1;
        r(-24,-14,39,29,0x6b5544);r(-22,-15,36,27,body);
        if(sheep){for(let j=0;j<6;j++){g.fillStyle(j%2?0xe4dacb:0xf7f0e4).fillCircle(-18+j*5,-11+(j%2)*9,8);}}
        else {r(-20,-10,9,13,0x745340);r(1,-14,11,10,0x745340);}
        r(10,-9,21,21,sheep?0x988c81:0xc19776);r(13,-6,16,15,sheep?0xc8b9a8:0xf0d3ac);r(24,0,9,7,0xcc9e92);r(17,-4,3,3,0x49362d);
        for(const a of [-18,-3,12])r(a,12,5,9,0x704f3e);
      }
      const hit=rect(x,y,62,48,0xffffff,10005).setAlpha(.001).setInteractive({useHandCursor:true});hit.on('pointerdown',manage);
      label(x,y+27,a.name+(a.product?' · Ready!':a.fed===this.day?' · Fed':' · Hungry')).setDepth(10006);
    }
    label(0,112,'Click an animal or press Space');
  },
  renderFarmPage(page,line,button,finish){
    const f=this.story.farm,b=this.bag,season=this.season();
    const section=(heading,description)=>{line(heading,'h2');if(description)line(description);};
    const card=(heading,description)=>{
      const el=line('','div');el.className='farm-card';
      const title=document.createElement('strong');title.textContent=heading;el.append(title);
      if(description){const p=document.createElement('p');p.textContent=description;el.append(p);}return el;
    };
    const action=(parent,label,fn,disabled=false)=>{const el=button(label,fn,disabled);parent.append(el);return el;};
    
    if(page==='Farm'){
      section('Your homestead','Build at your own pace. Construction and farm milestones are independent of the town story.');
      const summary=card('Farm ledger',this.plots.size+' tilled plots · '+f.buildings.filter(o=>o.ready<=this.day).length+' buildings · '+f.animals.length+' animals');
      action(summary,'Blueprints',()=>this.journal('Build'));
      action(summary,'Seed catalog',()=>this.journal('Market'));
      action(summary,'Workshop',()=>this.journal('Craft'));
      action(summary,'Fishing',()=>this.journal('Fish'));
      action(summary,'Livestock & storage',()=>this.journal('Ranch'));
      for(const m of MILESTONES){
        const p=milestoneProgress(f,m,this.day),done=f.claims[m.key];
        const el=card(m.title+(done?' ✓':''),m.description+' · '+Math.min(p,m.target)+'/'+m.target);
        const progress=document.createElement('progress');progress.max=m.target;progress.value=Math.min(p,m.target);el.append(progress);
        action(el,done?'Claimed':'Claim '+m.reward+' G',()=>{if(!f.claims[m.key]&&milestoneProgress(f,m,this.day)>=m.target){f.claims[m.key]=this.day;this.money+=m.reward;finish('Milestone complete!','Farm');}},done||p<m.target);
      }
      return true;
    }
    if(page==='Build'){
      section('Farm blueprints','Choose a blueprint, then click a green footprint on your farm. Buildings take time to finish. Objects can be placed repeatedly.');
      for(const [group,defs] of [['Construction',BUILDINGS],['Automation & workshop',MACHINES],['Fences, paths & decoration',LANDSCAPE]]){
        line(group,'h3');
        for(const [k,d] of Object.entries(defs)){
          const el=card(d.name,d.description+' '+(d.w?d.w+' × '+d.h+' tiles · '+d.days+' day(s)':''));
          action(el,'Place · '+costText(d,b),()=>this.startFarmPlacement(k),!affordable(b,this.money,d)||this.insideHome);
        }
      }
      button('Remove or reclaim farm objects',()=>this.startFarmPlacement('remove'),this.insideHome);
      return true;
    }
    if(page==='Ranch'){
      section('Livestock & storage','Select a finished farm building. Visit every animal daily, feed and pet it, then collect its products.');
      const hay=card('Hay supply',(b.hay||0)+' bundles · 1 per animal per day');
      action(hay,'Buy 10 hay · 45 G',()=>{if(this.money>=45){this.money-=45;b.hay+=10;finish('Hay delivered.','Ranch');}},this.money<45);
      for(const o of f.buildings){
        const d=BUILDINGS[o.type],el=card(d.name+' #'+o.id,o.ready>this.day?'Construction: '+(o.ready-this.day)+' day(s) remaining':d.description);
        if(o.ready<=this.day&&['barn','coop','shed'].includes(o.type))action(el,'Manage',()=>{this.activeFarmBuilding=o.id;this.journal('Building');});
      }
      if(!f.buildings.length)line('Build a henhouse, barn or shed to get started.');
      return true;
    }
    if(page==='Building'){
      const o=f.buildings.find(b=>b.id===this.activeFarmBuilding);
      if(!o||o.ready>this.day){line('Building unavailable.');return true;}
      const def=BUILDINGS[o.type];section(def.name+' #'+o.id,def.description);
      button('Back to livestock & storage',()=>this.journal('Ranch'));
      if(o.type==='shed'){
        for(const k of Object.keys(b).filter(k=>b[k]>0||o.storage[k]>0)){
          const el=card(name(k),(b[k]||0)+' in bag · '+(o.storage[k]||0)+' stored');
          action(el,'Store all',()=>{o.storage[k]=(o.storage[k]||0)+b[k];b[k]=0;finish('Stored.','Building');},!b[k]);
          action(el,'Take all',()=>{b[k]=(b[k]||0)+o.storage[k];o.storage[k]=0;finish('Withdrawn.','Building');},!o.storage[k]);
        }
      }else if(def.animal){
        const animals=f.animals.filter(a=>a.home===o.id);
        line(animals.length+'/'+def.capacity+' stalls filled');
        for(const k of o.type==='barn'?['cow','sheep']:['chicken']){
          const a=ANIMALS[k];button('Adopt '+a.name+' · '+a.cost+' G',()=>{if(this.money<a.cost)return;const animal=buyAnimal(f,o,k,this.day,a.name+' '+(animals.length+1));if(animal){this.money-=a.cost;finish('Welcome '+animal.name+'!','Building');}},this.money<a.cost||animals.length>=def.capacity);
        }
        for(const a of animals){
          const d=ANIMALS[a.type],el=card(a.name+' · '+d.name,'Bond '+a.bond+'/10 · '+(a.fed===this.day?'Fed':'Hungry')+' · '+(a.product||0)+' '+name(d.output)+' ready');
          action(el,'Feed hay',()=>{if(feedAnimal(a,b,this.day))finish(a.name+' is fed.','Building');},a.fed===this.day||!b.hay);
          action(el,'Pet',()=>{if(petAnimal(a,this.day))finish(a.name+' is happy.','Building');},a.pet===this.day);
          action(el,'Collect',()=>{if(a.product){b[d.output]=(b[d.output]||0)+a.product;f.stats.animals+=a.product;a.product=0;finish('Collected '+name(d.output)+'.','Building');}},!a.product);
        }
      }
      return true;
    }
    if(page==='Machine'){
      const o=f.objects[this.activeMachine];if(!o||!PROCESS[o.type])return true;
      section(MACHINES[o.type].name,MACHINES[o.type].description);
      if(o.work){line(o.work.ready<=this.day?'Ready: '+name(o.work.output):'Processing '+name(o.work.input)+' · ready tomorrow');
        button('Collect '+name(o.work.output),()=>{if(collectProcessing(o,b,this.day)){f.stats.processed++;this.drawFarmObject(this.activeMachine);finish('Collected!','Machine');}},o.work.ready>this.day);
      }else for(const [input,output] of Object.entries(PROCESS[o.type]))if(b[input]>0)button('Load '+name(input)+' → '+name(output),()=>{if(beginProcessing(o,input,b,this.day)){this.drawFarmObject(this.activeMachine);finish('Processing started.','Machine');}});
      if(!o.work&&!Object.keys(PROCESS[o.type]).some(k=>b[k]>0))line('Bring a suitable ingredient from your harvest or animals.');
      return true;
    }
    return false;
  },
  renderSeedMarket(line,button,finish){
    const b=this.bag,season=this.season(),s=this.story;
    line('Seed catalog','h2');line('Select a variety for the seed hotbar. Crops only grow in their listed seasons; out-of-season plants go dormant until their next growing season. Perennials regrow after harvest.');
    for(const [key,c] of Object.entries(CROPS)){
      const active=c.seasons.includes(season),seed=seedFor(key),cost=s.charter?Math.max(1,Math.floor(c.cost*.8)):c.cost;
      const el=line('','div');el.className='farm-card seed-card';
      const img=document.createElement('img');img.src=this.farmIcon(key);img.className='seed-icon';el.append(img);
      const title=document.createElement('strong');title.textContent=c.name+' · '+(b[seed]||0)+' seeds';el.append(title);
      const desc=document.createElement('p');desc.textContent=c.days+' watered days · '+c.seasons.map(n=>SEASONS[n]).join(', ')+(c.regrow?' · regrows in '+c.regrow+' days':'')+' · '+c.price+' G each';el.append(desc);
      for(const qty of [1,5,10])el.append(button('Buy '+qty+' · '+cost*qty+' G',()=>{if(this.money<cost*qty||!active)return;this.money-=cost*qty;b[seed]=(b[seed]||0)+qty;s.seed=key;finish('Purchased '+qty+' '+c.name+' seeds.','Market');},!active||this.money<cost*qty));
      el.append(button(s.seed===key?'Selected ✓':'Select seeds',()=>{s.seed=key;finish(c.name+' selected.','Market');},s.seed===key||!b[seed]));
      if(!active){const small=document.createElement('small');small.textContent='Seasonal stock unavailable';el.append(small);}
    }
    line('Farm supplies','h3');
    for(const [key,price] of [['hay',5],['compost',14],['bait',6]])button('Buy 5 '+name(key)+' · '+price*5+' G',()=>{if(this.money>=price*5){this.money-=price*5;b[key]+=5;finish('Supplies delivered.','Market');}},this.money<price*5);
  },
  renderFarmCraft(line,button,recipe,finish){
    line('Farm supplies & recipes','h3');
    for(const [key,d] of Object.entries(SUPPLIES))if(key!=='torch')recipe('Craft '+d.count+' '+name(key),d.cost,()=>{this.bag[key]=(this.bag[key]||0)+d.count;});
    for(const [key,c] of Object.entries(CROPS))if(!['radish','carrot','turnip'].includes(key))recipe('Save 5 '+c.name+' seeds',{[key]:2},()=>{const seed=seedFor(key);this.bag[seed]=(this.bag[seed]||0)+5;});
    line('Farm construction, sprinklers, artisan machines, fences and paths are in Blueprints.');
    button('Open blueprints',()=>this.journal('Build'));
  }
};
