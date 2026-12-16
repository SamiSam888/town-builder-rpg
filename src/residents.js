import Phaser from 'phaser';

export class Residents {
  nearResident({sprite}){
    return sprite.visible&&Math.hypot(this.player.x-sprite.x,this.player.y+18-sprite.y)<95;
  }
  moveResidents(delta){
    let nearest=null,best=95;
    for(const person of this.residents){
      const {sprite,hint,start,end,left,right}=person;
      const on=this.dayMinute>=start*60&&this.dayMinute<end*60;
      sprite.setVisible(on);person.away?.setVisible(!on);hint.setVisible(false);
      if(!on)continue;
      const distance=Math.hypot(this.player.x-sprite.x,this.player.y+18-sprite.y);
      if(distance<best){best=distance;nearest=person;}
      person.wait-=delta;
      const walking=distance>52&&person.wait<=0;
      if(walking){
        sprite.x=Phaser.Math.Clamp(sprite.x+person.dir*delta*.032,left,right);
        if(sprite.x===left||sprite.x===right){person.dir*=-1;person.wait=2200;}
      }
      sprite.play(walking?(person.dir>0?'walk-base-right':'walk-base-left'):'idle-base-down',true);
    }
    this.nearestResident=nearest;
    if(nearest)nearest.hint.setPosition(nearest.sprite.x,nearest.sprite.y-54).setVisible(true);
  }

  dailyGreeting(name){
    const lines={
      Mara:['I found a packet of seeds behind the till. There’s a tiny drawing of a rabbit on it.','Try watering before breakfast. The soil stays dark so you can see where you left off.','I traded Ada a handful of carrots for a slice of pie. Best deal all week.'],
      Elias:['My first morning here, I got lost on the way to my own office.','The old bell used to tell us when the ferry was coming. I still listen for it.','I keep a chair by the window for anyone who just wants company.'],
      Jun:['The first thing I made here was a stool. It still wobbles.','I’m saving a piece of oak with a knot shaped like a star.','The loft creaks at dawn. I can tell when Mara opens up downstairs in town.'],
      Ada:['I baked too much bread again. The birds are delighted.','I’m trying turnips in the stew today. Don’t tell Finn until he’s tasted it.','Someone left a little bouquet in the guest room. I think I know who.'],
      Finn:['The big ones hide in the shade of the pier.','I saw an otter steal my breakfast. Hard to stay mad at that face.','I count the ripples when I can’t sleep. Works better than sheep.'],
      Rowan:['The hinge on that door finally stopped squeaking. Now I miss it.','I’ve been sorting nails by size. Wild morning.','That first swing is always the hardest. A better tool makes a difference.']
    };
    return lines[name][(this.day-1)%3];
  }
  talkToNPC(name,lines){
    if(this.book.open||this.pendingReport||this.sleeping||this.inventoryPanel.style.display==='block')return;
    const s=this.story,first=s.talk[name]!==this.day;
    let greeting=this.dailyGreeting(name);
    if(first){
      s.talk[name]=this.day;s.friends[name]=(s.friends[name]||0)+1;this.gain('Friendship');
      if(this.perk('Friendship')==='Listener')this.energy=Math.min(100,this.energy+5);
    }
    if(name==='Mara'&&this.startSoilTrial()){
      greeting='The neighbors think the flood ruined your soil. Will you prove them wrong? Grow and harvest 20 carrots. Here are 20 seeds, already selected. Keep the harvest! I’ll come by when you’re done.';
    }else if(name==='Mara'&&this.firstChapter()==='growing'){
      greeting=this.dailyGreeting(name)+' How’s the field? You’ve harvested '+s.soilTrial.count+' of 20 carrots. Water daily and harvest when ripe.';
    }else if(name==='Jun'&&!s.met){
      s.met=true;
      greeting='Thank you for bringing me home! I found the ferry bell. Bring a torch and a crystal to Elias at the hall. I’ve written it down for you.';
    }
    this.saveFarm();this.refreshFarmUI();
    this.nearestResident?.hint.setVisible(false);
    this.playEffect('talk');this.journal('Talk',greeting,[name,lines]);
  }

