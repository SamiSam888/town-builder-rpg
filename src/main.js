import Phaser from 'phaser';
import './style.css';

const TILE = 32;
const WORLD_W = 192 * TILE;
const WORLD_H = 112 * TILE;

class WorldScene extends Phaser.Scene {
  constructor() {
    super('World');
  }

  create() {
    // Arcade Physics defaults to canvas dimensions, not the map dimensions.
    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);
    this.drawWorld();

    this.player = this.add.container(58*TILE, 35*TILE);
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

  drawWorld() {
    // Create collision group before adding trees, buildings, and other obstacles.
    this.solidGroup = this.physics.add.staticGroup();
    this.chunks = new Map();
    this.roads = [[[23,74],[53,74],[76,67],[79,55],[92,45],[112,29],[120,24]],[[58,35],[65,43],[77,46],[92,45]],[[76,67],[89,80],[105,88],[125,89],[146,89]],[[58,35],[37,27],[20,17]],[[146,89],[146,63],[128,42]]];
    this.addBuilding(54*TILE,31*TILE,180,130,0x78634b,0x493b32,'YOUR HOUSE');
    this.addBuilding(141*TILE,78*TILE,190,140,0x8b7657,0x51463b,'OLD GENERAL STORE');
    this.addBuilding(155*TILE,78*TILE,220,150,0x786b59,0x493f39,'COMMUNITY HALL');
    this.addBuilding(156*TILE,96*TILE,180,125,0x74604b,0x493c33,'OLD WORKSHOP');
    this.addBuilding(116*TILE,34*TILE,128,96,0x796449,0x493c33,'FISHING SHACK');
  }

  shore(x) { return 2+(x-102)*0.52+3*Math.sin(x/11); }

