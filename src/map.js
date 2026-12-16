
export class Minimap {
  createMinimap() {
    const g=this.make.graphics({x:0,y:0,add:false});
    const colors={grass:0x78915e,farm:0x9ba36a,woods:0x34553b,mountain:0x858a7c,road:0xc6aa78,water:0x4c8596,sand:0xcbbb8d,dock:0xa47a4d,cliff:0x655744,lot:0xb6a17c,plaza:0xb3ac92,valleycliff:0x655744,fence:0x79593c,forestwall:0x294532};
    for(let y=0;y<112;y++)for(let x=0;x<192;x++){g.fillStyle(colors[this.terrain(x,y)]);g.fillRect(x,y,1,1);}
    g.generateTexture('regional-map',192,112);g.destroy();
    // DOM overlay stays fixed regardless of camera zoom and scrolling.
    const host=document.getElementById('game');
    host.style.position='relative';
    const panel=document.createElement('div');panel.style.cssText='position:absolute;right:12px;top:12px;width:192px;max-width:32%;z-index:5;background:#17281e;border:2px solid #b5a67b;padding:5px;box-shadow:0 3px 12px #0007;pointer-events:none;';
    const canvas=document.createElement('canvas');canvas.width=192;canvas.height=112;canvas.style.cssText='display:block;width:100%;image-rendering:pixelated;';
    const label=document.createElement('div');label.textContent='HEARTHWOOD · M: MAP';label.style.cssText='font:10px Silkscreen, monospace;color:#e6d6ae;text-align:center;padding:4px 0 0;';
    panel.append(canvas,label);host.appendChild(panel);
    const source=this.textures.get('regional-map').getSourceImage(),ctx=canvas.getContext('2d');
    this.refreshMap=()=>{ctx.drawImage(source,0,0);ctx.fillStyle='#fff1ad';ctx.fillRect(this.player.x/32-2,this.player.y/32-2,4,4);};
    this.input.keyboard.on('keydown-M',()=>{const big=panel.style.width==='576px';panel.style.width=big?'192px':'576px';panel.style.maxWidth=big?'32%':'85%';});
    this.events.once('shutdown',()=>panel.remove());
    this.refreshMap();
  }

}
