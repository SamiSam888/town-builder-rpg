import { markMineControl } from './icons.js';

export class Journal {
  initJournal(){
    const host=document.getElementById('game'),button=document.createElement('button'),d=document.createElement('dialog');
    this.book=d;
    this.journalButton=button;
    button.textContent=this.firstChapter()==='invited'?'! Mara · Journal · J':'Journal · J';
    button.style.cssText='position:absolute;left:12px;top:48%;z-index:12;background:#354a38;color:#fff1c9;border:2px solid #d3ab70;padding:8px;cursor:pointer';
    d.style.cssText='width:min(490px,82vw);max-height:74vh;background:#fff0cd;color:#402c22;border:5px solid #815635;border-radius:10px;font:15px/1.5 system-ui;padding:18px';
    host.append(button,d);
    button.onclick=()=>{this.playEffect('click');this.journal();};
    this.input.keyboard.on('keydown-J',e=>{if(!e.repeat)this.journal();});
    this.input.keyboard.on('keydown-C',e=>{if(!e.repeat)this.journal('Craft');});
    const craftButton=document.createElement('button');craftButton.textContent='Craft · C';craftButton.style.cssText=button.style.cssText+';top:calc(48% + 42px)';host.append(craftButton);craftButton.onclick=()=>this.journal('Craft');this.events.once('shutdown',()=>craftButton.remove());
    d.onclose=()=>{d.classList.remove('conversation','farm-welcome');this.fishing=null;this.fight=null;this.input.keyboard.enabled=true;this.input.enabled=true;};
    this.events.once('shutdown',()=>{d.remove();button.remove();this.ambience?.close();this.effectsContext?.close();});
    this.decor=new Map();
    for(const [id,type] of Object.entries(this.story.tiles))this.paintDecor(id,type);
    this.wind=this.add.graphics().setDepth(9500).setScrollFactor(0);
  }

