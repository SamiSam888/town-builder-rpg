import Phaser from 'phaser';
import './style.css';

const TILE = 32;
const WORLD_W = 56 * TILE;
const WORLD_H = 42 * TILE;

class WorldScene extends Phaser.Scene {
  constructor() {
    super('World');
  }

  create() {
    // Arcade Physics defaults to canvas dimensions, not the map dimensions.
    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);
    this.drawWorld();

    this.player = this.add.container(835, 700);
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
    this.tiles = Array.from({length:42}, (_, y) => Array.from({length:56}, (_, x) => {
      const pond = ((x-36)/4)**2 + ((y-25)/3)**2 <= 1;
      if (pond) return 'water';
      if ((y>=16 && y<=19) || (x>=24 && x<=27 && y>=8 && y<=34)) return 'road';
      if (x>=13 && x<=22 && y>=20 && y<=28) return 'farm';
      return 'grass';
    }));
    const g = this.add.graphics().setDepth(-100);
    const palettes = {grass:[0x526d48,0x56724b,0x58754d],road:[0xa18a61,0xa48d64,0x9e875e],farm:[0x876e4c,0x8b724e,0x826947],water:[0x527f83,0x56878a,0x507b80]};
    for(let y=0;y<42;y++) for(let x=0;x<56;x++){
      const type=this.tiles[y][x], px=x*TILE, py=y*TILE;
      const n=(x*17+y*31)%11;
      g.fillStyle(palettes[type][n%3]); g.fillRect(px,py,TILE,TILE);
      if(type==='grass' && n<5){
        g.fillStyle(0x6e8957,.65);g.fillRect(px+5+n,py+8,2,4);g.fillRect(px+8+n,py+6,2,6);
        if(n===0){g.fillStyle(0xd9c58b);g.fillRect(px+22,py+23,3,3);}
      }
      if(type==='road'){g.fillStyle(0x796748,.35);g.fillRect(px+7+n,py+19,3,2);}
      if(type==='farm' && y%2===0 && x>13 && x<22){
        g.fillStyle(0x604b35);g.fillRect(px+2,py+5,28,22);
        g.fillStyle(0x725638);g.fillRect(px+4,py+8,24,3);
      }
      if(type==='water'){
        g.fillStyle(0x8db3ae,.35);g.fillRect(px+5,py+10+n,12,2);
        const z=this.add.zone(px+16,py+16,32,32);this.solidGroup.add(z);z.body.updateFromGameObject();
      }
    }
    for(let x=0;x<WORLD_W;x+=TILE*2){this.drawTree(x+18,48);this.drawTree(x+18,WORLD_H-60);}
    for(let y=100;y<WORLD_H-80;y+=TILE*2){this.drawTree(38,y);this.drawTree(WORLD_W-48,y+20);}
    this.addBuilding(565, 480, 180, 130, 0x78634b, 0x493b32, 'YOUR HOUSE');
    this.addBuilding(1050, 420, 190, 140, 0x8b7657, 0x51463b, 'OLD GENERAL STORE');
    this.addBuilding(1320, 560, 170, 130, 0x786b59, 0x493f39, 'COMMUNITY HALL');
    this.addBuilding(1040, 1010, 180, 125, 0x74604b, 0x493c33, 'OLD WORKSHOP');

    // Fence around the growing area.
    for (let x = 410; x <= 730; x += 32) {
      this.addFence(x, 640);
      this.addFence(x, 920);
    }
    for (let y = 672; y < 920; y += 32) {
      this.addFence(410, y);
      if (y !== 768 && y !== 800) this.addFence(730, y);
    }

    // Scattered trees and rocks.
    [[300,420],[350,790],[270,900],[950,300],[1450,350],[1510,850],[900,1150],[500,1100],[1370,1050],[250,300],[1550,650]].forEach(([x,y]) => this.drawTree(x,y));
    [[960,760],[990,790],[310,650],[1490,950]].forEach(([x,y]) => this.addRock(x,y));

    // A broken bridge hint near the pond.
    g.setDepth(-100);
    g.lineStyle(7, 0x594936, 1);
    g.lineBetween(1250, 840, 1370, 840);
    g.lineStyle(3, 0xb59669, 1);
    g.lineBetween(1250, 829, 1370, 829);
    g.lineBetween(1250, 851, 1370, 851);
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
    this.add.text(570, 960, 'YOUR FARM', {fontFamily:'DM Mono',fontSize:'12px',color:'#f0dfb4',letterSpacing:2}).setOrigin(0.5);
    this.add.text(1090, 250, 'HEARTHWOOD', {fontFamily:'DM Mono',fontSize:'18px',color:'#f0e6c9',letterSpacing:4}).setOrigin(0.5);
    this.add.text(1090, 275, 'A TOWN WAITING TO BLOOM', {fontFamily:'DM Mono',fontSize:'9px',color:'#c5c5a0',letterSpacing:2}).setOrigin(0.5);
  }

  updateTileCursor() {
    const p=this.cameras.main.getWorldPoint(this.input.activePointer.x,this.input.activePointer.y);
    const x=Math.floor(p.x/TILE), y=Math.floor(p.y/TILE);
    this.tileCursor.clear();
    if(!this.tiles[y]?.[x]) return;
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