  requestFor(name){
    return {
      Mara:{title:'Market basket',need:{carrot:3},reward:60,text:'Three carrots would prove the farm road is working again.'},
      Jun:{title:'Strong joints',need:{wood:8,copper:2},reward:75,text:'I need straight timber and copper straps for the shop benches.'},
      Elias:{title:'Neighbors counted',need:{friendship:3},reward:100,text:'Speak with three townsfolk until they know you well enough to be counted.'},
      Ada:{title:'A proper supper',need:{fish:2,turnip:2},reward:85,text:'Fresh fish and turnips might convince travelers to stay the night.'},
      Finn:{title:'River survey',need:{fish:4},reward:70,text:'Four catches will tell me whether the river is recovering.'},
      Rowan:{title:'Workshop footing',need:{stone:8,iron:2},reward:95,text:'The old workshop needs stone footings and iron braces.'}
    }[name];
  }
  requestReady(name){
    const q=this.requestFor(name);if(!q)return false;
    return Object.entries(q.need).every(([key,n])=>key==='friendship'
      ?Object.values(this.story.friends).filter(value=>value>=2).length>=n
      :(this.bag[key]||0)>=n);
  }
  completeRequest(name){
    const q=this.requestFor(name);if(!q||this.story.requests[name]||!this.requestReady(name))return false;
    for(const [key,n] of Object.entries(q.need))if(key!=='friendship')this.bag[key]-=n;
    const bonus=this.perk('Friendship')==='Good Neighbor'?Math.ceil(q.reward*.25):0;
    this.money+=q.reward+bonus;this.story.requests[name]=this.day;delete this.story.activeRequests[name];
    this.story.friends[name]=(this.story.friends[name]||0)+2;
    for(let i=0;i<3;i++)this.gain('Friendship');
    this.saveFarm();this.refreshFarmUI();return true;
  }
  renown(){return Object.keys(this.story.requests).length;}

  conversation(person,note,line,btn){
    const [name]=person,s=this.story,b=this.bag,q=this.requestFor(name);
      const memories={Mara:'I kept the last turnip seeds dry inside a teapot.',Jun:'Elias carved our initials on the bell frame. I thought the river took it.',Elias:'I rang the bell until the last family reached high ground.',Finn:'The river changed course. I still find fence posts in my nets.',Ada:'We slept twelve to a room that night. Nobody complained.',Rowan:'Jun taught me to follow the grain. I still keep her first plane.'};
    const say=msg=>{this.saveFarm();this.refreshFarmUI();this.journal('Talk',msg,person);};
    line(name+'  ♥ '+(s.friends[name]||0),'strong');
    line(note||this.dailyGreeting(name)).setAttribute('aria-live','polite');
    if(q&&!s.requests[name]&&(name!=='Mara'||s.activeRequests.Mara||this.firstChapter()==='restoration')){
      if(!s.activeRequests[name])btn('How can I help?',()=>{
        s.activeRequests[name]=true;
        say(q.text+'  •  Added to Journal — '+q.title+' ('+q.reward+' G).');
      });
      else if(this.requestReady(name))btn('Turn in · '+q.title,()=>{
        const gold=this.money;
        if(this.completeRequest(name))say('That’s exactly what I needed. Thank you, '+this.character.name+'!  +'+(this.money-gold)+' G · +2 ♥');
      });
      else btn('Remind me · '+q.title,()=>say(q.text+' '+this.requestProgress(name)));
    }
    btn('What happened here?',()=>say(memories[name]));
    if(b.radish>0&&s.gifts[name]!==this.day)btn('Give a radish',()=>{
      b.radish--;s.gifts[name]=this.day;s.friends[name]++;this.gain('Friendship');
      say('For me? I’ll save half for supper.  +1 ♥');
    });
    if(s.friends[name]>=3)btn('Share a quiet moment',()=>say(name==='Finn'?'Come back in rain. Fish gather in pairs by the reeds.':'I used to think about leaving. Now I look forward to your visits.'));
    if(name==='Elias')btn('Mayor’s office',()=>this.journal());
    if(name==='Mara')btn('Browse seeds',()=>this.journal('Market'));
    if(name==='Jun')btn('View plans',()=>this.journal('Craft'));
    btn('Goodbye',()=>this.book.close());
  }
  requestProgress(name){
    return Object.entries(this.requestFor(name).need).map(([k,n])=>{
      const count=k==='friendship'?Object.values(this.story.friends).filter(v=>v>=2).length:this.bag[k]||0;
      return (k==='friendship'?'Neighbors with 2 ♥':k)+' '+Math.min(count,n)+'/'+n;
    }).join(' · ');
  }
}
