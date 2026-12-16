import Phaser from 'phaser';
import { TILE, WORLD_W, WORLD_H } from './constants.js';
import { titleElement } from './title.js';
import { Story } from './story.js';
import { Interiors } from './interiors.js';
import { Shipping } from './shipping.js';
import { Residents } from './residents.js';
import { Controls } from './controls.js';
import { Terrain } from './terrain.js';
import { Scenery } from './scenery.js';
import { Weather } from './weather.js';
import { Skills } from './skills.js';
import { Journal } from './journal.js';
import { Building } from './building.js';
import { Mining } from './mining.js';
import { Farming } from './farming.js';
import { GameAudio } from './audio.js';
import { Inventory } from './inventory.js';
import { Characters } from './characters.js';
import { Minimap } from './map.js';
import { Persistence } from './persistence.js';

export class WorldScene extends Phaser.Scene {
  constructor() {
    super('World');
  }

  preload(){
    const woodsAtlas=import.meta.glob('../pixel_16_woods v2 free/**/*.png',{eager:true,query:'?url',import:'default'});
    this.load.image('woods-terrain',woodsAtlas['../pixel_16_woods v2 free/pixel_16_woods v2 free/free_pixel_16_woods.png']);
    const scenery=import.meta.glob(['../TileSet_V2.png','../Pixel_Interiors/**/*.png','../Cute_Fantasy_Free/**/Outdoor_Decor_Free.png'],{eager:true,query:'?url',import:'default'});
    this.load.image('new-terrain',scenery['../TileSet_V2.png']);
    this.load.image('new-interior',scenery['../Pixel_Interiors/Pixel_Interiors/Interior.png']);
    this.load.image('new-decor',scenery['../Cute_Fantasy_Free/Cute_Fantasy_Free/Outdoor decoration/Outdoor_Decor_Free.png']);

    const uploads=import.meta.glob('../pixil-frame-0 - 2026-12-11T094304.286.png',{eager:true,query:'?url',import:'default'});
    const sheets=import.meta.glob('../character-spritesheet*.png',{eager:true,query:'?url',import:'default'});
    for(const [key,n] of Object.entries({base:2,axe:3,hoe:4,pickaxe:5,water:6,sword:7})){
      this.load.image('character-'+key,sheets['../character-spritesheet ('+n+').png']);
    }
    this.load.image('farm-tree-new',uploads['../pixil-frame-0 - 2026-12-11T094304.286.png']);
    const files=import.meta.glob(['../Cozy_Lands_Basic_v1.25/**/*.png'],{eager:true,query:'?url',import:'default'});
    const art={"radish-0":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Crops/radish_01.png","radish-1":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Crops/radish_02.png","radish-2":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Crops/radish_03.png","radish-3":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Crops/radish_04.png","held-0":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Items/Tool/axe.png","held-1":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Items/Tool/pickaxe.png","held-2":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Items/Tool/hoe.png","held-3":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Items/Tool/kettle.png","held-4":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Items/Seeds/radish.png","item-wood":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Items/Products/wood.png","item-stone":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Items/Products/stone.png","item-radish":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Items/Products/radish.png","house-1":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Buildings/house_01.png","house-2":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Buildings/house_02.png","trees":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Objects/Nature/tree.png","rocks":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Objects/Mineral/stone.png","flower":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Objects/Nature/flower_b.png","grass-a":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Objects/Nature/grass_a.png","grass-b":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Objects/Nature/grass_b.png","grass-c":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Objects/Nature/grass_c.png","ground-grass":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Terrain/Tilesets/Grass/grass01.png","ground-soil":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Terrain/Tilesets/Soil/soil.png","ground-water":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Terrain/Tilesets/Water/water.png"};
    for(const [key,path] of Object.entries(art))this.load.image(key,files[path]);
  }
  create() {
    // Arcade Physics defaults to canvas dimensions, not the map dimensions.
    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);
    this.vegetation=new Map();this.swaying=new Set();
    this.initFarm();this.sound.volume=this.settings.masterVolume;
    this.makeTreeTextures();
    this.makeNatureTextures();
    this.makeCharacterAssets();this.makeRoots();
    this.makeCharacterAnimations();
    this.doorTargets=[];
    this.drawWorld();this.restoreShop();if(this.story.shed)this.buildShed();

    this.player = this.add.container(52*TILE, 35*TILE);
    this.drawPlayer(this.player);
    this.physics.add.existing(this.player);
    this.player.body.setSize(18, 15).setOffset(-9, 12);
    this.player.body.setCollideWorldBounds(true);
    this.player.body.setMaxVelocity(310, 310);
    this.player.body.setDrag(0.001, 0.001);
    this.player.body.setDamping(true);

    this.physics.add.collider(this.player, this.solidGroup);

    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    this.cameras.main.setZoom(1.25);this.cameras.main.roundPixels=true;

    // Optional read-only landscape tour for checking the real streamed scene.
    if(window.hearthwoodLaunch?.mode==='landscape'){
      this.landscape=true;
      this.input.enabled=false;
      this.player.setVisible(false);
      this.physics.world.pause();
      const camera=this.cameras.main;
      camera.stopFollow();
      const views=[['North terraces',53,15],['Lake shore',140,25],['Forest road',63,77],['East pass',76,23]];
      const host=document.getElementById('game');
      const bar=titleElement('div','');
      bar.style.cssText='position:absolute;bottom:6px;left:0;width:100%;display:flex;justify-content:center;flex-wrap:wrap;gap:4px;z-index:12';
      const frame=(name,x,y)=>{
        this.streamChunks(x*TILE,y*TILE);
        camera.centerOn(x*TILE,y*TILE);
        document.querySelector('.brand-subtitle').textContent=name;
      };
      for(const view of views){
        const btn=titleElement('button','title-action',view[0]);
        btn.style.cssText='width:auto;padding:5px;font-size:10px;min-height:28px';
        btn.onclick=()=>frame(...view);
        bar.append(btn);
      }
      const exit=titleElement('button','title-action','Title');
      exit.style.cssText='width:auto;padding:5px;font-size:10px;min-height:28px';
      exit.onclick=()=>location.assign(location.pathname);
      bar.append(exit);host.append(bar);
      document.getElementById('boot-status')?.remove();
      frame(...views[0]);
      return;
    }
    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SHIFT');
    this.input.keyboard.on('keydown-X',event=>{
      if(this.insideHome||event.repeat||this.shippingPanel?.style.display==='block'||this.inventoryPanel?.style.display==='block'||this.homePanel?.style.display==='flex')return;
      this.sitting=!this.sitting;this.playEffect('click');
      if(this.sitting)this.player.body.setVelocity(0,0);
    });
    this.input.keyboard.on('keydown-Q',event=>{
      if(this.insideHome||event.repeat||this.shippingPanel?.style.display==='block'||this.inventoryPanel?.style.display==='block'||this.homePanel?.style.display==='flex'||this.time.now<(this.toolReady||0))return;
      this.toolReady=this.time.now+420;
      this.sitting=false;this.picking=false;this.swingTool='sword';this.swingUntil=this.time.now+420;this.playEffect('strike');
    });

    this.streamChunks();
    this.createMinimap();
    this.createFarmUI();this.initJournal();
    this.createHome();
    this.createShippingBox();
    this.createEarningsReport();
    if(this.pendingReport)this.showEarningsReport();
    this.doorHint=this.add.text(0,0,'',{fontFamily:'Silkscreen, monospace',fontSize:'11px',color:'#fff0c8',backgroundColor:'#40372b',padding:{x:6,y:4}}).setOrigin(.5,1).setDepth(12000).setVisible(false);
    this.createMobileControls();
    this.tileCursor = this.add.graphics().setDepth(10000);
    
    this.input.keyboard.on('keydown-G', () => { this.showGrid = !this.showGrid; this.gridGraphic.setVisible(this.showGrid); });
    this.gridGraphic = this.add.graphics().setDepth(-90).setVisible(false);
    this.gridGraphic.lineStyle(1,0xffffff,0.13);
    for(let x=0;x<=WORLD_W;x+=TILE) this.gridGraphic.lineBetween(x,0,x,WORLD_H);
    for(let y=0;y<=WORLD_H;y+=TILE) this.gridGraphic.lineBetween(0,y,WORLD_W,y);
    // F3 toggles collision outlines without changing the normal game view.
    this.input.keyboard.on('keydown-F3', (event) => {
      event.preventDefault();
      const world = this.physics.world;
      if (!world.debugGraphic) world.createDebugGraphic();
      else world.drawDebug = !world.drawDebug;
      if (world.debugGraphic) { world.debugGraphic.setVisible(world.drawDebug); if (!world.drawDebug) world.debugGraphic.clear(); }
    });
    if(window.hearthwoodLaunch?.mode==='new'&&!this.story.welcomed)this.farmWelcome();
  }


