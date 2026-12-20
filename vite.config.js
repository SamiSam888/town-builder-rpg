import {defineConfig} from 'vite';
import {readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,relative} from 'node:path';
import {createHash} from 'node:crypto';

function offlineRelease(){
  return {
    name:'hearthwood-offline-release',apply:'build',
    closeBundle(){
      const root='dist';
      const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(join(dir,entry.name)):[join(dir,entry.name)]);
      const files=walk(root).filter(p=>!p.endsWith('/sw.js')).sort();
      const hash=createHash('sha256');
      for(const f of files){hash.update(relative(root,f));hash.update(readFileSync(f));}
      const template=readFileSync('scripts/sw-template.js','utf8');
      hash.update(template);
      const worker=template.replace('__VERSION__',hash.digest('hex').slice(0,16)).replace('__PRECACHE__',JSON.stringify(files.map(p=>'./'+relative(root,p).split('\\').join('/'))));
      writeFileSync(join(root,'sw.js'),worker);
    }
  };
}
export default defineConfig({
  base:'/town-builder-rpg/',
  plugins:[offlineRelease()]
});
