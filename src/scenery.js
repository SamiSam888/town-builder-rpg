
export class Scenery {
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


  addRock(x, y) {
    const key=Math.floor(x/32)+','+Math.floor(y/32);if(this.removed.has(key))return;
    const g=this.add.image(x,y,'nature-pebbles').setDisplaySize(32,32).setDepth(y+9);
    const rock = this.add.zone(x, y, 22, 16);
    this.solidGroup.add(rock);
    rock.body.setSize(22, 16);
    rock.body.updateFromGameObject();
    g.resourceKey=key;this.resources.set(key,{kind:'rock',sprite:g,body:rock,hp:this.damage.get(key)||6});
  }



  addWorldLabels() {
    for(const [x,y,label] of [[20,12,'NORTHRIDGE MOUNTAINS'],[48,24,'YOUR FARM'],[27,79,'WILLOW WOODS'],[122,34,'LAKESIDE DOCKS'],[148,69,'HEARTHWOOD']]){
      this.add.text(x*32,y*32,label,{fontFamily:'Silkscreen',fontSize:'15px',color:'#f0dfb4',backgroundColor:'#26372d',padding:{x:8,y:5}}).setOrigin(.5).setDepth(9000);
    }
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
}