  terrain(x,y) {
    if(x<0||y<0||x>=192||y>=112) return 'water';
    if(x>=120&&x<=124&&y>=23&&y<=32) return 'dock';
    if(x>=102&&y<this.shore(x)) return 'water';
    for(const road of this.roads) for(let i=1;i<road.length;i++){
      const [ax,ay]=road[i-1], [bx,by]=road[i];
      const dx=bx-ax,dy=by-ay,t=Phaser.Math.Clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);
      if(Math.hypot(x-ax-t*dx,y-ay-t*dy)<1.9) return 'road';
    }
    if(x>=43&&x<=68&&y>=38&&y<=57) return 'farm';
    if(x<36&&y<29) return 'mountain';
    if(x<65&&y>76) return 'woods';
    if(x>=102&&y<this.shore(x)+2.5) return 'sand';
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
      const palette={grass:0x58764b,woods:0x405f40,mountain:0x777d70,farm:0x8a704d,road:0xa58b60,water:0x477d89,sand:0xc0ae7e,dock:0x94704c};
      for(let y=j*16;y<j*16+16;y++) for(let x=i*16;x<i*16+16;x++){
        const type=this.terrain(x,y),px=x*32,py=y*32,n=((x*73856093 ^ y*19349663)>>>0)%101;
        g.fillStyle(palette[type]);g.fillRect(px,py,32,32);
        g.fillStyle(n%2?0xffffff:0x000000,0.025+(n%4)*0.015);g.fillRect(px,py,32,32);
        if(type==='water'){g.fillStyle(0x9bc4c3,.28);g.fillRect(px+5,py+8+n%15,14,2);}
        if(type==='dock'){g.lineStyle(1,0x59442e,.8);g.lineBetween(px,py+1,px+32,py+1);}
        if(type==='grass'||type==='woods'){g.fillStyle(0x9ab16c,.55);g.fillRect(px+5+n%17,py+9,2,4);}
        if(type==='farm'&&y%3!==0){g.fillStyle(0x6b5036);g.fillRect(px+2,py+3,28,26);}
        if((type==='woods'&&n<23)||(type==='grass'&&n<3&&(x<40||y>100||x>170))) this.drawTree(px+16,py+16);
        if(type==='mountain'&&n<20) this.addRock(px+16,py+16);
      }
      // Merge adjacent water tiles into one collision rectangle per row.
      for(let y=j*16;y<j*16+16;y++){
        let x=i*16;
        while(x<i*16+16){
          if(this.terrain(x,y)!=='water'){x++;continue;}
          const first=x;while(x<i*16+16&&this.terrain(x,y)==='water')x++;
          const z=this.add.zone((first+x)*16,y*32+16,(x-first)*32,32);this.solidGroup.add(z);z.body.updateFromGameObject();
        }
      }
      this.chunks.set(id,this.children.list.filter(o=>!before.has(o)));
    }
    for(const [id,objects] of this.chunks) if(!needed.has(id)){
      for(const o of objects){if(o.body)this.solidGroup.remove(o,false,false);o.destroy();}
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

  drawTree(x, y) {
    const g = this.add.graphics().setDepth(y+29);
    g.fillStyle(0x293b2b, 1);
    g.fillEllipse(x + 4, y + 18, 48, 20);
    g.fillStyle(0x594332, 1);
    g.fillRect(x - 5, y - 1, 10, 30);
    g.fillStyle(0x304d36, 1);
    g.fillCircle(x, y - 12, 24);
    g.fillStyle(0x3c6040, 1);
    g.fillCircle(x - 13, y - 20, 15);
    g.fillCircle(x + 13, y - 19, 16);
    g.fillStyle(0x58754a, 1);
    g.fillCircle(x - 4, y - 29, 9);
    const trunk = this.add.zone(x, y + 14, 10, 20);
    this.solidGroup.add(trunk);
    trunk.body.setSize(10, 20);
    trunk.body.updateFromGameObject();
  }

  addRock(x, y) {
    const g = this.add.graphics().setDepth(y+9);
    g.fillStyle(0x3d4c42, 1);
    g.fillPoints([{x:x-14,y:y+9},{x:x-10,y:y-5},{x:x+1,y:y-12},{x:x+14,y:y-4},{x:x+17,y:y+9}], true);
    g.fillStyle(0x788477, 1);
    g.fillPoints([{x:x-8,y:y-4},{x:x+1,y:y-10},{x:x+7,y:y-3}], true);
    const rock = this.add.zone(x, y, 22, 16);
    this.solidGroup.add(rock);
    rock.body.setSize(22, 16);
    rock.body.updateFromGameObject();
  }

  drawPlayer(container) {
    const g = this.add.graphics();
    g.fillStyle(0x26352a, 0.35);
    g.fillEllipse(0, 22, 25, 9);
    g.fillStyle(0x59402f, 1);
    g.fillRect(-8, 9, 6, 13);
    g.fillRect(2, 9, 6, 13);
    g.fillStyle(0x9b6848, 1);
    g.fillRect(-10, -10, 20, 22);
    g.fillStyle(0x3d604d, 1);
    g.fillRect(-12, 1, 24, 13);
    g.fillRect(-15, 2, 5, 10);
    g.fillRect(10, 2, 5, 10);
    g.fillStyle(0xd7b78b, 1);
    g.fillRect(-8, -19, 16, 13);
    g.fillStyle(0x4a382d, 1);
    g.fillRect(-9, -23, 18, 7);
    g.fillRect(-7, -27, 14, 5);
    g.fillStyle(0x302a24, 1);
    g.fillRect(-4, -14, 2, 2);
    g.fillRect(4, -14, 2, 2);
    container.add(g);
  }

  addWorldLabels() {
    for(const [x,y,label] of [[20,12,'NORTHRIDGE MOUNTAINS'],[56,26,'YOUR FARM'],[27,79,'WILLOW WOODS'],[122,34,'LAKESIDE DOCKS'],[148,69,'HEARTHWOOD']]){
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
    body.setVelocity(vx, vy);
    this.player.setDepth(this.player.y+22);
    this.streamChunks();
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
