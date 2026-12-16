
export class Characters {
  makeCharacterAssets(){
    const src=this.textures.get('item-radish').getSourceImage(),t=this.textures.createCanvas('held-5',16,16);t.context.drawImage(src,0,0,16,16);t.refresh();
  }

  makeCharacterAnimations(){
    const directions=['up','left','down','right'];
    const register=(key,texture,row,count,size=64,offset=0,rate=10,repeat=0)=>{
      const t=this.textures.get(texture),frames=[];
      for(let i=0;i<count;i++){
        const name=key+'-'+i;
        t.add(name,0,i*size,offset+row*size,size,size);
        frames.push({key:texture,frame:name});
      }
      if(!this.anims.exists(key))this.anims.create({key,frames,frameRate:rate,repeat});
    };
    for(const [d,dir] of directions.entries()){
      for(const tool of ['base','axe','pickaxe','hoe','water','sword']){
        const texture='character-'+tool;
        register('idle-'+tool+'-'+dir,texture,22+d,2,64,0,3,-1);
        register('walk-'+tool+'-'+dir,texture,8+d,9,64,0,12,-1);
        register('run-'+tool+'-'+dir,texture,38+d,8,64,0,15,-1);
      }
      register('sit-'+dir,'character-base',30+d,2,64,0,3,-1);
      register('action-axe-'+dir,'character-axe',d,10,128,3456,24);
      register('action-pickaxe-'+dir,'character-pickaxe',d,10,128,3456,24);
      register('action-sword-'+dir,'character-sword',d,6,128,3456,14);
      register('action-hoe-'+dir,'character-hoe',4+d,8,64,0,19);
      register('action-water-'+dir,'character-water',4+d,8,64,0,19);
      register('action-plant-'+dir,'character-base',30+d,3,64,0,7);
      register('action-harvest-'+dir,'character-base',30+d,3,64,0,7);
    }
  }

  drawPlayer(container){
    this.playerShadow=this.add.graphics();
    this.playerShadow.fillStyle(0x26352a,.35).fillEllipse(0,22,26,9);
    this.playerArt=this.add.sprite(0,22,'character-base','idle-base-down-0').setOrigin(.5,.84).setScale(1.25).setTint(this.character.tint);
    this.playerAccessory=this.add.graphics().setDepth(2);
    if(this.character.accessory==='cap'){
      this.playerAccessory.fillStyle(0x496c58).fillRoundedRect(-12,-31,24,8,2).fillRect(7,-25,10,3);
    }else if(this.character.accessory==='flower'){
      this.playerAccessory.fillStyle(0x4d7a4b).fillRect(9,-31,2,11);
      this.playerAccessory.fillStyle(0xf0cf68);for(const [x,y] of [[10,-33],[7,-31],[13,-31],[10,-28]])this.playerAccessory.fillCircle(x,y,3);
      this.playerAccessory.fillStyle(0x7a4f35).fillCircle(10,-31,2);
    }else if(this.character.accessory==='bandana'){
      this.playerAccessory.fillStyle(0xb34e4c).fillRect(-13,-25,26,4).fillTriangle(11,-24,19,-20,12,-18);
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
    const key=active&&action?'action-'+action+'-'+dir:this.sitting?'sit-'+dir:(moving?(this.keys.SHIFT.isDown?'run':'walk'):'idle')+'-'+tool+'-'+dir;
    if(this.currentPlayerAnimation!==key){
      this.playerArt.play(key);
      this.currentPlayerAnimation=key;
      const large=active&&['axe','pickaxe','sword'].includes(action);
      this.playerArt.setOrigin(.5,large ? .67 : .84);
      this.playerAccessory?.setVisible(!large);
    }
  }

}