  journal(page='Story',note='',person=null){
    const d=this.book,s=this.story,b=this.bag,room=this.insideHome?this.currentRoom:'';
    if(this.pendingReport||this.sleeping||this.inventoryPanel.style.display==='block')return;
    d.classList.toggle('conversation',page==='Talk');
    d.setAttribute('aria-label',page==='Talk'?'Conversation with '+person[0]:'Journal');
    if(!d.open){d.showModal();this.input.keyboard.enabled=false;this.input.enabled=false;}
    d.replaceChildren();d.scrollTop=0;
    const line=(str,tag='p')=>{const el=document.createElement(tag);el.textContent=str;d.append(el);return el;};
    const btn=(str,fn,disabled=false)=>{
      const el=line(str,'button');el.disabled=disabled;
      el.style.cssText='font:inherit;margin:3px;padding:5px 9px;border:1px solid #9b7147;border-radius:5px;cursor:pointer;background:'+(disabled?'#e7d7b7;color:#715e49':'#355541;color:#fff1cb');
      el.onclick=()=>{if(el.isConnected){this.playEffect('click');fn();}};return el;
    };
    const finish=(msg,tab=page)=>{this.saveFarm();this.refreshFarmUI();this.journal(tab,msg,person);};
    const recipe=(title,cost,act)=>{
      const entries=Object.entries(cost);
      btn(title+' · '+entries.map(([k,n])=>(b[k]||0)+'/'+n+' '+k).join(' + '),()=>{
        if(entries.some(([k,n])=>(b[k]||0)<n))return;
        for(const [k,n] of entries)b[k]-=n;
        act();
        const spent=entries.reduce((sum,[,n])=>sum+n,0);
        let refund='';
        if(this.perk('Crafting')==='Careful Hands'&&spent>=5){b[entries[0][0]]++;refund=' Careful Hands returned 1 '+entries[0][0]+'.';}
        this.playEffect('craft');this.gain('Crafting');finish(title+' complete.'+refund);
      },entries.some(([k,n])=>(b[k]||0)<n));
    };
    if(page==='Talk'){this.conversation(person,note,line,btn);d.focus();return;}
    const season=['Spring','Summer','Autumn','Winter'][this.season()];
    btn('Close ×',()=>d.close()).style.float='right';
    line(season+' '+((this.day-1)%28+1)+' · '+this.weather()+' · '+this.money+' G','strong');
    if(page!=='Story')line(['wood','stone','copper','crystal','torch','fish'].map(k=>(b[k]||0)+' '+k).join(' · ')+' · '+this.energy+' energy');
    if(page!=='Story')line(this.metals().map(k=>k+' '+b[k]).join(' · '),'div');
    if(page==='Battle'){
      const f=this.fight,heavy=(f.round+f.tier)%3===1;
      markMineControl(line(f.name+' · '+f.hp+' HP','h2'),'heart');
      line('Guarding '+Object.keys(f.loot)[0]+' · Reserve '+f.cost+' energy for mining. A finishing hit prevents retaliation.');
      if(note)line(note,'strong');
      line(heavy?'Charging! Guard to counter for 3. An unblocked charge costs '+(6+f.tier)+' energy.':'Quick swipe · 1 energy. Strike deals 2 damage. Guard blocks but only counters a charge.');
      markMineControl(btn('Strike',()=>this.battleMove(false)),'zap');markMineControl(btn('Guard',()=>this.battleMove(true)),'shield');
      btn('Retreat',()=>{this.fight=null;d.close();});
      return;
    }
    const tabs=['Story','Skills','Craft','Mines','Fish','Market','Calendar','People'];
    if(page==='Story'&&!s.style&&!s.cottagePlan&&!this.showAllPages){
      btn('People',()=>this.journal('People'));
      btn('All pages',()=>{this.showAllPages=true;this.journal();});
    }else for(const tab of tabs)btn(tab,()=>this.journal(tab),page===tab);
    if(note)line(note,'h3');
    if(page==='Story'){
      const planned=s.style||s.cottagePlan;
      line(planned?'The lantern road':this.firstChapter()==='invited'?'Chapter 1 · A note from Mara':s.soilTrial?'Chapter 1 · Proof in the soil':'Chapter 1 · Settling in','h2');
      line(!planned?this.settlingTip():!s.style?'Restore the old carpentry shack so Jun can return and help build a new store. Gather 10 wood and 6 stone and choose a finish.':
        !s.met?'Find Jun at the restored cottage in southwest town (132, 96), south of the old store. Speak to her before 18:00.':
        !s.beacon?'Jun found the old ferry bell. Craft a torch, reach mine floor 3 and bring 1 crystal and 1 torch to Elias in the Community Hall, the mayor’s office (155, 78).':
        !s.shed?'The ferry lantern shines again. Build a shed from Craft while standing on clear farmland.':
        this.renown()<3?'The road is open. Help three residents so Elias can charter a weekly river market.':
        !s.charter?'Three neighbors support the plan. Meet Elias in the mayor’s office to sign the market charter.':
        this.renown()<6?'The river market is open. Finish the remaining town requests to restore Hearthwood’s reputation.':
        'Lantern Road is bright again. Every resident has helped rebuild Hearthwood.');
      if(s.cottagePlan&&!s.style)for(const style of ['Honey oak','Blue slate','Rosewood'])recipe('Restore carpentry · '+style,{wood:10,stone:6},()=>{s.style=style;this.restoreShop();});
      if(room==='COMMUNITY HALL'&&s.met&&!s.beacon)recipe('Light the beacon • earn 80 G',{crystal:1,torch:1},()=>{s.beacon=true;this.money+=80;});
      if(room==='COMMUNITY HALL'&&s.beacon&&this.renown()>=3&&!s.charter)btn('Sign river-market charter · earn 120 G',()=>{s.charter=true;this.money+=120;finish('Elias stamped the charter. Mara now offers market prices.');});
      const active=Object.keys(s.activeRequests).filter(name=>this.requestFor(name)&&!s.requests[name]);
      if(active.length)line('Town requests','h3');
      for(const name of active){
        const q=this.requestFor(name);
        line(name+' · '+q.title+' · '+q.reward+' G','strong');
        line(this.requestReady(name)?'Ready! Return to '+name+'.':this.requestProgress(name));
      }
      btn(this.ambience?'Mute ambience':'Enable breeze sounds',()=>{this.toggleBreeze();this.journal();});
    }
    if(page==='Skills'){
      line('Skill paths','h2');
      line('At level 3, choose one permanent specialty for each skill. Your choice changes several connected systems.');
      for(const [skill,paths] of Object.entries(this.skillPaths())){
        const chosen=this.perk(skill),level=this.level(skill);
        line(skill+' · level '+level+(chosen?' · '+chosen:''),'h3');
        if(chosen)line(paths.find(([name])=>name===chosen)?.[1]||'','div');
        else if(level<3)line('Unlocks at level 3 · '+Math.max(0,10-(s.xp[skill]||0))+' actions remaining','div');
        else for(const [name,description] of paths)btn(name+' · '+description,()=>{s.perks[skill]=name;finish(name+' chosen for '+skill+'.','Skills');});
      }
    }
    if(page==='Craft'){
      line('Crafting workshop','h2');
      line('Gather materials, then select a recipe. Counts show owned / required. Crafted supplies appear in your inventory; equipment upgrades apply immediately.');
      const next=this.metals()[s.rank];
      line('Tools · '+(this.metals()[s.rank-1]||'Starter')+' · '+['1×1','1×3','3×2','3×3','5×3','5×5'][s.rank]+' hoe and watering area','h3');
      if(next)recipe('Forge '+next+' tool set',{[next]:[4,5,6,7,8][s.rank],wood:4,stone:5},()=>{
        s.rank++;
        if(room==='MINE LIFT'){this.leaveHome();this.enterHome(room);}
      });
      line('Upgrades improve all four tools together. Aim at the first tile facing down the row.');
      recipe('Make 3 torches',{wood:2,stone:1},()=>b.torch+=3);
      recipe('Make 5 radish seed packets',{radish:2},()=>b.seeds+=5);
      recipe('Make 5 carrot seed packets',{carrot:2},()=>b.carrotSeed+=5);
      recipe('Make 5 turnip seed packets',{turnip:2},()=>b.turnipSeed+=5);
      if(!s.rod)recipe('Willow rod',{wood:3},()=>s.rod=true);
      const x=Math.floor(this.player.x/32),y=Math.floor((this.player.y+18)/32),id=x+','+y;
      const indoor=['YOUR HOUSE','STUDIO','SHED'].includes(room);
      const pos=indoor?room+'|'+id:id;
      const costs=this.decorCosts();
      line('Decorate the tile under your feet. Furniture is decorative. Lift it to recover the full recipe.');
      if(s.tiles[pos])btn('Lift '+s.tiles[pos],()=>{
        for(const [key,n] of Object.entries(costs[s.tiles[pos]]))b[key]+=n;
        delete s.tiles[pos];this.paintDecor(pos);finish('Returned materials.');
      });
      else if(indoor?(x*32>=-1210&&x*32<=-822&&y*32>=-1070&&y*32<=-930):
        !room&&this.terrain(x,y)==='farm'&&!this.plots.has(id)&&!this.resources.has(id)&&!this.inShed(x,y)&&!(x>=45&&x<=52&&y>=28&&y<=33)){
        for(const [type,cost] of Object.entries(costs)){
          if(indoor&&['Torch','Hay bale','Scarecrow'].includes(type))continue;
          recipe('Place '+type,cost,()=>{s.tiles[pos]=type;this.paintDecor(pos,type);if(this.perk('Crafting')==='Artisan')this.money+=8;});
        }
      }else line('Find clear farm soil or move toward the middle of your house, studio or shed.');
      if(!s.met){if(s.style||s.cottagePlan)line('Meet Jun to unlock construction.');}
      else{
        if(!s.shed&&!this.insideHome){
          let clear=true;
          for(let i=x-2;i<=x+2;i++)for(let j=y-4;j<=y;j++){
            const key=i+','+j;
            if(this.terrain(i,j)!=='farm'||this.resources.has(key)||this.plots.has(key)||s.tiles[key]||Math.hypot(i-48,j-30)<6||Math.hypot(i-52,j-35)<3)clear=false;
          }
          if(clear)recipe('Build shed north of you',{wood:15,stone:6,copper:2},()=>{s.shed=[x,y];this.buildShed();});
          else line('Shed needs five clear tiles across and four north, away from home and spawn.');
        }
        if(!s.wing)recipe('House expansion I · north studio',{wood:20,stone:12,copper:4},()=>s.wing=true);
      }
      if(room==='SHED')for(const key of ['wood','stone',...this.metals(),'crystal']){
        line(key+' in storage · '+(s.storage[key]||0),'div');
        btn('Store all',()=>{s.storage[key]=(s.storage[key]||0)+b[key];b[key]=0;finish('Stored.');},!b[key]);
        btn('Withdraw',()=>{b[key]+=s.storage[key];s.storage[key]=0;finish('Collected.');},!s.storage[key]);
      }
    }
    if(page==='Mines'){
      const floor=s.depth+1,cost=Math.max(2,6-this.level('Mining')-(this.perk('Mining')==='Delver'?1:0));
      const region=this.mineRegion().name,condition=this.mineCondition();
      line(region+' · Floor '+floor,'h2');
      line({'Fern Hollow':'Creek costs 1 less energy.','Copper Run':'Rubble gives 2 extra stone.','Glass Grotto':'Geodes give 1 extra crystal.'}[region]);
      line(condition.name+' · '+condition.note,'h3');
      const seam=this.seam();
      line(seam.key+' • '+(seam.wait?'next vein in '+seam.wait+' floors':this.guardian()?'guarded by '+this.guardian().name:'available here'));
      line('Copper 1 · Iron 12 · Silver 28 · Cobalt 50 · Adamantite 80. Forge each tool set in Craft to unlock the next metal. Creek bypasses enemies.');
      if(seam.tier>0){
        line('Old shafts · revisit a cleared layer without advancing. Each trip costs 16 energy.');
        for(const key of this.metals().slice(0,seam.tier))btn('Recover 1 '+key,()=>{
          if(this.energy<16)return;
          this.playEffect('pick');this.energy-=16;b[key]++;finish('Recovered 1 '+key);
        },this.energy<16);
      }
      line('The mine lift saves every floor. Pick a tunnel to break through. Keep every find, even when you leave. Crystal seams open every third floor.');
      const discovery=this.mineDiscovery();
      if(discovery){
        const reward=Object.entries(discovery.loot).map(([key,n])=>n+' '+key).join(', ');
        if(s.mineFinds[discovery.floor])line('✓ Floor discovery searched · '+discovery.title,'div');
        else btn('Search '+discovery.title+' · '+discovery.cost+' energy · '+reward,()=>{
          const found=this.claimMineDiscovery();
          if(found)finish('Discovery found • '+reward,'Mines');
        },this.energy<discovery.cost);
      }
      if(!this.insideHome)btn('Ride lift • explore on foot',()=>{d.close();this.enterHome('MINE LIFT');});
      if(room==='MINE LIFT'){line('Close the journal and approach a tunnel. Click it to descend. F returns you to the surface.');return;}
      const map=line('','div');map.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(118px,100%),1fr));background:linear-gradient(#171924,#463545);padding:6px;border-radius:12px;border-radius:12px';
      const route=(name,energy,loot)=>{
        const str=Object.entries(loot).map(([k,n])=>n+' '+k).join(', ');
        const door=btn(name+' · '+energy+' energy · '+str,()=>{
          if(this.enterVein(energy,loot))return;
          this.dig(energy,loot);finish('Lift saved • '+str);
        },this.energy<energy);
        markMineControl(door,name==='Creek'?'drop':name==='Guarded'?'shield':'zap');
        door.style.cssText+=';border-radius:10px;min-width:0;font-size:13px;padding:8px;overflow-wrap:anywhere';map.append(door);
      };
      for(const option of this.routes())route(...option);
      if(this.energy<this.routes()[0][1])line('Sleep at home to restore energy.');
    }
    if(page==='Fish'){
      line('Bank fishing','h2');
      let near=false;
      for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
        const x=Math.floor(this.player.x/32)+i,y=Math.floor(this.player.y/32)+j;
        if(x>=0&&y>=0&&x<192&&y<112&&this.terrain(x,y)==='water')near=true;
      }
      if(!s.rod)line('Make a willow rod in Craft.');
      else if(!near||this.insideHome)line('Stand within two tiles of water outdoors.');
      else{
        const cost=Math.max(1,3-this.level('Fishing'));
        const half=this.perk('Fishing')==='Stillwater'?18:12;
        line('Reel in while the float crosses the green band. Misses cost no energy.');
        const strip=line('','div');strip.style.cssText='height:18px;background:linear-gradient(90deg,#537f90 '+(50-half)+'%,#88c653 '+(50-half)+'% '+(50+half)+'%,#537f90 '+(50+half)+'%);overflow:hidden';
        const float=document.createElement('div');float.style.cssText='height:18px;width:6px;background:#fff0ae';strip.append(float);
        const start=performance.now();
        const at=()=>50+48*Math.sin((performance.now()-start)/490-1.57);
        const tick=()=>{if(!d.open||!strip.isConnected)return;float.style.marginLeft=at()+'%';requestAnimationFrame(tick);};tick();
        btn('Reel in · '+cost+' energy',()=>{
          if(Math.abs(at()-50)>half){this.playEffect('miss');return finish('The fish slipped away.');}
          this.playEffect('fish');
          this.energy-=cost;b.fish+=(this.weather()==='Rain'?2:1)+(this.perk('Fishing')==='Angler'?1:0);this.gain('Fishing');finish('Catch landed! Sell it at Market.');
        },this.energy<cost);
      }
    }
    if(page==='Market'){
      line('Mara’s seed delivery','h2');
      line('Choose the variety planted by the seed slot. Carrots and turnips use their own packets. Water for three days. Sell extra produce here.'+(s.charter?' Charter prices are active: seeds cost less and produce sells for more.':''));
      for(const [key,price] of Object.entries({radish:3,carrot:6,turnip:8})){
        const seed=key==='radish'?'seeds':key+'Seed';
        const cost=s.charter?Math.max(1,Math.floor(price*.8)):price;
        for(const qty of [1,5,10])btn('Buy '+qty+' '+key+' seeds · '+cost*qty+' G',()=>{if(this.money<cost*qty)return;this.playEffect('coin');this.money-=cost*qty;b[seed]+=qty;finish('Packets delivered.');},this.money<cost*qty);
        btn(key+' × '+b[seed]+(s.seed===key?' ✓':' • select'),()=>{s.seed=key;finish('Selected '+key);},s.seed===key);line('','div');
      }
      for(const [key,price] of Object.entries({carrot:21,turnip:26,fish:16,crystal:30,copper:7,iron:16,silver:32,cobalt:55,adamantite:95})){
        const value=Math.floor(price*(s.charter?1.15:1))*b[key];
        btn('Sell '+b[key]+' '+key+' · '+value+' G',()=>{this.playEffect('coin');this.money+=value;b[key]=0;finish('Sold.');},!b[key]);
      }
    }
    if(page==='Calendar'){
      line(season+' · Year '+(1+Math.floor((this.day-1)/112)),'h2');
      const grid=line('','div');grid.style.cssText='display:grid;grid-template-columns:repeat(7,1fr);gap:3px;font-size:12px';
      for(let i=1;i<=28;i++){
        const day=this.day-(this.day-1)%28+i,cell=line(i+' '+this.weather(day),'div');
        cell.style.cssText='word-spacing:60px;text-align:center;padding:6px 0;background:'+(day===this.day?'#eab563':'#ead9b4');grid.append(cell);
      }
      line('Rain waters crops and doubles catches. Snow insulates crops but they still need water.');
    }
    if(page==='People'){
      line('Town renown · '+this.renown()+'/6'+(s.charter?' · River market chartered':''),'h2');
      for(const [who,place] of Object.entries({Mara:'Store',Jun:'Carpentry',Elias:'Mayor’s office · Community Hall',Ada:'Inn',Finn:'Fishing shack',Rowan:'Workshop'})){
        if(who==='Jun'&&!s.style)continue;
        line(who+' · '+place+' · '+(who==='Ada'?'12–23':who==='Finn'?'05–16':'06–18')+' h · '+(s.friends[who]||0)+' ♥','div');
      }
      line(['Mara','Rowan','Finn','Elias'][this.day%4]+' visits the inn 18–21 h. Re-enter when a new shift begins.');
    }
  }
}
