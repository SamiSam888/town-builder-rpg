import { titleElement } from './title.js';

export class Story {
  farmWelcome(){
    const d=this.book,{x,y}=this.player;
    const still=this.settings.reducedMotion;
    const mara=this.add.sprite(x+(still?64:258),y+22,'character-base','idle-base-left-0')
      .setOrigin(.5,.84).setScale(1.25).setTint(0xe6b18c).setDepth(y+23);
    this.player.setDepth(y+22);
    this.facing='right';
    this.playerArt.play('idle-base-right');
    this.cameras.main.centerOn(x,y);
    const arrival=[this.playerArt,this.playerShadow,this.playerAccessory].filter(Boolean);
    if(!still){
      this.cameras.main.fadeIn(550);
      for(const part of arrival)part.x=112;this.playerArt.play('walk-base-left');
      this.tweens.add({targets:arrival,x:0,duration:1000,onComplete:()=>this.playerArt.play('idle-base-right')});
    }
    this.input.keyboard.enabled=false;this.input.enabled=false;
    const pages=[
      'You must be '+this.character.name+'! I’m Mara. I run the little shop down the road. Welcome to your farm.',
      'Before the flood, this road was lined with produce carts. Now most families are scraping by. Some weeks my shelves are nearly bare.',
      'People say the river washed the goodness out of these fields. I’m glad someone’s here to give them a chance. Take a few days to settle in.',
      'See that box beside the house? Put your harvest there. I’ll collect it overnight and pay you in the morning.',
      'I packed 20 radish seeds for you. Let’s start with just one. I’ll leave the hoe in your hands.',
      'Click the grass beside the path to till it. Plant a seed there, then water it. You can check your journal anytime with J.'
    ];
    let page=0,done=false;
    const stop=()=>{
      this.tweens.killTweensOf(mara);
      for(const part of arrival)this.tweens.killTweensOf(part);
      for(const part of arrival)part.x=0;
      this.playerArt.play('idle-base-right');
    };
    const arrive=()=>{
      stop();mara.x=x+64;mara.play('idle-base-left');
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
        mara.play('walk-base-right');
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
      mara.play('walk-base-left');
      this.tweens.add({targets:mara,x:x+64,duration:1500,onComplete:()=>mara.play('idle-base-left')});
    }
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
    const actor=(offset,dir,tint)=>this.add.sprite(x+offset,y+39,'character-base','idle-base-'+dir+'-0')
      .setOrigin(.5,.84).setScale(1.25).setTint(tint).setDepth(y+60);
    const mara=actor(-33,'right',0xe6b18c),farmer=actor(33,'left',this.character.tint);
    farmer.play('idle-base-left');mara.play('idle-base-right');
    if(!this.settings.reducedMotion){
      camera.fadeIn(350);
      mara.x=x-144;mara.play('walk-base-right');
      this.tweens.add({targets:mara,x:x-33,duration:950,onComplete:()=>mara.play('idle-base-right')});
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
      if(page===1)farmer.play('idle-base-up');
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

  settlingTip(){
    const plots=[...this.plots.values()];
    const stage=this.firstChapter();
    if(stage==='invited')return 'Mara wants to talk. Follow the road east from your farm, then southeast into the village. Visit the Old General Store (141, 78) between 6 AM and 6 PM. Press F at the door and Space near Mara.';
    if(stage==='growing'||stage==='ruins')return 'Carrots harvested: '+this.story.soilTrial.count+'/20. Till grass, select carrots in Market, plant and water for three days. Each ripe plant counts once. You can sell the harvest.';
    if(this.day>=3)return 'Explore at your own pace. Follow the east road into town, or tend your farm. Mara will send word after five days.';
    if(this.level('Farming')>1||this.story.xp.Farming)return 'Drag your harvest into the shipping box near home. You’ll get paid after sleeping.';
    if(!plots.length)return 'Try the hoe on a clear patch of grass near home. One tile is enough.';
    if(!plots.some(p=>p.crop))return 'Select your seeds and plant one in the soil you tilled.';
    if(plots.some(p=>p.crop&&p.age>=3))return 'Click a ripe crop to harvest it.';
    if(plots.some(p=>p.crop&&!p.wet))return 'Use your watering can on the planted soil. Dark soil is watered.';
    return 'Your plants are watered. Explore at your own pace, then sleep in your bed at home.';
  }
}
