import Phaser from 'phaser';
import './style.css';

const TILE = 32;
const WORLD_W = 192 * TILE;
const WORLD_H = 112 * TILE;

class WorldScene extends Phaser.Scene {
  constructor() {
    super('World');
  }

  preload(){
    // Original PNG artwork from Cozy Lands Basic by Amo-QAQ (non-commercial).
    const art={"radish-0":"iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAe0lEQVR4AeyRsQ2AIBRELxbuYHQDK53A3kkkrmLtAq7gFBZWjGDjChaYM8EQw6cxdJB8jiPcC/k/w8+VAED8HhR1ZUKDCv6A4XHqQJUgIqBvyoGhTWsKrH+Ms4mAdT/mNjfqWk5FpXdy71EE8AVDtuh9FQT4At+7BABuAAAA//92zN6vAAAABklEQVQDABy7HyHklYx4AAAAAElFTkSuQmCC","radish-1":"iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAxElEQVR4AdyQMQrCQBBFJxbp1UpiayUIigcQbARPYvAq1nZWXsHaWgSt4gkMot7AwshbGJhk1ypdFt7uzJ8/v9iW1DxNC+gN+4Viv0Y1XqtTe3+w3swE1MxLr9CzqHgB5yxzMxYw86IpbmiuUsAju0en3VvU3Jl+XI2m4DH7UgpggAHz5XiTwSgR6klcpOiAx+IFLMfJioV53pX2/imL+Ov86K6oXF7A4Zpv8bwkShV61aktXgBDzFXQQwQDQsZ/WgMCfgAAAP//svKN9AAAAAZJREFUAwD182khSA6AwgAAAABJRU5ErkJggg==","radish-2":"iVBORw0KGgoAAAANSUhEUgAAABAAAAAgCAYAAAAbifjMAAABOUlEQVR4AeyTPUvDUBiFTwQ7uTr4sbjWRfsLdHJQcPI3iKGb4OB/cPMDFxEHxclBdHASnKSggsTJMSoa3JzqUPtc+0q4N9KhQ4emcJLcc877pPfSDqnHTwmQyjMoz4C/0aD8DsamJ1uIPfvqegYM1rfm/Lm/dQBgANHg7g/jkZkCAMHp4ZIoDk9lLLW9fq23JI3wAHJ3QftSCLj5/BLFdq5GkggQQ3is8U0BgDfxRoqr9RXrOSDe7UHmvo0FAYAACMXjkyuWqs1X3TbwyJzZuRQCOpmWHyqqHmWyQX+YXiGA/TY2FxRv/OpsZtwd6uLsxBpDeQUAK6WXjzK9Pn9rZ2RUd81o13KDBACCWqUV7z+lMp0334XwyfMKABf3L3sUPhTFvvAt5xkFAExK/4k8r0JAvtDtuf+AHwAAAP//rJ8OdAAAAAZJREFUAwB/4ZdBEsUM6AAAAABJRU5ErkJggg==","radish-3":"iVBORw0KGgoAAAANSUhEUgAAABAAAAAgCAYAAAAbifjMAAABYElEQVR4AeyTsUtCURTGj0X9DUUuNRYEurXVIkGt0doWibQ0NjREYw4RtEVrcwnhUtQkYQ3xaiiajChpaxJE+V08l3vf06fg4PKEz3fuOd/3O3rRMRnylQBEkjtI7oC/Ud/fwfRCuqUiEFYsgODlxbocnayGc/YcC8D18PfPo6csgG0q3NRsp97fvZHvoJaiDssCGBBAhCdm68L2xyBgJPRUptF58wDF+4oJAWGuYWCF42WhjwAxRxbAR6yc14UQm7cLG/J0+4pHqClYsLl17X0dC8DgQgBlV+ZpG+jp3p2wAI9pdt48AD0MGHU7Pc70EWdXEYAOS1M5OXxLG5WXMuYSdeY+IwAu6ONgUeZyTSM194JEABr4LI8L0vP7S01L7+kB1jIzO0zDQTesHnzIA9DITrbyxWpVVFeNH1Exw+PKA5Sev84Y/koq303M1EONPAANDHHC4yoCcIeD1KMHtAEAAP//0eNFKwAAAAZJREFUAwDSDMFB4B90EQAAAABJRU5ErkJggg==","held-4":"iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAy0lEQVR4AayRoQoCURBFR/0KQQSD0SRWo9VoEeuCGPwAox9gEMFu0bbVaDUabSL4FaKchYHdN+NDcRcus2/m3vNm2ar8+ZQPmPfqr5jChQsbEFxuEokJTx5SADBYTLcUV97MALgdoydmIdkAns3Rx08Iw5wNgKZqfEoF6dmrUcDkIIKAoJ8Ax1kq7U4jExAvTC+6AQbVrj/U10J1AXo7zuvlLoO1H2ZuALXbPgu0kq6gWNgAVudHxfv/+R4egiqzAYaYNKjVAHTwbX0DAAD//xcYvIsAAAAGSURBVAMA0x9zId2Coz8AAAAASUVORK5CYII=","held-0":"iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAA1klEQVR4nGNgoBAwEqPo48vr/2FsfnFNFD0sxGh2940Cs+1EBOCGwQxiIUazs6M9w4uXLxhkeP8wJFmbMTwVUgHLgQxhIUYzCEiISzBcfPmCQcDGm6EgMYUBJAdSw0TICyCbYQBkCAgjAyZ8mkF+1uf9g2KIh5cPQ2lpKcPOzcvA4cCEy/mtiVkMMsrCDAe378SpGaffy7wc/0/KDfkfrML738LM8P/hg3vAGMRGjlKCmj++vA7GII1kaWaAisMwyZqJAh8p0QwzAKSRLM2gzIQvo9AFAACUgrMmm451FwAAAABJRU5ErkJggg==","held-2":"iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAA0ElEQVR4nGNgoAf4+PL6fxDGJsdCjGZ33yg4m19ck5FoAz5CNTs72oP5IDa6IUyENHd3dzPoqKoy/L58kSHKXBluCEED0IGMsjDDwe07wa5BNoSFAQ+wExFgWDB/DkNCYgqYH6LvCJeDGcKETSNIojUxC2zrhyNbGUpLSxlkVNWxWsKCTzPIyfOOnoLbCAoPGNi7/yB2m8u8HP9Pyg35H6zCixL3ILaFmSEcY6SLj3g0I6vBmqg+EqEZJ/hIiWaYASCNZGlmYGBgRNaEns7pAgA7Yqw1X6oHQwAAAABJRU5ErkJggg==","held-3":"iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAA7UlEQVR4nGNgGPKAEZvgx5fX/2MT5xfXxFDPgqwBpADE9o9JZiBkMMwwFpCgu28UAwc/JwNMs7WRGYOliQmK5uNnzjCA5H58/A43DGQIC0xBkLcvXAFIc0t3L4oBNaXFDEfPnQLTIACyFGQIC0zBy+cvwYYsW7aKYf3WLXCFMAASAxkOMhhZjgXmb5CJzo72YEF9A32wBmQAErt67SbDzs3LGLr6ZqIGIj+SITBgbmGJYsDD+/fhTodZBAJMyKEKMh3mHVwAWTPcBejgxcsXOMX27j8IpkGWgSxlRFeI7hVkAHMhCMDSAcUpceABAE/Ke9PmMhT1AAAAAElFTkSuQmCC","held-1":"iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAA3klEQVR4nGNkQAIfX17/z4AG+MU1GRnwABZkze6+URgKYIbiMogFWXN3dzdc4vr1q2AaZihIDTZDWGCmY3OBtpY6Q1JSAoOmpjbYIGyGsCD7FT0MkA0EuQ6bISzIGtBNR3cVNkNYsAUMTHNrYhZDlLkyw7KTN3EpY2DBp1lGWZjh4PadDDuPnoJ7BxQmyK5gIqR53tFTYK/t3LyM4eo1TJcwEaMZWQ0oRrAa8JEIzdgAEyWa4TaXeTn+n5Qb8j9Yhfc/tvyArNbCzBBVDYgD0khIM7J6ZD5K6iPa2dQEANzmq4u2d7OtAAAAAElFTkSuQmCC"};
    for(const [key,png] of Object.entries(art))this.load.image(key,'data:image/png;base64,'+png);
  }
  create() {
    // Arcade Physics defaults to canvas dimensions, not the map dimensions.
    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);
    this.initFarm();
    this.makeTreeTextures();
    this.makeNatureTextures();
    this.makeCharacterAssets();
    this.drawWorld();

