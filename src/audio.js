
export class GameAudio {
  playEffect(name){
    const volume=this.settings?.masterVolume??.65;
    if(!volume)return;
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
      const ctx=this.effectsContext||(this.effectsContext=new Audio());
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
      if(ctx.state!=='running')return;
      const profiles={axe:[115,65,.13,850,.19],pick:[920,310,.12,2900,.17],hoe:[170,70,.12,550,.13],water:[680,230,.24,1200,.11],plant:[440,620,.09,800,.08],harvest:[520,880,.16,1000,.10],step:[95,55,.055,420,.045],run:[125,65,.06,600,.055],craft:[360,780,.20,1300,.12],coin:[740,1200,.16,1800,.10],door:[180,90,.18,600,.10],talk:[420,510,.08,900,.045],fish:[760,340,.23,1500,.11],miss:[240,120,.12,650,.08],guard:[320,100,.14,2100,.13],strike:[220,75,.13,1900,.15],sleep:[390,195,.35,500,.07],click:[450,360,.045,800,.035]};
      const [from,to,duration,cutoff,level]=profiles[name]||profiles.click;
      const t=ctx.currentTime,env=ctx.createGain(),tone=ctx.createOscillator(),noise=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
      env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(Math.max(.0002,level*volume),t+.008);env.gain.exponentialRampToValueAtTime(.0001,t+duration);
      tone.type='sine';tone.frequency.setValueAtTime(from*(.94+Math.random()*.12),t);tone.frequency.exponentialRampToValueAtTime(to,t+duration);
      if(!this.effectNoise){this.effectNoise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const samples=this.effectNoise.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;}
      noise.buffer=this.effectNoise;filter.type='lowpass';filter.frequency.value=cutoff;
      const mix=ctx.createGain();mix.gain.value=['axe','pick','hoe','water','step','run','strike','guard'].includes(name)?.85:.23;
      noise.connect(filter).connect(mix).connect(env);tone.connect(env);env.connect(ctx.destination);
      tone.start(t);noise.start(t,Math.random()*.5);tone.stop(t+duration);noise.stop(t+duration);
      tone.onended=()=>{tone.disconnect();noise.disconnect();filter.disconnect();mix.disconnect();env.disconnect();};
    }catch{}
  }
  toggleBreeze(){
    if(this.ambience){this.ambience.close();this.ambience=null;return;}
    const ctx=this.ambience=new AudioContext(),buffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
    const samples=buffer.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    src.buffer=buffer;src.loop=true;filter.frequency.value=450;gain.gain.value=.09*this.settings.masterVolume;
    src.connect(filter).connect(gain).connect(ctx.destination);src.start();
  }
}
