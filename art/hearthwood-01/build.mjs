// Hearthwood original pixel art. All coordinates are native pixels.
const sheets={}, colors=['000000'], names=new Map();
let W,H,w,h,X,Y,P,seed=1;
function sheet(name,a,b,n,m,info){
 w=a;h=b;W=w*n;H=h*m;P=new Uint8Array(W*H);
 sheets[name]={w,h,W,H,n,m,P,info};cell(0,0)
}
function cell(i,j,s=1){X=w*i;Y=h*j;seed=s}
function rnd(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
function ink(c){
 if(!c)return 0;
 if(!names.has(c)){names.set(c,colors.length);colors.push(c)}
 return names.get(c)
}
function dot(x,y,c){
 x=Math.round(x);y=Math.round(y)
 if(x>=0&&y>=0&&x<w&&y<h)P[(Y+y)*W+X+x]=ink(c)
}
function box(x,y,a,b,c){for(let j=0;j<b;j++)for(let i=0;i<a;i++)dot(x+i,y+j,c)}
function oval(x,y,a,b,c){for(let j=-b;j<=b;j++)for(let i=-a;i<=a;i++)if(i*i/(a+.3)**2+j*j/(b+.3)**2<=1)dot(x+i,y+j,c)}
function line(x,y,u,v,c,d=1){let n=Math.ceil(Math.max(1,Math.abs(u-x),Math.abs(v-y)));for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,d,d,c)}
const ramp=s=>s.split(' '), wood=ramp('382434 603135 894332 b96536 df8b45 f6bc65'),leaf=ramp('183d38 24553c 387436 61a235 95c941 cbe45a'),gold=ramp('62313b 9b4832 cd692c eb9825 f8c53d ffeb83'),snow=ramp('29394c 39566b 638697 98bdce cce6e9 fff9ec'),pine=ramp('152f38 16443f 1d6155 2c8267 5ca45e a0cc63'),pink=ramp('69354b a94b5a d56a77 f09b92 ffc5af ffe4c9'),red=ramp('732839 a02f35 da4230 ff7950'),D=wood[0],white=snow[5],G=leaf,S=snow,A=gold,B=wood;
function apple(x,y,c=red){oval(x,y,3,3,D);oval(x,y,2,2,c[2]);box(x-1,y-1,2,1,c[3]);dot(x-1,y-1,white);line(x,y-3,x+1,y-4,B[1]);box(x+1,y-4,2,1,G[4])}
function clump(x,y,a,b,c){
 oval(x,y,a,b,c[0]);oval(x,y-1,a-1,b-1,c[1]);
 for(let i=0;i<10;i++){
 let u=x+rnd(a+1)-a/2,v=y+rnd(b)-b/2-1;
 oval(u,v,Math.floor(a*.45),Math.floor(b*.45),c[2])
 }
 for(let i=0;i<7;i++){let u=x+rnd(a)-a/2-1,v=y-b/2+rnd(Math.ceil(b*.55))-2;oval(u,v,Math.floor(a*.34),Math.floor(b*.32),c[3]);box(u-2,v-2,3,2,c[4]);box(u-1,v-3,2,1,c[4]);if(i%2)box(u-2,v-2,2,1,c[5])}
 for(let i=0;i<9;i++){let u=x+rnd(a*1.4)-a*.7,v=y+rnd(4)+b-4;oval(u,v,2,2,c[1]);box(u-1,v-1,2,1,c[2])}
 for(let i=0;i<8;i++)box(x+rnd(a*1.4)-a*.7,y+rnd(b*.6)+1,2,1,c[rnd(2)+2])
}
sheet('orchard',64,80,4,4,'Columns oak, fir, aspen, apple. Rows spring, summer, fall, winter. Trunk origin 32,74.')
const spring=ramp('204537 34703b 52953a 80bd3d b6de56 e7f591')
for(let j=0;j<4;j++)for(let i=0;i<4;i++){
 cell(i,j,42+i);let c=j===3?S:i===1?(j===0?[...pine.slice(0,4),G[3],G[4]]:j===2?[...pine.slice(0,4),G[2],G[3]]:pine):j===2?A:j===0&&i===3?pink:j===0?spring:G,t=i===2?S:B
 for(let k=-1;k<=1;k++){
 line(29,48,29+k*8,70,D,6);line(30,48,30+k*8,70,t[1],4);line(30,48,30+k*8,70,t[3],2)
 }
 box(27,43,10,26,D);box(28,43,8,26,t[2]);box(29,48,4,21,t[3]);box(29,59,2,7,t[4])
 for(let n=0;n<5;n++)box(28+rnd(5),57+rnd(13),3,1,t[1])
 for(let k of [-1,1]){line(30,55,30+k*13,42,D,5);line(31,55,31+k*13,42,t[2],3)}
 if(i===1){
 oval(32,39,12,24,pine[0]);oval(32,53,19,10,pine[0])
 for(let k=3;k>=0;k--){let r=10+k*5,y=4+k*12;
 for(let v=0;v<27;v++)for(let u=-r;u<=r;u++){
 let f=Math.abs(u)/r,z=v-4*Math.cos(u*.55)-f*4;
 if(v>=f*14&&z<20)dot(32+u,y+v,z>18?pine[0]:z>15?pine[1]:z>12?pine[2]:c[Math.min(5,3+(u<1?1:0)+(z<7?1:0))])
 }}
 }else{
 let r=i===2?8:12
 for(let [x,y,a,b] of [[0,43,17,15],[-1,28,16,15],[-1,15,12,10],[-1.35,39,12,12],[1.35,39,12,12],[-.98,24,12,12],[.98,24,12,12],[0,47,13,11],[0,31,13,11],[0,15,12,10]]){
 clump(32+Math.round(x*r),y,i===2?a-3:a,b,c)}
 if(i===3&&j===1)for(let [x,y] of [[19,22],[43,30],[14,41],[32,46],[50,42],[32,15]])apple(x,y)
 }
 for(let k=0;k<16;k++){let x=19+rnd(26);if(x<26||x>37)line(x,74,x+rnd(5)-2,72-rnd(3),c[2+rnd(3)])}
}