    this.player = this.add.container(52*TILE, 35*TILE);
    this.drawPlayer(this.player);
    this.physics.add.existing(this.player);
    this.player.body.setSize(18, 15).setOffset(-9, 12);
    this.player.body.setCollideWorldBounds(true);
    this.player.body.setMaxVelocity(300, 300);
    this.player.body.setDrag(1100, 1100);

    this.physics.add.collider(this.player, this.solidGroup);

    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    this.cameras.main.setZoom(1.15);

    this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SHIFT');
    this.addWorldLabels();
    this.streamChunks();
    this.createMinimap();
    this.createFarmUI();
    this.createHome();
    this.tileCursor = this.add.graphics().setDepth(10000);
    this.input.on('pointermove', () => this.updateTileCursor());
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
  }

  createHome(){
    const host=document.getElementById('game'),room=document.createElement('div');
    room.style.cssText='position:absolute;inset:0;z-index:12;background:#342c25;display:none;align-items:center;justify-content:center;color:#f4e2bb;font:16px monospace;';
    const inner=document.createElement('div');inner.style.cssText='width:75%;max-width:440px;background:#69503a;border:6px solid #9d7951;padding:24px;text-align:center;box-shadow:0 8px 24px #0008;';
    const heading=document.createElement('h2');heading.textContent='Your farmhouse';
    const desc=document.createElement('p');desc.textContent='A quiet place to rest after a day on the farm.';
    const sleep=document.createElement('button');sleep.textContent='Sleep until tomorrow';const exit=document.createElement('button');exit.textContent='Return outside';
    for(const b of [sleep,exit])b.style.cssText='display:block;margin:12px auto;padding:12px;background:#e1c69a;color:#3e3025;border:2px solid #a88b61;font:14px monospace;cursor:pointer;';
    sleep.onclick=()=>{this.nextDay();room.style.display='none';sleep.blur();};exit.onclick=()=>{room.style.display='none';exit.blur();};
    inner.append(heading,desc,sleep,exit);room.append(inner);host.append(room);this.homePanel=room;
    this.input.keyboard.on('keydown-F',()=>{if(room.style.display==='flex'){room.style.display='none';return;}if(Phaser.Math.Distance.Between(this.player.x,this.player.y,48*32,30*32+80)<115){room.style.display='flex';this.player.body.setVelocity(0,0);}else this.notice('Approach your farmhouse to enter.');});
    this.add.text(48*32,30*32+82,'F · Enter home',{fontFamily:'monospace',fontSize:'12px',color:'#f4e2bb',backgroundColor:'#40372b',padding:{x:5,y:3}}).setOrigin(.5).setDepth(9000);
    this.events.once('shutdown',()=>room.remove());
  }
  drawWorld() {
    // Create collision group before adding trees, buildings, and other obstacles.
    this.solidGroup = this.physics.add.staticGroup();
    this.chunks = new Map();
    this.roads = [[[52,35],[61,35],[70,40],[82,40],[91,46],[102,40],[112,29],[122,29]],[[91,46],[91,59],[99,72],[111,83],[125,89],[146,89]],[[99,72],[82,77],[60,79],[40,76],[23,79]],[[146,89],[146,63],[128,42]],[[82,40],[81,24],[70,15],[48,13],[20,13]]];
    // Precompute terrain once; rendering, collision and minimap share the same data.
    this.terrainGrid=Array.from({length:112},(_,y)=>Array.from({length:192},(_,x)=>this.classifyTerrain(x,y)));
    this.addBuilding(48*TILE,30*TILE,180,130,0x78634b,0x493b32,'YOUR HOUSE');
    this.addBuilding(141*TILE,78*TILE,190,140,0x8b7657,0x51463b,'OLD GENERAL STORE');
    this.addBuilding(155*TILE,78*TILE,220,150,0x786b59,0x493f39,'COMMUNITY HALL');
    this.addBuilding(156*TILE,96*TILE,180,125,0x74604b,0x493c33,'OLD WORKSHOP');
    this.addBuilding(132*TILE,96*TILE,160,120,0x9a7959,0x694a3d,'VACANT COTTAGE');
    this.addBuilding(165*TILE,86*TILE,160,120,0x8d795c,0x514b43,'OLD INN');
    this.add.text(73*32,37*32,'TOWN TRAIL →',{fontFamily:'monospace',fontSize:'12px',color:'#f3dfac',backgroundColor:'#59432f',padding:{x:6,y:4}}).setDepth(9000);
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
      if(y<=north) return 'cliff';
      if(y>=south) return 'valleycliff';
      if(x===72) return y>=38&&y<=42?'road':'fence';
      if(x<4) return 'forestwall';
      return distance<1.8?'road':'farm';
    }
    if(distance<1.8) return 'road';
    if(x<73&&y<north-2) return 'mountain';
    if(x<75&&y>south) return 'woods';
    if(x>=135&&x<=160&&y>=84&&y<=93) return 'plaza';
    if(x>=102&&y<this.shore(x)+2.5) return 'sand';
    // Irregular escarpments beside the mountain approach and valley road.
    if(x>=75&&x<=88&&y>=18&&y<=34&&Math.abs(x-(75+Math.round(2*Math.sin(y/4))))<=1) return 'cliff';
    if(x>=80&&x<=125&&Math.abs(y-(67+Math.round(3*Math.sin(x/7))))<=1&&distance>3) return 'valleycliff';
    if(x>=76&&x<=130&&y>=35&&y<=86&&distance>=2.5&&distance<3.6&&(Math.floor(x/9)+Math.floor(y/11))%3!==0) return 'fence';
    if(x<3||y<2||x>189||y>109) return 'forestwall';
    return 'grass';
  }

  streamChunks() {
    const cx=Math.floor(this.player.x/512),cy=Math.floor(this.player.y/512);
    const key=cx+','+cy;
    if(key===this.lastChunk) return;
    this.lastChunk=key;
    const needed=new Set();
    for(let j=Math.max(0,cy-2);j<=Math.min(6,cy+2);j++) for(let i=Math.max(0,cx-2);i<=Math.min(11,cx+2);i++){
      const id=i+','+j;needed.add(id);
      if(this.chunks.has(id)) continue;
      const before=new Set(this.children.list);
      const g=this.add.graphics().setDepth(-100);
      const palette={grass:0x58764b,woods:0x405f40,mountain:0x777d70,farm:0x8a704d,road:0xa58b60,water:0x477d89,sand:0xc0ae7e,dock:0x94704c,cliff:0x75634d,plaza:0x9d9983,valleycliff:0x625442,fence:0x64804a,forestwall:0x304c35};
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
        if(type==='forestwall'){if((x+y)%2===0)this.drawTree(px+16,py+16);}
        if(type==='fence'){const vertical=this.terrain(x,y-1)==='fence'||this.terrain(x,y+1)==='fence';g.fillStyle(0x493a29);if(vertical){g.fillRect(px+10,py,12,32);g.fillStyle(0xa18151);g.fillRect(px+12,py,4,32);g.fillRect(px+8,py+8,16,8);}else{g.fillRect(px,py+10,32,13);g.fillStyle(0xa18151);g.fillRect(px,py+11,32,4);g.fillRect(px+12,py+6,7,22);}}
        if(['grass','farm','woods','mountain','sand'].includes(type)&&n%5===0&&!this.plots.has(x+','+y)){const kind=type==='woods'?(n%3===0?'mushroom':'fern'):type==='mountain'?'pebbles':type==='sand'?'reeds':['flowers','daisies','fern','clover'][n%4];const deco=this.add.image(px+8+n%16,py+12+n%13,'nature-'+kind).setDepth(-95);deco.decoKey=x+','+y;}
        if(type==='plaza'){g.lineStyle(1,0x777766,.5);g.strokeRect(px+1,py+1,30,30);}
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
      this.chunks.set(id,this.children.list.filter(o=>!before.has(o)));
    }
    for(const [id,objects] of this.chunks) if(!needed.has(id)){
      for(const o of objects){if(!o.scene)continue;if(o.resourceKey)this.resources.delete(o.resourceKey);if(o.plotKey)this.plotViews.delete(o.plotKey);if(o.body)this.solidGroup.remove(o,false,false);o.destroy();}
      this.chunks.delete(id);
    }
  }

  addBuilding(x, y, w, h, wall, roof, label) {
    const g = this.add.graphics().setDepth(y+h/2);
    g.fillStyle(0x26352a, 0.35);
    g.fillRoundedRect(x - w/2 + 8, y - h/2 + 12, w, h, 5);
    g.fillStyle(wall, 1);
    g.fillRect(x - w/2, y - h/2 + 30, w, h - 30);
    g.fillStyle(roof, 1);
    g.fillPoints([
      {x:x-w/2-12,y:y-h/2+38},{x:x,y:y-h/2-18},{x:x+w/2+12,y:y-h/2+38}
    ], true);
    g.fillStyle(0x49372d, 1);
    g.fillRect(x - 15, y + h/2 - 48, 30, 48);
    g.fillStyle(0x9caa8a, 1);
    g.fillRect(x - w/2 + 22, y - 18, 24, 25);
    g.fillRect(x + w/2 - 46, y - 18, 24, 25);
    g.lineStyle(2, 0x4a4034, 1);
    g.strokeRect(x - w/2 + 22, y - 18, 24, 25);
    g.strokeRect(x + w/2 - 46, y - 18, 24, 25);
    const obstacle = this.add.zone(x, y + 15, w - 8, h - 30);
    this.solidGroup.add(obstacle);
    obstacle.body.setSize(w - 8, h - 30);
    obstacle.body.updateFromGameObject();
    this.add.text(x, y - h/2 - 38, label, {
      fontFamily: 'DM Mono, monospace', fontSize: '10px', color: '#f0e6c9',
      backgroundColor: '#26372ddd', padding: {x:7,y:5}, letterSpacing: 1
    }).setOrigin(0.5);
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

  makeTreeTextures() {
    for(let v=0;v<3;v++){
      const g=this.make.graphics({x:0,y:0,add:false});
      const colors=v===1?[0x203c34,0x355b43,0x527b4d,0x789858]:v===2?[0x39492b,0x60753a,0x89984e,0xb0b967]:[0x27462f,0x3d663b,0x608849,0x8fa85b];
      g.fillStyle(0x263b29,.35);g.fillEllipse(32,77,49,10);
      g.fillStyle(0x493326);g.fillRect(26,38,12,37);g.fillRect(23,72,18,4);
      g.fillStyle(0x805b3c);g.fillRect(29,40,5,32);g.fillStyle(0xb18a58);g.fillRect(29,48,2,15);
      // Pixel clusters build a silhouette with a shaded underside and sunlit crown.
      for(let y=0;y<64;y+=2)for(let x=0;x<64;x+=2){
        const hash=((x*73856093^y*19349663^v*83492791)>>>0)%100;
        const shape=v===1?Math.abs(x-32)<Math.max(0,Math.min(28,((y+5)%19)*1.6+Math.floor(y/19)*5)):Math.min(((x-23)/22)**2+((y-28)/25)**2,((x-41)/20)**2+((y-31)/24)**2,((x-32)/22)**2+((y-17)/17)**2)<1+(hash%7-3)*.025;
        if(!shape||y<3||y>58)continue;
        const shade=Math.max(0,Math.min(3,Math.floor(3.4-y/23-x/70+(hash%9===0?.7:0))));
        g.fillStyle(colors[shade]);g.fillRect(x,y,2,2);
      }
      g.generateTexture('tree-'+v,64,84);g.destroy();
    }
  }

  makeNatureTextures(){
    for(const kind of ['flowers','daisies','fern','clover','mushroom','pebbles','reeds']){
      const g=this.make.graphics({x:0,y:0,add:false});
      const r=(x,y,w,h,color)=>{g.fillStyle(color);g.fillRect(x,y,w,h);};
      if(kind==='flowers'||kind==='daisies'){
        for(const [x,y] of [[5,7],[12,3],[18,9]]){r(x,y+3,2,9,0x385b35);r(x-3,y+8,4,2,0x8aa35a);r(x-2,y,6,5,kind==='flowers'?0xb76d9c:0xf1e5c0);r(x,y-2,2,9,kind==='flowers'?0xdba0bc:0xfff5d8);r(x,y+1,2,2,0xe4b34e);}
      }else if(kind==='mushroom'){
        for(const [x,y] of [[6,10],[15,5]]){r(x,y+5,3,7,0xe0c5a0);r(x-3,y+1,9,5,0x984b39);r(x-1,y-1,5,3,0xc87951);r(x,y+1,2,2,0xf3d9b4);}
      }else if(kind==='pebbles'){r(3,13,7,4,0x626c62);r(4,12,4,2,0xa4aa92);r(14,8,6,5,0x747c6c);}
      else {for(let i=0;i<5;i++){const x=3+i*4,y=5+(i*7)%8;r(x,y,2,15-y,0x476b3b);r(x-2,y+2,4,3,0x78984c);r(x+1,y+5,4,2,0x9aad62);}}
      g.generateTexture('nature-'+kind,24,24);g.destroy();
    }
  }

  drawTree(x,y) {
    const key=Math.floor(x/32)+','+Math.floor(y/32); if(this.removed.has(key))return;
    const v=((Math.floor(x/32)*17+Math.floor(y/32)*31)%3+3)%3;
    const sprite=this.add.image(x,y+20,'tree-'+v).setOrigin(.5,.9).setDepth(y+20);
    const trunk=this.add.zone(x,y+12,12,18);this.solidGroup.add(trunk);trunk.body.updateFromGameObject();
    if(this.terrain(Math.floor(x/32),Math.floor(y/32))!=='forestwall'){sprite.resourceKey=key;this.resources.set(key,{kind:'tree',sprite,body:trunk,hp:this.damage.get(key)||3});}
  }

  createMinimap() {
    const g=this.make.graphics({x:0,y:0,add:false});
    const colors={grass:0x78915e,farm:0x9ba36a,woods:0x34553b,mountain:0x858a7c,road:0xc6aa78,water:0x4c8596,sand:0xcbbb8d,dock:0xa47a4d,cliff:0x655744,plaza:0xb3ac92,valleycliff:0x655744,fence:0x79593c,forestwall:0x294532};
    for(let y=0;y<112;y++)for(let x=0;x<192;x++){g.fillStyle(colors[this.terrain(x,y)]);g.fillRect(x,y,1,1);}
    g.generateTexture('regional-map',192,112);g.destroy();
    // DOM overlay stays fixed regardless of camera zoom and scrolling.
    const host=document.getElementById('game');
    host.style.position='relative';
    const panel=document.createElement('div');panel.style.cssText='position:absolute;right:12px;top:12px;width:192px;max-width:32%;z-index:5;background:#17281e;border:2px solid #b5a67b;padding:5px;box-shadow:0 3px 12px #0007;pointer-events:none;';
    const canvas=document.createElement('canvas');canvas.width=192;canvas.height=112;canvas.style.cssText='display:block;width:100%;image-rendering:pixelated;';
    const label=document.createElement('div');label.textContent='HEARTHWOOD · M: MAP';label.style.cssText='font:10px monospace;color:#e6d6ae;text-align:center;padding:4px 0 0;';
    panel.append(canvas,label);host.appendChild(panel);
    const source=this.textures.get('regional-map').getSourceImage(),ctx=canvas.getContext('2d');
    this.refreshMap=()=>{ctx.drawImage(source,0,0);ctx.fillStyle='#fff1ad';ctx.fillRect(this.player.x/32-2,this.player.y/32-2,4,4);};
    this.input.keyboard.on('keydown-M',()=>{const big=panel.style.width==='576px';panel.style.width=big?'192px':'576px';panel.style.maxWidth=big?'32%':'85%';});
    this.events.once('shutdown',()=>panel.remove());
    this.refreshMap();
  }

  addRock(x, y) {
    const key=Math.floor(x/32)+','+Math.floor(y/32);if(this.removed.has(key))return;
    const g = this.add.graphics().setDepth(y+9);
    g.fillStyle(0x3d4c42, 1);
    g.fillPoints([{x:x-14,y:y+9},{x:x-10,y:y-5},{x:x+1,y:y-12},{x:x+14,y:y-4},{x:x+17,y:y+9}], true);
    g.fillStyle(0x788477, 1);
    g.fillPoints([{x:x-8,y:y-4},{x:x+1,y:y-10},{x:x+7,y:y-3}], true);
    const rock = this.add.zone(x, y, 22, 16);
    this.solidGroup.add(rock);
    rock.body.setSize(22, 16);
    rock.body.updateFromGameObject();
    g.resourceKey=key;this.resources.set(key,{kind:'rock',sprite:g,body:rock,hp:this.damage.get(key)||2});
  }


  initFarm(){
    this.resources=new Map();this.plotViews=new Map();this.damage=new Map();
    let save={};try{save=JSON.parse(localStorage.getItem('hearthwood-farm-v1')||'{}')||{};}catch{}
    this.removed=new Set(save.removed||[]);this.plots=new Map(save.plots||[]);
    this.bag={seeds:20,wood:0,stone:0,radish:0,...save.bag};this.day=save.day||1;this.energy=save.energy??100;this.selected=0;
    this.tools=[['🪓','Axe'],['⛏','Pickaxe'],['⚒','Hoe'],['💧','Watering can'],['🌱','Radish seeds'],['✋','Harvest']];
  }
  saveFarm(){try{localStorage.setItem('hearthwood-farm-v1',JSON.stringify({removed:[...this.removed],plots:[...this.plots],bag:this.bag,day:this.day,energy:this.energy}));}catch{}}
  createFarmUI(){
    const host=document.getElementById('game');
    const panel=document.createElement('div');panel.style.cssText='position:absolute;bottom:8px;left:50%;transform:translateX(-50%);z-index:8;max-width:98%;padding:4px;color:#fff4d5;font:12px monospace;text-align:center;';
    const bar=document.createElement('div');bar.style.cssText='display:grid;grid-template-columns:repeat(9,minmax(25px,44px));gap:2px;background:#453b30;padding:4px;border:2px solid #b9a582;';
    this.itemNames=['Axe','Pickaxe','Hoe','Watering can','Radish seeds','Harvest','Wood','Stone','Radish'];
    this.itemIcons=Array.from({length:9},(_,i)=>{if(i<6||i===8){const src=this.textures.get(i===8?'radish-3':'held-'+i).getSourceImage();const cv=document.createElement('canvas');cv.width=src.width;cv.height=src.height;cv.getContext('2d').drawImage(src,0,0);return cv.toDataURL();}const cv=document.createElement('canvas');cv.width=cv.height=24;const ctx=cv.getContext('2d');ctx.fillStyle=i===6?'#563b29':'#515a59';ctx.fillRect(4,6,16,13);ctx.fillStyle=i===6?'#a77a4b':'#a0a9a5';ctx.fillRect(5,5,13,10);ctx.fillStyle=i===6?'#d2ad73':'#c4cfca';ctx.fillRect(6,6,5,3);return cv.toDataURL();});
    const slot=(i,hot)=>{const el=document.createElement('button');el.type='button';el.style.cssText='position:relative;aspect-ratio:1;width:100%;min-width:0;padding:2px;border:2px solid #81745e;box-shadow:inset 2px 2px #51483b,inset -2px -2px #c5b69b;background:#a6987f;color:white;cursor:pointer;';if(i>=0){el.title=this.itemNames[i];const img=document.createElement('img');img.src=this.itemIcons[i];img.style.cssText='width:85%;height:85%;object-fit:contain;image-rendering:pixelated;pointer-events:none;';el.append(img);const count=document.createElement('span');count.style.cssText='position:absolute;bottom:1px;right:3px;font:bold 12px monospace;text-shadow:1px 1px #201b17;';el.append(count);el.count=count;if(hot){const n=document.createElement('span');n.textContent=i+1;n.style.cssText='position:absolute;top:1px;left:3px;font:10px monospace;color:#fff;text-shadow:1px 1px #222';el.append(n);el.onclick=()=>{this.selected=i;this.refreshFarmUI();el.blur();};}}return el;};
    this.slots=Array.from({length:9},(_,i)=>{const el=slot(i,true);bar.append(el);return el;});
    this.farmStatus=document.createElement('div');this.farmStatus.style.cssText='padding:4px;text-shadow:1px 1px #222;';
    this.farmNotice=document.createElement('div');this.farmNotice.style.cssText='min-height:14px;color:#ffe3a5;text-shadow:1px 1px #222;';
    this.energyLabel=document.createElement('div');this.energyLabel.style.cssText='font:12px monospace;color:#fff4d5;background:#293c2c;border:2px solid #b5a57e;padding:4px;margin-bottom:4px;';this.energyFill=document.createElement('div');this.energyFill.style.cssText='height:7px;background:#82b85b;transition:width .2s;';this.energyText=document.createElement('div');this.energyLabel.append(this.energyText,this.energyFill);
    panel.append(this.energyLabel,this.farmNotice,bar,this.farmStatus);host.append(panel);
    const inv=document.createElement('div');inv.style.cssText='position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);z-index:10;background:#c8b99d;border:4px solid #554735;box-shadow:0 8px 40px #0009;padding:14px;color:#382e24;font:bold 14px monospace;display:none;width:min(430px,85%);box-sizing:border-box;';
    const title=document.createElement('div');title.textContent='Inventory · E / Esc to close';title.style.marginBottom='10px';inv.append(title);
    const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(9,1fr);gap:3px;';
    this.bagSlots=Array.from({length:27},(_,i)=>{const el=slot(i<4?[6,7,8,4][i]:-1,false);grid.append(el);return el;});inv.append(grid);
    const label=document.createElement('div');label.textContent='Hotbar';label.style.margin='12px 0 5px';inv.append(label);
    const row=document.createElement('div');row.style.cssText=grid.style.cssText;this.inventoryHot=Array.from({length:9},(_,i)=>{const el=slot(i,true);row.append(el);return el;});inv.append(row);host.append(inv);this.inventoryPanel=inv;
    this.input.keyboard.on('keydown',e=>{if(e.repeat)return;if(/^[1-9]$/.test(e.key)){this.selected=Number(e.key)-1;this.refreshFarmUI();}if(['e','i'].includes(e.key.toLowerCase())){inv.style.display=inv.style.display==='none'?'block':'none';}if(e.key==='Escape')inv.style.display='none';if(e.key.toLowerCase()==='n'&&inv.style.display==='none')this.nextDay();});
    this.input.on('pointerdown',p=>{if(p.leftButtonDown()&&inv.style.display==='none'&&this.homePanel?.style.display!=='flex'&&this.selected<6)this.useTool(p);});
    this.input.on('wheel',(_p,_o,_dx,dy)=>{this.selected=(this.selected+(dy>0?1:8))%9;this.refreshFarmUI();});
    this.events.once('shutdown',()=>{panel.remove();inv.remove();});this.refreshFarmUI();
  }
  refreshFarmUI(){
    const counts=[null,null,null,null,this.bag.seeds,null,this.bag.wood,this.bag.stone,this.bag.radish];
    for(const group of [this.slots,this.inventoryHot])group.forEach((b,i)=>{b.count.textContent=counts[i]??'';b.style.borderColor=i===this.selected?'#fff4cd':'#81745e';b.style.background=i===this.selected?'#c9b88c':'#a6987f';});
    [6,7,8,4].forEach((id,i)=>{this.bagSlots[i].count.textContent=counts[id];});
    this.energyText.textContent='Energy '+this.energy+' / 100';this.energyFill.style.width=this.energy+'%';
    this.farmStatus.textContent='Day '+this.day+' · '+this.itemNames[this.selected]+' · E: Inventory · N: Next day';
  }
  notice(s){this.farmNotice.textContent=s;}
  drawPlot(x,y){
    const key=x+','+y,p=this.plots.get(key);if(!p)return;
    let g=this.plotViews.get(key);if(!g||!g.scene){g=this.add.graphics().setDepth(-80);g.plotKey=key;this.plotViews.set(key,g);const chunk=this.chunks.get(Math.floor(x/16)+','+Math.floor(y/16));if(chunk)chunk.push(g);}
    g.clear();const px=x*32,py=y*32;
    g.fillStyle(p.wet?0x50382a:0x89603e);g.fillRoundedRect(px+1,py+1,30,30,3);
    g.fillStyle(p.wet?0x79523a:0xb08655);for(let i=0;i<3;i++)g.fillRect(px+4,py+6+i*8,24,2);
    let crop=g.cropSprite;
    if(p.crop){if(!crop||!crop.scene){crop=this.add.image(px+16,py+32,'radish-'+p.age).setOrigin(.5,1).setScale(2).setDepth(-79);g.cropSprite=crop;const chunk=this.chunks.get(Math.floor(x/16)+','+Math.floor(y/16));if(chunk)chunk.push(crop);}else crop.setTexture('radish-'+p.age);}
    else if(crop&&crop.scene){crop.destroy();g.cropSprite=null;}
  }
  useTool(pointer){
    const w=this.cameras.main.getWorldPoint(pointer.x,pointer.y),x=Math.floor(w.x/32),y=Math.floor(w.y/32),key=x+','+y;
    if(Phaser.Math.Distance.Between(this.player.x,this.player.y+18,x*32+16,y*32+16)>80)return this.notice('Move closer.');
    if(this.time.now<(this.toolReady||0))return;this.toolReady=this.time.now+420;
    const r=this.resources.get(key),p=this.plots.get(key),tool=this.selected;
    this.swingUntil=this.time.now+420;this.swingTool=tool;
    const dx=x*32+16-this.player.x,dy=y*32+16-this.player.y-18;this.facing=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');
    this.time.delayedCall(150,()=>this.toolEffect(x*32+16,y*32+16,tool));
    const cost=[4,4,2,1,0,0][tool];if(this.energy<cost)return this.notice('Too tired. Return home to rest.');
    if(r){
      if((r.kind==='tree'&&tool!==0)||(r.kind==='rock'&&tool!==1))return this.notice(r.kind==='tree'?'Use your axe.':'Use your pickaxe.');
      this.energy-=cost;this.saveFarm();this.refreshFarmUI();r.hp--;this.damage.set(key,r.hp);
      if(r.hp>0){this.notice(r.kind==='tree'?'Chop! '+r.hp+' hits left':'Crack! '+r.hp+' hits left');return;}
      this.removed.add(key);this.damage.delete(key);this.resources.delete(key);this.solidGroup.remove(r.body,false,false);r.body.destroy();r.sprite.destroy();
      const item=r.kind==='tree'?'wood':'stone',amount=r.kind==='tree'?5:3;this.bag[item]+=amount;this.notice('+'+amount+' '+item);
    }else if(this.terrain(x,y)!=='farm'){return this.notice('Choose a farm tile.');}
    else if(x>=45&&x<=51&&y>=28&&y<=32){return this.notice('Keep the farmhouse clear.');}
    else if(tool===2){if(p)return this.notice('Already tilled.');this.plots.set(key,{wet:false,crop:false,age:0});this.notice('Soil tilled.');}
    else if(tool===4){if(!p||p.crop)return this.notice('Choose empty tilled soil.');if(!this.bag.seeds)return this.notice('No seeds left.');this.bag.seeds--;p.crop=true;p.age=0;this.notice('Radish planted.');}
    else if(tool===3){if(!p)return this.notice('Till the soil first.');p.wet=true;this.notice('Watered.');}
    else if(tool===5){if(!p?.crop||p.age<3)return this.notice('Not ready to harvest.');p.crop=false;p.age=0;this.bag.radish++;this.bag.seeds++;this.notice('+1 radish, +1 seed');}
    else return this.notice('Nothing to clear here.');
    if(!r)this.energy-=cost;
    if(this.plots.has(key)){const chunk=this.chunks.get(Math.floor(x/16)+','+Math.floor(y/16));if(chunk)for(const o of chunk)if(o.scene&&o.decoKey===key)o.destroy();}
    this.drawPlot(x,y);this.saveFarm();this.refreshFarmUI();
  }
  toolEffect(x,y,tool){
    const g=this.add.graphics().setDepth(11000);
    const color=tool===3?0x8ed5e4:tool===0?0xc49a64:tool===1?0xb9c0ae:0xe4c38a;
    g.lineStyle(3,color,.9);g.beginPath();g.arc(0,0,15,-1.7,.8);g.strokePath();
    for(let i=0;i<6;i++){g.fillStyle(color);g.fillRect(Math.cos(i*1.05)*13,Math.sin(i*1.05)*13,3,3);}
    g.setPosition(x,y);this.tweens.add({targets:g,alpha:0,scale:1.6,duration:260,onComplete:()=>g.destroy()});
  }
  nextDay(){
    this.energy=100;this.day++;for(const [key,p] of this.plots){if(p.crop&&p.wet)p.age=Math.min(3,p.age+1);p.wet=false;if(this.plotViews.has(key))this.drawPlot(...key.split(',').map(Number));}
    this.saveFarm();this.refreshFarmUI();this.notice('A new day begins. Water your crops!');
  }

  makeCharacterAssets(){
    const make=(key,w,h,paint)=>{if(this.textures.exists(key))return;const g=this.make.graphics({x:0,y:0,add:false});const r=(x,y,w,h,col)=>{g.fillStyle(col);g.fillRect(x,y,w,h);};paint(r,g);g.generateTexture(key,w,h);g.destroy();};
    const ink=0x342c2a,skin=0xd5a17b,light=0xf1c49a,hair=0x553b2c,shirt=0x547b72,denim=0x46566b;
    for(const dir of ['down','up','left','right'])for(let frame=0;frame<6;frame++){
      make('farmer-'+dir+'-'+frame,40,56,(r)=>{
        const side=dir==='left'||dir==='right',back=dir==='up',step=[0,2,4,0,-4,-2][frame],bob=frame===2||frame===5?1:0;
        r(11,32,18,12,ink);r(12,33,16,10,denim);
        for(let i=0;i<2;i++){const x=12+i*9,dy=i?step:-step;r(x,39,7,9+dy,ink);r(x+1,39,5,8+dy,denim);r(x,46+dy,8,5,0x49382d);r(x+1,46+dy,6,2,0x96704b);}
        r(10,21+bob,20,15,ink);r(11,22+bob,18,13,shirt);r(12,23+bob,4,10,0x76958a);
        r(15,25+bob,10,11,denim);r(14,22+bob,3,10,denim);r(24,22+bob,3,10,denim);r(16,27+bob,8,5,0x64758a);r(16,24+bob,2,2,0xd2b16b);r(24,24+bob,2,2,0xd2b16b);
        for(let i=0;i<2;i++){const x=i?29:5,dy=Math.round((i?step:-step)/2);r(x,23+bob+dy,6,11,ink);r(x+1,24+bob+dy,4,6,shirt);r(x+1,30+bob+dy,4,5,skin);}
        r(15,17+bob,10,6,skin);r(10,5+bob,20,15,ink);r(12,6+bob,16,14,skin);r(14,8+bob,12,9,light);
        r(9,3+bob,22,8,ink);r(12,1+bob,16,4,ink);r(11,4+bob,18,6,hair);r(14,3+bob,11,3,0x916345);
        if(back){r(11,8+bob,18,12,hair);r(13,9+bob,4,8,0x795237);r(18,18+bob,7,3,skin);}
        else if(side){const x=dir==='left'?12:25;r(x,12+bob,2,3,ink);r(dir==='left'?10:28,15+bob,3,3,skin);r(dir==='left'?24:11,8+bob,5,9,hair);}
        else{r(14,12+bob,2,3,ink);r(24,12+bob,2,3,ink);r(19,15+bob,2,2,skin);r(17,18+bob,6,1,0xa76c56);}
      });
    }
    for(let t=0;t<6;t++)make('held-'+t,32,40,(r)=>{
      if(t<3){r(14,9,5,29,ink);r(15,10,3,27,0xa67b49);r(15,12,1,22,0xd0a46a);
        if(t===0){r(9,3,16,13,ink);r(10,4,14,11,0x879b9d);r(19,5,5,9,0xc9d6d2);r(10,7,4,6,0x52666a);}
        if(t===1){r(3,8,26,4,ink);r(6,4,20,6,0x819597);r(9,4,14,2,0xd2ddda);r(3,10,5,5,0x64777a);r(24,10,5,5,0x64777a);}
        if(t===2){r(14,5,14,7,ink);r(15,6,12,5,0xa4b4b0);r(23,9,5,7,0x758b8b);}
      }else if(t===3){r(6,15,20,17,ink);r(8,16,16,14,0x789fa6);r(9,17,4,11,0xaac7c8);r(2,10,9,12,0x54747d);r(4,12,4,7,ink);r(24,17,4,4,0x789fa6);r(27,12,4,8,0x9db9bd);r(26,10,6,3,ink);}
      else if(t===4){r(9,13,15,21,ink);r(10,14,13,19,0xd4b680);r(12,16,9,4,0xefe0af);r(15,22,4,7,0x65894a);r(12,22,4,3,0x8eaa59);}
      else{r(12,18,8,13,skin);r(12,14,2,9,light);r(15,12,2,10,light);r(18,15,2,9,light);}
    });
    for(let stage=0;stage<4;stage++)make('radish-'+stage,32,32,(r)=>{
      if(stage===0){r(14,20,4,2,0xc6a077);return;}
      const leaves=stage===1?2:stage===2?4:5;
      for(let i=0;i<leaves;i++){const dx=(i%2?1:-1)*(3+Math.floor(i/2)*3),h=5+stage*2+(i%3);for(let j=0;j<h;j++){const x=16+Math.round(dx*j/h),y=21-j;r(x-2,y,5,2,0x345b36);r(x-1,y,3,1,i%2?0x83a94e:0x608c42);}}
      if(stage===3){r(10,19,12,8,0x8c3c56);r(11,18,10,10,0xc54e70);r(13,18,6,3,0xe98ca0);r(12,21,3,4,0xf0a3b2);r(14,27,4,2,0xe6c4b3);r(16,29,1,2,0xd6b39d);}
    });
  }
  drawPlayer(container){
    const shadow=this.add.graphics();shadow.fillStyle(0x26352a,.35);shadow.fillEllipse(0,22,26,9);
    this.playerArt=this.add.image(0,0,'farmer-down-0').setOrigin(.5,.55);
    this.heldArt=this.add.image(14,8,'held-0').setOrigin(.5,.8);
    container.add([shadow,this.playerArt,this.heldArt]);this.facing='down';
  }
  animatePlayer(vx,vy){
    const moving=!!(vx||vy),now=this.time.now,active=now<(this.swingUntil||0);
    if(!active&&moving)this.facing=Math.abs(vx)>Math.abs(vy)?(vx<0?'left':'right'):(vy<0?'up':'down');
    const frame=moving&&!active?Math.floor(now/(this.keys.SHIFT.isDown?65:95))%6:0;
    this.playerArt.setTexture('farmer-'+this.facing+'-'+frame);
    const side=this.facing==='left'?-1:1;
    this.heldArt.setVisible(active||this.selected<6);this.heldArt.setTexture('held-'+(active?this.swingTool:Math.min(5,this.selected)));this.heldArt.setScale((active?this.swingTool:this.selected)<5?2:1);
    this.heldArt.setPosition(side*13,8+(moving?Math.round(Math.sin(now/90)*2):0));
    this.heldArt.setFlipX(side<0);
    const t=active?1-(this.swingUntil-now)/420:0;
    const tool=active?this.swingTool:this.selected;
    this.heldArt.setRotation(side*(active?(tool===3?Math.sin(t*Math.PI)*1.1:tool<3?(-1.6+3.1*Math.sin(t*Math.PI/2)):Math.sin(t*Math.PI)*.7):.18));
    if(this.facing==='up')this.player.moveBelow(this.heldArt,this.playerArt);else this.player.moveAbove(this.heldArt,this.playerArt);
  }

  addWorldLabels() {
    for(const [x,y,label] of [[20,12,'NORTHRIDGE MOUNTAINS'],[48,24,'YOUR FARM'],[27,79,'WILLOW WOODS'],[122,34,'LAKESIDE DOCKS'],[148,69,'HEARTHWOOD']]){
      this.add.text(x*32,y*32,label,{fontFamily:'DM Mono',fontSize:'15px',color:'#f0dfb4',backgroundColor:'#26372d',padding:{x:8,y:5}}).setOrigin(.5).setDepth(9000);
    }
  }

  updateTileCursor() {
    const p=this.cameras.main.getWorldPoint(this.input.activePointer.x,this.input.activePointer.y);
    const x=Math.floor(p.x/TILE), y=Math.floor(p.y/TILE);
    this.tileCursor.clear();
    if(x<0||y<0||x>=192||y>=112) return;
    const near=Phaser.Math.Distance.Between(this.player.x,this.player.y+18,x*TILE+16,y*TILE+16)<=TILE*2.5;
    this.tileCursor.lineStyle(2,near?0xe8d6a0:0xffffff,near?0.9:0.25);
    this.tileCursor.strokeRect(x*TILE+1,y*TILE+1,TILE-2,TILE-2);
  }

  update() {
    const body = this.player.body;
    const speed = this.keys.SHIFT.isDown ? 260 : 190;
    let vx = 0, vy = 0;
    if (this.keys.A.isDown || this.keys.LEFT.isDown) vx -= speed;
    if (this.keys.D.isDown || this.keys.RIGHT.isDown) vx += speed;
    if (this.keys.W.isDown || this.keys.UP.isDown) vy -= speed;
    if (this.keys.S.isDown || this.keys.DOWN.isDown) vy += speed;
    if (vx && vy) { vx *= 0.7071; vy *= 0.7071; }
    if(this.inventoryPanel?.style.display==='block'||this.homePanel?.style.display==='flex'){vx=0;vy=0;}
    body.setVelocity(vx, vy);
    this.animatePlayer(vx,vy);
    this.player.setDepth(this.player.y+22);
    this.streamChunks();
    if(this.refreshMap && this.time.now>(this.nextMapUpdate||0)){this.refreshMap();this.nextMapUpdate=this.time.now+100;}
    this.updateTileCursor();
  }
}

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
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }
};

// Startup diagnostics: show runtime errors in the page instead of leaving a blank green canvas.
function showStartupError(title, detail) {
  let panel = document.getElementById('startup-error');
  if (!panel) {
    panel = document.createElement('pre');
    panel.id = 'startup-error';
    panel.style.cssText = 'position:relative;z-index:20;white-space:pre-wrap;overflow-wrap:anywhere;margin:12px;padding:14px;background:#321f1c;color:#ffe4d6;border:1px solid #b96b52;border-radius:8px;font:12px/1.5 monospace;max-height:260px;overflow:auto;';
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

try {
  const game = new Phaser.Game(config);
  game.events.once('ready', () => {
    document.getElementById('boot-status')?.remove();
    const status = document.createElement('div');
    status.textContent = 'Game engine started — if the world is still blank, send the error shown here or in the browser console.';
    status.style.cssText = 'padding:8px 12px;color:#d8d2b3;font:11px monospace;';
    document.querySelector('#game-shell')?.appendChild(status);
  });
} catch (error) {
  showStartupError('HEARTHWOOD COULD NOT START', error.stack || error);
}
