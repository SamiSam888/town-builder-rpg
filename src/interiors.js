import { WORLD_W, WORLD_H } from './constants.js';

export class Interiors {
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

  enterHome(room='YOUR HOUSE'){
    if(this.insideHome)return;
    this.playEffect('door');this.currentRoom=room;this.insideHome=true;this.outsidePosition={x:this.player.x,y:this.player.y};
    this.player.body.setVelocity(0,0);this.swingUntil=0;this.sitting=false;
    const camera=this.cameras.main;
    camera.stopFollow();camera.removeBounds();camera.setZoom(1.5);camera.centerOn(-1000,-1000);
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
    door.on('pointerdown',()=>this.leaveHome());label(0,130,'Exit · F');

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
      const sprite=this.add.sprite(-1000+(left+right)/2,y-1000,'character-base','idle-base-down-0')
        .setOrigin(.5,.84).setScale(1.25).setTint(hue).setDepth(10005).setInteractive({useHandCursor:true});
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

  leaveHome(){
    if(!this.insideHome||this.sleeping)return;
    this.playEffect('door');this.residents=[];this.nearestResident=null;
    this.insideHome=false;if(this.dialogPanel)this.dialogPanel.style.display='none';
    for(const c of this.homeBlocks)c.destroy();
    for(const o of this.homeObjects)o.destroy();
    this.physics.world.setBounds(0,0,WORLD_W,WORLD_H);
    this.player.body.reset(this.outsidePosition.x,this.outsidePosition.y);
    const camera=this.cameras.main;
    camera.setBounds(0,0,WORLD_W,WORLD_H).setZoom(1.25);
    camera.startFollow(this.player,true,.08,.08);camera.centerOn(this.player.x,this.player.y);camera.fadeIn(220);
    this.tileCursor?.setVisible(true);
  }
}
