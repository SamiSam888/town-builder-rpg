import Phaser from 'phaser';
import { TILE } from './constants.js';

export class Terrain {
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

}
