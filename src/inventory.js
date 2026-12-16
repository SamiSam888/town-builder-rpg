
export class Inventory {
  createFarmUI(){
    const host=document.getElementById('game');
    const panel=document.createElement('div');panel.style.cssText='position:absolute;bottom:8px;left:50%;transform:translateX(-50%);z-index:8;max-width:98%;padding:4px;color:#fff4d5;font:12px Silkscreen, monospace;text-align:center;';
    const bar=document.createElement('div');bar.style.cssText='display:grid;grid-template-columns:repeat(9,minmax(25px,44px));gap:2px;background:#453b30;padding:5px;border:2px solid #b9a582;border-radius:6px;';
    this.itemNames=['Axe','Pickaxe','Hoe','Watering can','Radish seeds','Empty','Wood','Stone','Radish','Carrot','Turnip'];
    this.itemIcons=Array.from({length:9},(_,i)=>{const src=this.textures.get(i<6?'held-'+i:['item-wood','item-stone','item-radish'][i-6]).getSourceImage();const cv=document.createElement('canvas');cv.width=src.width;cv.height=src.height;cv.getContext('2d').drawImage(src,0,0);return cv.toDataURL();});

    const tooltip=document.createElement('div');
    tooltip.style.cssText='position:fixed;z-index:10001;pointer-events:none;display:none;max-width:220px;background:#392d24;color:#fff0ce;border:2px solid #c9aa77;padding:8px 10px;box-shadow:0 4px 12px #0006;font:12px Silkscreen, monospace;';
    document.body.append(tooltip);
    for(const key of ['carrot-3','turnip-3','carrot-1','turnip-1'])
      this.itemIcons.push(this.textures.get(key).getSourceImage().toDataURL());
    this.itemNames.push('Carrot seeds','Turnip seeds',...this.extraItems().map(key=>key[0].toUpperCase()+key.slice(1)));
    const colors=['#e7a34a','#69a5c5','#bca5ec','#bc784f','#b7b9ba','#e0e5ef','#477cbf','#a75868'];
    for(const [i,key] of this.extraItems().entries()){
      const cv=document.createElement('canvas');cv.width=cv.height=24;const g=cv.getContext('2d');
      g.fillStyle='#352e2a';g.fillRect(5,7,14,12);g.fillStyle=colors[i];g.fillRect(6,6,12,12);g.fillStyle='#ffffff88';g.fillRect(7,7,7,3);
      if(key==='torch'){g.clearRect(0,0,24,24);g.fillStyle='#86532e';g.fillRect(10,9,4,13);g.fillStyle='#f28c38';g.fillRect(7,3,10,9);g.fillStyle='#ffe8a0';g.fillRect(10,4,4,6);}
      if(key==='fish'){g.clearRect(0,0,24,24);g.fillStyle=colors[i];g.fillRect(4,8,13,8);g.fillRect(17,6,4,12);g.fillStyle='#26343b';g.fillRect(6,10,2,2);}
      this.itemIcons.push(cv.toDataURL());
    }
    const descriptions=['Chop trees for wood.','Break rocks for stone.','Till soil for planting.','Water tilled soil and crops.','Plant in empty tilled soil.','','Material gathered from trees.','Material gathered from rocks.','A harvested crop.','A sweet orange root.','A purple-topped root.'];
    const hideTip=()=>{tooltip.style.display='none';};
    const showTip=(el,e)=>{
      const id=this.inventoryLayout[Number(el.dataset.inventorySlot)];
      if(id==null||this.inventoryPanel?.style.display!=='block'||e.buttons){hideTip();return;}
      tooltip.replaceChildren();
      const title=document.createElement('strong');title.textContent=this.itemNames[id];tooltip.append(title);
      const desc=document.createElement('div');desc.textContent=descriptions[id]||'Crafting or trade material.';desc.style.marginTop='4px';tooltip.append(desc);const sale=document.createElement('div');sale.textContent=this.saleFor(id)?'Sell: '+this.saleFor(id).price+' G each':'Not sellable';tooltip.append(sale);
      if(el.count.textContent){const qty=document.createElement('div');qty.textContent='Quantity: '+el.count.textContent;qty.style.marginTop='4px';tooltip.append(qty);}
      tooltip.style.display='block';tooltip.style.left=Math.max(4,Math.min(e.clientX+14,window.innerWidth-tooltip.offsetWidth-4))+'px';tooltip.style.top=Math.max(4,Math.min(e.clientY+14,window.innerHeight-tooltip.offsetHeight-4))+'px';
    };
    const slot=(i,hot)=>{
      const el=document.createElement('button');el.type='button';
      const index=hot?i:i+9;el.dataset.inventorySlot=index;
      el.style.cssText='position:relative;aspect-ratio:1;width:100%;min-width:0;padding:2px;border-radius:3px;border:2px solid #81745e;background:#a6987f;color:white;cursor:pointer;touch-action:none;';
      const img=document.createElement('img');img.style.cssText='width:85%;height:85%;object-fit:contain;image-rendering:pixelated;pointer-events:none;';el.append(img);el.icon=img;
      const count=document.createElement('span');count.style.cssText='position:absolute;bottom:1px;right:3px;font:bold 12px Silkscreen, monospace;text-shadow:1px 1px #201b17;pointer-events:none;';el.append(count);el.count=count;
      if(hot){const n=document.createElement('span');n.textContent=i+1;n.style.cssText='position:absolute;top:1px;left:3px;font:10px Silkscreen, monospace;pointer-events:none;';el.append(n);}
      el.addEventListener('pointerenter',e=>showTip(el,e));el.addEventListener('pointermove',e=>showTip(el,e));el.addEventListener('pointerleave',hideTip);
      el.addEventListener('pointerdown',e=>{
        hideTip();
        e.stopPropagation();if(this.inventoryPanel?.style.display!=='block'){if(hot){this.selected=i;this.refreshFarmUI();}return;}
        if(this.inventoryLayout[index]==null)return;
        e.preventDefault();el.setPointerCapture(e.pointerId);
        const ghost=img.cloneNode();ghost.style.cssText='position:fixed;width:38px;height:38px;pointer-events:none;z-index:10000;image-rendering:pixelated;transform:translate(-50%,-50%);';document.body.append(ghost);
        const move=ev=>{ghost.style.left=ev.clientX+'px';ghost.style.top=ev.clientY+'px';};move(e);el.style.opacity='.5';
        const finish=ev=>{el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',finish);el.removeEventListener('pointercancel',finish);ghost.remove();el.style.opacity='';if(ev.type==='pointercancel')return;const hit=document.elementFromPoint(ev.clientX,ev.clientY);if(this.shippingPanel?.style.display==='block'&&hit?.closest('[data-shipping-drop]')){this.shipInventoryItem(this.inventoryLayout[index],ev.shiftKey);return;}const target=hit?.closest('[data-inventory-slot]');if(!target)return;const to=Number(target.dataset.inventorySlot);if(to!==index){[this.inventoryLayout[index],this.inventoryLayout[to]]=[this.inventoryLayout[to],this.inventoryLayout[index]];this.saveFarm();}else if(hot)this.selected=i;this.refreshFarmUI();};
        el.addEventListener('pointermove',move);el.addEventListener('pointerup',finish);el.addEventListener('pointercancel',finish);
      });return el;
    };
    this.slots=Array.from({length:9},(_,i)=>{const el=slot(i,true);bar.append(el);return el;});
    this.farmStatus=document.createElement('div');this.farmStatus.style.cssText='padding:4px;text-shadow:1px 1px #222;';
    this.farmNotice=document.createElement('div');this.farmNotice.style.cssText='min-height:14px;color:#ffe3a5;text-shadow:1px 1px #222;';
    this.energyLabel=document.createElement('div');this.energyLabel.className='energy-side';
    this.energyText=document.createElement('div');
    const track=document.createElement('div');track.className='energy-track';
    this.energyFill=document.createElement('div');this.energyFill.className='energy-fill';track.append(this.energyFill);
    this.energyLabel.append(track,this.energyText);
    this.moneyLabel=document.createElement('div');this.moneyLabel.style.cssText='position:absolute;left:12px;top:46px;z-index:6;background:#302b23ed;color:#f7d77c;border:2px solid #bca77b;padding:6px;font-size:12px;pointer-events:none;';host.append(this.moneyLabel);
    this.clockLabel=document.createElement('div');this.clockLabel.className='game-clock';
    this.dayShade=document.createElement('div');this.dayShade.className='day-shade';
    panel.append(this.farmNotice,bar,this.farmStatus);host.append(this.dayShade,this.clockLabel,this.energyLabel,panel);
    this.updateDayCycle(0);
    const inv=document.createElement('div');inv.style.cssText='position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);z-index:10;background:#c8b99d;border:4px solid #554735;box-shadow:0 8px 40px #0009;padding:14px;color:#382e24;font:bold 14px Silkscreen, monospace;display:none;width:min(430px,85%);box-sizing:border-box;';
    const title=document.createElement('div');title.textContent='Inventory · E / Esc to close';title.style.marginBottom='10px';inv.append(title);
    const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(9,1fr);gap:3px;';
    this.bagSlots=Array.from({length:27},(_,i)=>{const el=slot(i,false);grid.append(el);return el;});inv.append(grid);
    const label=document.createElement('div');label.textContent='Hotbar';label.style.margin='12px 0 5px';inv.append(label);
    const row=document.createElement('div');row.style.cssText=grid.style.cssText;this.inventoryHot=Array.from({length:9},(_,i)=>{const el=slot(i,true);row.append(el);return el;});inv.append(row);host.append(inv);this.inventoryPanel=inv;
    this.input.keyboard.on('keydown',e=>{if(e.repeat)return;if(/^[1-9]$/.test(e.key)){this.selected=Number(e.key)-1;this.refreshFarmUI();}if(['e','i'].includes(e.key.toLowerCase())){inv.style.display=inv.style.display==='none'?'block':'none';}if(e.key==='Escape')inv.style.display='none';if(inv.style.display==='none'){hideTip();if(this.shippingPanel)this.shippingPanel.style.display='none';}});
    this.input.keyboard.on('keydown-SPACE',event=>{
      const p=this.nearestResident;
      if(this.insideHome&&p&&this.nearResident(p)){
        if(!event.repeat)this.talkToNPC(p.who,p.words);
        return;
      }
      if(this.insideHome&&this.currentRoom==='MINE LIFT'){
        if(event.repeat||this.book.open||this.pendingReport)return;
        const distance=t=>Math.abs(this.player.x+1000-t.x);
        this.tunnels.reduce((a,b)=>distance(a)<=distance(b)?a:b).choose();
        return;
      }
      if(inv.style.display==='none'&&this.homePanel?.style.display!=='flex')this.useToolAtFacing();});
    this.input.on('pointerdown',p=>{if(p.leftButtonDown()&&inv.style.display==='none'&&this.homePanel?.style.display!=='flex')this.useTool(p);});
    this.input.on('wheel',(_p,_o,_dx,dy)=>{this.selected=(this.selected+(dy>0?1:8))%9;this.refreshFarmUI();});
    this.events.once('shutdown',()=>{panel.remove();inv.remove();tooltip.remove();this.dayShade.remove();this.clockLabel.remove();this.energyLabel.remove();this.moneyLabel.remove();this.shippingPanel?.remove();this.reportPanel?.remove();});this.refreshFarmUI();
  }
  refreshFarmUI(){
    this.syncInventoryLayout();
    this.itemNames[4]=this.story.seed+' seeds';
    const counts=[null,null,null,null,this.bag[this.seedKey()],null,this.bag.wood,this.bag.stone,this.bag.radish,this.bag.carrot,this.bag.turnip,null,null,...this.extraItems().map(key=>this.bag[key])];
    for(const group of [this.slots,this.inventoryHot,this.bagSlots])group.forEach(b=>{
      const index=Number(b.dataset.inventorySlot),id=this.inventoryLayout[index];
      b.icon.style.visibility=id==null?'hidden':'visible';if(id!=null)b.icon.src=this.itemIcons[id];
      b.setAttribute('aria-label',id==null?'Empty':this.itemNames[id]);b.count.textContent=id==null?'':counts[id]??'';
      b.style.borderColor=index===this.selected?'#fff4cd':'#81745e';b.style.background=index===this.selected?'#c9b88c':'#a6987f';
    });
    if(this.journalButton)this.journalButton.textContent=this.firstChapter()==='invited'?'! Mara · Journal · J':'Journal · J';
    this.moneyLabel.textContent='G '+this.money;
    this.energyText.textContent=this.energy+' / 100';this.energyFill.style.height=Math.max(0,this.energy)+'%';this.energyFill.style.background=this.energy<20?'#d46b4c':this.energy<45?'#d4b65c':'#82b85b';
    this.farmStatus.textContent=this.character.name+' · Day '+this.day+' · '+(this.itemNames[this.inventoryLayout[this.selected]]||'Empty')+' · E: Inventory · Sleep at home';
    if(this.story.firstPlant&&!this.insideHome){
      const plots=[...this.plots.values()];
      if(plots.some(p=>p.crop&&p.wet)||this.story.xp.Farming){
        this.story.firstPlant=false;this.saveFarm();
        this.notice('First planting complete! Water again tomorrow.');
      }else{
        const hint=plots.some(p=>p.crop)?'Water the planted tile':plots.length?'Plant radish seeds in tilled soil':'Use the hoe on grass beside the path';
        this.farmStatus.textContent=hint+' · J for help';
      }
    }
    const chapter=document.querySelector('.chapter');
    if(chapter)chapter.textContent=this.character.name.toUpperCase()+' · DAY '+this.day;
  }
  notice(s){this.farmNotice.textContent=s;this.noticeUntil=this.time.now+2600;}
}
