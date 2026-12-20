// Touch layout and input helpers: no Phaser-specific dependencies.
export function touchLayout(query, coarse, narrow){
  return !!(query==='portrait'||query==='landscape'||query==='1'||coarse||narrow);
}
export function cameraZoom(width,height,indoor=false){
  if(indoor) return Math.max(.54,Math.min(1.5,width/500,height/390));
  return Math.max(.75,Math.min(1.18,Math.min(width,height)/414));
}
export function joystickVector(x,y,radius){
  const length=Math.hypot(x,y);
  if(length<radius*.17)return {x:0,y:0};
  const scale=Math.min(1,length/radius)/length;
  return {x:x*scale,y:y*scale};
}
export function inventoryTap(layout,pick,index){
  if(!Number.isInteger(index)||index<0||index>=layout.length)return {pick,swapped:false};
  if(pick===null||pick===undefined)return {pick:layout[index]==null?null:index,swapped:false};
  if(pick===index)return {pick:null,swapped:false};
  if(layout[pick]==null)return {pick:layout[index]==null?null:index,swapped:false};
  [layout[pick],layout[index]]=[layout[index],layout[pick]];
  return {pick:null,swapped:true};
}
export function setupTouchLayout(){
  const preview=new URLSearchParams(location.search).get('mobile');
  const mobile=touchLayout(preview,matchMedia('(pointer: coarse)').matches,matchMedia('(max-width: 760px)').matches);
  document.body.classList.toggle('touch-layout',mobile);
  if(preview==='portrait'||preview==='landscape')document.body.dataset.mobilePreview=preview;
  return mobile;
}
export const mobileMethods={
  viewportZoom(inside=false){
    return this.touchMode?cameraZoom(this.scale.width,this.scale.height,inside):inside?1.5:1.25;
  },
  resetTouchInput(){
    this.mobileVector={x:0,y:0};this.mobileStickId=null;this.mobileUse=false;
    if(this.mobileKnob)this.mobileKnob.style.transform='translate(-50%,-50%)';
    this.mobileUseButton?.classList.remove('pressed');
  },
  touchBlocked(){
    return this.sleeping||!!this.pendingReport||this.book?.open||this.inventoryPanel?.style.display==='block'||this.dialogPanel?.style.display==='block';
  },
  mobileUseAction(){
    if(this.touchBlocked())return;
    if(this.farmPlacement){
      if(this.mobilePlacementTarget)this.confirmMobilePlacement();
      else this.notice('Tap a tile to preview your build.');
      return;
    }
    if(this.insideHome){
      const p=this.nearestResident;
      if(this.currentRoom?.startsWith('FARM ')){this.activeFarmBuilding=Number(this.currentRoom.split(' ')[1]);this.journal('Building');return;}
      if(p&&this.nearResident(p)){this.talkToNPC(p.who,p.words);return;}
      if(this.currentRoom==='MINE LIFT'&&this.tunnels?.length){const distance=t=>Math.abs(this.player.x+1000-t.x);this.tunnels.reduce((a,b)=>distance(a)<=distance(b)?a:b).choose();return;}
      if(this.currentRoom==='YOUR HOUSE'&&Math.hypot(this.player.x+1145,this.player.y+1037)<105){this.sleepAtHome();return;}
      this.notice('Tap a room object to interact, or use Exit.');
      return;
    }
    this.useToolAtFacing();
  },
  mobileInteract(){
    if(this.touchBlocked())return;
    if(this.insideHome){this.leaveHome();return;}
    const nearest=this.doorTargets.filter(d=>Math.hypot(this.player.x-d.x,this.player.y+18-d.y)<105)
      .sort((a,b)=>Math.hypot(this.player.x-a.x,this.player.y+18-a.y)-Math.hypot(this.player.x-b.x,this.player.y+18-b.y))[0];
    if(nearest?.shipping){this.openShipping();return;}
    if(nearest?.building){this.enterHome(nearest.label);return;}
    if(this.isFarmPondNear?.()){this.journal('Fish');return;}
    this.mobileUseAction();
  },
  toggleInventory(open=!this.inventoryPanel||this.inventoryPanel.style.display!=='block'){
    if(open&&(this.book?.open||this.pendingReport||this.sleeping))return;
    this.resetTouchInput();this.cancelFarmPlacement();
    this.inventoryPick=null;
    this.inventoryPanel.style.display=open?'block':'none';
    if(!open&&this.shippingPanel)this.shippingPanel.style.display='none';
    this.refreshInventorySelection?.();
  },
  refreshInventorySelection(){
    if(!this.touchInventoryUI)return;
    const pick=this.inventoryPick;
    const id=pick!=null?this.inventoryLayout[pick]:null;
    if(id==null)this.inventoryPick=null;
    const sale=id!=null?this.saleFor(id):null,shipping=this.shippingPanel?.style.display==='block';
    this.touchInventoryUI.label.textContent=id==null?'Tap an item, then tap a destination.':this.itemNames[id]+(shipping&&sale?' · ready to ship':' · tap another slot to move');
    for(const el of [...this.bagSlots,...this.inventoryHot])el.classList.toggle('inventory-picked',Number(el.dataset.inventorySlot)===this.inventoryPick);
    this.touchInventoryUI.one.hidden=this.touchInventoryUI.all.hidden=!shipping||!sale;
    this.touchInventoryUI.clear.hidden=id==null;
  },
  tapInventory(index){
    if(this.inventoryPanel.style.display!=='block')return;
    const result=inventoryTap(this.inventoryLayout,this.inventoryPick,index);
    this.inventoryPick=result.pick;
    if(index<9)this.selected=index;
    if(result.swapped)this.saveFarm();
    this.refreshFarmUI();
  },
  refreshTouchHUD(){
    if(!this.touchHud)return;
    const id=this.inventoryLayout[this.selected],name=id==null?'Empty':this.itemNames[id];
    this.touchHud.toolLabel.textContent=name;
    this.touchHud.toolIcon.hidden=id==null;if(id!=null)this.touchHud.toolIcon.src=this.itemIcons[id];
    this.touchHud.energy.textContent='E '+this.energy;
    this.touchHud.energyTrack.style.width=Math.max(0,this.energy)+'%';
    this.touchHud.money.textContent=this.money+' G';
    this.touchHud.interact.textContent=this.insideHome?'Exit':'Interact';
    this.refreshInventorySelection();
  },
  refreshMobileClock(){
    if(this.touchHud)this.touchHud.clock.textContent=this.clockLabel.textContent.replace(/ · (Dawn|Daylight|Dusk|Night)$/,'');
  },
  createTouchControls(){
    if(!this.touchMode)return;
    const host=document.getElementById('game');
    const make=(tag,cls,label)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(label)el.textContent=label;if(tag==='button')el.type='button';return el;};
    const button=(cls,label,action)=>{const b=make('button',cls,label);b.onclick=action;return b;};
    const header=make('div','touch-header');
    const info=make('div','touch-status');
    const clock=make('div','touch-clock');
    const stats=make('div','touch-stats'),money=make('span','touch-gold'),energy=make('span','touch-energy');
    const track=make('span','touch-energy-track'),fill=make('span','touch-energy-fill');track.append(fill);stats.append(money,energy,track);info.append(clock,stats);
    const nav=make('div','touch-header-buttons');
    const menuButton=button('touch-square','Menu',()=>toggleMenu());menuButton.setAttribute('aria-expanded','false');
    const mapButton=button('touch-square','Map',()=>{host.classList.toggle('touch-map-open');mapButton.setAttribute('aria-expanded',String(host.classList.contains('touch-map-open')));});mapButton.setAttribute('aria-expanded','false');
    const inventoryButton=button('touch-square','Bag',()=>{toggleMenu(false);this.toggleInventory();});
    nav.append(mapButton,inventoryButton,menuButton);header.append(info,nav);
    const menu=make('div','touch-menu');menu.hidden=true;
    const toggleMenu=(open=menu.hidden)=>{menu.hidden=!open;menuButton.setAttribute('aria-expanded',String(open));this.resetTouchInput();};
    for(const [label,page] of [['Farm','Farm'],['Craft','Craft'],['Build','Build'],['Market','Market'],['Fish','Fish'],['Journal','Story']]){
      menu.append(button('touch-menu-btn',label,()=>{toggleMenu(false);this.toggleInventory(false);this.journal(page);}));
    }
    menu.append(button('touch-menu-btn','Install app',()=>{toggleMenu(false);window.hearthwoodInstall?.();}));
    const tools=make('div','touch-tool-dock');
    const toggle=button('touch-tool-choice','',()=>{const open=host.classList.toggle('touch-tools-open');toggle.setAttribute('aria-expanded',String(open));this.resetTouchInput();});
    toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Expand or collapse hotbar');
    const toolIcon=make('img','touch-tool-icon'),toolLabel=make('span','touch-tool-name'),arrow=make('span','touch-tool-arrow','▲');toggle.append(toolIcon,toolLabel,arrow);
    tools.append(button('touch-cycle','‹',()=>{this.selected=(this.selected+8)%9;this.refreshFarmUI();}),toggle,
      button('touch-cycle','›',()=>{this.selected=(this.selected+1)%9;this.refreshFarmUI();}));
    const controls=make('div','touch-controls');
    const stick=make('div','touch-stick');stick.setAttribute('role','group');stick.setAttribute('aria-label','Movement joystick');
    const ring=make('div','touch-stick-ring');const knob=make('div','touch-stick-knob');this.mobileKnob=knob;
    const marks=make('div','touch-stick-marks','✦');stick.append(ring,marks,knob);
    const change=e=>{
      const r=stick.getBoundingClientRect(),radius=Math.min(r.width,r.height)*.35;
      const v=joystickVector(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,radius);
      this.mobileVector=v;knob.style.transform='translate(calc(-50% + '+v.x*radius+'px),calc(-50% + '+v.y*radius+'px))';
    };
    stick.addEventListener('pointerdown',e=>{
      e.preventDefault();if(this.touchBlocked()||this.mobileStickId!=null)return;
      this.mobileStickId=e.pointerId;stick.setPointerCapture(e.pointerId);change(e);
    });
    stick.addEventListener('pointermove',e=>{if(e.pointerId===this.mobileStickId)change(e);});
    const release=e=>{if(e.pointerId!==this.mobileStickId)return;this.mobileStickId=null;this.mobileVector={x:0,y:0};knob.style.transform='translate(-50%,-50%)';};
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(ev,release);
    const actions=make('div','touch-actions');
    const run=button('touch-small-action','Run',()=>{this.mobileRunning=!this.mobileRunning;run.classList.toggle('pressed',this.mobileRunning);run.setAttribute('aria-pressed',String(this.mobileRunning));});
    run.setAttribute('aria-pressed','false');
    const interact=button('touch-small-action','Interact',()=>this.mobileInteract());
    const action=make('button','touch-action','Use');action.setAttribute('aria-label','Use selected tool');
    this.mobileUseButton=action;
    action.addEventListener('pointerdown',e=>{
      e.preventDefault();if(this.touchBlocked())return;
      action.setPointerCapture(e.pointerId);
      this.mobileUse=!this.insideHome&&!this.farmPlacement;this.mobileUseId=e.pointerId;
      this.mobileUseAt=this.time.now+500;action.classList.add('pressed');this.mobileUseAction();
    });
    const endAction=e=>{if(e.pointerId===this.mobileUseId){this.mobileUse=false;action.classList.remove('pressed');}};
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])action.addEventListener(ev,endAction);
    actions.append(run,interact,action);controls.append(stick,actions);
    const reset=()=>this.resetTouchInput();window.addEventListener('blur',reset);document.addEventListener('visibilitychange',reset);
    this.touchHud={header,tools,controls,menu,toolLabel,toolIcon,energy,energyTrack:fill,clock,money,interact};
    host.append(header,menu,tools,controls);
    this.resetTouchInput();this.refreshTouchHUD();this.refreshMobileClock();
    const resize=()=>{reset();const camera=this.cameras.main;camera.setZoom(this.viewportZoom(this.insideHome));if(this.insideHome)camera.centerOn(-1000,-1000);else camera.centerOn(this.player.x,this.player.y);};
    this.scale.on('resize',resize);
    this.events.once('shutdown',()=>{for(const el of [header,menu,tools,controls])el.remove();this.scale.off('resize',resize);window.removeEventListener('blur',reset);document.removeEventListener('visibilitychange',reset);});
  },
  confirmMobilePlacement(){
    if(!this.mobilePlacementTarget)return;
    const target=this.mobilePlacementTarget;
    this.placeFarmAt({x:target.x*32+16,y:target.y*32+16});
    this.mobilePlacementTarget=null;
    this.farmGhost?.clear();this.updateFarmGhost();
  }
};