const masks=[]
for(let m=0;m<256;m++){
 let ok=true;for(let k=0;k<4;k++)if((m&(16<<k))&&(!(m&(1<<k))||!(m&(1<<((k+1)%4)))))ok=false
 if(ok)masks.push(m)
}
const grass=[ramp('548637 76aa40 91bd48 b4d957'),ramp('477c39 67a338 82b839 a8cf4d'),ramp('936332 b88135 d59e42 eaba50'),ramp('91adbe b3d4df d2e8ed eff7f3')]
const lake=ramp('1c5271 247497 2991ac 47b3bf 87d8d7 d4f5e7'),slate=ramp('434052 646174 878495 aaa79e'),brick=ramp('783d39 a94e36 cd6948 e69162'),wet=ramp('412533 55302d 693c30 885038'),dry=ramp('733b30 95502f b56b39 db894a')
function edge(m,x,y){
 let d=[y,15-x,15-y,x],dist=20
 for(let k=0;k<4;k++){
 let b=(k+1)%4
 if(!(m&(1<<k)))dist=Math.min(dist,d[k])
 else if((m&(1<<b))&&!(m&(16<<k)))dist=Math.min(dist,Math.floor(Math.hypot(d[k],d[b])))
 }
 return dist
}
function ground(x,y,c){let f=(x*73+y*181+x*y*39)%31;return c[f===0?0:f<4?1:f>28?3:2]}
for(let type of ['terrain','paths','banks']){
 let rows=type==='terrain'?4:type==='banks'?12:4
 sheet(type,16,16,47,rows,type==='terrain'?'Rows dry earth, watered earth, water, meadow on dirt.':type==='paths'?'Transparent overlays: slate, oak boards, brick, crystal mosaic.':'Four seasonal groups of three rows: grass on soil, water on grass, grassy ledge with one-tile front. Adjacent terraces join on the same mask.')
 for(let j=0;j<rows;j++)masks.forEach((m,i)=>{
 cell(i,j);let g=grass[type==='banks'?Math.floor(j/3):1],mode=type==='paths'?4+j:type==='terrain'?j:[3,2,8][j%3]
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){
 let d=edge(m,x,y),e=d-(d<4&&((x*5+y*9)%13<3)?1:0),c=ground(x,y,g)
 if(mode<2){let p=mode?wet:dry
 if(e>=1)c=e===1?p[0]:p[[1,2,3,2,1,1,2,2][(y+Number(x===4||x===5))%8]]
 if(e>2&&x===5&&y===6)c=mode?lake[4]:p[3]
 }else if(mode===2){
 if(d>0)c=d===1?B[2]:d===2?B[4]:d===3?lake[5]:d===4?lake[3]:lake[(y===9&&x>5&&x<10)?3:2]
 }else if(mode===3)c=e<1?dry[2]:e===1?g[0]:c
 else if(mode===8){
 let south=!(m&4),v=y
 if(south&&v>2){let a=(x+Math.floor((v-3)/6)*5+(v===10?1:0))%8
 let lip=4+[0,0,1,2,1,1,0,0][x%8]
 c=v<lip?g[1]:v===lip?g[0]:v===lip+1||v===15?B[1]:a===0||v===9&&x%8<6||v===10&&x%8>4?B[2]:a<3&&v<14?B[4]:B[3]
 if(v>12&&x%7===2)c=g[1]}
 else if(d===0)c=g[0]
 }else{
 let u=(x+Math.floor(y/4)*4)%8,v=y%4
 if(mode===4){u=(x+Math.floor(y/8)*4)%8;v=y%8}
 let p=[slate,B,brick,pine][mode-4]
 c=d===0?null:d<=1?p[0]:u===0||v===0?p[0]:v===1?p[3]:p[2]
 if(mode===5&&v===2&&x%5===1)c=B[1]
 if(mode===7){let q=Math.abs(x%8-4)+Math.abs(y%8-4);if(d>2)c=q<2?lake[5]:q<3?lake[3]:q===3?A[4]:pine[1]}
 }
 dot(x,y,c)
 }
 })
}
sheet('grass',16,16,8,4,'Rows spring to winter. Columns plain, tufts, flowers, clover, stones, sparse blades, fallen leaves, mixed.')
grass.forEach((g,j)=>{for(let i=0;i<8;i++){
 cell(i,j,i+1);for(let y=0;y<16;y++)for(let x=0;x<16;x++)dot(x,y,ground(x,y,g))
 for(let n=0;n<(i?3:0);n++){let x=3+rnd(10),y=4+rnd(10);line(x,y,x-1,y-2,g[0]);line(x,y,x+1,y-1,g[1]);if(i===2||i===7){box(x-1,y-3,3,1,white);dot(x,y-3,A[4])}if(i===4||i===6)box(x,y,3,2,i===4?slate[2]:gold[3])}
}})

