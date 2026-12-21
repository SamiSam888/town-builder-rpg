import Phaser from 'phaser';
import './style.css';
import './pwa.js';
import {mountTitleFarm} from './title-farm.js';
import {installCozyCharacters,cozyAssetMap,cozyStyle,cozyTexture,cozyAnimation,COZY_SCALE,COZY_ORIGIN} from './character-art.js';
const cozyCharacterFiles=cozyAssetMap(import.meta.glob('../Cozy_Lands_Basic_v1.25/**/Characters/**/*.png',{eager:true,query:'?url',import:'default'}));
import {mobileMethods,setupTouchLayout} from './mobile.js';
import {CROPS,ITEMS,SEASONS,seedFor,cropReady,cropFrame,growCrop,initExpansion,nightAnimals,irrigated,buildingAt,chooseFish} from './farm-system.js';
import {farmMethods} from './farm-ui.js';

/*! Pixelarticons 1.8.1 by Gerrit Halfmann, SVG paths for mine UI
 * https://github.com/halfmage/pixelarticons
 * https://registry.npmjs.org/pixelarticons/-/pixelarticons-1.8.1.tgz
MIT License

Copyright (c) 2019 Gerrit Halfmann

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
const mineIcons = {
  "heart": "M9 2H5v2H3v2H1v6h2v2h2v2h2v2h2v2h2v2h2v-2h2v-2h2v-2h2v-2h2v-2h2V6h-2V4h-2V2h-4v2h-2v2h-2V4H9V2zm0 2v2h2v2h2V6h2V4h4v2h2v6h-2v2h-2v2h-2v2h-2v2h-2v-2H9v-2H7v-2H5v-2H3V6h2V4h4z",
  "shield": "M22 2H2v12h2V4h16v10h2V2zM6 14H4v2h2v-2zm0 2h2v2h2v2H8v-2H6v-2zm4 4v2h4v-2h2v-2h-2v2h-4zm10-6h-2v2h-2v2h2v-2h2v-2z",
  "zap": "M12 1h2v8h8v4h-2v-2h-8V5h-2V3h2V1zM8 7V5h2v2H8zM6 9V7h2v2H6zm-2 2V9h2v2H4zm10 8v2h-2v2h-2v-8H2v-4h2v2h8v6h2zm2-2v2h-2v-2h2zm2-2v2h-2v-2h2zm0 0h2v-2h-2v2z",
  "drop": "M13 2h-2v2H9v4H7v4H5v6h2v2h2v2h6v-2h2v-2h2v-6h-2V8h-2V4h-2V2zm0 2v4h2v4h2v6h-2v2H9v-2H7v-6h2V8h2V4h2z"
};
function markMineControl(el,key){
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  svg.style.cssText='width:24px;height:24px;vertical-align:middle;margin-right:4px';
  path.setAttribute('fill','currentColor');path.setAttribute('d',mineIcons[key]);
  svg.append(path);el.prepend(svg);
}

const TILE = 32;
const WORLD_W = 192 * TILE;
const WORLD_H = 112 * TILE;

const PROFILE_KEY='hearthwood-profile-v1';
const CHARACTER_PALETTES=[
  {id:'natural',name:'Natural',tint:0xffffff,color:'#d8b27b'},
  {id:'fern',name:'Fern',tint:0xb9dfba,color:'#6f9a72'},
  {id:'river',name:'River',tint:0xb9dbef,color:'#6597b5'},
  {id:'ember',name:'Ember',tint:0xf2b596,color:'#b96345'}
];
const CHARACTER_APPEARANCES=[{id:'boy',name:'Brown hair'},{id:'girl',name:'Red hair'}];
const CHARACTER_ACCESSORIES=[
  {id:'none',name:'None',mark:'·'},
  {id:'cap',name:'Work cap',mark:'▰'},
  {id:'flower',name:'Wildflower',mark:'✿'},
  {id:'bandana',name:'Bandana',mark:'◆'}
];
const DEFAULT_PROFILE={
  character:{name:'Farmer',appearance:'boy',palette:'natural',tint:0xffffff,accessory:'none'},
  settings:{masterVolume:.65,reducedMotion:false,weatherEffects:true,highContrast:false}
};
function normalizeProfile(value={}){
  const rawCharacter=value.character||{},rawSettings=value.settings||{};
  const palette=CHARACTER_PALETTES.find(option=>option.id===rawCharacter.palette)||CHARACTER_PALETTES[0];
  const accessory=CHARACTER_ACCESSORIES.some(option=>option.id===rawCharacter.accessory)?rawCharacter.accessory:'none';
  const name=String(rawCharacter.name||'Farmer').trim().slice(0,16).trim()||'Farmer';
  return {
    character:{name,appearance:rawCharacter.appearance==='girl'?'girl':'boy',palette:palette.id,tint:palette.tint,accessory},
    settings:{
      masterVolume:Phaser.Math.Clamp(Number(rawSettings.masterVolume??DEFAULT_PROFILE.settings.masterVolume),0,1),
      reducedMotion:!!rawSettings.reducedMotion,
      weatherEffects:rawSettings.weatherEffects!==false,
      highContrast:!!rawSettings.highContrast
    }
  };
}
function readStoredJson(key){
  try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}
}
function loadTitleProfile(){
  const profile=readStoredJson(PROFILE_KEY)||{};
  const farm=readStoredJson('hearthwood-farm-v1')||{};
  return normalizeProfile({
    character:farm.character||profile.character,
    settings:{...(farm.settings||{}),...(profile.settings||{})}
  });
}
function saveTitleProfile(profile){
  localStorage.setItem(PROFILE_KEY,JSON.stringify(normalizeProfile(profile)));
}
function applyPageSettings(settings){
  if(typeof document==='undefined')return;
  document.body.classList.toggle('high-contrast',!!settings.highContrast);
  document.body.classList.toggle('reduced-motion',!!settings.reducedMotion);
}
function titleElement(tag,className,text=''){
  const element=document.createElement(tag);
  if(className)element.className=className;
  if(text)element.textContent=text;
  return element;
}
function showTitleScreen(){
  document.getElementById('boot-status')?.remove();
  document.body.classList.add('title-open');
  const host=document.getElementById('game');
  host.replaceChildren();
  const overlay=titleElement('section','title-screen');
  overlay.setAttribute('aria-label','Hearthwood title screen');
  host.append(overlay);
  const stopPanorama=mountTitleFarm(overlay);
  let profile=loadTitleProfile();
  applyPageSettings(profile.settings);
  const hasSave=()=>!!readStoredJson('hearthwood-farm-v1');
  const action=(label,handler,kind='')=>{
    const button=titleElement('button','title-action '+kind,label);
    button.type='button';button.onclick=handler;return button;
  };
  const shell=(eyebrow,title,description,home=false)=>{
    overlay.querySelector('.title-card')?.remove();
    overlay.classList.toggle('title-home',home);
    const card=titleElement('div','title-card'+(home?' title-home-card':''));
    card.append(titleElement('div','title-eyebrow',eyebrow),titleElement('h1','title-logo',title),titleElement('p','title-description',description));
    overlay.append(card);return card;
  };
  return new Promise(resolve=>{
    const launch=mode=>{
      profile=normalizeProfile(profile);saveTitleProfile(profile);applyPageSettings(profile.settings);
      if(mode==='new')localStorage.removeItem('hearthwood-farm-v1');
      stopPanorama();document.body.classList.remove('title-open');overlay.remove();
      resolve({mode,profile});
    };
    const home=()=>{
      const card=shell('A HOMESTEAD ADVENTURE','HEARTHWOOD','A little land. A new life.',true);
      const menu=titleElement('div','title-menu');
      menu.append(
        action('Continue',()=>launch('continue'),'primary'),
        action('New Game',creator),
        action('Settings',settings),
        action('Install app',()=>window.hearthwoodInstall?.())
      );
      const continueButton=menu.firstElementChild;
      if(!hasSave()){
        // The first meaningful action is New Game on a fresh install.
        continueButton.hidden=true;
        continueButton.disabled=true;
        menu.children[1].classList.add('primary');
      }
      card.append(menu,titleElement('p','title-hint',hasSave()?'Your farm is waiting.':'Create your first farmer.'));
    };
    const creator=()=>{
      const card=shell('NEW BEGINNING','CREATE YOUR FARMER','Choose a name and look. You can see these details in the world and throughout the journal.');
      const form=titleElement('div','creator-layout');
      const preview=titleElement('div','character-preview');
      const drawPreview=()=>{
        const palette=CHARACTER_PALETTES.find(option=>option.id===profile.character.palette)||CHARACTER_PALETTES[0];
        const sprite=titleElement('span','preview-cozy-sprite');
        const accessory=titleElement('span','preview-cozy-accessory',CHARACTER_ACCESSORIES.find(option=>option.id===profile.character.accessory)?.mark||'');
        sprite.style.backgroundImage='url("'+cozyCharacterFiles[cozyStyle(profile.character.appearance)+'_idle']+'")';
        sprite.dataset.palette=palette.id;
        accessory.dataset.accessory=profile.character.accessory;
        preview.replaceChildren(sprite,accessory,titleElement('strong','preview-name',profile.character.name||'Farmer'));
      };
      const controls=titleElement('div','creator-controls');
      const nameLabel=titleElement('label','title-field','Name');
      const nameInput=titleElement('input','title-input');
      nameInput.maxLength=16;nameInput.value=profile.character.name;nameInput.autocomplete='off';
      nameInput.oninput=()=>{profile.character.name=nameInput.value.slice(0,16);drawPreview();};
      nameLabel.append(nameInput,titleElement('small','field-help','1–16 characters'));
      const picker=(label,options,key)=>{
        const wrap=titleElement('fieldset','choice-field');wrap.append(titleElement('legend','',label));
        const row=titleElement('div','choice-row');
        for(const option of options){
          const button=action(option.name,()=>{
            profile.character[key]=option.id;
            if(key==='palette')profile.character.tint=option.tint;
            pickerButtons.forEach(item=>item.classList.toggle('selected',item.dataset.value===option.id));
            drawPreview();
          },'choice');
          button.dataset.value=option.id;
          button.classList.toggle('selected',profile.character[key]===option.id);
          row.append(button);
        }
        const pickerButtons=[...row.children];wrap.append(row);return wrap;
      };
      controls.append(nameLabel,picker('Appearance',CHARACTER_APPEARANCES,'appearance'),picker('Palette',CHARACTER_PALETTES,'palette'),picker('Accessory',CHARACTER_ACCESSORIES,'accessory'));
      form.append(preview,controls);card.append(form);
      if(hasSave())card.append(titleElement('p','new-game-warning','Starting will replace the current farm save. Your settings remain.'));
      const buttons=titleElement('div','title-menu horizontal');
      buttons.append(action('Back',home),action(hasSave()?'Replace Save & Begin':'Begin',()=>{
        profile.character.name=nameInput.value.trim().slice(0,16);
        if(!profile.character.name){nameInput.setCustomValidity('Enter a name.');nameInput.reportValidity();return;}
        launch('new');
      },'primary'));
      card.append(buttons);drawPreview();nameInput.focus();
    };
    const settings=()=>{
      const card=shell('OPTIONS','SETTINGS','Changes are saved for both new and existing farms.');
      const panel=titleElement('div','settings-panel');
      const volume=titleElement('label','setting-row');
      volume.append(titleElement('span','','Volume '+Math.round(profile.settings.masterVolume*100)+'%'));
      const slider=titleElement('input','title-slider');slider.type='range';slider.min='0';slider.max='1';slider.step='.05';slider.value=profile.settings.masterVolume;
      slider.oninput=()=>{profile.settings.masterVolume=Number(slider.value);volume.firstElementChild.textContent='Volume '+Math.round(profile.settings.masterVolume*100)+'%';};
      volume.append(slider);panel.append(volume);
      for(const [key,label,help] of [
        ['reducedMotion','Reduced motion','Still title scenery, less vegetation movement and fewer weather particles.'],
        ['weatherEffects','Weather particles','Show rain, snow, leaves, and wind.'],
        ['highContrast','High contrast','Increase interface and focus contrast.']
      ]){
        const row=titleElement('label','setting-row check-row');
        const input=titleElement('input','');input.type='checkbox';input.checked=profile.settings[key];
        input.onchange=()=>{profile.settings[key]=input.checked;applyPageSettings(profile.settings);};
        const copy=titleElement('span','setting-copy');copy.append(titleElement('strong','',label),titleElement('small','',help));
        row.append(input,copy);panel.append(row);
      }
      card.append(panel);
      const buttons=titleElement('div','title-menu horizontal');
      buttons.append(action('Back',home),action('Save Settings',()=>{profile=normalizeProfile(profile);saveTitleProfile(profile);applyPageSettings(profile.settings);home();},'primary'));
      card.append(buttons);
    };
    home();
  });
}

class WorldScene extends Phaser.Scene {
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
    for(const key of ['boy_idle','boy_walk','girl_idle','girl_walk','girl_chop','girl_mine','girl_hoe','girl_water']){
      this.load.image(key,cozyCharacterFiles[key]);
    }
    this.load.image('farm-tree-new',uploads['../pixil-frame-0 - 2026-12-11T094304.286.png']);
    const files=import.meta.glob(['../Cozy_Lands_Basic_v1.25/**/*.png'],{eager:true,query:'?url',import:'default'});
    const art={"radish-0":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Crops/radish_01.png","radish-1":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Crops/radish_02.png","radish-2":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Crops/radish_03.png","radish-3":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Crops/radish_04.png","held-0":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Items/Tool/axe.png","held-1":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Items/Tool/pickaxe.png","held-2":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Items/Tool/hoe.png","held-3":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Items/Tool/kettle.png","held-4":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Items/Seeds/radish.png","item-wood":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Items/Products/wood.png","item-stone":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Items/Products/stone.png","item-radish":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Items/Products/radish.png","house-1":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Buildings/house_01.png","house-2":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Buildings/house_02.png","trees":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Objects/Nature/tree.png","rocks":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Objects/Mineral/stone.png","flower":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Objects/Nature/flower_b.png","grass-a":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Objects/Nature/grass_a.png","grass-b":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Objects/Nature/grass_b.png","grass-c":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Objects/Nature/grass_c.png","ground-grass":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Terrain/Tilesets/Grass/grass01.png","ground-soil":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Terrain/Tilesets/Soil/soil.png","ground-water":"../Cozy_Lands_Basic_v1.25/Cozy Lands - Asset Pack - Basic pack/Terrain/Tilesets/Water/water.png"};
    for(const [key,path] of Object.entries(art))this.load.image(key,files[path]);
    this.load.image('cozy-chicken',files[Object.keys(files).find(path=>path.endsWith('/Animals/Chicken/chicken_idle01.png'))]);
  }
  create() {
    this.touchMode=!!window.hearthwoodTouch;
    // Arcade Physics defaults to canvas dimensions, not the map dimensions.
    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);
    this.vegetation=new Map();this.swaying=new Set();
    this.initFarm();this.sound.volume=this.settings.masterVolume;
    this.makeTreeTextures();
    this.makeNatureTextures();
    this.makeCharacterAssets();this.makeRoots();this.createCropArt();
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
    this.cameras.main.setZoom(this.viewportZoom());this.cameras.main.roundPixels=true;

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
    this.createFarmUI();this.initJournal();this.initFarmExpansion();
    this.createHome();
    this.createShippingBox();
    this.createEarningsReport();
    if(this.pendingReport)this.showEarningsReport();
    this.doorHint=this.add.text(0,0,'',{fontFamily:'Silkscreen, monospace',fontSize:'11px',color:'#fff0c8',backgroundColor:'#40372b',padding:{x:6,y:4}}).setOrigin(.5,1).setDepth(12000).setVisible(false);
    this.createTouchControls();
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

  farmWelcome(){
    const d=this.book,{x,y}=this.player;
    const still=this.settings.reducedMotion;
    const mara=this.createCharacterSprite(x+(still?64:258),y+22,'girl','left')
      .setDepth(y+23);
    this.player.setDepth(y+22);
    this.facing='right';
    this.playCharacter(this.playerArt,'idle-base-right');
    this.cameras.main.centerOn(x,y);
    const arrival=[this.playerArt,this.playerShadow,this.playerAccessory].filter(Boolean);
    if(!still){
      this.cameras.main.fadeIn(550);
      for(const part of arrival)part.x=112;this.playCharacter(this.playerArt,'walk-base-left');
      this.tweens.add({targets:arrival,x:0,duration:1000,onComplete:()=>this.playCharacter(this.playerArt,'idle-base-right')});
    }
    this.input.keyboard.enabled=false;this.input.enabled=false;
    const pages=[
      'You must be '+this.character.name+'! I’m Mara. I run the little shop down the road. Welcome to your farm.',
      'Before the flood, this road was lined with produce carts. Now most families are scraping by. Some weeks my shelves are nearly bare.',
      'This land is yours to shape. Start with a little garden, then build storage, workshops, a henhouse or a barn as you earn your way.',
      'See that box beside the house? Put your harvest there. I’ll collect it overnight and pay you in the morning.',
      'I packed 20 radish seeds for you. Let’s start with just one. I’ll leave the hoe in your hands. Visit your farm ledger for optional milestones and rewards.',
      'Click the grass beside the path to till it. Plant a seed there, then water it. Press B for your farm, C to craft, or J for your journal.'
    ];
    let page=0,done=false;
    const stop=()=>{
      this.tweens.killTweensOf(mara);
      for(const part of arrival)this.tweens.killTweensOf(part);
      for(const part of arrival)part.x=0;
      this.playCharacter(this.playerArt,'idle-base-right');
    };
    const arrive=()=>{
      stop();mara.x=x+64;this.playCharacter(mara,'idle-base-left');
    };
    const finish=skip=>{
      if(done)return;
      done=true;stop();
      d.oncancel=null;d.onkeydown=null;
      if(d.open)d.close();
      this.story.welcomed=true;
      this.facing='down';
      if(!skip){
        this.selected=Math.max(0,this.inventoryLayout.indexOf(2));
        this.story.firstPlant=true;
      }
      this.saveFarm();this.refreshFarmUI();
      if(skip||still)mara.destroy();
      else{
        this.playCharacter(mara,'walk-base-right');
        this.tweens.add({targets:mara,x:x+290,alpha:0,duration:1650,onComplete:()=>mara.destroy()});
      }
    };
    d.classList.add('conversation','farm-welcome');
    d.setAttribute('aria-label','Welcome to the farm with Mara');
    const speaker=titleElement('strong','','Mara · General Store');
    const message=titleElement('p','',pages[0]);
    message.setAttribute('aria-live','polite');
    const next=titleElement('button','title-action primary','Next');
    const skip=titleElement('button','title-action','Skip intro');
    const advance=()=>{
      if(done)return;
      if(++page===pages.length)return finish(false);
      arrive();
      message.textContent=pages[page];
      if(page===pages.length-1)next.textContent='Start farming';
    };
    next.onclick=advance;skip.onclick=()=>finish(true);
    d.oncancel=e=>{e.preventDefault();finish(true);};
    d.onkeydown=e=>{
      if((e.key===' '||e.key==='Enter')&&e.target!==skip){
        e.preventDefault();e.stopPropagation();if(!e.repeat)advance();
      }
    };
    d.replaceChildren(speaker,message,next,skip);
    d.showModal();next.focus();
    if(still)arrive();
    else{
      this.playCharacter(mara,'walk-base-left');
      this.tweens.add({targets:mara,x:x+64,duration:1500,onComplete:()=>this.playCharacter(mara,'idle-base-left')});
    }
  }

  createHome(){
    this.input.keyboard.on('keydown-F',()=>{
      if(this.dialogPanel?.style.display==='block'){this.dialogPanel.style.display='none';return;}
      if(this.insideHome){this.leaveHome();return;}
      const d=this.doorTargets.find(d=>Math.hypot(this.player.x-d.x,this.player.y+18-d.y)<105);if(d?.shipping)this.openShipping();else if(d?.building)this.enterHome(d.label);
    });
  }
  interactionAt(w){
    if(this.insideHome)return null;
    return this.doorTargets.find(d=>Math.hypot(this.player.x-d.x,this.player.y+18-d.y)<105&&Math.abs(w.x-d.x)<24&&Math.abs(w.y-d.y)<28)||null;
  }
  createShippingBox(){
    const x=48*32+128,y=30*32+78;
    const g=this.add.graphics().setPosition(x,y).setDepth(y+10);
    g.fillStyle(0x513822).fillRect(-21,-17,42,34);
    g.fillStyle(0xa87843).fillRect(-18,-12,36,26);
    g.fillStyle(0x704b2e).fillRect(-18,-12,36,4).fillRect(-18,0,36,3);
    g.fillStyle(0xd2a66b).fillRect(-23,-20,46,9);
    g.fillStyle(0x38291e).fillRect(-12,-17,24,4);
    g.fillStyle(0xe4bd65).fillRect(-4,3,8,7);
    const obstacle=this.add.zone(x,y+4,40,25);this.solidGroup.add(obstacle);obstacle.body.updateFromGameObject();
    this.doorTargets.push({x,y,label:'SELL BOX',shipping:true});
    const panel=document.createElement('div');panel.dataset.shippingDrop='true';panel.style.cssText='display:none;margin-top:10px;padding:8px;border:2px dashed #806749;background:#b4a182;text-align:center;font-size:10px;';
    const title=document.createElement('div');title.textContent=this.touchMode?'SHIPPING BOX · SELECT ITEMS ABOVE':'SHIPPING BOX · DROP ITEMS HERE';
    this.shippingInfo=document.createElement('div');this.shippingInfo.style.margin='6px 0';
    const close=document.createElement('button');close.textContent='Close shipping';close.style.cssText='padding:5px;background:#f0dfb6;border:2px solid #806749;';
    close.onclick=()=>this.closeShipping();
    panel.append(title,this.shippingInfo,close);this.inventoryPanel.append(panel);this.shippingPanel=panel;
    this.input.keyboard.on('keydown-ESC',()=>this.closeShipping());
  }
  closeShipping(){
    this.shippingPanel.style.display='none';this.inventoryPanel.style.display='none';this.inventoryPick=null;this.refreshInventorySelection();
  }
  shipInventoryItem(id,single=false){
    const item=this.saleFor(id);if(!item){this.shippingInfo.textContent='Tools cannot be shipped.';return;}
    const qty=single?Math.min(1,this.bag[item.key]||0):this.bag[item.key]||0;
    if(qty<=0)return;
    this.playEffect('coin');this.bag[item.key]-=qty;this.shipped[item.key]=(this.shipped[item.key]||0)+qty;
    this.saveFarm();this.refreshFarmUI();this.renderShipping();
  }
  reclaimShipment(key,single){
    const available=this.shipped[key]||0;
    if(available<=0||this.pendingReport||this.sleeping)return;
    const count=single?1:available;
    this.playEffect('click');this.shipped[key]-=count;
    this.bag[key]=(this.bag[key]||0)+count;
    this.saveFarm();this.refreshFarmUI();this.renderShipping();
  }
  renderShipping(){
    this.shippingInfo.replaceChildren();let total=0;
    for(const item of Object.values(this.sellItems)){
      const qty=this.shipped[item.key]||0;if(!qty)continue;total+=qty*item.price;
      const row=document.createElement('div');row.textContent=item.name+' x'+qty+' · '+qty*item.price+' G';for(const single of [true,false]){
        if(!single&&qty===1)continue;
        const button=document.createElement('button');
        button.textContent=single?'Take 1':'Take all';
        button.style.cssText='margin-left:4px;background:#f0dfb6;border:1px solid #806749;cursor:pointer;font:inherit';
        button.onclick=()=>this.reclaimShipment(item.key,single);
        row.append(button);
      }
      this.shippingInfo.append(row);
    }
    const summary=document.createElement('div');summary.textContent='Tomorrow: '+total+' G'+(this.touchMode?'':' · Shift-drag for one');this.shippingInfo.append(summary);
  }
  createEarningsReport(){
    const panel=document.createElement('div');panel.style.cssText='display:none;position:absolute;inset:0;z-index:30;background:#171b19e8;align-items:center;justify-content:center;';
    const card=document.createElement('div');card.style.cssText='background:#c8b99d;color:#382e24;border:4px solid #554735;padding:16px;width:min(390px,90%);max-height:90%;overflow:auto;text-align:center;';
    const title=document.createElement('h3');title.textContent='SHIPPING REPORT';title.style.margin='0 0 12px';
    this.reportBody=document.createElement('div');
    const close=document.createElement('button');close.textContent='Start new day';close.style.cssText='margin-top:14px;padding:8px;width:100%;background:#f0dfb6;border:2px solid #806749;cursor:pointer;';
    close.onclick=()=>{this.pendingReport=null;panel.style.display='none';this.saveFarm();};
    card.append(title,this.reportBody,close);panel.append(card);document.getElementById('game').append(panel);this.reportPanel=panel;
  }
  showEarningsReport(){
    if(!this.pendingReport||!this.reportPanel)return;
    const report=this.pendingReport;this.reportBody.replaceChildren();
    const day=document.createElement('p');day.textContent='Day '+report.day+' earnings';this.reportBody.append(day);
    for(const item of report.items){
      const row=document.createElement('div');row.style.cssText='display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #806749;font-size:11px;';
      const img=document.createElement('img');img.src=item.id===4?this.radishSeedIcon:(this.itemIcons[item.id]||this.itemIcons[4]);img.style.cssText='width:32px;height:32px;image-rendering:pixelated;object-fit:contain;';
      const name=document.createElement('span');name.textContent=item.name+' x'+item.qty;name.style.flex='1';const amount=document.createElement('span');amount.textContent=item.qty*item.price+' G';row.append(img,name,amount);this.reportBody.append(row);
    }
    if(!report.items.length){const empty=document.createElement('p');empty.textContent='No items shipped.';this.reportBody.append(empty);}
    const total=document.createElement('p');total.textContent='TOTAL: '+report.total+' G';total.style.cssText='font-weight:bold;font-size:16px;';this.reportBody.append(total);
    if(this.day===6&&this.firstChapter()==='invited')this.reportBody.prepend(titleElement('p','','Mara has an optional town request. Find it under Journal › Town story.'));
    this.reportPanel.style.display='flex';
  }
  openShipping(){
    this.resetTouchInput();this.inventoryPick=null;this.inventoryPanel.style.display='block';this.shippingPanel.style.display='block';this.renderShipping();this.refreshInventorySelection();
  }
  enterHome(room='YOUR HOUSE'){
    if(this.insideHome)return;
    this.playEffect('door');this.currentRoom=room;this.insideHome=true;this.outsidePosition={x:this.player.x,y:this.player.y};
    this.player.body.setVelocity(0,0);this.swingUntil=0;this.sitting=false;
    const camera=this.cameras.main;
    camera.stopFollow();camera.removeBounds();camera.setZoom(this.viewportZoom(true));camera.centerOn(-1000,-1000);this.refreshTouchHUD();
    this.physics.world.setBounds(-1240,-1140,480,300);
    this.player.body.reset(-1000,-910);
    this.homeObjects=[];this.homeBlocks=[];this.residents=[];this.nearestResident=null;
    for(const [id,type] of Object.entries(this.story.tiles))if(id.startsWith(room+'|'))this.paintDecor(id,type);
    const rect=(x,y,w,h,c,depth=10000)=>{
      const o=this.add.rectangle(x-1000,y-1000,w,h,c).setDepth(depth);
      this.homeObjects.push(o);return o;
    };
    const label=(x,y,t)=>{
      const o=this.add.text(x-1000,y-1000,t,{fontFamily:'Silkscreen, monospace',fontSize:'12px',color:'#f7e4bd',backgroundColor:'#493529',padding:{x:4,y:3}}).setOrigin(.5).setDepth(10004);
      this.homeObjects.push(o);return o;
    };
    const block=(x,y,w,h)=>{
      const o=this.add.zone(x-1000,y-1000,w,h);
      this.physics.add.existing(o,true);this.homeObjects.push(o);
      this.homeBlocks.push(this.physics.add.collider(this.player,o));
    };
    rect(0,0,1000,700,0x211b19,9998);
    rect(0,10,480,300,0x65432e,9999);
    for(let y=-104;y<150;y+=16)for(let x=-224;x<240;x+=64){
      rect(x,y,62,15,((x+y)%3===0)?0xb48252:0xa57549,10000);
    }
    rect(0,-126,480,52,0xd4b68a);rect(0,-102,480,7,0x765039);
    rect(-230,20,20,280,0x79513a);rect(230,20,20,280,0x79513a);
    rect(-70,-127,54,36,0x69472e);rect(-70,-127,44,26,0x91bac2);rect(-70,-127,3,26,0xe6d5ad);rect(-70,-127,44,3,0xe6d5ad);
    block(0,-117,480,42);block(-230,20,20,280);block(230,20,20,280);
    if(room==='YOUR HOUSE'&&this.story.wing){
      const door=rect(137,-86,60,26,0x483424,10005).setInteractive({useHandCursor:true});
      label(137,-112,'Studio');
      door.on('pointerdown',()=>{this.leaveHome();this.enterHome('STUDIO');});
    }
    if(room==='MINE LIFT'){
      const region=this.mineRegion();
      this.tunnels=[];
      rect(0,5,438,254,region.floor,10001);
      for(const side of [-1,1])for(let i=0;i<9;i++){
        const x=side*(195+(i*17+this.story.depth)%14),y=i*23-83;
        rect(x,y,16,19,region.wall,10002);
        rect(x,y-7,12,3,region.light,10003);
      }
      label(0,-91,region.name+' · Floor '+(this.story.depth+1));
      label(0,112,'Approach + Space or click · F to leave');
      const routes=this.routes();
      for(let i=0;i<routes.length;i++){
        const [name,cost,loot]=routes[i],x=(i-(routes.length-1)/2)*134;
        rect(x,-27,108,88,0x69524a,10002);rect(x,-22,86,78,0x181628,10003);
        for(let j=0;j<7;j++)rect(x-39+13*j,-59+Math.abs(j-3)*4,11,15,[0x87bacc,0xe69051,0xba87fa][i],10004);
        if(name==='Guarded'){
          const tint=[0x947bc4,0x76ab62,0xd0c4dd,0xe18050,0x72d5ce][this.guardian().tier];
          rect(x,34,26,16,tint,10004);rect(x,26,16,6,tint,10004);
          for(const sign of [-1,1]){
            rect(x+sign*6,32,4,4,0x281934,10005);
            rect(x+sign*16,28,7,10,tint,10004);
          }
        }
        label(x,-20,name+' · '+cost+' E');
        label(x,6,Object.entries(loot).map(([k,n])=>n+' '+k).join(' '));
        const arch=rect(x,-20,105,95,0xffffff,10005).setAlpha(.001).setInteractive({useHandCursor:true});
        const choose=()=>{
          if(this.inventoryPanel.style.display==='block'||!arch.scene)return;
          if(this.currentRoom!=='MINE LIFT'||!this.insideHome)return;
          if(Math.hypot(this.player.x+1000-x,this.player.y+1020)>105)return this.notice('Walk closer to the tunnel.');
          if(this.book.open||this.pendingReport)return;if(this.energy<cost)return this.notice('Rest at home first.');
          if(this.enterVein(cost,loot))return;
          this.dig(cost,loot);this.leaveHome();this.enterHome('MINE LIFT');
        };
        arch.on('pointerdown',choose);
        this.tunnels.push({x,choose});
      }
      for(let i=0;i<24;i++)rect(-193+(i*97)%390,40+(i*41)%68,8,4,0x514956,10002);
    }else if(room==='STUDIO'){
      label(0,-73,'Studio · Rest once per day');
      const seat=rect(0,-10,84,46,0x54847b,10002).setInteractive({useHandCursor:true});
      seat.on('pointerdown',()=>{if(this.story.rest===this.day)return;this.story.rest=this.day;this.energy=Math.min(100,this.energy+30);this.saveFarm();this.refreshFarmUI();this.notice('Studio rest +30 energy');});
    }else if(room==='YOUR HOUSE'){
    rect(-145,-55,74,104,0x69452e,10002);rect(-145,-55,62,90,0xf1dfba,10002);
    rect(-145,-87,50,22,0xfff2d5,10002);
    const blanket=rect(-145,-34,62,53,0x537b70,10003);rect(-145,-57,62,5,0x9ab39a,10003);
    block(-145,-55,74,104);
    const bed=rect(-145,-55,76,108,0xffffff,10004).setAlpha(.001).setInteractive({useHandCursor:true});
    bed.on('pointerdown',()=>this.sleepAtHome());label(-145,7,'Click bed to sleep');
    rect(80,10,150,106,0x85564b);rect(80,10,138,94,0xc39b72);
    for(const x of [32,128]){rect(x,10,26,34,0x704a32,10002);block(x,10,26,34);}
    rect(80,10,72,58,0x67432d,10002);rect(80,4,72,48,0xb98754,10002);block(80,10,72,58);
    rect(70,0,18,14,0xf0dfb6,10003);rect(96,0,10,12,0x537b70,10003);
    rect(155,-77,100,48,0x704b32,10002);rect(155,-80,94,36,0x9b7048,10002);block(155,-77,100,48);
    for(let i=0;i<5;i++)rect(120+i*16,-83,12,22,[0x80534c,0x647d60,0xc9a16b][i%3],10003);
    rect(-100,70,84,48,0x8e5547);rect(-100,70,72,36,0xc28a69);
    }else{this.furnishTownRoom(room,rect,block,label);}
    if(room!=='MINE LIFT'){
      const prop=(name,sx,sy,sw,sh,x,y,w,h,depth=10003)=>{
        const tex=this.textures.get('new-interior');if(!tex.has(name))tex.add(name,0,sx,sy,sw,sh);
        const o=this.add.image(x-1000,y-1000,'new-interior',name).setDisplaySize(w,h).setDepth(depth);this.homeObjects.push(o);return o;
      };
      prop('window-blue',570,248,42,40,-70,-127,54,45);
      prop('plant-pot',430,422,32,28,202,-78,40,35);
      prop('wall-picture',500,374,38,32,65,-126,48,40);
      prop('rug-red',14,542,82,52,-100,70,100,63,10001);
      if(room==='YOUR HOUSE'){
        prop('bed-blue',14,46,48,52,-145,-55,80,108);
        prop('bookshelf-tall',334,36,52,62,155,-77,100,80);
        prop('table-cloth',14,260,112,64,80,10,140,80);
      }else if(room==='OLD GENERAL STORE'||room==='FISHING SHACK'){
        prop('bookshelf-wide',398,60,52,38,-145,-78,100,65);
        prop('bookshelf-tall',334,36,52,62,140,-78,75,80);
      }else if(room==='OLD INN'){
        prop('bed-pink',110,46,48,52,-150,-55,70,96);
        prop('bed-cream',206,46,48,52,150,-55,70,96);
      }else{
        prop('table-wood',138,260,68,62,0,-75,100,70);
      }
    }
    rect(0,151,68,18,0x493529);const door=rect(0,145,64,20,0x8b6547,10002).setInteractive({useHandCursor:true});
    door.on('pointerdown',()=>this.leaveHome());label(0,130,this.touchMode?'Tap to exit':'Exit · F');

    this.tileCursor?.setVisible(false);
    camera.fadeIn(220);
  }
  sleepAtHome(){
    if(!this.insideHome||this.currentRoom!=='YOUR HOUSE'||this.sleeping)return;
    this.playEffect('sleep');this.sleeping=true;this.player.body.setVelocity(0,0);
    this.player.body.reset(-1100,-1045);
    this.player.setVisible(false);
    const z=this.add.text(-1145,-1090,'Z z z',{fontFamily:'Silkscreen, monospace',fontSize:'20px',color:'#fff3cf'}).setDepth(10006);
    const camera=this.cameras.main;
    this.time.delayedCall(550,()=>{
      camera.fadeOut(350);
      this.time.delayedCall(400,()=>{
        this.nextDay();z.destroy();this.player.body.reset(-1095,-1030);this.player.setVisible(true);
        this.sleeping=false;camera.fadeIn(400);
      });
    });
  }
  furnishTownRoom(room,rect,block,label){
    if(room.startsWith('FARM ')){this.furnishFarmRoom(room,rect,block,label);return;}
    const rooms={
      'OLD GENERAL STORE':['Mara',0xe6b18c,['Welcome to Hearthwood. The shelves are nearly empty these days.','If the town grows again, perhaps I can reopen the shop.']],
      'COMMUNITY HALL':['Elias',0xaabed2,['This hall used to be full of people.','Those empty lots could become homes and businesses again.']],
      'OLD WORKSHOP':['Rowan',0xc89a68,['Most of my tools are rusted, but the old workshop still stands.','Keep gathering wood and stone. We will need them to rebuild.']],
      'CARPENTRY':['Jun',0xe8c086,['The loft is home now.','Try the mine lift.']],
      'VACANT COTTAGE':[null,0,[]],
      'OLD INN':['Ada',0xd7a0ad,['We have not had a guest in months.','A lively town would bring travelers back to the inn.']],
      'FISHING SHACK':['Finn',0x8db9b0,['The lake is quiet today.','There is still plenty of life beneath the water.']]
    };
    const [name,tint,lines]=rooms[room]||[null,0,[]];
    const furniture=(x,y,w,h,c)=>{rect(x,y,w,h,0x503c2d,10002);rect(x,y-4,w-6,h-8,c,10003);block(x,y,w,h);};
    const shelf=(x,y)=>{furniture(x,y,100,38,0x8b6948);for(let i=0;i<4;i++)rect(x-35+i*23,y-5,12,17,[0x92705a,0x6d8060,0xbba17a][i%3],10004);};
    if(room==='OLD GENERAL STORE'){shelf(-145,-78);shelf(140,-78);furniture(0,-38,170,35,0x9c754e);}
    else if(room==='COMMUNITY HALL'){furniture(0,-75,190,40,0x82634a);for(const x of [-145,145])for(const y of [-15,45])furniture(x,y,65,24,0x96734d);}
    else if(room==='OLD WORKSHOP'||room==='CARPENTRY'){furniture(-140,-65,125,48,0x8d7358);furniture(140,-65,100,48,0x77736a);rect(-140,-70,28,12,0x555b5a,10004);}
    else if(room==='OLD INN'){for(const x of [-150,150]){furniture(x,-55,65,92,0x8e8070);rect(x,-83,45,18,0xc4bba6,10004);}furniture(0,-75,100,35,0x92734f);}
    else if(room==='FISHING SHACK'){shelf(-140,-70);furniture(140,-65,65,60,0x8d7755);for(let i=0;i<3;i++)rect(110+i*20,-90,3,35,0x574b38,10004);}
    else {furniture(-145,-60,70,90,0x9b8c77);shelf(140,-75);}
    for(let i=0;i<8;i++)rect(-200+(i*71)%400,45+(i*29)%65,12,3,0x806346,10001);
    if(room==='SHED')label(0,-80,'Journal › Craft › Storage');
    if(room==='COMMUNITY HALL')label(0,-95,'Mayor’s office');
    const resident=(place,start,end,left,right,y)=>{
      const [who,hue,words]=rooms[place];
      const appearance=['Mara','Ada','Jun'].includes(who)?'girl':'boy';
      const sprite=this.createCharacterSprite(-1000+(left+right)/2,y-1000,appearance,'down',who==='Mara'?0xffffff:hue)
        .setDepth(10005).setInteractive({useHandCursor:true});
      const hint=label(0,0,who+' · Space').setDepth(10006).setVisible(false);
      this.homeObjects.push(sprite);
      const person={sprite,hint,who,words,start,end,left:left-1000,right:right-1000,dir:1,wait:700};
      this.residents.push(person);
      sprite.on('pointerdown',()=>{
        if(!sprite.visible)return;
        if(this.nearResident(person))this.talkToNPC(who,words);
        else this.notice('Move closer to talk.');
      });
    };
    if(name){
      const [open,close]=name==='Ada'?[12,23]:name==='Finn'?[5,16]:[6,18];
      resident(room,open,close,-74,room==='OLD INN'?14:74,10);
      this.residents[0].away=label(0,-40,name+' returns at '+open+':00').setVisible(false);
    }
    if(room==='OLD INN')resident(['OLD GENERAL STORE','OLD WORKSHOP','FISHING SHACK','COMMUNITY HALL'][this.day%4],18,21,44,108,34);
    this.moveResidents(0);
  }
  nearResident({sprite}){
    return sprite.visible&&Math.hypot(this.player.x-sprite.x,this.player.y+18-sprite.y)<95;
  }
  moveResidents(delta){
    let nearest=null,best=95;
    for(const person of this.residents){
      const {sprite,hint,start,end,left,right}=person;
      const on=this.dayMinute>=start*60&&this.dayMinute<end*60;
      sprite.setVisible(on);person.away?.setVisible(!on);hint.setVisible(false);
      if(!on)continue;
      const distance=Math.hypot(this.player.x-sprite.x,this.player.y+18-sprite.y);
      if(distance<best){best=distance;nearest=person;}
      person.wait-=delta;
      const walking=distance>52&&person.wait<=0;
      if(walking){
        sprite.x=Phaser.Math.Clamp(sprite.x+person.dir*delta*.032,left,right);
        if(sprite.x===left||sprite.x===right){person.dir*=-1;person.wait=2200;}
      }
      this.playCharacter(sprite,walking?(person.dir>0?'walk-base-right':'walk-base-left'):'idle-base-down',true);
    }
    this.nearestResident=nearest;
    if(nearest)nearest.hint.setPosition(nearest.sprite.x,nearest.sprite.y-54).setVisible(true);
  }
  firstChapter(){
    const s=this.story;
    if(s.style||s.cottagePlan||s.met||s.beacon)return 'restoration';
    if(s.soilTrial)return s.soilTrial.count>=20?'ruins':'growing';
    return this.day>=6?'invited':'explore';
  }
  startSoilTrial(){
    if(this.firstChapter()!=='invited')return false;
    this.story.soilTrial={count:0};
    this.bag.carrotSeed+=20;
    this.story.seed='carrot';
    this.story.firstPlant=false;
    return true;
  }
  showRuins(){
    const d=this.book,camera=this.cameras.main;
    const x=this.cottage.x,y=this.cottage.y;
    this.player.body.setVelocity(0,0);
    this.input.keyboard.enabled=false;this.input.enabled=false;
    camera.stopFollow();
    this.streamChunks(x,y);
    camera.centerOn(x,y+20);
    this.tileCursor.setVisible(false);this.doorHint.setVisible(false);
    const actor=(offset,dir,appearance,tint)=>this.createCharacterSprite(x+offset,y+39,appearance,dir,tint).setDepth(y+60);
    const mara=actor(-33,'right','girl',0xffffff),farmer=actor(33,'left',this.character.appearance,this.character.tint);
    this.playCharacter(farmer,'idle-base-left');this.playCharacter(mara,'idle-base-right');
    if(!this.settings.reducedMotion){
      camera.fadeIn(350);
      mara.x=x-144;this.playCharacter(mara,'walk-base-right');
      this.tweens.add({targets:mara,x:x-33,duration:950,onComplete:()=>this.playCharacter(mara,'idle-base-right')});
    }
    const pages=[
      'Twenty carrots, '+this.character.name+'. Look at the color of them! Wait until I tell everyone what that soil can still do.',
      'Come see something. This used to be Jun’s carpentry shop. I’d hear her saw start up before I’d even put the kettle on.',
      'The flood tore out the benches. Jun left to find work, and I’ve been selling what little we have from a shop with a leaking roof.',
      'If we fix this place, Jun could come home. We could build a new store together, with a proper counter for your harvest.',
      'I’ll write to Jun. When you’re ready, bring together 10 wood and 6 stone. I’ve put the workshop plans in your journal.'
    ];
    let page=0,done=false;
    const finish=()=>{
      if(done)return;
      done=true;d.oncancel=null;d.onkeydown=null;
      this.tweens.killTweensOf(mara);mara.destroy();farmer.destroy();
      this.story.cottagePlan=true;
      this.saveFarm();
      this.streamChunks();
      camera.startFollow(this.player,true,.08,.08);camera.centerOn(this.player.x,this.player.y);
      this.tileCursor.setVisible(true);
      if(d.open)d.close();
      this.refreshFarmUI();this.notice('New plans · Restore the carpentry shop · J');
    };
    const message=titleElement('p','',pages[0]);
    message.setAttribute('aria-live','polite');
    const next=titleElement('button','title-action primary','Next');
    const skip=titleElement('button','title-action','Skip scene');
    next.onclick=()=>{
      if(++page===pages.length)return finish();
      message.textContent=pages[page];
      if(page===1)this.playCharacter(farmer,'idle-base-up');
      if(page===pages.length-1)next.textContent='Return to farm';
    };
    skip.onclick=finish;
    d.oncancel=e=>{e.preventDefault();finish();};
    d.onkeydown=e=>{if(e.repeat&&(e.key===' '||e.key==='Enter'))e.preventDefault();};
    d.classList.add('conversation','farm-welcome');
    d.setAttribute('aria-label','Mara at the old carpentry shop');
    d.replaceChildren(titleElement('strong','','Mara · The old carpentry shop'),message,next,skip);
    d.showModal();next.focus();
  }
  dailyGreeting(name){
    const lines={
      Mara:['I found a packet of seeds behind the till. There’s a tiny drawing of a rabbit on it.','Try watering before breakfast. The soil stays dark so you can see where you left off.','I traded Ada a handful of carrots for a slice of pie. Best deal all week.'],
      Elias:['My first morning here, I got lost on the way to my own office.','The old bell used to tell us when the ferry was coming. I still listen for it.','I keep a chair by the window for anyone who just wants company.'],
      Jun:['The first thing I made here was a stool. It still wobbles.','I’m saving a piece of oak with a knot shaped like a star.','The loft creaks at dawn. I can tell when Mara opens up downstairs in town.'],
      Ada:['I baked too much bread again. The birds are delighted.','I’m trying turnips in the stew today. Don’t tell Finn until he’s tasted it.','Someone left a little bouquet in the guest room. I think I know who.'],
      Finn:['The big ones hide in the shade of the pier.','I saw an otter steal my breakfast. Hard to stay mad at that face.','I count the ripples when I can’t sleep. Works better than sheep.'],
      Rowan:['The hinge on that door finally stopped squeaking. Now I miss it.','I’ve been sorting nails by size. Wild morning.','That first swing is always the hardest. A better tool makes a difference.']
    };
    return lines[name][(this.day-1)%3];
  }
  talkToNPC(name,lines){
    if(this.book.open||this.pendingReport||this.sleeping||this.inventoryPanel.style.display==='block')return;
    const s=this.story,first=s.talk[name]!==this.day;
    let greeting=this.dailyGreeting(name);
    if(first){
      s.talk[name]=this.day;s.friends[name]=(s.friends[name]||0)+1;this.gain('Friendship');
      if(this.perk('Friendship')==='Listener')this.energy=Math.min(100,this.energy+5);
    }
    if(name==='Mara'&&this.startSoilTrial()){
      greeting='The neighbors think the flood ruined your soil. Will you prove them wrong? Grow and harvest 20 carrots. Here are 20 seeds, already selected. Keep the harvest! I’ll come by when you’re done.';
    }else if(name==='Mara'&&this.firstChapter()==='growing'){
      greeting=this.dailyGreeting(name)+' How’s the field? You’ve harvested '+s.soilTrial.count+' of 20 carrots. Water daily and harvest when ripe.';
    }else if(name==='Jun'&&!s.met){
      s.met=true;
      greeting='Thank you for bringing me home! I found the ferry bell. Bring a torch and a crystal to Elias at the hall. I’ve written it down for you.';
    }
    this.saveFarm();this.refreshFarmUI();
    this.nearestResident?.hint.setVisible(false);
    this.playEffect('talk');this.journal('Talk',greeting,[name,lines]);
  }
  leaveHome(){
    if(!this.insideHome||this.sleeping)return;
    this.playEffect('door');this.residents=[];this.nearestResident=null;
    this.insideHome=false;if(this.dialogPanel)this.dialogPanel.style.display='none';
    for(const c of this.homeBlocks)c.destroy();
    for(const o of this.homeObjects)o.destroy();
    this.physics.world.setBounds(0,0,WORLD_W,WORLD_H);
    this.player.body.reset(this.outsidePosition.x,this.outsidePosition.y);
    const camera=this.cameras.main;
    camera.setBounds(0,0,WORLD_W,WORLD_H).setZoom(this.viewportZoom());this.refreshTouchHUD();
    camera.startFollow(this.player,true,.08,.08);camera.centerOn(this.player.x,this.player.y);camera.fadeIn(220);
    this.tileCursor?.setVisible(true);
  }
  drawWorld() {
    // Create collision group before adding trees, buildings, and other obstacles.
    this.solidGroup = this.physics.add.staticGroup();
    this.chunks = new Map();
    this.roads = [[[52,35],[61,35],[70,40],[82,40],[91,46],[102,40],[112,29],[122,29]],[[91,46],[91,59],[99,72],[111,83],[125,89],[146,89]],[[99,72],[82,77],[60,79],[40,76],[23,79]],[[146,89],[146,63],[128,42]],[[82,40],[81,24],[70,15],[48,13],[20,13]]];
    this.buildLots=[{x:128,y:79,w:8,h:7},{x:166,y:73,w:9,h:8},{x:172,y:94,w:9,h:8},{x:143,y:101,w:9,h:7},{x:119,y:91,w:8,h:8},{x:151,y:66,w:9,h:7}];
    // Precompute terrain once; rendering, collision and minimap share the same data.
    this.terrainGrid=Array.from({length:112},(_,y)=>Array.from({length:192},(_,x)=>this.classifyTerrain(x,y)));this.buildTerrainArt();
    this.addBuilding(48*TILE,30*TILE,180,130,0x78634b,0x493b32,'YOUR HOUSE');
    this.addBuilding(141*TILE,78*TILE,190,140,0x8b7657,0x51463b,'OLD GENERAL STORE');
    this.addBuilding(155*TILE,78*TILE,220,150,0x786b59,0x493f39,'COMMUNITY HALL');
    this.addBuilding(156*TILE,96*TILE,180,125,0x74604b,0x493c33,'OLD WORKSHOP');
    this.addBuilding(132*TILE,96*TILE,160,120,0x9a7959,0x694a3d,'VACANT COTTAGE');
    this.addBuilding(165*TILE,86*TILE,160,120,0x8d795c,0x514b43,'OLD INN');
    this.addBuilding(116*TILE,34*TILE,128,96,0x796449,0x493c33,'FISHING SHACK');
  }

  shore(x) { return 5+(x-102)*0.56+3*Math.sin(x/11); }

  terrain(x,y) { return this.terrainGrid[y]?.[x] || 'water'; }

  farmNorth(x) { return 20+Math.round(2*Math.sin(x/8)+Math.sin(x/3)); }
  farmSouth(x) { return 61+Math.round(2*Math.sin(x/9)); }

  classifyTerrain(x,y) {
    if(x<0||y<0||x>=192||y>=112) return 'water';
    if(x>=120&&x<=124&&y>=8&&y<=32) return 'dock';
    if(x>=102&&y<this.shore(x)) return 'water';
    let distance=Infinity;
    for(const road of this.roads) for(let i=1;i<road.length;i++){
      const [ax,ay]=road[i-1],[bx,by]=road[i],dx=bx-ax,dy=by-ay;
      const t=Phaser.Math.Clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);
      distance=Math.min(distance,Math.hypot(x-ax-t*dx,y-ay-t*dy));
    }
    const north=this.farmNorth(x),south=this.farmSouth(x);
    if(x<=72&&y>=north-2&&y<=south+1){
      if(y===north) return 'cliff';
      if(y===south) return 'valleycliff';
      if(y<north)return 'mountain';
      if(y>south)return 'woods';
      if(x===72) return y>=38&&y<=42?'road':'fence';
      if(x<4) return 'forestwall';
      return distance<1.8?'road':'farm';
    }
    if(this.buildLots?.some(l=>x>=l.x&&x<l.x+l.w&&y>=l.y&&y<l.y+l.h))return 'lot';
    if(distance<1.8) return 'road';
    if(x<73&&y<north-2){
      // Two separated, one-tile escarpments with walkable grassy terraces.
      // Leave broad breaks for access and keep the existing road clear.
      const upper= north-8, summit=north-15;
      if(x>=5&&x<=68&&distance>3&&!(x>=29&&x<=35)&&!(x>=55&&x<=60)&&(y===upper||y===summit))return 'cliff';
      return 'mountain';
    }
    if(x<75&&y>south) return 'woods';
    if(x>=135&&x<=160&&y>=84&&y<=93) return 'plaza';
    if(x>=102&&y<this.shore(x)+2.5) return 'sand';
    // Irregular escarpments beside the mountain approach and valley road.
    if(x>=75&&x<=88&&y>=18&&y<=34&&x===75+Math.round(2*Math.sin(y/4))) return 'cliff';
    if(x>=80&&x<=125&&y===67+Math.round(3*Math.sin(x/7))&&distance>3) return 'valleycliff';
    if(x>=76&&x<=130&&y>=35&&y<=86&&distance>=2.5&&distance<3.6&&(Math.floor(x/9)+Math.floor(y/11))%3!==0) return 'fence';
    if(x<3||y<2||x>189||y>109) return 'forestwall';
    return 'grass';
  }

  buildTerrainArt(){
    // Generate each distinct neighbourhood only once at the atlas's native scale.
    const atlas=this.textures.get('woods-terrain').getSourceImage();
    const sheet=document.createElement('canvas');
    sheet.width=atlas.width;sheet.height=atlas.height;
    const pen=sheet.getContext('2d');
    pen.drawImage(atlas,0,0);
    const pixels=pen.getImageData(0,0,atlas.width,atlas.height).data;
    this.terrainSample=(x,y)=>4*(y*atlas.width+x);
    this.terrainPixels=pixels;
    this.terrainSheets=new Map();
    const codes={water:'w',dock:'w',road:'p',plaza:'p',lot:'p',sand:'s',cliff:'c',valleycliff:'c'};
    this.terrainArt=this.terrainGrid.map((row,y)=>row.map((type,x)=>{
      let mask='';
      for(let j=y-1;j<=y+1;j++)for(let i=x-1;i<=x+1;i++){
        const t=this.terrainGrid[j]?.[i]??type;
        mask+=codes[t]==='c'&&i>=75&&i<=77&&j>=18&&j<=34?'v':codes[t]||'g';
      }
      return mask;
    }));
  }

  terrainStamp(mask,type,variant){
    const key=mask+type+variant;
    if(this.terrainSheets.has(key))return this.terrainSheets.get(key);
    const tile=document.createElement('canvas');
    tile.width=tile.height=16;
    const ctx=tile.getContext('2d'),image=ctx.createImageData(16,16);
    const src=this.terrainPixels,at=this.terrainSample;
    // Bilinear coverage at pixel centres joins convex and concave bends across chunks.
    const field=(tag,i,j)=>{
      const a=i<8?-1:1,b=j<8?-3:3,u=Math.abs(i-7.5)/16,v=Math.abs(j-7.5)/16;
      return ((mask[4]===tag)*(1-u)+(mask[4+a]===tag)*u)*(1-v)
        +((mask[4+b]===tag)*(1-u)+(mask[4+a+b]===tag)*u)*v;
    };
    const hasWater=mask.includes('w'),hasRoad=mask.includes('p'),hasSand=mask.includes('s');
    const shade=type==='woods'||type==='forestwall' ? .76:type==='mountain' ? .92:1;
    for(let j=0;j<16;j++)for(let i=0;i<16;i++){
      const index=4*(j*16+i),noise=((i*59+j*37+i*j*13+variant*41+i*i*17+j*j*7)%97);
      const water=hasWater?field('w',i,j):0,road=hasRoad?field('p',i,j):0;
      const sand=hasSand?field('s',i,j):0;
      const grain=noise<3?9:noise>93?-8:0;
      let r=89*shade,g=193*shade,b=53*shade;
      const sample=(x,y)=>{
        const k=at(x,y);
        if(src[k+3]===255){r=src[k];g=src[k+1];b=src[k+2];}
      };
      if(sand>.46){r=225;g=191;b=121;}
      if(road>.46){
        const rim=road<.54?19:0;
        r=194-rim;g=148-rim;b=88-rim;
      }
      if(water>.25){
        if(water>.72)sample(180,96);
        else if(water>.58){r=49;g=169;b=221;}
        else sample(181+(i+j)%6,Math.min(107,100+Math.floor((.58-water)*19)));
      }
      const fleck=water>.25?0:grain;
      image.data.set([r+fleck,g+fleck,b+fleck,255],index);
    }
    ctx.putImageData(image,0,0);
    this.terrainSheets.set(key,tile);
    return tile;
  }

  paintTerrainTile(ctx,x,y,dx,dy,n){
    const mask=this.terrainArt[y][x],type=this.terrainGrid[y][x];
    ctx.drawImage(this.terrainStamp(mask,type,n%3),dx,dy,32,32);
    const sheet=this.textures.get('woods-terrain').getSourceImage();
    if(type==='water'&&n%9===0&&mask==='wwwwwwwww'){
      ctx.drawImage(sheet,226,116,16,8,dx,dy+6,32,16);
    }
    if(mask==='ggggggggg'&&n%11===0&&['mountain','woods','grass'].includes(type)){
      const sx=type!=='grass'?224:224+16*(n%3);
      const sy=type==='mountain'?32:type==='woods'?64:48;
      ctx.drawImage(sheet,sx,sy,16,16,dx,dy,32,32);
    }
  }

  paintLedges(ctx,cx,cy){
    // Draw a one-tile ribbon through cliff centres. Include the surrounding halo
    // so the canvas clips sloping joins identically on both sides of each seam.
    const sheet=this.textures.get('woods-terrain').getSourceImage();
    const cell=(x,y)=>this.terrainArt[y]?.[x]?.[4];
    for(let y=cy*16-1;y<=cy*16+16;y++)for(let x=cx*16-1;x<=cx*16+16;x++){
      const kind=cell(x,y);
      if(kind!=='c'&&kind!=='v')continue;
      const vertical=kind==='v';
      const step=dir=>{
        for(const shift of [0,-1,1]){
          if(cell(x+(vertical?shift:dir),y+(vertical?dir:shift))===kind)return shift;
        }
        return null;
      };
      const left=step(-1),right=step(1);
      ctx.save();
      ctx.translate(x*32-cx*512,y*32-cy*512);
      if(vertical)ctx.transform(0,1,1,0,0,0);
      for(let i=0;i<16;i++){
        const shift=i<8?left:right;
        const end=Math.min(i,15-i);
        const inset=shift===null?[6,4,2,1][end]||0:0;
        const offset=2*Math.round((shift||0)*(7.5-end));
        const height=16-inset*2;
        const sx=96+i;
        ctx.drawImage(sheet,sx,160,1,16,i*2,offset+inset*2,2,height*2);
      }
      ctx.restore();
    }
  }

  streamChunks(focusX=this.player.x,focusY=this.player.y) {
    const cx=Math.floor(focusX/512),cy=Math.floor(focusY/512);
    const key=cx+','+cy;
    if(key===this.lastChunk) return;
    this.lastChunk=key;
    const needed=new Set();
    for(let j=Math.max(0,cy-1);j<=Math.min(6,cy+1);j++) for(let i=Math.max(0,cx-2);i<=Math.min(11,cx+2);i++){
      const id=i+','+j;needed.add(id);
      if(this.chunks.has(id)) continue;
      const firstChild=this.children.list.length;
      const g=this.add.graphics().setDepth(-100);
      const groundKey='chunk-ground-'+id;const groundTex=this.textures.createCanvas(groundKey,512,512);const ctx=groundTex.context;ctx.imageSmoothingEnabled=false;const ground=this.add.image(i*512,j*512,groundKey).setOrigin(0).setDepth(-99);ground.once('destroy',()=>this.textures.remove(groundKey));
      const palette={grass:0x58764b,woods:0x405f40,mountain:0x777d70,farm:0x8a704d,road:0xa58b60,water:0x477d89,sand:0xc0ae7e,dock:0x94704c,cliff:0x75634d,lot:0x938466,plaza:0x9d9983,valleycliff:0x625442,fence:0x64804a,forestwall:0x304c35};
      for(let y=j*16;y<j*16+16;y++) for(let x=i*16;x<i*16+16;x++){
        const type=this.terrain(x,y),px=x*32,py=y*32,n=((x*73856093 ^ y*19349663)>>>0)%101;
        g.fillStyle(palette[type]);g.fillRect(px,py,32,32);
        g.fillStyle(n%2?0xffffff:0x000000,0.025+(n%4)*0.015);g.fillRect(px,py,32,32);
        if(type==='water'){g.fillStyle(0x9bc4c3,.28);g.fillRect(px+5,py+8+n%15,14,2);}
        if(type==='dock'){g.lineStyle(1,0x59442e,.8);g.lineBetween(px,py+1,px+32,py+1);}
        if(type==='grass'||type==='woods'){g.fillStyle(0x9ab16c,.55);g.fillRect(px+5+n%17,py+9,2,4);}
        if(type==='farm'){g.fillStyle(0x64804a);g.fillRect(px,py,32,32);if(n<45&&!this.plots.has(x+','+y)){g.fillStyle(0x385a36);for(let k=0;k<4;k++)g.fillRect(px+5+k*5,py+13-k%2*5,3,9+k%3);}if(n%13===0&&Math.hypot(x-48,y-30)>5&&Math.hypot(x-52,y-35)>5)this.drawTree(px+16,py+16);else if(n%17===0&&Math.hypot(x-48,y-30)>5&&Math.hypot(x-52,y-35)>5)this.addRock(px+16,py+16);}
        if(type==='farm'&&this.plots.has(x+','+y)) this.drawPlot(x,y);
        if(type==='cliff'||type==='valleycliff'){g.fillStyle(0x4d463c);g.fillRect(px,py+8,32,24);g.fillStyle(0x93816a);g.fillRect(px+2,py+8,28,5);g.fillStyle(0x63804c);g.fillRect(px,py,32,7);g.fillStyle(0x635747);g.fillRect(px+8+n%9,py+15,3,15);}
        if(type==='forestwall'){if(x%2===0&&y%2===0)this.drawTree(px+16,py+16);}
        if(type==='fence'){const vertical=this.terrain(x,y-1)==='fence'||this.terrain(x,y+1)==='fence';g.fillStyle(0x493a29);if(vertical){g.fillRect(px+10,py,12,32);g.fillStyle(0xa18151);g.fillRect(px+12,py,4,32);g.fillRect(px+8,py+8,16,8);}else{g.fillRect(px,py+10,32,13);g.fillStyle(0xa18151);g.fillRect(px,py+11,32,4);g.fillRect(px+12,py+6,7,22);}}
        if(['grass','farm','woods','mountain','sand'].includes(type)&&n%5===0&&!this.plots.has(x+','+y)){const kind=type==='woods'?(n%3===0?'mushroom':'fern'):type==='mountain'?'pebbles':type==='sand'?'reeds':['flowers','daisies','fern','clover'][n%4];const deco=this.add.image(px+8+n%16,py+12+n%13,'nature-'+kind).setDepth(-95);deco.decoKey=x+','+y;if(['flowers','daisies','fern','clover','reeds'].includes(kind)){deco.setOrigin(.5,1);deco.y+=deco.displayHeight/2;this.vegetation.set(deco.decoKey,deco);deco.once('destroy',()=>{this.vegetation.delete(deco.decoKey);this.swaying.delete(deco);});}}
        if(type!=='dock'&&type!=='fence')this.paintTerrainTile(ctx,x,y,px-i*512,py-j*512,n);

        if(type==='lot'){
          const l=this.buildLots.find(l=>x>=l.x&&x<l.x+l.w&&y>=l.y&&y<l.y+l.h);
          g.fillStyle(0xa99a77,.35).fillRect(px+2,py+2,28,28);
          g.lineStyle(2,0x645943,.8);
          if(x===l.x)g.lineBetween(px+2,py,px+2,py+32);
          if(x===l.x+l.w-1)g.lineBetween(px+30,py,px+30,py+32);
          if(y===l.y)g.lineBetween(px,py+2,px+32,py+2);
          if(y===l.y+l.h-1&&x!==l.x+Math.floor(l.w/2))g.lineBetween(px,py+30,px+32,py+30);
          if((x===l.x||x===l.x+l.w-1)&&(y===l.y||y===l.y+l.h-1)){g.fillStyle(0x6a5035).fillRect(px+12,py+10,7,12);g.fillStyle(0xb9a27c).fillRect(px+12,py+10,7,3);}
        }
        if(type==='plaza'){
          g.lineStyle(1,0x777766,.5);g.strokeRect(px+1,py+1,30,30);
          if(n%3===0){g.lineStyle(1,0x575747,.8);g.lineBetween(px+3,py+7,px+17,py+15);g.lineBetween(px+17,py+15,px+13,py+29);}
          if(n%5===0)this.add.image(px+16,py+20,'nature-fern').setDepth(-95);
        }
        if(x>=112&&x<=183&&y>=63&&y<=109&&type==='grass'&&n%7===0){
          this.add.image(px+16,py+18,n%2?'nature-fern':'nature-pebbles').setDepth(-95).setTint(0xb9b39a);
        }
        if((type==='woods'&&n<23)||(type==='grass'&&n<3&&(x<40||y>100||x>170))) this.drawTree(px+16,py+16);
        if(type==='mountain'&&n<20) this.addRock(px+16,py+16);
      }
      // Merge adjacent water tiles into one collision rectangle per row.
      for(let y=j*16;y<j*16+16;y++){
        let x=i*16;
        while(x<i*16+16){
          if(!['water','cliff','valleycliff','forestwall','fence'].includes(this.terrain(x,y))){x++;continue;}
          const first=x;while(x<i*16+16&&['water','cliff','valleycliff','forestwall','fence'].includes(this.terrain(x,y)))x++;
          const z=this.add.zone((first+x)*16,y*32+16,(x-first)*32,32);this.solidGroup.add(z);z.body.updateFromGameObject();
        }
      }
      this.paintLedges(ctx,i,j);
      groundTex.refresh();this.chunks.set(id,Object.assign(this.children.list.slice(firstChild),{ground}));
    }
    for(const [id,objects] of this.chunks) if(!needed.has(id)){
      for(const o of objects){if(!o.scene)continue;if(o.resourceKey)this.resources.delete(o.resourceKey);if(o.plotKey)this.plotViews.delete(o.plotKey);if(o.body)this.solidGroup.remove(o,false,false);o.destroy();}
      this.chunks.delete(id);
    }
  }

  addBuilding(x, y, w, h, wall, roof, label) {
    const building=this.add.image(x,y+h/2,label==='YOUR HOUSE'?'house-1':'house-2').setOrigin(.5,1).setDisplaySize(w,h+30).setDepth(y+h/2);
    if(label!=='SHED'&&label!=='YOUR HOUSE'&&label!=='FISHING SHACK'){
      building.setTint(0xb4aa91);
      const decay=this.add.graphics().setDepth(y+h/2+1);
      if(label==='VACANT COTTAGE'){this.cottage=building;this.boards=decay;}
      decay.fillStyle(0x493a2c,.9).fillRect(x-15,y+h/2-40,30,6).fillRect(x-15,y+h/2-28,30,5);
      decay.fillStyle(0x89734c).fillRect(x-17,y+h/2-41,34,3).fillRect(x-17,y+h/2-29,34,3);
      for(const dx of [-w*.39,w*.38]){this.add.image(x+dx,y+h/2-5,'nature-fern').setOrigin(.5,1).setDepth(y+h/2+2);this.add.image(x+dx*.8,y+h/2+5,'nature-pebbles').setDepth(y+h/2+3);}
    }
    this.doorTargets.push({x,y:y+h/2-15,label,home:label==='YOUR HOUSE',building:true});
    const obstacle = this.add.zone(x, y + 15, w - 8, h - 30);
    this.solidGroup.add(obstacle);
    obstacle.body.setSize(w - 8, h - 30);
    obstacle.body.updateFromGameObject();
  }

  addFence(x, y) {
    const g = this.add.graphics().setDepth(y+14);
    g.fillStyle(0x6e5438, 1);
    g.fillRect(x - 3, y - 12, 6, 26);
    g.fillRect(x - 14, y - 7, 28, 5);
    g.fillRect(x - 14, y + 3, 28, 5);
    const block = this.add.zone(x, y + 1, 14, 16);
    this.solidGroup.add(block);
    block.body.setSize(14, 16);
    block.body.updateFromGameObject();
  }

  makeTreeTextures(){
    const src=this.textures.get('farm-tree-new').getSourceImage();
    const t=this.textures.createCanvas('tree-new',96,96);
    t.context.imageSmoothingEnabled=false;
    t.context.drawImage(src,47,81,28,41,20,8,56,82);
    t.refresh();
  }

  makeNatureTextures(){
    const atlas=this.textures.get('new-decor').getSourceImage();
    for(const [name,x,y] of [['wildflower',0,16],['sprout',16,16],['bloom',32,16],['fungus',0,32],['reed',96,32],['stone',0,48]]){
      const t=this.textures.createCanvas('scenery-'+name,32,32);t.context.imageSmoothingEnabled=false;t.context.drawImage(atlas,x,y,16,16,0,0,32,32);t.refresh();
    }

    const keys={flowers:'flower',daisies:'flower',fern:'grass-a',clover:'grass-b',mushroom:'grass-c',pebbles:'rocks',reeds:'grass-c'};
    for(const [k,v] of Object.entries(keys)){const src=this.textures.get(v).getSourceImage(),t=this.textures.createCanvas('nature-'+k,24,24);t.context.imageSmoothingEnabled=false;t.context.drawImage(src,0,0,Math.min(16,src.width),Math.min(16,src.height),0,0,24,24);t.refresh();}
  }

  drawTree(x,y) {
    const key=Math.floor(x/32)+','+Math.floor(y/32); if(this.removed.has(key))return;
    const v=((Math.floor(x/32)*17+Math.floor(y/32)*31)%3+3)%3;
    const sprite=this.add.image(x,y+20,'tree-new').setOrigin(.5,.9).setDepth(y+20).setTint([0xffffff,0xe5f0d7,0xcbe0c3][v]);
    const trunk=this.add.zone(x,y+12,12,18);this.solidGroup.add(trunk);trunk.body.updateFromGameObject();
    if(this.terrain(Math.floor(x/32),Math.floor(y/32))!=='forestwall'){sprite.resourceKey=key;this.resources.set(key,{kind:'tree',sprite,body:trunk,hp:this.damage.get(key)||8});}
  }

  createMinimap() {
    const g=this.make.graphics({x:0,y:0,add:false});
    const colors={grass:0x78915e,farm:0x9ba36a,woods:0x34553b,mountain:0x858a7c,road:0xc6aa78,water:0x4c8596,sand:0xcbbb8d,dock:0xa47a4d,cliff:0x655744,lot:0xb6a17c,plaza:0xb3ac92,valleycliff:0x655744,fence:0x79593c,forestwall:0x294532};
    for(let y=0;y<112;y++)for(let x=0;x<192;x++){g.fillStyle(colors[this.terrain(x,y)]);g.fillRect(x,y,1,1);}
    g.generateTexture('regional-map',192,112);g.destroy();
    // DOM overlay stays fixed regardless of camera zoom and scrolling.
    const host=document.getElementById('game');
    host.style.position='relative';
    const panel=document.createElement('div');panel.className='regional-minimap';panel.style.cssText='position:absolute;right:12px;top:12px;width:192px;max-width:32%;z-index:5;background:#17281e;border:2px solid #b5a67b;padding:5px;box-shadow:0 3px 12px #0007;pointer-events:none;';
    const canvas=document.createElement('canvas');canvas.width=192;canvas.height=112;canvas.style.cssText='display:block;width:100%;image-rendering:pixelated;';
    const label=document.createElement('div');label.textContent='HEARTHWOOD · M: MAP';label.style.cssText='font:10px Silkscreen, monospace;color:#e6d6ae;text-align:center;padding:4px 0 0;';
    panel.append(canvas,label);host.appendChild(panel);
    const source=this.textures.get('regional-map').getSourceImage(),ctx=canvas.getContext('2d');
    this.refreshMap=()=>{ctx.drawImage(source,0,0);ctx.fillStyle='#fff1ad';ctx.fillRect(this.player.x/32-2,this.player.y/32-2,4,4);};
    this.input.keyboard.on('keydown-M',()=>{const big=panel.style.width==='576px';panel.style.width=big?'192px':'576px';panel.style.maxWidth=big?'32%':'85%';});
    this.events.once('shutdown',()=>panel.remove());
    this.refreshMap();
  }

  addRock(x, y) {
    const key=Math.floor(x/32)+','+Math.floor(y/32);if(this.removed.has(key))return;
    const g=this.add.image(x,y,'nature-pebbles').setDisplaySize(32,32).setDepth(y+9);
    const rock = this.add.zone(x, y, 22, 16);
    this.solidGroup.add(rock);
    rock.body.setSize(22, 16);
    rock.body.updateFromGameObject();
    g.resourceKey=key;this.resources.set(key,{kind:'rock',sprite:g,body:rock,hp:this.damage.get(key)||6});
  }


  season(){return Math.floor((this.day-1)/28)%4;}
  weather(d=this.day){
    const n=(d*17+Math.floor(d/4)*7)%23;
    return n<6?(Math.floor((d-1)/28)%4===3?'Snow':'Rain'):n<12?'Wind':'Clear';
  }
  gain(skill){
    const xp=this.story.xp;
    xp[skill]=(xp[skill]||0)+1;
    if(xp[skill]%5===0){
      this.floatReward(this.player.x,this.player.y,skill+' Lv '+this.level(skill));
      if(this.level(skill)===3&&!this.story.perks[skill])this.notice(skill+' path unlocked in Journal › Skills');
    }
  }
  level(skill){return 1+Math.floor((this.story.xp[skill]||0)/5);}
  perk(skill){return this.story.perks[skill]||'';}
  skillPaths(){
    return {
      Farming:[['Harvest Moon','Harvest one extra crop.'],['Seedkeeper','Harvests return an extra seed.']],
      Forestry:[['Lumberjack','Trees give two extra wood.'],['Forager','Trees may uncover seeds.']],
      Mining:[['Delver','Mine actions cost one less energy.'],['Prospector','Mine routes give one extra basic material.']],
      Fishing:[['Angler','Land one extra fish.'],['Stillwater','The catch zone is wider.']],
      Crafting:[['Careful Hands','Recipes costing five materials refund one.'],['Artisan','Placing a new decoration earns 8 G.']],
      Friendship:[['Good Neighbor','Completed requests earn 25% more gold.'],['Listener','First daily conversations restore 5 energy.']]
    };
  }
  requestFor(name){
    return {
      Mara:{title:'Market basket',need:{carrot:3},reward:60,text:'Three carrots would prove the farm road is working again.'},
      Jun:{title:'Strong joints',need:{wood:8,copper:2},reward:75,text:'I need straight timber and copper straps for the shop benches.'},
      Elias:{title:'Neighbors counted',need:{friendship:3},reward:100,text:'Speak with three townsfolk until they know you well enough to be counted.'},
      Ada:{title:'A proper supper',need:{fish:2,turnip:2},reward:85,text:'Fresh fish and turnips might convince travelers to stay the night.'},
      Finn:{title:'River survey',need:{fish:4},reward:70,text:'Four catches will tell me whether the river is recovering.'},
      Rowan:{title:'Workshop footing',need:{stone:8,iron:2},reward:95,text:'The old workshop needs stone footings and iron braces.'}
    }[name];
  }
  requestReady(name){
    const q=this.requestFor(name);if(!q)return false;
    return Object.entries(q.need).every(([key,n])=>key==='friendship'
      ?Object.values(this.story.friends).filter(value=>value>=2).length>=n
      :(key==='fish'?this.totalFish():(this.bag[key]||0))>=n);
  }
  completeRequest(name){
    const q=this.requestFor(name);if(!q||this.story.requests[name]||!this.requestReady(name))return false;
    for(const [key,n] of Object.entries(q.need))if(key!=='friendship'){if(key==='fish')this.consumeFish(n);else this.bag[key]-=n;}
    const bonus=this.perk('Friendship')==='Good Neighbor'?Math.ceil(q.reward*.25):0;
    this.money+=q.reward+bonus;this.story.requests[name]=this.day;delete this.story.activeRequests[name];
    this.story.friends[name]=(this.story.friends[name]||0)+2;
    for(let i=0;i<3;i++)this.gain('Friendship');
    this.saveFarm();this.refreshFarmUI();return true;
  }
  renown(){return Object.keys(this.story.requests).length;}
  initJournal(){
    const host=document.getElementById('game'),button=document.createElement('button'),d=document.createElement('dialog');
    this.book=d;
    this.journalButton=button;
    button.textContent='Journal · J';button.className='legacy-hud-button';
    button.style.cssText='position:absolute;left:12px;top:48%;z-index:12;background:#354a38;color:#fff1c9;border:2px solid #d3ab70;padding:8px;cursor:pointer';
    d.style.cssText='width:min(490px,82vw);max-height:74vh;background:#fff0cd;color:#402c22;border:5px solid #815635;border-radius:10px;font:15px/1.5 system-ui;padding:18px';
    host.append(button,d);
    button.onclick=()=>{this.playEffect('click');this.journal();};
    this.input.keyboard.on('keydown-J',e=>{if(!e.repeat)this.journal();});
    this.input.keyboard.on('keydown-C',e=>{if(!e.repeat)this.journal('Craft');});
    const craftButton=document.createElement('button');craftButton.className='legacy-hud-button';craftButton.textContent='Craft · C';craftButton.style.cssText=button.style.cssText+';top:calc(48% + 42px)';host.append(craftButton);craftButton.onclick=()=>this.journal('Craft');this.events.once('shutdown',()=>craftButton.remove());
    d.onclose=()=>{d.classList.remove('conversation','farm-welcome');this.fishing=null;this.fight=null;this.input.keyboard.enabled=true;this.input.enabled=true;this.resetTouchInput();};
    this.events.once('shutdown',()=>{d.remove();button.remove();this.ambience?.close();this.effectsContext?.close();});
    this.decor=new Map();
    for(const [id,type] of Object.entries(this.story.tiles))this.paintDecor(id,type);
    this.wind=this.add.graphics().setDepth(9500).setScrollFactor(0);
  }
  decorCosts(){
    return {Torch:{torch:1},Slate:{stone:1},Oak:{wood:1},Brick:{stone:2},Mosaic:{stone:2,crystal:1},
      Scarecrow:{wood:5,radish:1},'Hay bale':{wood:2,seeds:3},
      'Fern bed':{wood:8,turnip:1},'Rose bed':{wood:8,radish:2},
      'Oak chest':{wood:5},'Iron chest':{wood:6,iron:1},
      'Pine wardrobe':{wood:9},'Walnut wardrobe':{wood:10,copper:1},
      'Book shelf':{wood:6},'Pot shelf':{wood:5,stone:3}};
  }
  paintDecor(id,type){
    const indoor=id.includes('|');
    if(indoor&&(!this.insideHome||!id.startsWith(this.currentRoom+'|')))return;
    this.decor.get(id)?.destroy();this.decor.delete(id);
    if(!type)return;
    const [x,y]=id.split('|').pop().split(',').map(Number);
    const g=this.add.graphics().setPosition(32*x,32*y).setDepth(type==='Torch'?32*y+28:-60);
    this.decor.set(id,g);
    const path=['Slate','Oak','Brick','Mosaic'].includes(type);
    if(indoor){this.homeObjects.push(g);g.setDepth(path?10001:10002);}
    else if(!path)g.setDepth(y*32+24);
    const box=(x,y,w,h,c)=>g.fillStyle(c).fillRect(x,y,w,h);
    const dark=0x473029,gold=0xf3c572,wood=0xb57644;
    if(type==='Brick'||type==='Mosaic'){
      box(0,0,32,32,0x52483d);
      for(let j=0;j<4;j++)for(let i=0;i<4;i++){
        const x=i*8,y=j*8;
        if(type==='Mosaic')box(x,y,7,7,(i+j)%2?0x43837d:0xdccfa5);
        else if((i+j)%2===0)box(x,y,Math.min(15,31-x),7,j%2?0xb05c42:0xc17b57);
        else if(!i)box(x,y,7,7,0xbd7356);
      }
      return;
    }
    if(!path&&type!=='Torch'){
      box(2,23,28,5,0x534432);
      if(type==='Scarecrow'){
        box(14,-8,4,35,dark);box(0,1,32,4,wood);box(7,0,18,14,0x536a88);
        box(10,-12,12,12,gold);box(12,-7,2,2,dark);box(18,-7,2,2,dark);
        box(9,-16,14,5,wood);box(5,-12,22,3,dark);
      }else if(type==='Hay bale'){
        box(1,6,30,19,0xb97730);box(1,5,30,9,gold);
        for(const x of [6,23])box(x,5,3,20,0x89522b);
      }else if(type.endsWith('bed')){
        box(3,-9,26,36,dark);box(5,-6,22,29,0xf8ebc7);box(9,-4,14,6,0xffffff);
        box(5,4,22,18,type==='Fern bed'?0x498263:0xb55469);box(5,17,22,2,gold);
      }else if(type.endsWith('chest')){
        box(2,5,28,21,dark);box(4,7,24,16,type==='Oak chest'?wood:0x7d95a4);
        box(2,13,28,3,dark);box(14,12,5,6,gold);
      }else{
        box(2,-15,28,41,dark);
        for(let i=0;i<2;i++){
          if(type.endsWith('wardrobe')){
            box(4+i*13,-12,11,35,type==='Pine wardrobe'?wood:0x805243);box(11+i*7,6,2,4,gold);
          }else{
            const y=i*18;
            box(3,y,26,3,wood);
            if(type==='Book shelf')for(let k=0;k<5;k++)box(5+k*4,y-10+k%3,3,10-k%3,[gold,0x527868,0xb95845][k%3]);
            else for(const x of [6,18]){box(x,y-7,8,7,0xc97451);box(x+2,y-11,4,5,0x87ad63);}
          }
        }
      }
      return;
    }
    if(type==='Torch'){
      g.fillStyle(0x453023).fillRect(14,7,5,21);
      g.fillStyle(0xff9130).fillCircle(16,5,7);g.fillStyle(0xffef91).fillCircle(16,4,4);
    }else for(let i=0;i<4;i++){
      const a=(i%2)*16,b=Math.floor(i/2)*16;
      g.fillStyle(0x554d45).fillRoundedRect(a,b,16,16,3);
      g.fillStyle(type==='Slate'?0x899094:0xbe945f).fillRoundedRect(a+1,b,14,13,3);
    }
  }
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
      if(this.terrain(a,b)!=='farm'||this.resources.has(key)||this.story.tiles[key]||this.story.farm.objects[key]||buildingAt(this.story.farm,a,b)||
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
  journal(page='Farm',note='',person=null){
    const d=this.book,s=this.story,b=this.bag,room=this.insideHome?this.currentRoom:'';
    if(this.pendingReport||this.sleeping||this.inventoryPanel.style.display==='block')return;
    this.cancelFarmPlacement();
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
    if(page!=='Story')line(['wood','stone','copper'].map(k=>(b[k]||0)+' '+k).join(' · ')+' · '+this.energy+' energy');
    if(['Craft','Mines'].includes(page))line(this.metals().map(k=>k+' '+b[k]).join(' · '),'div');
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
    const tabs=['Farm','Build','Craft','Market','Ranch','Fish','Mines','Skills','Calendar','People','Story'];
    const nav=line('','div');nav.className='farm-tabs';
    for(const tab of tabs)nav.append(btn(tab==='Story'?'Town story':tab,()=>this.journal(tab),page===tab));
    if(note)line(note,'h3');
    if(this.renderFarmPage(page,line,btn,finish))return;
    if(page==='Story'){
      const planned=s.style||s.cottagePlan;
      line(planned?'The lantern road':this.firstChapter()==='invited'?'Chapter 1 · A note from Mara':s.soilTrial?'Chapter 1 · Proof in the soil':'Chapter 1 · Settling in','h2');
      line(!planned?this.settlingTip():!s.style?'Restore the old carpentry shack so Jun can return and help build a new store. Gather 10 wood and 6 stone and choose a finish.':
        !s.met?'Find Jun at the restored cottage in southwest town (132, 96), south of the old store. Speak to her before 18:00.':
        !s.beacon?'Jun found the old ferry bell. Craft a torch, reach mine floor 3 and bring 1 crystal and 1 torch to Elias in the Community Hall, the mayor’s office (155, 78).':
        !s.shed&&!s.farm.buildings.some(b=>b.type==='shed'&&b.ready<=this.day)?'The ferry lantern shines again. Build a workshop shed from Blueprints.':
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
      this.renderFarmCraft(line,btn,recipe,finish);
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
        !room&&this.terrain(x,y)==='farm'&&!this.plots.has(id)&&!this.resources.has(id)&&!this.story.farm.objects[id]&&!buildingAt(this.story.farm,x,y)&&!this.inShed(x,y)&&!(x>=45&&x<=52&&y>=28&&y<=33)){
        for(const [type,cost] of Object.entries(costs)){
          if(indoor&&['Torch','Hay bale','Scarecrow'].includes(type))continue;
          recipe('Place '+type,cost,()=>{s.tiles[pos]=type;this.paintDecor(pos,type);if(this.perk('Crafting')==='Artisan')this.money+=8;});
        }
      }else line('Find clear farm soil or move toward the middle of your house, studio or shed.');
      if(!s.wing)recipe('House expansion I · north studio',{wood:20,stone:12,copper:4},()=>s.wing=true);
      if(s.shed)line('Your original shed is still available. New workshop sheds are in Blueprints.');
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
      const pond=this.isFarmPondNear();near=near||pond;
      if(!s.rod)line('Make a willow rod in Craft (3 wood).');
      else if(!near||this.insideHome)line('Stand within two tiles of water outdoors.');
      else{
        const cost=Math.max(1,3-this.level('Fishing'));
        const half=(this.perk('Fishing')==='Stillwater'?18:12)+(b.bait>0?5:0);
        line((pond?'Homestead pond':'River bank')+' · Reel in while the float crosses the green band. Misses cost no energy. '+(b.bait?'Bait widens the catch zone and is used on a successful catch.':'Craft bait to widen the catch zone.'));
        const strip=line('','div');strip.style.cssText='height:18px;background:linear-gradient(90deg,#537f90 '+(50-half)+'%,#88c653 '+(50-half)+'% '+(50+half)+'%,#537f90 '+(50+half)+'%);overflow:hidden';
        const float=document.createElement('div');float.style.cssText='height:18px;width:6px;background:#fff0ae';strip.append(float);
        const start=performance.now();
        const at=()=>50+48*Math.sin((performance.now()-start)/490-1.57);
        const tick=()=>{if(!d.open||!strip.isConnected)return;float.style.marginLeft=at()+'%';requestAnimationFrame(tick);};tick();
        btn('Reel in · '+cost+' energy',()=>{
          if(Math.abs(at()-50)>half){this.playEffect('miss');return finish('The fish slipped away.');}
          this.playEffect('fish');
          const species=chooseFish(this.season(),this.weather(),Math.random(),pond),qty=(this.weather()==='Rain'?2:1)+(this.perk('Fishing')==='Angler'?1:0);
          this.energy-=cost;b[species]=(b[species]||0)+qty;if(b.bait)b.bait--;
          this.story.farm.stats.fish+=qty;this.gain('Fishing');finish('Landed '+qty+' '+(ITEMS[species]?.name||'river fish')+'! Ship your catch.');
        },this.energy<cost);
      }
    }
    if(page==='Market'){
      this.renderSeedMarket(line,btn,finish);
      line('Sell goods immediately','h3');
      for(const item of Object.values(this.sellItems)){
        const key=item.key,qty=b[key]||0;if(!qty||key.endsWith('Seed')||key==='seeds')continue;
        const value=Math.floor(item.price*(s.charter?1.15:1))*qty;
        btn('Sell '+qty+' '+item.name+' · '+value+' G',()=>{if((b[key]||0)!==qty)return;this.playEffect('coin');this.money+=value;b[key]=0;finish('Sold.','Market');});
      }
    }
    if(page==='Calendar'){
      line(season+' · Year '+(1+Math.floor((this.day-1)/112)),'h2');
      const grid=line('','div');grid.style.cssText='display:grid;grid-template-columns:repeat(7,1fr);gap:3px;font-size:12px';
      for(let i=1;i<=28;i++){
        const day=this.day-(this.day-1)%28+i,cell=line(i+' '+this.weather(day),'div');
        cell.style.cssText='word-spacing:60px;text-align:center;padding:6px 0;background:'+(day===this.day?'#eab563':'#ead9b4');grid.append(cell);
      }
      line('Rain waters crops and doubles catches. Seasonal crops become dormant in unsuitable weather; plant year-round roots or winter crops to keep the farm productive.');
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
  conversation(person,note,line,btn){
    const [name]=person,s=this.story,b=this.bag,q=this.requestFor(name);
      const memories={Mara:'I kept the last turnip seeds dry inside a teapot.',Jun:'Elias carved our initials on the bell frame. I thought the river took it.',Elias:'I rang the bell until the last family reached high ground.',Finn:'The river changed course. I still find fence posts in my nets.',Ada:'We slept twelve to a room that night. Nobody complained.',Rowan:'Jun taught me to follow the grain. I still keep her first plane.'};
    const say=msg=>{this.saveFarm();this.refreshFarmUI();this.journal('Talk',msg,person);};
    line(name+'  ♥ '+(s.friends[name]||0),'strong');
    line(note||this.dailyGreeting(name)).setAttribute('aria-live','polite');
    if(q&&!s.requests[name]&&(name!=='Mara'||s.activeRequests.Mara||this.firstChapter()==='restoration')){
      if(!s.activeRequests[name])btn('How can I help?',()=>{
        s.activeRequests[name]=true;
        say(q.text+'  •  Added to Journal — '+q.title+' ('+q.reward+' G).');
      });
      else if(this.requestReady(name))btn('Turn in · '+q.title,()=>{
        const gold=this.money;
        if(this.completeRequest(name))say('That’s exactly what I needed. Thank you, '+this.character.name+'!  +'+(this.money-gold)+' G · +2 ♥');
      });
      else btn('Remind me · '+q.title,()=>say(q.text+' '+this.requestProgress(name)));
    }
    btn('What happened here?',()=>say(memories[name]));
    if(b.radish>0&&s.gifts[name]!==this.day)btn('Give a radish',()=>{
      b.radish--;s.gifts[name]=this.day;s.friends[name]++;this.gain('Friendship');
      say('For me? I’ll save half for supper.  +1 ♥');
    });
    if(s.friends[name]>=3)btn('Share a quiet moment',()=>say(name==='Finn'?'Come back in rain. Fish gather in pairs by the reeds.':'I used to think about leaving. Now I look forward to your visits.'));
    if(name==='Elias')btn('Mayor’s office',()=>this.journal());
    if(name==='Mara')btn('Browse seeds',()=>this.journal('Market'));
    if(name==='Jun')btn('View plans',()=>this.journal('Craft'));
    btn('Goodbye',()=>this.book.close());
  }
  requestProgress(name){
    return Object.entries(this.requestFor(name).need).map(([k,n])=>{
      const count=k==='friendship'?Object.values(this.story.friends).filter(v=>v>=2).length:this.bag[k]||0;
      return (k==='friendship'?'Neighbors with 2 ♥':k)+' '+Math.min(count,n)+'/'+n;
    }).join(' · ');
  }
  settlingTip(){
    const plots=[...this.plots.values()];
    const stage=this.firstChapter();
    if(stage==='invited')return 'Mara wants to talk. Follow the road east from your farm, then southeast into the village. Visit the Old General Store (141, 78) between 6 AM and 6 PM. Press F at the door and Space near Mara.';
    if(stage==='growing'||stage==='ruins')return 'Carrots harvested: '+this.story.soilTrial.count+'/20. Till grass, select carrots in Market, plant and water for three days. Each ripe plant counts once. You can sell the harvest.';
    if(this.day>=3)return 'Explore at your own pace. Follow the east road into town, or tend your farm. Mara will send word after five days.';
    if(this.level('Farming')>1||this.story.xp.Farming)return 'Drag your harvest into the shipping box near home. You’ll get paid after sleeping.';
    if(!plots.length)return 'Try the hoe on a clear patch of grass near home. One tile is enough.';
    if(!plots.some(p=>p.crop))return 'Select your seeds and plant one in the soil you tilled.';
    if(plots.some(cropReady))return 'Click a ripe crop to harvest it.';
    if(plots.some(p=>p.crop&&!p.wet))return 'Use your watering can on the planted soil. Dark soil is watered.';
    return 'Your plants are watered. Explore at your own pace, then sleep in your bed at home.';
  }
  playEffect(name){
    const volume=this.settings?.masterVolume??.65;
    if(!volume)return;
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
      const ctx=this.effectsContext||(this.effectsContext=new Audio());
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
      if(ctx.state!=='running')return;
      const profiles={axe:[115,65,.13,850,.19],pick:[920,310,.12,2900,.17],hoe:[170,70,.12,550,.13],water:[680,230,.24,1200,.11],plant:[440,620,.09,800,.08],harvest:[520,880,.16,1000,.10],step:[95,55,.055,420,.045],run:[125,65,.06,600,.055],craft:[360,780,.20,1300,.12],coin:[740,1200,.16,1800,.10],door:[180,90,.18,600,.10],talk:[420,510,.08,900,.045],fish:[760,340,.23,1500,.11],miss:[240,120,.12,650,.08],guard:[320,100,.14,2100,.13],strike:[220,75,.13,1900,.15],sleep:[390,195,.35,500,.07],click:[450,360,.045,800,.035]};
      const [from,to,duration,cutoff,level]=profiles[name]||profiles.click;
      const t=ctx.currentTime,env=ctx.createGain(),tone=ctx.createOscillator(),noise=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
      env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(Math.max(.0002,level*volume),t+.008);env.gain.exponentialRampToValueAtTime(.0001,t+duration);
      tone.type='sine';tone.frequency.setValueAtTime(from*(.94+Math.random()*.12),t);tone.frequency.exponentialRampToValueAtTime(to,t+duration);
      if(!this.effectNoise){this.effectNoise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const samples=this.effectNoise.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;}
      noise.buffer=this.effectNoise;filter.type='lowpass';filter.frequency.value=cutoff;
      const mix=ctx.createGain();mix.gain.value=['axe','pick','hoe','water','step','run','strike','guard'].includes(name)?.85:.23;
      noise.connect(filter).connect(mix).connect(env);tone.connect(env);env.connect(ctx.destination);
      tone.start(t);noise.start(t,Math.random()*.5);tone.stop(t+duration);noise.stop(t+duration);
      tone.onended=()=>{tone.disconnect();noise.disconnect();filter.disconnect();mix.disconnect();env.disconnect();};
    }catch{}
  }
  toggleBreeze(){
    if(this.ambience){this.ambience.close();this.ambience=null;return;}
    const ctx=this.ambience=new AudioContext(),buffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
    const samples=buffer.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    src.buffer=buffer;src.loop=true;filter.frequency.value=450;gain.gain.value=.09*this.settings.masterVolume;
    src.connect(filter).connect(gain).connect(ctx.destination);src.start();
  }
  buildShed(){
    const [x,y]=this.story.shed;this.addBuilding(x*32+16,(y-2)*32,122,92,0,0,'SHED');
  }
  restoreShop(){
    if(!this.story.style)return;
    this.cottage.setTint({'Honey oak':0xffdea0,'Blue slate':0xa8cbef,Rosewood:0xffaf9a}[this.story.style]);
    this.boards.setVisible(false);
    this.doorTargets.find(t=>t.label==='VACANT COTTAGE').label='CARPENTRY';
  }
  atmosphere(){
    if(this.time.now<(this.nextSky||0))return;
    this.nextSky=this.time.now+50;
    const g=this.wind,c=this.cameras.main,t=this.settings.reducedMotion?0:this.time.now/1000,w=this.weather();
    g.clear();this.dayShade.style.backgroundImage='none';
    if(this.insideHome)return;
    const tint=[0xffffff,0xfff2ba,0xffbc85,0xcfe6ff][this.season()];
    for(const objects of this.chunks.values())if(objects.ground)objects.ground.setTint(tint);
    const lights=[];
    for(const [id,obj] of this.decor){
      if(this.story.tiles[id]!=='Torch')continue;
      const x=100*(obj.x+16-c.worldView.x)/c.worldView.width,y=100*(obj.y+5-c.worldView.y)/c.worldView.height;
      if(x< -20||x>120||y< -20||y>120)continue;
      lights.push('radial-gradient(circle at '+x+'% '+y+'%,rgba(255,195,88,.68),transparent '+(90+4*Math.sin(t*5))+'px)');
    }
    if(lights.length)this.dayShade.style.backgroundImage=lights.slice(0,18).join(',');
    if(!this.settings.weatherEffects)return;
    const rain=w==='Rain',snow=w==='Snow',speed=w==='Wind'?125:30,density=this.settings.reducedMotion ? .28 : 1;
    for(let i=0;i<Math.ceil((rain?115:snow?60:22)*density);i++){
      const x=(i*177.71+t*(speed+i%8)+Math.sin(t+i)*9)%c.width;
      const y=(i*89.3+t*(rain?440:snow?55:12)+Math.sin(i+t)*4+10)%c.height;
      if(rain)g.lineStyle(1,0xb6ddfa,.6).lineBetween(x,y,x-2,y+11);
      else g.fillStyle(snow?0xffffff:this.season()===2?0xfab054:0xffefaa,.65).fillRect(x,y,snow?3:4,2);
    }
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
    if(id===4)return Object.values(this.sellItems).find(i=>i.key===this.seedKey());
    return this.sellItems[id];
  }
  seedKey(){return seedFor(this.story.seed);}
  harvest(p){
    this.playEffect('harvest');const kind=p.kind||'radish';
    if(kind==='carrot'&&cropReady(p)&&this.firstChapter()==='growing')this.story.soilTrial.count++;
    const yieldCount=1+Math.min(2,Math.floor(this.level('Farming')/3))+(this.perk('Farming')==='Harvest Moon'?1:0)+(p.fertilized?1:0);
    this.bag[kind]=(this.bag[kind]||0)+yieldCount;this.story.farm.stats.harvest+=yieldCount;
    if(kind==='radish')this.bag.seeds++;
    if(this.perk('Farming')==='Seedkeeper')this.bag[seedFor(kind)]++;
    this.gain('Farming');const c=CROPS[kind];p.crop=!!c?.regrow;p.age=p.crop?c.days-c.regrow:0;p.fertilized=false;
    return kind;
  }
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
    this.story.farm=initExpansion(this.story.farm);if(!CROPS[this.story.seed])this.story.seed='radish';
    this.damage=new Map(save.damage||[]);this.removed=new Set(save.removed||[]);this.plots=new Map(save.plots||[]);
    this.money=Object.keys(save).length?Math.max(0,Number(save.money)||0):100;this.sellItems={4:{key:'seeds',name:'Radish seeds',price:3},6:{key:'wood',name:'Wood',price:2},7:{key:'stone',name:'Stone',price:3},8:{key:'radish',name:'Radish',price:15},
      9:{key:'carrot',name:'Carrot',price:21},10:{key:'turnip',name:'Turnip',price:26},
      11:{key:'carrotSeed',name:'Carrot seeds',price:6},12:{key:'turnipSeed',name:'Turnip seeds',price:8},...Object.fromEntries(this.extraItems().map((key,i)=>[13+i,{key,name:ITEMS[key]?.name||key[0].toUpperCase()+key.slice(1),price:ITEMS[key]?.price??[3,16,30,7,16,32,55,95][i]}]))};
    for(const [i,[key,c]] of Object.entries(Object.entries(CROPS).slice(3)))this.sellItems[100+Number(i)]={key:seedFor(key),name:c.name+' seeds',price:c.cost};
    this.shipped=Object.fromEntries(Object.values(this.sellItems).map(item=>[item.key,Math.max(0,Number(save.shipped?.[item.key])||0)]));this.pendingReport=save.pendingReport||null;this.bag={iron:0,silver:0,cobalt:0,adamantite:0,fish:0,copper:0,crystal:0,torch:0,carrot:0,turnip:0,carrotSeed:0,turnipSeed:0,seeds:20,wood:0,stone:0,radish:0,...save.bag};for(const key of Object.keys(ITEMS))this.bag[key]=Math.max(0,Number(this.bag[key])||0);for(const kind of Object.keys(CROPS))this.bag[seedFor(kind)]=Math.max(0,Number(this.bag[seedFor(kind)])||0);
    this.day=save.day||1;this.dayMinute=Number.isFinite(save.dayMinute)?Phaser.Math.Clamp(save.dayMinute,0,1439):360;this.energy=save.energy??100;this.selected=0;this.sitting=false;this.inventoryLayout=Array.isArray(save.inventoryLayout)?save.inventoryLayout.slice(0,63):[0,1,2,3,4,null,6,7,8];while(this.inventoryLayout.length<63)this.inventoryLayout.push(null);
    this.syncInventoryLayout();
    this.tools=[['🪓','Axe'],['⛏','Pickaxe'],['⚒','Hoe'],['💧','Watering can'],['🌱','Radish seeds'],['','Empty']];
  }
  extraItems(){return ['torch','fish','crystal','copper','iron','silver','cobalt','adamantite',...Object.keys(ITEMS)];}
  syncInventoryLayout(){
    const counts={4:this.bag[this.seedKey()],6:this.bag.wood,7:this.bag.stone,8:this.bag.radish,9:this.bag.carrot,10:this.bag.turnip,...Object.fromEntries(this.extraItems().map((key,i)=>[13+i,this.bag[key]]))};
    const seen=new Set();
    this.inventoryLayout=this.inventoryLayout.map(id=>{if(id==null||seen.has(id)||!(id>=0&&id<=3||counts[id]>0))return null;seen.add(id);return id;});
    for(const id of [0,1,2,3,4,6,7,8,9,10,...this.extraItems().map((_,i)=>13+i)])if(!seen.has(id)&&(id<4||counts[id]>0)){const slot=this.inventoryLayout.indexOf(null);if(slot>=0)this.inventoryLayout[slot]=id;}
  }
  saveFarm(){this.syncInventoryLayout();try{localStorage.setItem('hearthwood-farm-v1',JSON.stringify({character:this.character,settings:this.settings,damage:[...this.damage],story:this.story,removed:[...this.removed],plots:[...this.plots],bag:this.bag,money:this.money,shipped:this.shipped,pendingReport:this.pendingReport,inventoryLayout:this.inventoryLayout,day:this.day,dayMinute:this.dayMinute,energy:this.energy}));}catch{}}
  createFarmUI(){
    const host=document.getElementById('game');
    const panel=document.createElement('div');panel.className='farm-hud';panel.style.cssText='position:absolute;bottom:8px;left:50%;transform:translateX(-50%);z-index:8;max-width:98%;padding:4px;color:#fff4d5;font:12px Silkscreen, monospace;text-align:center;';
    const bar=document.createElement('div');bar.className='farm-hotbar';bar.style.cssText='display:grid;grid-template-columns:repeat(9,minmax(25px,44px));gap:2px;background:#453b30;padding:5px;border:2px solid #b9a582;border-radius:6px;';
    this.itemNames=['Axe','Pickaxe','Hoe','Watering can','Radish seeds','Empty','Wood','Stone','Radish','Carrot','Turnip'];
    this.itemIcons=Array.from({length:9},(_,i)=>{const src=this.textures.get(i<6?'held-'+i:['item-wood','item-stone','item-radish'][i-6]).getSourceImage();const cv=document.createElement('canvas');cv.width=src.width;cv.height=src.height;cv.getContext('2d').drawImage(src,0,0);return cv.toDataURL();});

    const tooltip=document.createElement('div');
    tooltip.style.cssText='position:fixed;z-index:10001;pointer-events:none;display:none;max-width:220px;background:#392d24;color:#fff0ce;border:2px solid #c9aa77;padding:8px 10px;box-shadow:0 4px 12px #0006;font:12px Silkscreen, monospace;';
    document.body.append(tooltip);
    for(const key of ['carrot-3','turnip-3','carrot-1','turnip-1'])
      this.itemIcons.push(this.textures.get(key).getSourceImage().toDataURL());
    this.radishSeedIcon=this.itemIcons[4];
    this.itemNames.push('Carrot seeds','Turnip seeds',...this.extraItems().map(key=>ITEMS[key]?.name||key[0].toUpperCase()+key.slice(1)));
    const colors=['#e7a34a','#69a5c5','#bca5ec','#bc784f','#b7b9ba','#e0e5ef','#477cbf','#a75868'];
    for(const [i,key] of this.extraItems().entries()){
      if(ITEMS[key]){this.itemIcons.push(this.farmIcon(key));continue;}
      const cv=document.createElement('canvas');cv.width=cv.height=24;const g=cv.getContext('2d');
      g.fillStyle='#352e2a';g.fillRect(5,7,14,12);g.fillStyle=colors[i];g.fillRect(6,6,12,12);g.fillStyle='#ffffff88';g.fillRect(7,7,7,3);
      if(key==='torch'){g.clearRect(0,0,24,24);g.fillStyle='#86532e';g.fillRect(10,9,4,13);g.fillStyle='#f28c38';g.fillRect(7,3,10,9);g.fillStyle='#ffe8a0';g.fillRect(10,4,4,6);}
      if(key==='fish'){g.clearRect(0,0,24,24);g.fillStyle=colors[i];g.fillRect(4,8,13,8);g.fillRect(17,6,4,12);g.fillStyle='#26343b';g.fillRect(6,10,2,2);}
      this.itemIcons.push(cv.toDataURL());
    }
    for(const [i,[key]] of Object.entries(Object.entries(CROPS).slice(3)))this.itemIcons[100+Number(i)]=this.farmIcon(key);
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
      el.addEventListener('pointerenter',e=>{if(!this.touchMode)showTip(el,e);});el.addEventListener('pointermove',e=>{if(!this.touchMode)showTip(el,e);});el.addEventListener('pointerleave',hideTip);
      el.addEventListener('click',()=>{if(this.touchMode&&this.inventoryPanel?.style.display==='block')this.tapInventory(index);});
      el.addEventListener('pointerdown',e=>{
        hideTip();
        e.stopPropagation();if(this.inventoryPanel?.style.display!=='block'){if(hot){this.selected=i;this.refreshFarmUI();}return;}
        if(this.touchMode)return;
        if(this.inventoryLayout[index]==null)return;
        e.preventDefault();el.setPointerCapture(e.pointerId);
        const ghost=img.cloneNode();ghost.style.cssText='position:fixed;width:38px;height:38px;pointer-events:none;z-index:10000;image-rendering:pixelated;transform:translate(-50%,-50%);';document.body.append(ghost);
        const move=ev=>{ghost.style.left=ev.clientX+'px';ghost.style.top=ev.clientY+'px';};move(e);el.style.opacity='.5';
        const finish=ev=>{el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',finish);el.removeEventListener('pointercancel',finish);ghost.remove();el.style.opacity='';if(ev.type==='pointercancel')return;const hit=document.elementFromPoint(ev.clientX,ev.clientY);if(this.shippingPanel?.style.display==='block'&&hit?.closest('[data-shipping-drop]')){this.shipInventoryItem(this.inventoryLayout[index],ev.shiftKey);return;}const target=hit?.closest('[data-inventory-slot]');if(!target)return;const to=Number(target.dataset.inventorySlot);if(to!==index){[this.inventoryLayout[index],this.inventoryLayout[to]]=[this.inventoryLayout[to],this.inventoryLayout[index]];this.saveFarm();}else if(hot)this.selected=i;this.refreshFarmUI();};
        el.addEventListener('pointermove',move);el.addEventListener('pointerup',finish);el.addEventListener('pointercancel',finish);
      });return el;
    };
    this.slots=Array.from({length:9},(_,i)=>{const el=slot(i,true);bar.append(el);return el;});
    this.farmStatus=document.createElement('div');this.farmStatus.className='farm-status';this.farmStatus.style.cssText='padding:4px;text-shadow:1px 1px #222;';
    this.farmNotice=document.createElement('div');this.farmNotice.className='farm-notice';this.farmNotice.style.cssText='min-height:14px;color:#ffe3a5;text-shadow:1px 1px #222;';
    this.energyLabel=document.createElement('div');this.energyLabel.className='energy-side';
    this.energyText=document.createElement('div');
    const track=document.createElement('div');track.className='energy-track';
    this.energyFill=document.createElement('div');this.energyFill.className='energy-fill';track.append(this.energyFill);
    this.energyLabel.append(track,this.energyText);
    this.moneyLabel=document.createElement('div');this.moneyLabel.className='farm-money';this.moneyLabel.style.cssText='position:absolute;left:12px;top:46px;z-index:6;background:#302b23ed;color:#f7d77c;border:2px solid #bca77b;padding:6px;font-size:12px;pointer-events:none;';host.append(this.moneyLabel);
    this.clockLabel=document.createElement('div');this.clockLabel.className='game-clock';
    this.dayShade=document.createElement('div');this.dayShade.className='day-shade';
    panel.append(this.farmNotice,bar,this.farmStatus);host.append(this.dayShade,this.clockLabel,this.energyLabel,panel);
    this.updateDayCycle(0);
    const inv=document.createElement('div');inv.className='inventory-panel';inv.style.cssText='position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);z-index:10;background:#c8b99d;border:4px solid #554735;box-shadow:0 8px 40px #0009;padding:14px;color:#382e24;font:bold 14px Silkscreen, monospace;display:none;width:min(430px,85%);box-sizing:border-box;';
    const title=document.createElement('div');title.className='inventory-title';
    const caption=document.createElement('strong');caption.textContent=this.touchMode?'Inventory':'Inventory · E / Esc to close';
    const close=document.createElement('button');close.className='inventory-close';close.textContent='Close ×';close.onclick=()=>this.toggleInventory(false);title.append(caption,close);inv.append(title);
    if(this.touchMode){
      const actions=document.createElement('div');actions.className='inventory-touch-actions';const label=document.createElement('div');label.className='inventory-touch-hint';
      const make=(text,act)=>{const btn=document.createElement('button');btn.type='button';btn.textContent=text;btn.onclick=act;btn.hidden=true;actions.append(btn);return btn;};
      actions.append(label);
      const ship=single=>{if(this.inventoryPick==null||this.shippingPanel?.style.display!=='block')return;const id=this.inventoryLayout[this.inventoryPick];if(this.saleFor(id)){this.shipInventoryItem(id,single);this.inventoryPick=null;this.refreshInventorySelection();}};
      const one=make('Ship 1',()=>ship(true)),all=make('Ship stack',()=>ship(false)),clear=make('Clear selection',()=>{this.inventoryPick=null;this.refreshInventorySelection();});this.touchInventoryUI={label,one,all,clear};inv.append(actions);
    }
    const grid=document.createElement('div');grid.className='inventory-grid';grid.style.cssText='display:grid;grid-template-columns:repeat(9,1fr);gap:3px;';
    grid.style.maxHeight='min(270px,36vh)';grid.style.overflowY='auto';
    this.bagSlots=Array.from({length:54},(_,i)=>{const el=slot(i,false);grid.append(el);return el;});inv.append(grid);
    const label=document.createElement('div');label.textContent='Hotbar';label.style.margin='12px 0 5px';inv.append(label);
    const row=document.createElement('div');row.className='inventory-grid inventory-hot';row.style.cssText=grid.style.cssText;this.inventoryHot=Array.from({length:9},(_,i)=>{const el=slot(i,true);row.append(el);return el;});inv.append(row);host.append(inv);this.inventoryPanel=inv;
    this.input.keyboard.on('keydown',e=>{if(e.repeat)return;if(/^[1-9]$/.test(e.key)){this.selected=Number(e.key)-1;this.refreshFarmUI();}if(['e','i'].includes(e.key.toLowerCase())){this.toggleInventory();}if(e.key==='Escape')this.toggleInventory(false);if(inv.style.display==='none'){hideTip();if(this.shippingPanel)this.shippingPanel.style.display='none';}});
    this.input.keyboard.on('keydown-SPACE',event=>{
      const p=this.nearestResident;
      if(this.insideHome&&this.currentRoom.startsWith('FARM ')){if(!event.repeat){this.activeFarmBuilding=Number(this.currentRoom.split(' ')[1]);this.journal('Building');}return;}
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
    this.input.on('pointerdown',p=>{if((p.wasTouch||p.leftButtonDown())&&inv.style.display==='none'&&this.homePanel?.style.display!=='flex'&&!this.book?.open){if(this.touchMode&&this.farmPlacement){const w=this.cameras.main.getWorldPoint(p.x,p.y);this.mobilePlacementTarget={x:Math.floor(w.x/32),y:Math.floor(w.y/32)};this.updateFarmGhost();return;}this.useTool(p);}});
    this.input.on('wheel',(_p,_o,_dx,dy)=>{this.selected=(this.selected+(dy>0?1:8))%9;this.refreshFarmUI();});
    this.events.once('shutdown',()=>{panel.remove();inv.remove();tooltip.remove();this.dayShade.remove();this.clockLabel.remove();this.energyLabel.remove();this.moneyLabel.remove();this.shippingPanel?.remove();this.reportPanel?.remove();});this.refreshFarmUI();
  }
  refreshFarmUI(){
    this.syncInventoryLayout();
    this.itemNames[4]=CROPS[this.story.seed].name+' seeds';
    this.itemIcons[4]=this.story.seed==='radish'?this.radishSeedIcon:this.farmIcon(this.story.seed);
    const counts=[null,null,null,null,this.bag[this.seedKey()],null,this.bag.wood,this.bag.stone,this.bag.radish,this.bag.carrot,this.bag.turnip,null,null,...this.extraItems().map(key=>this.bag[key])];
    for(const group of [this.slots,this.inventoryHot,this.bagSlots])group.forEach(b=>{
      const index=Number(b.dataset.inventorySlot),id=this.inventoryLayout[index];
      b.icon.style.visibility=id==null?'hidden':'visible';if(id!=null)b.icon.src=this.itemIcons[id];
      b.setAttribute('aria-label',id==null?'Empty':this.itemNames[id]);b.count.textContent=id==null?'':counts[id]??'';
      b.style.borderColor=index===this.selected?'#fff4cd':'#81745e';b.style.background=index===this.selected?'#c9b88c':'#a6987f';
    });
    if(this.journalButton)this.journalButton.textContent='Journal · J';
    this.moneyLabel.textContent='G '+this.money;
    this.energyText.textContent=this.energy+' / 100';this.energyFill.style.height=Math.max(0,this.energy)+'%';this.energyFill.style.background=this.energy<20?'#d46b4c':this.energy<45?'#d4b65c':'#82b85b';this.refreshTouchHUD();
    this.farmStatus.textContent=this.character.name+' · Day '+this.day+' · '+(this.itemNames[this.inventoryLayout[this.selected]]||'Empty')+' · E: Inventory · B: Farm';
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
  drawPlot(x,y){
    const key=x+','+y,p=this.plots.get(key);if(!p)return;
    let g=this.plotViews.get(key);if(!g||!g.scene){g=this.add.graphics().setDepth(-80);g.plotKey=key;this.plotViews.set(key,g);const chunk=this.chunks.get(Math.floor(x/16)+','+Math.floor(y/16));if(chunk)chunk.push(g);}
    g.clear();const px=x*32,py=y*32;
    g.fillStyle(p.wet?0x50382a:0x89603e);g.fillRoundedRect(px+1,py+1,30,30,3);
    g.fillStyle(p.wet?0x79523a:0xb08655);for(let i=0;i<3;i++)g.fillRect(px+4,py+6+i*8,24,2);
    if(p.fertilized){g.fillStyle(0xc7ac60);for(let i=0;i<5;i++)g.fillRect(px+5+(i*13)%23,py+5+(i*9)%23,2,2);}
    let crop=g.cropSprite;
    if(p.crop){
      const key=(CROPS[p.kind]?p.kind:'radish')+'-'+cropFrame(p);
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
    if(this.pendingReport||this.sleeping||this.insideHome||this.shippingPanel?.style.display==='block'||this.book?.open)return;
    const w=worldOverride||this.cameras.main.getWorldPoint(pointer.x,pointer.y);
    if(this.useFarmAt(w))return;
    if(this.story.rod&&this.terrain(Math.floor(w.x/32),Math.floor(w.y/32))==='water'&&Math.hypot(w.x-this.player.x,w.y-(this.player.y+18))<110){this.journal('Fish');return;}
    if(!worldOverride){const target=this.interactionAt(w);if(target){if(target.shipping)this.openShipping();else if(target.building)this.enterHome(target.label);return;}}
    const {x,y,key,r,hitX,hitY}=this.targetAt(w);
    if(Phaser.Math.Distance.Between(this.player.x,this.player.y+18,hitX,hitY)>80)return this.notice('Move closer.');
    if(this.time.now<(this.toolReady||0))return;this.toolReady=this.time.now+420;
    const p=this.plots.get(key),tool=this.inventoryLayout[this.selected]??5;
    if(cropReady(p)&&!r){
      this.sitting=false;this.swingUntil=this.time.now+420;this.swingTool=5;this.picking=true;
      const dx=hitX-this.player.x,dy=hitY-this.player.y-18;this.facing=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');
      this.time.delayedCall(210,()=>{if(!cropReady(p))return;const kind=this.harvest(p);this.drawPlot(x,y);this.saveFarm();this.refreshFarmUI();this.notice(kind==='carrot'&&this.story.soilTrial&&!this.story.cottagePlan?'Carrots · '+this.story.soilTrial.count+'/20':'Harvested '+kind);this.floatReward(hitX,hitY,'+'+kind);});
      return;
    }
    this.picking=false;
    if(this.extraItems()[tool-13]==='compost'){
      if(!p||p.fertilized||!this.bag.compost)return this.notice('Choose unfertilized tilled soil.');
      p.fertilized=true;this.bag.compost--;this.drawPlot(x,y);this.playEffect('plant');this.saveFarm();this.refreshFarmUI();return this.notice('Compost applied · +1 crop at harvest');
    }
    if(tool>=5)return;if(r&&((r.kind==='tree'&&tool!==0)||(r.kind==='rock'&&tool!==1)))return this.notice(r.kind==='tree'?'Use your axe.':'Use your pickaxe.');
    const cost=[2,2,1,1,0][tool];if(this.energy<cost)return this.notice('Too tired. Return home to rest.');
    if(!r){
      if(this.terrain(x,y)!=='farm')return this.notice('Choose a farm tile.');
      if(x>=45&&x<=51&&y>=28&&y<=32)return this.notice('Keep the farmhouse clear.');
      if(this.inShed(x,y)||buildingAt(this.story.farm,x,y)||this.story.farm.objects[key])return this.notice('Keep construction clear.');if(this.story.tiles[key])return this.notice('Lift decoration in Craft.');if(tool===2&&p)return this.notice('Already tilled.');
      if(tool===3&&(!p||p.wet))return this.notice(p?'Already watered.':'Till the soil first.');
      if(tool===4&&!CROPS[this.story.seed].seasons.includes(this.season()))return this.notice('This variety is out of season.');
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
    else if(tool===2){if(p)return this.notice('Already tilled.');this.plots.set(key,{wet:this.weather()==='Rain',crop:false,age:0});this.notice('Soil tilled.');}
    else if(tool===4){if(!p||p.crop)return this.notice('Choose empty tilled soil.');if(!this.bag[this.seedKey()])return this.notice('No seeds left.');this.bag[this.seedKey()]--;p.kind=this.story.seed;p.crop=true;p.age=0;this.notice(p.kind+' planted.');}
    else if(tool===3){if(!p)return this.notice('Till the soil first.');p.wet=true;this.notice('Watered.');}
    else if(tool===5){if(!cropReady(p))return this.notice('Not ready to harvest.');const kind=this.harvest(p);this.notice('Harvested '+kind);}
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
    const farm=this.story.farm;
    farm.stats.shipped+=items.reduce((sum,i)=>sum+i.qty,0);
    nightAnimals(farm,this.bag,this.day);
    const prevSeason=this.season(),rain=this.weather()==='Rain';
    this.dayMinute=rest?360:0;if(rest)this.energy=100;this.day++;
    for(const [key,p] of this.plots){
      growCrop(p,p.wet||rain,prevSeason);
      const [x,y]=key.split(',').map(Number);
      p.wet=this.weather()==='Rain'||irrigated(farm,x,y);
      if(this.plotViews.has(key))this.drawPlot(x,y);
    }
    this.redrawFarmBuildings();for(const [key,o] of Object.entries(farm.objects))if(o.work)this.drawFarmObject(key);
    
    this.saveFarm();this.refreshFarmUI();this.notice('A new day begins. Check crops, buildings and animals!');this.showEarningsReport();
  }

  makeCharacterAssets(){
    const src=this.textures.get('item-radish').getSourceImage(),t=this.textures.createCanvas('held-5',16,16);t.context.drawImage(src,0,0,16,16);t.refresh();
  }

  makeCharacterAnimations(){
    installCozyCharacters(this);
    const texture=this.textures.get('cozy-chicken');const frames=[];
    for(let i=0;i<4;i++){const frame='coop-'+i;texture.add(frame,0,i*32,64,32,32);frames.push({key:'cozy-chicken',frame});}
    if(!this.anims.exists('cozy-chicken-idle'))this.anims.create({key:'cozy-chicken-idle',frames,frameRate:4,repeat:-1});
  }

  createCharacterSprite(x,y,appearance,dir='down',tint=0xffffff){
    const style=cozyStyle(appearance);
    const sprite=this.add.sprite(x,y,cozyTexture(style),'idle-base-'+dir+'-0')
      .setOrigin(.5,COZY_ORIGIN).setScale(COZY_SCALE).setTint(tint);
    sprite.cozyStyle=style;
    return sprite;
  }

  playCharacter(sprite,key,ignoreIfPlaying=false){
    sprite.play(cozyAnimation(sprite.cozyStyle,key),ignoreIfPlaying);
  }

  drawPlayer(container){
    this.playerShadow=this.add.graphics();
    this.playerShadow.fillStyle(0x26352a,.35).fillEllipse(0,22,24,8);
    this.playerArt=this.createCharacterSprite(0,22,this.character.appearance,'down',this.character.tint);
    this.playerAccessory=this.add.graphics().setDepth(2);
    const headY=this.character.appearance==='girl'?-19:-23;
    if(this.character.accessory==='cap'){
      this.playerAccessory.fillStyle(0x293d31).fillRect(-11,headY-2,23,8);
      this.playerAccessory.fillStyle(0x688b5c).fillRect(-9,headY,19,5).fillRect(5,headY+4,10,3);
    }else if(this.character.accessory==='flower'){
      this.playerAccessory.fillStyle(0x4d7a4b).fillRect(9,headY+2,2,9);
      this.playerAccessory.fillStyle(0xf0cf68);for(const [x,y] of [[10,headY],[7,headY+2],[13,headY+2],[10,headY+5]])this.playerAccessory.fillRect(x-1,y-1,3,3);
      this.playerAccessory.fillStyle(0x9b6539).fillRect(9,headY+1,3,3);
    }else if(this.character.accessory==='bandana'){
      this.playerAccessory.fillStyle(0xb34e4c).fillRect(-12,headY+9,24,3).fillRect(10,headY+11,5,3);
    }
    container.add([this.playerShadow,this.playerArt,this.playerAccessory]);
    this.facing='down';
  }

  animatePlayer(vx,vy){
    const active=this.time.now<(this.swingUntil||0);
    const moving=!!(vx||vy)&&!active;
    if(moving)this.facing=Math.abs(vx)>Math.abs(vy)?(vx<0?'left':'right'):(vy<0?'up':'down');
    const dir=this.facing;
    const tool=['axe','pickaxe','hoe','water','base'][this.inventoryLayout[this.selected]]||'base';
    const action=this.picking?'harvest':({0:'axe',1:'pickaxe',2:'hoe',3:'water',4:'plant',sword:'sword'})[this.swingTool];
    const key=active&&action?'action-'+action+'-'+dir:this.sitting?'sit-'+dir:(moving?((this.keys.SHIFT.isDown||this.mobileRunning)?'run':'walk'):'idle')+'-'+tool+'-'+dir;
    if(this.currentPlayerAnimation!==key){
      this.playCharacter(this.playerArt,key);
      this.currentPlayerAnimation=key;
      // All Cozy poses have the same foot origin, including tool actions.
      this.playerAccessory?.setVisible(!active&&!this.sitting);
    }
  }

  addWorldLabels() {
    for(const [x,y,label] of [[20,12,'NORTHRIDGE MOUNTAINS'],[48,24,'YOUR FARM'],[27,79,'WILLOW WOODS'],[122,34,'LAKESIDE DOCKS'],[148,69,'HEARTHWOOD']]){
      this.add.text(x*32,y*32,label,{fontFamily:'Silkscreen',fontSize:'15px',color:'#f0dfb4',backgroundColor:'#26372d',padding:{x:8,y:5}}).setOrigin(.5).setDepth(9000);
    }
  }

  updateTileCursor() {
    const p=this.cameras.main.getWorldPoint(this.input.activePointer.x,this.input.activePointer.y);
    const {x,y,r,hitX,hitY}=this.targetAt(p);
    this.tileCursor.clear();
    if(x<0||y<0||x>=192||y>=112) return;
    const near=Phaser.Math.Distance.Between(this.player.x,this.player.y+18,hitX,hitY)<=TILE*2.5;
    this.tileCursor.lineStyle(2,near?0xe8d6a0:0xffffff,near?0.9:0.25);
    if(r){const b=r.sprite.getBounds();this.tileCursor.strokeEllipse(r.body.x,r.body.y+5,30,13);}else this.tileCursor.strokeRect(x*TILE+1,y*TILE+1,TILE-2,TILE-2);
  }

  updateVegetation(vx,vy){
    if(this.settings.reducedMotion){for(const d of this.swaying)d.setAngle(0).setScale(1);this.swaying.clear();return;}
    const now=this.time.now,px=this.player.x,py=this.player.y+18;
    if(Math.hypot(vx,vy)>12){
      const tx=Math.floor(px/32),ty=Math.floor(py/32);
      for(let y=ty-1;y<=ty+1;y++)for(let x=tx-1;x<=tx+1;x++){
        const d=this.vegetation.get(x+','+y);
        if(!d||Math.hypot(d.x-px,d.y-py)>24||now<(d.swayCooldown||0))continue;
        d.swayStart=now;d.swayCooldown=now+330;
        d.swayAngle=(Math.abs(vx)>12?Math.sign(vx):Math.sign(vy)*.45)*Math.min(24,10+Math.hypot(vx,vy)/16);
        d.swayY=Math.sign(vy)*.12;this.swaying.add(d);
      }
    }
    for(const d of this.swaying){
      const t=(now-d.swayStart)/480;
      if(t>=1){d.setAngle(0).setScale(1);this.swaying.delete(d);continue;}
      const wave=Math.sin(t*Math.PI*4)*(1-t)*(1-t);
      d.setAngle(d.swayAngle*wave).setScale(1,1-d.swayY*wave);
    }
  }
  updateDayCycle(delta){
    if(!this.clockLabel||this.pendingReport)return;
    if(!this.sleeping&&!this.pendingReport&&this.dialogPanel?.style.display!=='block'&&this.inventoryPanel?.style.display!=='block'){
      this.dayMinute+=Math.min(delta,100)*1440/1200000;
      if(this.dayMinute>=1440){this.dayMinute=1439;if(this.bedtimeWarning!==this.day){this.bedtimeWarning=this.day;this.notice('It is late. Return home and sleep to start tomorrow.');}}
    }
    const m=this.dayMinute,h=Math.floor(m/60),minute=Math.floor(m%60/5)*5;
    const stamp=(h%12||12)+':'+String(minute).padStart(2,'0')+' '+(h<12?'AM':'PM');
    const phase=h<5||h>=20?'Night':h<8?'Dawn':h<17?'Daylight':'Dusk';
    const label=this.weather()+' · DAY '+this.day+' · '+stamp+' · '+phase;
    if(this.clockLabel.textContent!==label){this.clockLabel.textContent=label;this.refreshMobileClock();}
    const stops=[[0,24,34,79,.58],[300,24,34,79,.58],[360,224,139,75,.23],[480,255,235,180,0],[960,255,235,180,0],[1080,217,112,55,.25],[1200,24,34,79,.58],[1440,24,34,79,.58]];
    let i=0;while(i<stops.length-2&&m>stops[i+1][0])i++;
    const a=stops[i],b=stops[i+1],t=(m-a[0])/(b[0]-a[0]);
    const v=a.slice(1).map((n,j)=>n+(b[j+1]-n)*t);
    this.dayShade.style.backgroundColor='rgba('+v.slice(0,3).map(Math.round).join(',')+','+(v[3]*(this.insideHome ? .35 : 1))+')';
    if(delta&&this.time.now>(this.nextClockSave||0)){this.nextClockSave=this.time.now+15000;this.saveFarm();}
  }
  update() {
    if(this.landscape)return;
    if(this.book?.open){
      this.resetTouchInput();this.player.body.setVelocity(0,0);
      for(const p of this.residents||[])this.playCharacter(p.sprite,'idle-base-down',true);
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
    const running=this.keys.SHIFT.isDown||this.mobileRunning;
    const speed = running ? 310 : 150;
    body.setMaxVelocity(speed,speed);
    let vx = 0, vy = 0;
    if (this.keys.A.isDown || this.keys.LEFT.isDown || this.mobileKeys?.left) vx -= speed;
    if (this.keys.D.isDown || this.keys.RIGHT.isDown || this.mobileKeys?.right) vx += speed;
    if (this.keys.W.isDown || this.keys.UP.isDown || this.mobileKeys?.up) vy -= speed;
    if (this.keys.S.isDown || this.keys.DOWN.isDown || this.mobileKeys?.down) vy += speed;
    if (vx && vy) { vx *= 0.7071; vy *= 0.7071; }
    if(this.mobileVector&&(this.mobileVector.x||this.mobileVector.y)){vx=this.mobileVector.x*speed;vy=this.mobileVector.y*speed;}
    if(this.mobileUse&&!this.touchBlocked()&&this.time.now>=this.mobileUseAt){this.mobileUseAt=this.time.now+450;this.mobileUseAction();}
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
    if(this.time.now>(this.nextCursorUpdate||0)){if(this.farmPlacement)this.updateFarmGhost();else if(!this.touchMode)this.updateTileCursor();this.nextCursorUpdate=this.time.now+50;}
  }
}

Object.assign(WorldScene.prototype,farmMethods,mobileMethods);

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 960,
  height: 540,
  backgroundColor: '#526d48',
  pixelArt: true,
  antialias: false,
  physics: { default: 'arcade', arcade: { debug: false, gravity: { x: 0, y: 0 } } },
  scene: [WorldScene],
  input:{activePointers:3},
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }
};

// Startup diagnostics: show runtime errors in the page instead of leaving a blank green canvas.
function showStartupError(title, detail) {
  let panel = document.getElementById('startup-error');
  if (!panel) {
    panel = document.createElement('pre');
    panel.id = 'startup-error';
    panel.style.cssText = 'position:relative;z-index:20;white-space:pre-wrap;overflow-wrap:anywhere;margin:12px;padding:14px;background:#321f1c;color:#ffe4d6;border:1px solid #b96b52;border-radius:8px;font:12px/1.5 Silkscreen, monospace;max-height:260px;overflow:auto;';
    document.querySelector('#game-shell')?.appendChild(panel);
  }
  panel.textContent = title + '\\n' + String(detail || 'No additional details');
}

window.addEventListener('error', (event) => {
  showStartupError('HEARTHWOOD RUNTIME ERROR', event.error?.stack || event.message);
});
window.addEventListener('unhandledrejection', (event) => {
  showStartupError('HEARTHWOOD STARTUP ERROR', event.reason?.stack || event.reason);
});

async function bootGame(launch){
try {
  window.hearthwoodLaunch=launch;
  const subtitle=document.querySelector('.brand-subtitle');
  if(subtitle)subtitle.textContent='Welcome, '+launch.profile.character.name;
  await Promise.race([document.fonts.load('16px "Silkscreen"').catch(()=>{}),new Promise(resolve=>setTimeout(resolve,1800))]);
  const mobile=window.hearthwoodTouch;const host=document.getElementById('game');
  const game = new Phaser.Game(mobile?{...config,width:Math.max(1,host.clientWidth),height:Math.max(1,host.clientHeight),scale:{mode:Phaser.Scale.RESIZE,autoCenter:Phaser.Scale.NO_CENTER}}:config);
  game.events.once('ready', () => {
    document.getElementById('boot-status')?.remove();
  });
} catch (error) {
  showStartupError('HEARTHWOOD COULD NOT START', error.stack || error);
}

}
window.hearthwoodTouch=setupTouchLayout();
if(new URLSearchParams(location.search).has('landscape'))bootGame({mode:'landscape',profile:loadTitleProfile()});
else showTitleScreen().then(bootGame).catch(error=>showStartupError('HEARTHWOOD COULD NOT START',error.stack||error));