  update() {
    if(this.landscape)return;
    if(this.book?.open){
      this.player.body.setVelocity(0,0);
      for(const p of this.residents||[])p.sprite.play('idle-base-down',true);
      return;
    }
    this.atmosphere();
    if(this.story.soilTrial?.count===20&&!this.story.cottagePlan&&!this.insideHome&&!this.pendingReport&&
      this.inventoryPanel.style.display!=='block'&&this.shippingPanel?.style.display!=='block'&&this.firstChapter()==='ruins'){
      this.showRuins();return;
    }
    this.updateDayCycle(this.game.loop.delta);
    if(this.insideHome&&this.residents?.length)this.moveResidents(Math.min(this.game.loop.delta,80));
    const body = this.player.body;
    if(this.sleeping||this.pendingReport||this.dialogPanel?.style.display==='block'){body.setVelocity(0,0);return;}
    const running=this.keys.SHIFT.isDown;
    const speed = running ? 310 : 150;
    body.setMaxVelocity(speed,speed);
    let vx = 0, vy = 0;
    if (this.keys.A.isDown || this.keys.LEFT.isDown || this.mobileKeys?.left) vx -= speed;
    if (this.keys.D.isDown || this.keys.RIGHT.isDown || this.mobileKeys?.right) vx += speed;
    if (this.keys.W.isDown || this.keys.UP.isDown || this.mobileKeys?.up) vy -= speed;
    if (this.keys.S.isDown || this.keys.DOWN.isDown || this.mobileKeys?.down) vy += speed;
    if (vx && vy) { vx *= 0.7071; vy *= 0.7071; }
    if(vx||vy)this.sitting=false;
    if(this.shippingPanel?.style.display==='block'||this.inventoryPanel?.style.display==='block'||this.homePanel?.style.display==='flex'){vx=0;vy=0;}
    if(this.time.now<(this.swingUntil||0)){vx=0;vy=0;}
    body.setAcceleration(0,0);
    const locked=this.time.now<(this.swingUntil||0)||this.shippingPanel?.style.display==='block'||this.inventoryPanel?.style.display==='block'||this.homePanel?.style.display==='flex'||this.sitting;
    const blend=1-Math.exp(-Math.min(this.game.loop.delta,50)/55);
    body.setVelocity(locked?0:Phaser.Math.Linear(body.velocity.x,vx,blend),locked?0:Phaser.Math.Linear(body.velocity.y,vy,blend));
    if(vx||vy){
      if(this.time.now>(this.nextStep||0)&&Math.hypot(body.velocity.x,body.velocity.y)>20){this.nextStep=this.time.now+(running?220:340);this.playEffect(running?'run':'step');}
      const nextDust=this.time.now>(this.nextDust||0);
      if(nextDust){
        this.nextDust=this.time.now+(running?95:150);
        const dust=this.add.graphics().setDepth(this.player.y-1).setPosition(this.player.x-Phaser.Math.Between(-5,5),this.player.y+27);
        dust.fillStyle(running?0xd2c08d:0xbca979,0.45).fillEllipse(0,0,running?7:5,running?3:2);
        this.tweens.add({targets:dust,alpha:0,scale:1.8,duration:280,ease:'Quad.easeOut',onComplete:()=>dust.destroy()});
      }
    }
    this.animatePlayer(Math.abs(body.velocity.x)>8?body.velocity.x:0,Math.abs(body.velocity.y)>8?body.velocity.y:0);if(this.noticeUntil&&this.time.now>this.noticeUntil){this.farmNotice.textContent='';this.noticeUntil=0;}
    this.player.setDepth(this.insideHome?10003:this.player.y+22);
    if(this.insideHome){this.doorHint?.setVisible(false);return;}
    const p=this.input.activePointer,w=this.cameras.main.getWorldPoint(p.x,p.y),d=this.interactionAt(w);
    this.doorHint.setVisible(!!d);if(d)this.doorHint.setPosition(d.x,d.y-24).setText(d.label+(d.shipping?' · Sell':d.building?' · Enter':''));
    this.updateVegetation(body.velocity.x,body.velocity.y);
    this.streamChunks();
    if(this.refreshMap && this.time.now>(this.nextMapUpdate||0)){this.refreshMap();this.nextMapUpdate=this.time.now+100;}
    if(this.time.now>(this.nextCursorUpdate||0)){this.updateTileCursor();this.nextCursorUpdate=this.time.now+50;}
  }
}

// Install once at module load. Keep class methods non-enumerable and reject collisions.
const systems = [
  Story,
  Interiors,
  Shipping,
  Residents,
  Controls,
  Terrain,
  Scenery,
  Weather,
  Skills,
  Journal,
  Building,
  Mining,
  Farming,
  GameAudio,
  Inventory,
  Characters,
  Minimap,
  Persistence,
];
for (const system of systems) {
  const methods = Object.getOwnPropertyDescriptors(system.prototype);
  delete methods.constructor;
  for (const name of Object.keys(methods)) {
    if (Object.hasOwn(WorldScene.prototype, name)) {
      throw new Error('Duplicate scene method ' + name + ' in ' + system.name);
    }
  }
  Object.defineProperties(WorldScene.prototype, methods);
}