const denim=ramp('212139 303252 484971 646994'),skin=ramp('a4543c d68250 f5ad69 ffd496'),teal=ramp('17434c 206464 348b76 62bc90')
const cast=['Farmer','Mara','Elias','Jun','Ada','Finn','Rowan']
const dirs='Rows up, left, down, right. Feet at center x, y = floor(0.84 * frame height).'
const actions={idle:2,walk:9,run:8,sit:2,axe:10,pickaxe:10,sword:6,hoe:8,water:8,plant:3,harvest:3,fish:8}
function person(id,d,act,f,count){
 let side=[0,-1,0,1][d],back=d===0,sg=side||1,run=act==='run',move=run||act==='walk',sit=act==='sit',bend=['plant','harvest'].includes(act),work=!move&&!sit&&act!=='idle',phase=f/(count-1),t=f*2*Math.PI/count,sw=move?Math.sin(t):0,hit=work?Math.sin(phase*Math.PI):0
 let x=w/2,y=Math.floor(h*.84),cx=x+side*(run?2:0),cy=y-20+(sit?6:0)+(move?Math.round(Math.cos(t*2)*(run?1.6:1)):work?Math.round(hit*(bend?6:2)):f)
 let hair=[B,B,S,denim,red,B,S][id],shirt=[teal,G,denim,red,pink,lake,B][id],pants=[denim,B,denim,B,red,teal,denim][id],face=id===3||id===5?skin[1]:skin[3]
 function leg(q){
 let stride=sw*q*(run?8:5),foot=x+q*(side?1:3)+side*stride,base=y-(move?Math.max(0,Math.cos(t)*q)*(run?5:3):0)+(side?0:stride*.55)-(run?Math.abs(sw)*2:0)
 if(sit){foot+=side*5;base-=2}
 let kx=(foot+x)/2+q*1+side*(sit?5:run?3:1),ky=cy+11
 for(let z=0;z<2;z++){let c=z?pants[q===-1?1:2]:D
 line(x+q*2-2+z,cy+5,kx-2+z,ky,c,5-z*2);line(kx-2+z,ky,foot-2+z,base-6,c,5-z*2)}
 box(foot-2+(side<0?-1:0),base-4,6,4,D);box(foot-1+(side<0?-1:0),base-3,4,2,B[2]);box(foot-1+side,base-3,3,1,B[4])
 }
 function arm(q){
 let u=cx+(side?-side*q*sw*6:q*6),v=cy+4-Math.abs(sw)*3+(side?0:sw*q*4)
 if(work){u=cx+(side?side*7:q*4);v=cy+2+hit*(bend?6:-4)}
 for(let z=0;z<2;z++)line(cx+(side?0:q*5)-2+z,cy-3+z,u-2+z,v-2+z,z?shirt[2]:D,5-z*2)
 box(u-2,v,5,5,D);box(u-1,v+1,3,3,face);box(u-1,v,3,1,shirt[3])
 }
 function item(){
 let u=cx+sg*(side?7:5),v=cy+4+hit*(bend?6:-4),arc=phase<.32?-1.9-phase*2:-2.54+Math.min(1,(phase-.32)*2.7)*3.2
 if(back)u+=2
 if(act==='water'){
 box(u-5,v-4,10,9,D);box(u-4,v-3,8,7,S[2]);box(u-3,v-2,2,5,S[4]);line(u,v,u+sg*8,v-3+hit*4,S[3],3)
 if(f>1&&f<7)for(let a=0;a<4;a++)line(u+sg*(9+a),v+2+(f+a)%4,u+sg*(10+a),v+5+(f+a)%4,lake[4])
 }else if(bend){if(act==='harvest'&&f>0){oval(u,v,3,4,A[2]);box(u-1,v-6,3,3,G[3])}else box(u,v+5,3,2,B[5])}
 else if(work){
 if(act==='sword')arc=-1.6+phase*2.7
 if(act==='fish')arc=-2+phase*1.5
 if(back)arc=-1.35+phase*.96
 if(d===2)arc=arc*.6+.5
 let a=sg*Math.cos(arc),b=Math.sin(arc),l=act==='fish'?20:act==='hoe'?13:15,U=u+a*l,V=v+b*l
 line(u-1,v-1,U-1,V-1,D,3);line(u,v,U,V,act==='sword'?S[4]:B[4])
 if(act==='fish'){line(U,V,U+sg*3,y,S[4]);box(U+sg*3,y,2,3,red[2])}
 else if(act==='sword'){line(u-b*3,v+a*3,u+b*3,v-a*3,A[4],2);line(u+a*4,v+b*4,U,V,S[3],2)}
 else{let len=act==='pickaxe'?6:3
 line(U+b*len-1,V-a*len-1,U-b*len-1,V+a*len-1,D,3);line(U+b*len,V-a*len,U-b*len,V+a*len,S[3])
 if(act==='axe'){oval(U-b*3,V+a*3,3,3,S[1]);line(U-b*4-a*2,V+a*4-b*2,U-b*4+a*2,V+a*4+b*2,S[4],2)}
 if(act==='hoe')line(U-b*3,V+a*3,U-b*3-a*4,V+a*3-b*4,S[4],3)
 if(act==='pickaxe')for(let q of [-1,1])line(U+b*6*q,V-a*6*q,U+b*7*q-a*3,V-a*7*q-b*3,S[2])
 }
 }
 }
 if(back)item()
 leg(-1);leg(1);if(side)arm(-1)
 box(cx-6,cy-4,13,13,D);box(cx-5,cy-3,11,10,shirt[2]);box(cx-5,cy+2,11,6,pants[1]);box(cx-4,cy+2,8,4,pants[2])
 for(let q of [-1,1]){box(cx+q*3-1,cy-3,2,7,pants[1]);if(!back)box(cx+q*3-1,cy,2,2,A[4])}
 if(id===1||id===4)box(cx-4,cy+1,9,7,white)
 if(!side)arm(-1);arm(1)
 let hx=cx+side*(run?2:0),hy=cy-11
 if(!id){for(let k=0;k<(run?12:7);k++)box(cx-sg*(3+k),cy-5+Math.sin(k*.55-t)*1.5+(run?0:k*.6),2,3,red[1]);box(cx-6,cy-6,13,4,red[1]);box(cx-5,cy-6,11,2,red[2])}
 oval(hx,hy,8,8,D);oval(hx,hy-1,7,7,hair[1])
 if(!back){
 oval(hx+side*3,hy+2,side?5:6,5,face)
 for(let q of side?[side]:[-1,1]){let u=hx+q*(side?6:3);box(u,hy+1,2,3,D);dot(u,hy+1,white);box(u-1,hy+4,2,1,skin[1])}
 if(id===2||id===6)oval(hx+side*4,hy+6,4,2,hair[3])
 }
 for(let k=-2;k<=2;k++){
 let a=hx+k*3-side*2,b=hy-4+Math.abs(k)+(k===-1?-1:0)
 oval(a,b,3,3,hair[1]);oval(a,b-1,3,2,hair[2]);box(a-2,b-2,3,1,hair[3]);if(k===-1)box(a,b-3,2,1,hair[3])
 }
 if(back)oval(hx,hy,6,4,hair[2])
 for(let [a,b] of [[-6,-4],[-3,-6],[1,-5],[4,-4]]){box(hx+a,hy+b,3,2,hair[3]);box(hx+a,hy+b,2,1,hair[4]||hair[3])}
 line(hx-4,hy-7,hx-2,hy-10,hair[1],2);dot(hx-2,hy-10,hair[3])
 if(!back){box(hx+side*2-1,hy-3,3,3,hair[2]);dot(hx+side*2,hy,hair[1])}
 if(id===1||id===3)oval(hx-side*7,hy-6,4,4,hair[2])
 if(id===4)box(hx-8,hy-5,17,2,pink[4])
 if(id===5){oval(hx,hy-5,8,5,A[3]);box(hx-10,hy-4,21,2,A[4])}
 if(!back)item()
}
for(let [act,n] of Object.entries(actions)){
 let size=['axe','pickaxe','sword','fish'].includes(act)?128:64
 sheet('farmer-'+act,size,size,n,4,dirs)
 for(let d=0;d<4;d++)for(let f=0;f<n;f++){cell(f,d);person(0,d,act,f,n)}
}
sheet('residents',64,64,11,24,'Four rows per resident: '+cast.slice(1).join(', ')+'. '+dirs+' Columns 0–1 idle, 2–10 walk.')
for(let i=1;i<7;i++)for(let d=0;d<4;d++)for(let f=0;f<11;f++){cell(f,(i-1)*4+d);person(i,d,f<2?'idle':'walk',f<2?f:f-2,f<2?2:9)}

