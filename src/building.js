
export class Building {
  decorCosts(){
    return {Torch:{torch:1},Slate:{stone:1},Oak:{wood:1},Brick:{stone:2},Mosaic:{stone:2,crystal:1},
      Scarecrow:{wood:5,radish:1},'Hay bale':{wood:2,seeds:3},
      'Fern bed':{wood:8,turnip:1},'Rose bed':{wood:8,radish:2},
      'Oak chest':{wood:5},'Iron chest':{wood:6,iron:1},
      'Pine wardrobe':{wood:9},'Walnut wardrobe':{wood:10,copper:1},
      'Book shelf':{wood:6},'Pot shelf':{wood:5,stone:3}};
  }
  paintDecor(id,type){
    const indoor=id.includes('|');
    if(indoor&&(!this.insideHome||!id.startsWith(this.currentRoom+'|')))return;
    this.decor.get(id)?.destroy();this.decor.delete(id);
    if(!type)return;
    const [x,y]=id.split('|').pop().split(',').map(Number);
    const g=this.add.graphics().setPosition(32*x,32*y).setDepth(type==='Torch'?32*y+28:-60);
    this.decor.set(id,g);
    const path=['Slate','Oak','Brick','Mosaic'].includes(type);
    if(indoor){this.homeObjects.push(g);g.setDepth(path?10001:10002);}
    else if(!path)g.setDepth(y*32+24);
    const box=(x,y,w,h,c)=>g.fillStyle(c).fillRect(x,y,w,h);
    const dark=0x473029,gold=0xf3c572,wood=0xb57644;
    if(type==='Brick'||type==='Mosaic'){
      box(0,0,32,32,0x52483d);
      for(let j=0;j<4;j++)for(let i=0;i<4;i++){
        const x=i*8,y=j*8;
        if(type==='Mosaic')box(x,y,7,7,(i+j)%2?0x43837d:0xdccfa5);
        else if((i+j)%2===0)box(x,y,Math.min(15,31-x),7,j%2?0xb05c42:0xc17b57);
        else if(!i)box(x,y,7,7,0xbd7356);
      }
      return;
    }
    if(!path&&type!=='Torch'){
      box(2,23,28,5,0x534432);
      if(type==='Scarecrow'){
        box(14,-8,4,35,dark);box(0,1,32,4,wood);box(7,0,18,14,0x536a88);
        box(10,-12,12,12,gold);box(12,-7,2,2,dark);box(18,-7,2,2,dark);
        box(9,-16,14,5,wood);box(5,-12,22,3,dark);
      }else if(type==='Hay bale'){
        box(1,6,30,19,0xb97730);box(1,5,30,9,gold);
        for(const x of [6,23])box(x,5,3,20,0x89522b);
      }else if(type.endsWith('bed')){
        box(3,-9,26,36,dark);box(5,-6,22,29,0xf8ebc7);box(9,-4,14,6,0xffffff);
        box(5,4,22,18,type==='Fern bed'?0x498263:0xb55469);box(5,17,22,2,gold);
      }else if(type.endsWith('chest')){
        box(2,5,28,21,dark);box(4,7,24,16,type==='Oak chest'?wood:0x7d95a4);
        box(2,13,28,3,dark);box(14,12,5,6,gold);
      }else{
        box(2,-15,28,41,dark);
        for(let i=0;i<2;i++){
          if(type.endsWith('wardrobe')){
            box(4+i*13,-12,11,35,type==='Pine wardrobe'?wood:0x805243);box(11+i*7,6,2,4,gold);
          }else{
            const y=i*18;
            box(3,y,26,3,wood);
            if(type==='Book shelf')for(let k=0;k<5;k++)box(5+k*4,y-10+k%3,3,10-k%3,[gold,0x527868,0xb95845][k%3]);
            else for(const x of [6,18]){box(x,y-7,8,7,0xc97451);box(x+2,y-11,4,5,0x87ad63);}
          }
        }
      }
      return;
    }
    if(type==='Torch'){
      g.fillStyle(0x453023).fillRect(14,7,5,21);
      g.fillStyle(0xff9130).fillCircle(16,5,7);g.fillStyle(0xffef91).fillCircle(16,4,4);
    }else for(let i=0;i<4;i++){
      const a=(i%2)*16,b=Math.floor(i/2)*16;
      g.fillStyle(0x554d45).fillRoundedRect(a,b,16,16,3);
      g.fillStyle(type==='Slate'?0x899094:0xbe945f).fillRoundedRect(a+1,b,14,13,3);
    }
  }

  buildShed(){
    const [x,y]=this.story.shed;this.addBuilding(x*32+16,(y-2)*32,122,92,0,0,'SHED');
  }
  restoreShop(){
    if(!this.story.style)return;
    this.cottage.setTint({'Honey oak':0xffdea0,'Blue slate':0xa8cbef,Rosewood:0xffaf9a}[this.story.style]);
    this.boards.setVisible(false);
    this.doorTargets.find(t=>t.label==='VACANT COTTAGE').label='CARPENTRY';
  }
}
