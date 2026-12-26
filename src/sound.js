// All four recordings are embedded in the offline build. Region boundaries are
// aligned to transients so there is no decoder setup in the input path.
class Soundscape {
  constructor() {
    this.context=null;
    this.bank={};
    this.muted=false;
    this.volume=.79;
    this.battle=false;
    this.ready=false;
    this.rng=randomStream(466);
    this.mixMusic=true;
    this.suspended=false;
  }
  init() {
    if(this.context){
      if(this.context.state==='suspended'&&!this.suspended)this.context.resume().catch(()=>{});
      return;
    }
    if(!window.AudioContext)return;
    const c=this.context=new AudioContext({latencyHint:'interactive'});
    this.master=c.createGain();
    this.limit=c.createDynamicsCompressor();
    this.limit.threshold.value=-8;
    this.limit.knee.value=8;
    this.limit.ratio.value=8;
    this.limit.attack.value=.003;
    this.limit.release.value=.169;
    this.master.connect(this.limit).connect(c.destination);
    this.master.gain.value=this.muted?0:this.volume;
    this.score=c.createGain();this.score.gain.value=0;this.score.connect(this.master);
    this.mist=c.createGain();this.mist.gain.value=0;this.mist.connect(this.master);
    this.room=c.createConvolver();
    const length=floor(c.sampleRate*1.68);
    const ir=c.createBuffer(2,length,c.sampleRate);
    for(let i=0;i<2;i++){
      const a=ir.getChannelData(i);
      for(let j=0;j<a.length;j++)a[j]=j<.03*c.sampleRate?0:(2*this.rng()-1)*(1-j/length)**3.61;
    }
    this.room.buffer=ir;
    const wet=c.createGain();wet.gain.value=.224;this.room.connect(wet).connect(this.master);
    Promise.all(['fx','hit','wind','music'].map(async name=>{
      const b=atob(ASSETS[name].split(',')[1]),data=new Uint8Array(b.length);
      for(let j=0;j<b.length;j++)data[j]=b.charCodeAt(j);
      this.bank[name]=await c.decodeAudioData(data.buffer);
    })).then(()=>{
      this.ready=true;
      this.loop('wind',this.mist,1.24);
      this.loop('music',this.score,.302);
      this.updateMix();
      if(this.battle)this.cue('start');
    }).catch(()=>{ this.failed=true; });
  }
  loop(name,output,fade) {
    const c=this.context;
    const b=this.bank[name],overlap=floor(fade*b.sampleRate);
    const len=b.length-overlap;
    const seamless=c.createBuffer(b.numberOfChannels,len,b.sampleRate);
    for(let i=0;i<b.numberOfChannels;i++){
      const input=b.getChannelData(i),a=seamless.getChannelData(i);
      a.set(input.subarray(overlap));
      for(let j=0;j<overlap;j++){
        const k=len-overlap+j;
        const t=j/overlap;
        a[k]=a[k]*cos(t*PI/2)+input[j]*sin(t*PI/2);
      }
    }
    const s=c.createBufferSource();s.buffer=seamless;s.loop=true;
    s.connect(output);s.start();
  }
  updateMix() {
    if(!this.context)return;
    const t=this.context.currentTime;
    this.master.gain.setTargetAtTime(this.muted?0:this.volume,t,.038);
    this.mist.gain.setTargetAtTime(this.battle?7.6:10.25,t,.4);
    this.score.gain.setTargetAtTime(this.battle&&this.mixMusic?1.14:0,t,.41);
  }
  play(name,pos,seconds,volume=1,rate=1,pan=0,delay=0,reverb=.24) {
    if(!this.ready||this.muted||this.suspended)return;
    const c=this.context,time=c.currentTime+delay;
    const b=c.createBufferSource(),g=c.createGain(),p=c.createStereoPanner(),tail=c.createGain();
    b.buffer=this.bank[name];b.playbackRate.value=rate;
    g.gain.value=0;g.gain.setValueAtTime(0,time);g.gain.linearRampToValueAtTime(volume,time+.003);
    g.gain.setValueAtTime(volume,time+seconds/rate*.79);
    g.gain.linearRampToValueAtTime(0,time+seconds/rate);
    p.pan.value=pan;
    b.connect(g).connect(p).connect(this.master);
    tail.gain.value=reverb;p.connect(tail).connect(this.room);
    b.start(time,pos,seconds);
  }
  cue(name,who,detail) {
    if(!this.ready)return;
    const side=who?.id?.24:-.18,r=this.rng();
    const clang=(volume,rate)=>this.play('fx',.103,2.163,volume,rate,side,0,1.46);
    const drum=(volume=1.66,rate=.94)=>this.play('music',.041,2.25,volume,rate,0,.004,.77);
    const swipe=(volume,rate,delay=0)=>this.play('fx',r<.5?7.963:9.008,.526,volume,rate,side,delay,.57);
    switch(name){
      case 'start':drum();this.play('fx',5.866,1.64,.53,.78,0,.402,.98);break;
      case 'menu':this.play('hit',4.679,.22,.39,1.46);break;
      case 'begin':this.play('fx',3.75,.91,.37,.8,0,0,1.32);break;
      case 'foot':this.play('hit',[4.666,5.264,5.922,6.445][floor(r*4)],.434,who.id?.31:.55,.92+.16*r,side);break;
      case 'evade':swipe(.79,.632);this.play('hit',5.264,.414,.86,.709,side,.119);break;
      case 'roll':swipe(.71,.53);this.play('hit',5.884,.572,.97,.726,side,.149);break;
      case 'stance':this.play('fx',5.93,.571,.38,.847+.094*who.stance,side);break;
      case 'bind':drum(1.438,.61);break;
      case 'grind':if(detail===0)clang(1.17,.651);else this.play('fx',3.743,.316,.24,.64+.21*r,side);break;
      case 'prompt':this.play('fx',2.756,.512,.69,1.39);break;
      case 'release':clang(1.27,detail?1.21:.61);drum(1.499,.84);break;
      case 'glint':this.play('fx',3.744,.657,.515,who.swing.red?.564:1.65,side,0,1.13);break;
      case 'swing':swipe(1.29,who.swing.heavy?.676+r*.109:1+r*.17);break;
      case 'guard':
        this.play('fx',r<.5?2.727:3.744,.95,.919,.85+.176*r,side,0,.81);
        this.play('hit',.153,.37,.38,.812,side);break;
      case 'parry':case 'clash':clang(1.36,.89);drum(1.71,1.2);this.play('fx',2.728,.773,.691,1.311,side,.066,1.06);break;
      case 'hit':
        this.play('hit',[.143,2.222,4.126][floor(r*3)],.485,1.016,detail?.heavy?.766:.91+r*.079,side,0,.774);
        swipe(.56,1.68,.021);break;
      case 'perfect':swipe(1.24,.36);drum(1.485,1.07);break;
      case 'break':drum(1.93,.673);this.play('fx',3.744,.863,1.07,.47,side);break;
      case 'kill':drum(2.131,.629);clang(.863,.58);break;
      case 'over':drum(1.49,.822);break;
      case 'heal':this.play('fx',.23,1.59,.54,.745);break;
      case 'lock':this.play('fx',2.83,.56,.271,1.183);break;
    }
  }
  pause(yes){
    this.suspended=yes;
    const c=this.context;
    if(!c)return;
    if(yes)c.suspend().catch(()=>{});
    else c.resume().catch(()=>{});
  }
}