const crops=['carrot','turnip','radish','beet','potato','cabbage','tomato','eggplant','pumpkin','corn','pepper','onion','leek','broccoli','cauliflower','cucumber']
const purple=ramp('422841 65345f 974272 ce76ac')
function sprig(x,y,q,l,c){
 line(x,y,x+q*l,y-l,c[1]);oval(x+q*l,y-l,1,1,c[2]);box(x+q*l-1,y-l-1,2,1,c[4])
}
function produce(i,x,y,r){
 let p=[A,S,red,purple,B,G,red,purple,A,A,red,B,G,G,S,G][i]
 if(i===0){for(let a=0;a<=r*2;a++){let k=Math.floor((2*r-a)*.55);box(x-k,y-r+a,k*2+1,1,A[2]);dot(x-k,y-r+a,A[4])}return}
 if(i===12||i===15){line(x-2,y+2,x+1,y-2,i===12?white:G[1],3);line(x-1,y+2,x+2,y-2,G[4]);return}
 if(i===13||i===14){for(let a of [-2,0,2]){oval(x+a,y+Math.abs(a)-2,2,2,p[1]);oval(x+a,y+Math.abs(a)-3,1,1,p[4])}return}
 oval(x,y,r,i===7||i===9||i===10?r+1:r,p[0]);oval(x,y,r-1,r-1,p[2]);box(x-r+1,y-1,r,1,p[3]);dot(x-1,y-1,white)
 if(i===1||i===2){box(x-1,y+1,3,2,white);dot(x,y+3,white);if(i===1)box(x-2,y-2,5,2,purple[3])}
 if(i===5||i===8){for(let k of [-2,1]){line(x+k,y-2,x+k-1,y+1,p[4]);dot(x+k,y+2,p[3])}}
 if(i===10)line(x+1,y+1,x+3,y+4,red[2],2)
 if(i===9)for(let k=-2;k<=2;k+=2)box(x-1,y+k,2,1,A[5])
 if(i===11){box(x-1,y-4,2,6,B[5]);box(x-1,y-5,2,2,G[3])}
 if(i===4)box(x,y-1,2,2,B[5])
 if([6,7,8,10].includes(i))box(x-1,y-r,3,1,G[2])
}
sheet('vegetables',16,16,5,crops.length,'Rows '+crops.join(', ')+'. Columns sprout, young, developing, harvestable, inventory.')
crops.forEach((name,i)=>{for(let a=0;a<5;a++){
 cell(a,i);let c=i===3?G:i%2?pine:G
 if(a===4){sprig(8,6,1,3,c);sprig(8,6,-1,2,c);produce(i,8,9,4);continue}
 let tall=[6,7,9,10,15].includes(i),y=14-a*(tall?2:2)-(tall&&a===3?1:0)
 line(8,14,8,y,c[1],1)
 for(let q of [-1,1]){sprig(8,y,q,Math.min(4,a+1),c);if(a>0)sprig(8,y+3,q,a+2,c)}
 if(a>0)line(8,y,8,y-a,c[4],2)
 if(a>=2){
 if(tall&&i===9){produce(i,7,y+3,a);line(9,y+6,12,y+1,G[3],2)}else if(tall){produce(i,5,y+3,a-1);if(a===3)produce(i,11,y+5,2)}
 else produce(i,8,11,a===2?2:4)
 }
}})
const props=['hay bale','hay stack','wagon','barrel','lantern','torch','scarecrow','crate','oak chest','iron chest','sign','planter','well','log pile','milk churn','fence']
function panel(x,y,a,b,p){box(x,y,a,b,D);box(x+1,y+1,a-2,b-2,p[2]);box(x+1,y+1,a-2,2,p[4]);box(x+1,y+b-3,a-2,2,p[1]);for(let k=4;k<a-1;k+=5)box(x+k,y+2,1,b-4,p[1])}
function hay(x,y){panel(x,y,24,15,A);for(let i=0;i<39;i++)box(x+1+rnd(19),y+2+rnd(10),3,1,A[2+rnd(4)]);for(let u of [5,18]){box(x+u,y,2,14,B[1]);box(x+u,y,1,13,B[3])}}
function flame(x,y,f){for(let i=0;i<3;i++){let u=x+Math.sin(f*1.57+i)*2;line(x,y,u,y-5+i,A[i+1],5-i);oval(x+2,y,3-i,4-i,A[i+3])}dot(x+f,y-8,A[4])}
function prop(i,f=0){
 switch(i){
 case 0:hay(12,27);break
 case 1:hay(1,27);hay(23,27);hay(12,14);break
 case 2:
 line(30,33,46,39,B[1],2);panel(3,17,35,17,B);panel(4,14,33,5,B)
 for(let x of [10,30]){oval(x,35,7,7,D);oval(x,35,5,5,B[3]);oval(x,35,4,4,B[1]);for(let q of [-1,1])line(x-3,35+3*q,x+3,35-3*q,B[4]);oval(x,35,2,2,S[1])}break
 case 3:panel(14,21,20,20,B);oval(24,21,10,4,D);oval(24,21,9,3,B[3]);oval(24,21,7,2,B[1]);for(let y of [26,36])panel(13,y,22,4,S);break
 case 4:panel(15,7,5,35,B);panel(12,8,22,5,B);line(29,12,29,18,D,2);panel(23,18,14,16,S);box(25,20,10,11,A[3]);box(27,21,6,9,A[5]);flame(27,28,f);box(29,20,1,11,B[2]);break
 case 5:panel(22,22,5,20,B);panel(20,20,9,6,S);flame(22,17,f);break
 case 6:panel(22,12,5,30,B);panel(8,21,33,4,B);box(17,20,15,12,teal[1]);box(16,20,17,3,red[2]);oval(24,14,7,6,A[4]);box(21,14,2,2,D);box(26,14,2,2,D);oval(24,9,7,5,B[3]);box(13,9,23,3,A[4]);break
 case 7:panel(13,20,22,22,B);line(14,21,32,39,B[4],2);line(32,21,14,39,B[4],2);break
 case 8:case 9:panel(12,23,24,18,B);panel(12,23,24,8,i===8?B:S);panel(21,29,6,6,A);break
 case 10:panel(22,19,5,23,B);panel(12,14,24,12,B);box(17,19,13,2,white);line(26,17,29,20,white);line(26,22,29,19,white);break
 case 11:for(let k=0;k<5;k++){let x=13+5*k,y=20+rnd(8);line(x,33,x,y,G[1],2);oval(x,y,3,3,k%2?pink[3]:red[2]);dot(x,y,A[5])}panel(10,31,29,10,B);break
 case 12:panel(10,27,28,14,S);oval(24,27,14,5,S[3]);oval(24,27,11,3,lake[0]);for(let x of [10,34])panel(x,9,4,21,B);for(let y=0;y<11;y++)box(20-y,4+y,8+y*2,1,red[y%3?1:2]);line(24,15,24,26,B[2]);break
 case 13:for(let [x,y] of [[10,36],[22,36],[16,26]]){panel(x,y-5,18,11,B);oval(x,y,5,5,D);oval(x,y,4,4,B[5]);oval(x,y,2,2,B[3])}break
 case 14:panel(17,23,15,18,S);panel(19,18,11,7,S);panel(16,16,17,4,S);break
 case 15:for(let y of [26,34])panel(0,y,48,5,B);for(let x of [3,38])panel(x,21,7,21,B)
 }}
