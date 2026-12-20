// Original pixel-art app badge, generated as PNG at installable sizes.
import fs from 'node:fs';
import zlib from 'node:zlib';
const width=64,height=64;
const pix=Buffer.alloc(width*height*4);
const rgb=color=>[parseInt(color.slice(0,2),16),parseInt(color.slice(2,4),16),parseInt(color.slice(4,6),16),255];
const rect=(x,y,w,h,c)=>{for(let j=Math.max(0,y);j<Math.min(height,y+h);j++)for(let i=Math.max(0,x);i<Math.min(width,x+w);i++)pix.set(rgb(c),(j*width+i)*4);};
const point=(x,y,c)=>rect(x,y,1,1,c);
rect(0,0,64,64,'20382e');rect(5,5,54,54,'314d37');rect(8,8,48,48,'698358');
rect(8,8,48,20,'b8cda0');rect(40,12,6,6,'f5d18a');rect(8,28,48,28,'678951');
for(let i=0;i<16;i++){point(11+(i*13)%44,31+(i*7)%22,'91a96b');}
rect(15,39,34,14,'b3a16c');rect(20,28,24,20,'815337');rect(22,29,20,17,'dfb47a');
for(let y=17;y<=31;y++){const span=y-15;rect(32-span,y,span*2,1,'9d4e3a');}
rect(14,30,36,3,'653e37');rect(16,28,32,2,'b9654b');rect(27,36,10,12,'66442d');rect(29,38,6,8,'a77a4e');point(34,42,'f6da86');
rect(23,34,4,5,'527c84');rect(37,34,4,5,'527c84');point(24,35,'d7dfbf');point(38,35,'d7dfbf');
rect(13,41,4,11,'4a6838');rect(10,42,3,3,'c2d17a');rect(17,39,3,3,'b3d179');
rect(47,41,4,11,'4a6838');rect(44,39,3,3,'f1c1a4');rect(51,42,3,3,'f1c1a4');rect(30,48,4,6,'d0b67c');
const table=Array.from({length:256},(_,n)=>{let c=n;for(let i=0;i<8;i++)c=(c&1)?(0xedb88320^(c>>>1)):c>>>1;return c>>>0;});
function chunk(type,data){const label=Buffer.from(type),all=Buffer.concat([label,data]);let crc=0xffffffff;for(const b of all)crc=table[(crc^b)&255]^(crc>>>8);const out=Buffer.alloc(data.length+12);out.writeUInt32BE(data.length,0);all.copy(out,4);out.writeUInt32BE((crc^0xffffffff)>>>0,out.length-4);return out;}
function png(size,maskable){const raw=Buffer.alloc((size*4+1)*size),bg=rgb('20382e'),factor=maskable?.76:1;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const X=Math.floor((x/size-.5)/factor*64+32),Y=Math.floor((y/size-.5)/factor*64+32),off=y*(size*4+1)+1+x*4;raw.set(X>=0&&Y>=0&&X<64&&Y<64?pix.subarray((Y*width+X)*4,(Y*width+X)*4+4):bg,off);}
 const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(size,0);ihdr.writeUInt32BE(size,4);ihdr[8]=8;ihdr[9]=6;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);}
for(const [name,size,mask] of [['hearthwood-192',192,false],['hearthwood-512',512,false],['hearthwood-maskable',512,true]])fs.writeFileSync('public/icons/'+name+'.png',png(size,mask));
