import Phaser from 'phaser';
import { TILE } from './constants.js';

export class Controls {
  createMobileControls(){
    if(!('ontouchstart' in window)&&navigator.maxTouchPoints===0)return;
    const host=document.getElementById('game');
    this.mobileKeys={up:false,down:false,left:false,right:false};
    const controls=document.createElement('div');
    controls.className='mobile-controls';
    const dpad=document.createElement('div');dpad.className='mobile-dpad';
    for(const [label,key] of [['▲','up'],['◀','left'],['▼','down'],['▶','right']]){
      const button=document.createElement('button');
      button.type='button';button.textContent=label;button.setAttribute('aria-label','Move '+key);
      button.className='mobile-button mobile-'+key;
      button.addEventListener('pointerdown',event=>{event.preventDefault();button.setPointerCapture?.(event.pointerId);this.mobileKeys[key]=true;});
      const release=()=>{this.mobileKeys[key]=false;};
      button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('pointerleave',release);
      dpad.append(button);
    }
    const action=document.createElement('button');action.type='button';action.className='mobile-action';action.textContent='USE';
    action.setAttribute('aria-label','Use selected tool');
    action.addEventListener('pointerdown',event=>{event.preventDefault();this.useToolAtFacing();});
    controls.append(dpad,action);host.append(controls);
    this.events.once('shutdown',()=>controls.remove());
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

}