sheet('outdoors',48,48,4,4,'Row-major: '+props.join(', ')+'. Ground at y 42.')
props.forEach((p,i)=>{cell(i%4,i>>2);prop(i)})
sheet('firelight',48,48,4,2,'Lantern, torch. Loop at 6 fps.')
for(let i=0;i<8;i++){cell(i%4,i>>2);prop(i<4?4:5,i%4)}

function png(a){
 let out=[137,80,78,71,13,10,26,10],be=x=>[x>>>24,x>>>16&255,x>>>8&255,x&255]
 function chunk(key,bytes){let crc=-1;out.push(...be(bytes.length));for(let v of [...key].map(c=>c.charCodeAt(0)).concat(bytes)){out.push(v);crc^=v;for(let i=0;i<8;i++)crc=crc&1?(crc>>>1)^0xedb88320:crc>>>1}out.push(...be(~crc))}
 chunk('IHDR',[...be(a.W),...be(a.H),8,3,0,0,0]);chunk('PLTE',colors.flatMap(c=>be(parseInt(c,16)).slice(1)));chunk('tRNS',[0])
 let bits=0,n=0,z=[120,1],s=1,t=0
 function put(v,b){bits|=v<<n;n+=b;while(n>=8){z.push(bits&255);bits>>>=8;n-=8}}
 function sym(v){let x=v<144?48+v:v<256?400+v-144:v<280?v-256:192+v-280;for(let k=v<144?7:v<256?8:v<280?6:7;k>=0;k--)put(x>>k&1,1)}
 put(3,3)
 let prev=-1,len=0
 function flush(){while(len>=3){let l=Math.min(len,258),k=0,base=3;while(k<28){let step=1<<Math.max(0,(k>>2)-1);if(l<base+step&&l!==258)break;base+=step;k++}sym(257+k);if(k<28)put(l-base,Math.max(0,(k>>2)-1));put(0,5);len-=l}while(len>0){sym(prev);len--}}
 function byte(v){s=(s+v)%65521;t=(t+s)%65521;if(prev===v)len++;else{flush();sym(v);prev=v}}
 for(let y=0;y<a.H;y++){byte(0);for(let x=0;x<a.W;x++)byte(a.P[y*a.W+x])}flush();sym(256);if(n)z.push(bits&255);z.push(...be((t<<16)|s));chunk('IDAT',z);chunk('IEND',[]);return out
}
function maskAt(test,x,y){
 let m=0;for(let [i,[a,b]] of [[0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]].entries()){
 if(test(x+a,y+b)&&(i<4||((m&(1<<(i-4)))&&(m&(1<<((i-3)%4))))))m|=1<<i
 }
 return masks.indexOf(m)
}
function stamp(name,i,j,x,y,s=1){
 let a=sheets[name]
 for(let v=0;v<a.h;v++)for(let u=0;u<a.w;u++){let c=a.P[(j*a.h+v)*a.W+i*a.w+u];if(c)box(x+u*s,y+v*s,s,s,colors[c])}
}
sheet('field-study',384,224,1,1,'Art preview made from native atlas cells, not live gameplay.')
for(let x=0;x<24;x++)for(let y=0;y<14;y++){
 let u=x*16,v=y*16;stamp('grass',rnd(5)?0:1+rnd(4),1,u,v)
 for(let [name,r,test] of [
 ['banks',5,(a,b)=>b<=2+(a<8?1:0)],
 ['banks',4,(a,b)=>a>=19&&b>=8||a>=18&&b>=10],
 ['terrain',0,(a,b)=>a>0&&a<9&&b>=6&&b<12&&!(a>=7&&b>=10)],
 ['paths',2,(a,b)=>a===11||a===12||b===6&&a>=11&&a<=19]
 ])if(test(x,y))stamp(name,maskAt(test,x,y),name==='terrain'&&x>4?1:r,u,v)
}
for(let i=0;i<5;i++)stamp('orchard',[0,1,1,3,2][i],1,[2,58,110,223,297][i],0)
for(let x=2;x<8;x++)for(let y=6;y<11;y++)if(x<7||y<10)stamp('vegetables',(x+y)%4,[0,1,5,6,8][y-6],x*16,y*16-2)
for(let [i,x,y] of [[6,18,52],[4,127,55],[2,230,110],[3,265,111],[1,235,143],[5,205,100],[11,294,65]])stamp('outdoors',i%4,i>>2,x,y)
stamp('farmer-walk',2,2,160,100)
stamp('residents',0,1,234,63)

