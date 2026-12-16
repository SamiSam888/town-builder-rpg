
export class Weather {
  season(){return Math.floor((this.day-1)/28)%4;}
  weather(d=this.day){
    const n=(d*17+Math.floor(d/4)*7)%23;
    return n<6?(Math.floor((d-1)/28)%4===3?'Snow':'Rain'):n<12?'Wind':'Clear';
  }

  atmosphere(){
    if(this.time.now<(this.nextSky||0))return;
    this.nextSky=this.time.now+50;
    const g=this.wind,c=this.cameras.main,t=this.settings.reducedMotion?0:this.time.now/1000,w=this.weather();
    g.clear();this.dayShade.style.backgroundImage='none';
    if(this.insideHome)return;
    const tint=[0xffffff,0xfff2ba,0xffbc85,0xcfe6ff][this.season()];
    for(const objects of this.chunks.values())if(objects.ground)objects.ground.setTint(tint);
    const lights=[];
    for(const [id,obj] of this.decor){
      if(this.story.tiles[id]!=='Torch')continue;
      const x=100*(obj.x+16-c.worldView.x)/c.worldView.width,y=100*(obj.y+5-c.worldView.y)/c.worldView.height;
      if(x< -20||x>120||y< -20||y>120)continue;
      lights.push('radial-gradient(circle at '+x+'% '+y+'%,rgba(255,195,88,.68),transparent '+(90+4*Math.sin(t*5))+'px)');
    }
    if(lights.length)this.dayShade.style.backgroundImage=lights.slice(0,18).join(',');
    if(!this.settings.weatherEffects)return;
    const rain=w==='Rain',snow=w==='Snow',speed=w==='Wind'?125:30,density=this.settings.reducedMotion ? .28 : 1;
    for(let i=0;i<Math.ceil((rain?115:snow?60:22)*density);i++){
      const x=(i*177.71+t*(speed+i%8)+Math.sin(t+i)*9)%c.width;
      const y=(i*89.3+t*(rain?440:snow?55:12)+Math.sin(i+t)*4+10)%c.height;
      if(rain)g.lineStyle(1,0xb6ddfa,.6).lineBetween(x,y,x-2,y+11);
      else g.fillStyle(snow?0xffffff:this.season()===2?0xfab054:0xffefaa,.65).fillRect(x,y,snow?3:4,2);
    }
  }

  updateDayCycle(delta){
    if(!this.clockLabel||this.pendingReport)return;
    if(!this.sleeping&&!this.pendingReport&&this.dialogPanel?.style.display!=='block'&&this.inventoryPanel?.style.display!=='block'){
      this.dayMinute+=Math.min(delta,100)*1440/1200000;
      if(this.dayMinute>=1440){this.dayMinute=1439;if(this.bedtimeWarning!==this.day){this.bedtimeWarning=this.day;this.notice('It is late. Return home and sleep to start tomorrow.');}}
    }
    const m=this.dayMinute,h=Math.floor(m/60),minute=Math.floor(m%60/5)*5;
    const stamp=(h%12||12)+':'+String(minute).padStart(2,'0')+' '+(h<12?'AM':'PM');
    const phase=h<5||h>=20?'Night':h<8?'Dawn':h<17?'Daylight':'Dusk';
    const label=this.weather()+' · DAY '+this.day+' · '+stamp+' · '+phase;
    if(this.clockLabel.textContent!==label)this.clockLabel.textContent=label;
    const stops=[[0,24,34,79,.58],[300,24,34,79,.58],[360,224,139,75,.23],[480,255,235,180,0],[960,255,235,180,0],[1080,217,112,55,.25],[1200,24,34,79,.58],[1440,24,34,79,.58]];
    let i=0;while(i<stops.length-2&&m>stops[i+1][0])i++;
    const a=stops[i],b=stops[i+1],t=(m-a[0])/(b[0]-a[0]);
    const v=a.slice(1).map((n,j)=>n+(b[j+1]-n)*t);
    this.dayShade.style.backgroundColor='rgba('+v.slice(0,3).map(Math.round).join(',')+','+(v[3]*(this.insideHome ? .35 : 1))+')';
    if(delta&&this.time.now>(this.nextClockSave||0)){this.nextClockSave=this.time.now+15000;this.saveFarm();}
  }
}
