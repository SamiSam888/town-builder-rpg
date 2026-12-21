// Cozy Lands characters, using their original 48px sprite cells.
// All generated equipment frames share the same foot anchor and are cached
// once on scene creation. The original art is supplied with the project.
export const COZY_FRAME=48;
export const COZY_SCALE=2;
export const COZY_ORIGIN=32/48;
export const COZY_STYLES=['boy','girl'];
export const COZY_DIRECTIONS=['up','down','left','right'];
const TOOLS=['base','axe','pickaxe','hoe','water','sword'];
const ACTIONS=['axe','pickaxe','hoe','water','sword','plant','harvest'];
const RAW_ACTIONS={axe:'girl_chop',pickaxe:'girl_mine',hoe:'girl_hoe',water:'girl_water'};
const HELD={axe:'held-0',pickaxe:'held-1',hoe:'held-2',water:'held-3',plant:'held-4',harvest:'held-5'};
export const cozyStyle=value=>COZY_STYLES.includes(value)?value:'boy';
export const cozyTexture=style=>'cozy-character-'+cozyStyle(style);
export const cozyAnimation=(style,key)=>'cozy-'+cozyStyle(style)+'-'+key;
export function cozyRow(direction,frame,rowsPerDirection=2,columns=4){
  const dir=Math.max(0,COZY_DIRECTIONS.indexOf(direction));
  return dir*rowsPerDirection+Math.floor(frame/columns)%rowsPerDirection;
}
export function cozySourceFrame(direction,frame,rowsPerDirection=2,columns=4){
  return {x:(frame%columns)*COZY_FRAME,y:cozyRow(direction,frame,rowsPerDirection,columns)*COZY_FRAME,w:COZY_FRAME,h:COZY_FRAME};
}
export function cozyAssetMap(files){
  return Object.fromEntries(Object.entries(files)
    .filter(([path])=>/\/Characters\/(boy|girl)\/[^/]+\.png$/.test(path))
    .map(([path,url])=>[path.split('/').pop().slice(0,-4),url]));
}
function cell(ctx,img,dir,frame,rows=2,columns=4,dy=0,crouch=false){
  const f=cozySourceFrame(dir,frame,rows,columns);
  if(crouch){
    // Pose compresses the lower body while retaining a stable foot baseline.
    ctx.drawImage(img,f.x,f.y,f.w,25,0,4+dy,48,22);
    ctx.drawImage(img,f.x,f.y+25,f.w,7,0,26+dy,48,6);
  }else ctx.drawImage(img,f.x,f.y,f.w,f.h,0,dy,48,48);
}
const rad=d=>d*Math.PI/180;
export function equipmentPose(dir,action,index=0,moving=false){
  const p=action ? [0,-.9,-1.25,-.6,.35,.95,.5,0][index%8] : 0;
  const left=dir==='left',up=dir==='up',down=dir==='down';
  const side=left?-1:1;
  return {
    x:left?19:down?28:up?29:29,
    y:25+(moving?(index%4===1?-1:0):0),
    flip:left,
    angle:action?p*side:rad(left?13:-13),
    behind:up,
    scale:action?1:0.78
  };
}
function swordPixels(ctx){
  // A small shaded steel blade, drawn to the same scale as the Cozy tools.
  ctx.fillStyle='#473d35';ctx.fillRect(-1,-3,3,5);ctx.fillRect(-4,-6,8,3);
  for(let i=0;i<9;i++){ctx.fillStyle='#424d55';ctx.fillRect(i-2,-6-i,4,3);ctx.fillStyle='#d5dadd';ctx.fillRect(i-1,-6-i,2,2);}
  ctx.fillStyle='#f5f1ce';ctx.fillRect(6,-14,2,2);ctx.fillStyle='#9a7548';ctx.fillRect(0,-2,1,3);
}
function equipment(ctx,images,name,dir,index,action,moving){
  if(name==='base')return;
  const pose=equipmentPose(dir,action,index,moving);
  ctx.save();ctx.translate(pose.x,pose.y);
  if(name==='plant'||name==='harvest'){
    const img=images[HELD[name]];if(img)ctx.drawImage(img,-4,-3,8,8);
    ctx.restore();return;
  }
  if(name==='water'){
    const img=images[HELD[name]];
    if(pose.flip)ctx.scale(-1,1);
    if(action)ctx.rotate(rad([0,-8,-16,-25,-28,-22,-10,0][index%8]));
    if(img)ctx.drawImage(img,-4,-3,12,12);
    if(action&&index>=3&&index<=6){
      ctx.fillStyle='#a9e0e4';
      for(let i=0;i<4;i++)ctx.fillRect(7+i*2,5+i*2+(index%2),1,2);
      ctx.fillStyle='#68aabb';ctx.fillRect(13,14,2,1);
    }
    ctx.restore();return;
  }
  if(pose.flip)ctx.scale(-1,1);
  ctx.rotate(pose.angle*(pose.flip?-1:1));
  ctx.scale(pose.scale,pose.scale);
  if(name==='sword')swordPixels(ctx);
  else {
    const img=images[HELD[name]];
    // The item artwork's grip is at the lower-left of its diagonal handle.
    if(img)ctx.drawImage(img,-2,-13,16,16);
  }
  ctx.restore();
}
function paintPose(ctx,images,style,dir,kind,tool,frame){
  const dy=style==='boy'?1:0;
  if(kind==='action'&&style==='girl'&&RAW_ACTIONS[tool]){
    const rows=tool==='water'?3:2;
    cell(ctx,images[RAW_ACTIONS[tool]],dir,frame,rows,4);
    return;
  }
  const moving=kind==='walk';
  const active=kind==='action';
  const crouch=kind==='sit'||(active&&['plant','harvest'].includes(tool)&&frame>=2&&frame<=5);
  const source=images[style+'_'+(moving?'walk':'idle')];
  const pose=equipmentPose(dir,active,frame,moving);
  const hasTool=tool&&tool!=='base'&&kind!=='sit';
  if(hasTool&&pose.behind)equipment(ctx,images,tool,dir,frame,active,moving);
  // Idle and walk use the authored character cells. Male tool motion uses
  // the same boy art with a hand-anchored, articulated tool layer.
  cell(ctx,source,dir,active?Math.min(frame,7):frame,2,4,dy,crouch);
  if(hasTool&&!pose.behind)equipment(ctx,images,tool,dir,frame,active,moving);
}
export function cozyPlan(style){
  style=cozyStyle(style);
  const frames=[],animations=[];
  const add=(key,dir,kind,tool,count,rate,repeat)=>{
    const names=[];
    for(let i=0;i<count;i++){const name=key+'-'+i;frames.push({name,dir,kind,tool,frame:i});names.push(name);}
    animations.push({key,names,rate,repeat});
    return names;
  };
  for(const dir of COZY_DIRECTIONS){
    for(const tool of TOOLS){
      add('idle-'+tool+'-'+dir,dir,'idle',tool,8,5,-1);
      const walk=add('walk-'+tool+'-'+dir,dir,'walk',tool,8,12,-1);
      animations.push({key:'run-'+tool+'-'+dir,names:walk,rate:20,repeat:-1});
    }
    add('sit-'+dir,dir,'sit','base',2,3,-1);
    for(const tool of ACTIONS){
      const count=style==='girl'&&tool==='water'?12:8;
      add('action-'+tool+'-'+dir,dir,'action',tool,count,count/0.42,0);
    }
  }
  return {frames,animations};
}
export function installCozyCharacters(scene){
  const assetKeys=['boy_idle','boy_walk','girl_idle','girl_walk',...Object.values(RAW_ACTIONS),...Object.values(HELD)];
  const images=Object.fromEntries(assetKeys.map(key=>[key,scene.textures.get(key).getSourceImage()]));
  for(const style of COZY_STYLES){
    const texture=cozyTexture(style),{frames,animations}=cozyPlan(style);
    const columns=16,atlas=scene.textures.createCanvas(texture,columns*48,Math.ceil(frames.length/columns)*48);
    const ctx=atlas.context;ctx.imageSmoothingEnabled=false;
    frames.forEach((f,i)=>{
      const x=i%columns*48,y=Math.floor(i/columns)*48;
      ctx.save();ctx.translate(x,y);ctx.beginPath();ctx.rect(0,0,48,48);ctx.clip();
      paintPose(ctx,images,style,f.dir,f.kind,f.tool,f.frame);ctx.restore();
      atlas.add(f.name,0,x,y,48,48);
    });
    atlas.refresh();
    for(const a of animations){
      const key=cozyAnimation(style,a.key);
      if(!scene.anims.exists(key))scene.anims.create({key,frames:a.names.map(frame=>({key:texture,frame})),frameRate:a.rate,repeat:a.repeat});
    }
  }
}