sheet('catalog',960,912,1,1,'Enlarged contact sheet.')
box(0,0,w,h,'f8edd1')
for(let y=0;y<4;y++)for(let x=0;x<4;x++)stamp('orchard',x,y,12+x*128,4+y*158,2)
for(let i=0;i<16;i++)stamp('outdoors',i%4,i>>2,542+(i%4)*102,12+(i>>2)*99,2)
for(let i=0;i<16;i++)for(let k=0;k<5;k++)stamp('vegetables',k,i,560+Math.floor(i/8)*192+k*34,421+i%8*34,2)
for(let i=0;i<6;i++)stamp('residents',0,i*4+2,40+i*142,716,3)
for(let i=0;i<4;i++)stamp('farmer-walk',2,i,i*125-12,605,2)

function check(){
 if(colors.length>256||masks.length!==47)throw Error('atlas layout')
 for(let [key,a] of Object.entries(sheets)){
 for(let i=0;i<a.n;i++)for(let j=0;j<a.m;j++){
 let painted=0
 for(let x=0;x<a.w;x++)for(let y=0;y<a.h;y++){
 let color=a.P[(j*a.h+y)*a.W+i*a.w+x]
 if(color)painted++
 if(color&&/^(farmer|orchard|residents|firelight)/.test(key)&&(!x||!y||x===a.w-1||y===a.h-1))throw Error('edge '+key)
 }
 if(!painted||(['grass','terrain','banks'].includes(key)&&painted!==a.w*a.h))throw Error('coverage '+key)
 }}
 let joins=0
 for(let m=0;m<256;m++){
 let test=(x,y)=>!!(m&(1<<['0,-1','1,0','0,1','-1,0','1,-1','1,1','-1,1','-1,-1'].indexOf(x+','+y)))
 let idx=maskAt(test,0,0)
 if(idx<0||((masks[idx]^m)&15))throw Error('mask')
 for(let k=0;k<4;k++)for(let v=2;v<14;v++)for(let j=0;j<4;j++){
 let x=[v,15,v,0][k],y=[0,v,15,v][k]
 if(!!sheets.paths.P[(j*16+y)*752+idx*16+x]!==!!(m&(1<<k)))throw Error('path edge')
 joins++
 }
 }
 return joins
}
const joins=check()
const manifest={masks,actions,cast,crops,props,atlases:{}}
for(let [name,{w,h,n,m,info}] of Object.entries(sheets))manifest.atlases[name]={width:w,height:h,columns:n,rows:m,info}

const {writeFileSync}=await import('node:fs')
const {inflateSync}=await import('node:zlib')
for(const [name,a] of Object.entries(sheets)){
 const bytes=Buffer.from(png(a))
 const pos=bytes.indexOf('IDAT')
 const data=inflateSync(bytes.subarray(pos+4,pos+4+bytes.readUInt32BE(pos-4)))
 for(let y=0;y<a.H;y++){
 const start=y*(a.W+1)
 if(data[start]!==0||!data.subarray(start+1,start+a.W+1).equals(a.P.subarray(y*a.W,(y+1)*a.W)))throw Error('PNG roundtrip '+name)
 }
 writeFileSync(name+'.png',bytes)
}
writeFileSync('atlas.json',JSON.stringify(manifest,null,2)+'\n')
console.log(Object.keys(sheets).length+' PNGs verified, '+joins+' edge samples passed')
