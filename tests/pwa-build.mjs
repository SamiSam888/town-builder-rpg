import fs from 'node:fs';
import assert from 'node:assert/strict';
const html=fs.readFileSync('dist/index.html','utf8'),worker=fs.readFileSync('dist/sw.js','utf8');
assert(html.includes('manifest.webmanifest'));
assert(html.includes('apple-touch-icon'));
assert(!worker.includes('__PRECACHE__')&&!worker.includes('__VERSION__'));
const assets=JSON.parse(worker.match(/const FILES=(\[.*?\]);/)[1]);
for(const asset of assets){assert(fs.existsSync('dist/'+asset.slice(2)),asset);}
for(const path of ['index.html','manifest.webmanifest','icons/hearthwood-192.png','icons/hearthwood-512.png','icons/hearthwood-maskable.png'])assert(assets.includes('./'+path));
for(const match of html.matchAll(/\/town-builder-rpg\/(assets\/[^"'\s]+)/g))assert(assets.includes('./'+match[1]),'main bundle cached');
console.log('Production PWA bundle verified: '+assets.length+' precached files.');
