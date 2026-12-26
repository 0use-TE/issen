const $=id=>document.getElementById(id);
const world=$('world'),sound=new Soundscape();
let stage,rig,effects,duel;
let panel='',loaded=false,clock=1.046,controls=null,choice=0;
let previous=0,accumulator=0,noteEnd=0,ringEnd=0;
let wasCaptured=false,releaseRequested=false,mouseHeld=false;
let avg=1/60,samples=0,shotHold=0;
const keys=new Set(),configKeys=['rule','level','qteMode','quality','shake','hints','sensitivity','music','volume'];
const playing=()=>['fight','intro','bind'].includes(duel.state);
const prompts={
  light:['压刀','左键','或按 J'],guard:['架开','右键','或按 F'],dodge:['闪身','空格','按一次']
};
const portrait=()=>innerHeight>innerWidth*1.08;

// The playing surface, menus and recorded effects all live in the same offline page.
function brushStroke(){
  const c=document.createElement('canvas'),ctx=c.getContext('2d'),rng=randomStream(64102);
  c.width=1024;c.height=216;
  for(let y=22;y<196;y+=.72){
    const progress=(y-22)/174,edge=abs(progress-.5)*2,thick=1-edge**6;
    const start=88+9*sin(y*.126)+15*rng()+.18*y, end=900+rng()*33+45*sin(y*.011);
    const spread=rng()**3*76,tail=rng()**4*49;
    ctx.beginPath();
    ctx.moveTo(start-spread,y+8);
    ctx.quadraticCurveTo(531, y-3+6*(rng()-.5),min(1021,end+tail),y-5+2*sin(y));
    ctx.strokeStyle='rgba(255,249,229,'+(thick*(.64+rng()*.32)+.11)+')';
    ctx.lineWidth=1.6+2*rng();ctx.stroke();
  }
  for(let i=0;i<241;i++){
    ctx.beginPath();ctx.ellipse(69+rng()**4*66+8*sin(i),18+rng()*183,.41+rng()*2.3,.3+rng(),0,0,TAU);
    ctx.fillStyle='#fff7ddcb';ctx.fill();
  }
  document.documentElement.style.setProperty('--stroke','url('+c.toDataURL()+')');
}
function reflectConfig() {
  stage.quality=$('quality').value;
  rig.shakeEnabled=$('shake').value==='on';
  rig.sensitivity=Number($('sensitivity').value)/100;
  sound.mixMusic=$('music').value==='on';
  sound.volume=Number($('volume').value)/100;
  sound.updateMix();
  const muted=sound.muted||sound.volume===0;
  $('wave').setAttribute('d',muted?'M16 9l6 6m0-6l-6 6':'M15 8q4 4 0 8m3-11q7 7 0 14');
  $('sound').setAttribute('aria-pressed',String(!muted));
  const lethal=$('rule').value==='lethal';
  $('qteMode').disabled=lethal||duel.state!=='menu';
  $('ruleTag').textContent=(lethal?'一刀生死':'武士决斗')+'  ·  '+LEVELS[+$('level').value].name;
  $('settingHint').textContent=duel.state!=='menu'?'回到标题可更改决斗规则与对手强度。':
    lethal?'双方只需一刀命中即可取胜，无法疗伤。':'耗尽对手的生命即可取胜。';
  $('combatKeys').hidden=$('hints').value==='off';
}
function readConfig(){
  try{
    const saved=JSON.parse(localStorage.getItem('issen-fall-v2')||'{}');
    for(const id of configKeys){
      if(typeof saved[id]!=='string')continue;
      const old=$(id).value;
      $(id).value=saved[id];
      if(!$(id).value)$(id).value=old;
    }
    sound.muted=saved.muted===true;
  }catch{}
  reflectConfig();
}
function saveConfig(){
  try {
    const data=Object.fromEntries(configKeys.map(k=>[k,$(k).value]));
    localStorage.setItem('issen-fall-v2',JSON.stringify({...data,muted:sound.muted}));
  } catch{}
}
function pick(i,play=false){
  if(!controls?.length)return;
  const n=controls.length,last=choice;
  choice=(i+n)%n;
  controls.forEach((b,k)=>b.classList.toggle('active',k===choice));
  if(play&&choice!==last)sound.cue('menu');
}
function menuControls(name){
  controls=name ? Array.from(document.querySelectorAll('.'+name+' .pick')) : null;
  pick(0);
}
function capture(){
  if(!world.requestPointerLock||document.pointerLockElement===world)return;
  releaseRequested=false;
  try{
    const result=world.requestPointerLock();
    result?.catch(()=>{}); // Sandboxed previews can still use mousemove and keyboard lock.
  }catch{}
}
function release(){
  if(document.pointerLockElement===world){
    releaseRequested=true;
    document.exitPointerLock();
  }
}
function clearButtons(){
  keys.clear();mouseHeld=false;
  duel.clearInput();
}
function openPanel(target) {
  clearButtons();panel=target;
  $('overlay').hidden=!target;
  for(let name of ['pause','guide','settings'])$(name+'Screen').hidden=name!==target;
  $('overlay').scrollTop=0;
  $('rule').disabled=$('level').disabled=duel.state!=='menu';
  reflectConfig();
  if(target){
    release();
    sound.pause(duel.state!=='menu');
    menuControls(target==='pause'?'pauseActions':null);
    $('home').inert=$('hud').inert=$('summary').inert=true;
    if(target==='guide')$('closeGuide').focus({preventScroll:true});
    if(target==='settings')$('level').disabled?$('quality').focus({preventScroll:true}):$('rule').focus({preventScroll:true});
  } else {
    $('home').inert=$('hud').inert=$('summary').inert=false;
    menuControls(duel.state==='menu'?'titleActions':duel.state==='over'?'finalActions':null);
    sound.pause(false);
    if(duel.state!=='menu'&&duel.state!=='over'){
      world.focus({preventScroll:true});
      capture();
    }
  }
  previous=performance.now();accumulator=0;
}
function backPanel(){
  if(panel==='pause'||duel.state==='menu'||duel.state==='over')openPanel('');
  else openPanel('pause');
}
function note(line,duration=.51){
  $('note').textContent=line;
  noteEnd=performance.now()+duration*1000;
}
function prepare(menu=false) {
  clearButtons();
  panel='';
  $('home').inert=$('hud').inert=$('summary').inert=false;
  $('overlay').hidden=$('summary').hidden=$('qte').hidden=true;
  $('hud').hidden=menu;
  $('home').hidden=!menu;
  $('note').hidden=$('combo').hidden=true;
  $('splash').hidden=menu;
  noteEnd=ringEnd=0;
  $('cinema').style.setProperty('--bars',menu?'0%':'8.6%');
  const deadly=$('rule').value==='lethal';
  duel.reset(menu?'menu':'intro',+$('level').value,deadly,$('qteMode').value);
  $('splash').innerHTML='枫落岭<small>'+(deadly?'一刀生死':'武士决斗')+'</small>';
  $('splash').style.opacity='1';
  menuControls(menu?'titleActions':null);
  stage.showcase=menu;
  stage.scale=stage.software&&stage.quality!=='high'? min(1,(menu?1180:784)/min(2080,innerWidth*devicePixelRatio)):1;
  samples=0;avg=1/60;
  stage.resize();rig.reset();effects.clear();
  sound.battle=!menu;
  sound.pause(false);
  if(menu) release();
  else {
    world.focus({preventScroll:true});
    capture();
    sound.init();sound.cue('start');
  }
  sound.updateMix();
  stage.pose(duel,clock,0);
  previous=performance.now();accumulator=0;
  rig.update(duel,0,clock);
  paintHUD(previous);
  if(menu&&loaded)stage.draw();
}
function finishCard(){
  release();clearButtons();
  sound.battle=false;sound.updateMix();
  $('hud').hidden=true;$('summary').hidden=false;
  $('cinema').style.setProperty('--bars','5.7%');
  const won=duel.victor===duel.hero,s=duel.stats;
  $('outcome').textContent=won?'胜':'败';
  $('verdict').textContent=won?'击败白川玄斋':'败于白川玄斋';
  $('stats').innerHTML=[['用时',s.time.toFixed(1)+' s'],['命中',s.hits],['弹反',s.parries],['精准闪避',s.dodges],['最长连斩',s.best],...(s.clash===null?[]:[['拼刀',s.clash?'胜':'败']])]
    .map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('');
  menuControls('finalActions');
  ringEnd=performance.now()+412;
}
function event(name,f,data){
  sound.cue(name,f,data);
  const p=stage.actors[f.id],other=stage.actors[1-f.id];
  const hero=f===duel.hero;
  if(name==='begin'){
    $('splash').hidden=true;$('hud').hidden=false;
    $('cinema').style.setProperty('--bars','0%');
  }
  if(name==='denied'){
    if(data==='heal'&&duel.lethal)note('一刀生死 · 无法疗伤');
    else if(data==='heal'&&f.hp===f.maxHP)note('生命已满');
    else note('气力不足');
  }
  if(name==='glint' || name==='prepare')return;
  if(name==='evade'||name==='roll'||name==='foot'){
    effects.step(f,name!=='foot');
    if(hero&&name!=='foot')rig.rush=name==='roll'?.981:.71;
  }
  if(name==='bind'){
    $('cinema').style.setProperty('--bars','8.6%');
    noteEnd=0;
  }
  if(name==='grind'||name==='release'){
    const pos=V(duel.hero.x,1.397,duel.hero.z).lerp(V(duel.foe.x,1.44,duel.foe.z),.5);
    const first=name==='grind'&&!data;
    effects.burst(pos,name==='release'||first?'clash':'guard',hero,first?.87:.49);
    if(first||name==='release')rig.blow(.73,false,true);
    if(name==='release'){
      $('cinema').style.setProperty('--bars','0%');
      note(hero?'拼刀胜 · 破防':'失衡',.65);
    }
  }
  if(name==='swing'&&f.swing.step>1.22){
    effects.step(f,true);
    if(hero)rig.rush=.96;
  }
  if(name==='parry'||name==='guard'||name==='clash'){
    const where=V(f.x,1.233,f.z).lerp(V(duel.fighters[1-f.id].x,1.239,duel.fighters[1-f.id].z),.41);
    where.lerp(p.hilt.clone().lerp(p.tip,.32),.37);
    effects.burst(where,name,hero);
    rig.blow(duel.shock,false,name==='parry');
    if(name==='parry')note(hero?'弹反':'被弹开',.55);
    if(name==='clash')note('拼刀',.32);
  }
  if(name==='hit'){
    const where=V(f.x,1.058,f.z).lerp(other.hilt.clone().lerp(other.tip,.644),.217);
    effects.burst(where,name,hero,data.heavy?1.19:1);
    rig.blow(duel.shock,hero);
  }
  if(name==='break'){note(hero?'架势崩溃':'破防',.68);rig.blow(.91,false,true);}
  if(name==='perfect'){note('精准闪避',.46);rig.mono=.474;}
  if(name==='heal')note('疗伤',.45);
  if(name==='kill'){
    rig.blow(1,!hero,true);rig.mono=1.12;
    $('cinema').style.setProperty('--bars','8.6%');
    release();
  }
  if(name==='over')finishCard();
}
function controlsToInput() {
  const u=duel.input;
  const x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
  const forward=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'));
  const yaw=duel.locked?bearing(duel.hero,duel.foe):rig.orbit;
  u.x=cos(yaw)*x+sin(yaw)*forward;u.z=sin(yaw)*x-cos(yaw)*forward;
  u.yaw=yaw;
  u.guard=mouseHeld||keys.has('KeyF');
}
function toggleLock(){
  if(duel.state!=='fight'&&duel.state!=='intro')return;
  rig.toggle(duel);
  sound.cue('lock');
  controlsToInput();
}
function configure(){
  const blade='<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M16.2 24L17 8Q17.2 5 21 1L19 24ZM12 24H24V26H12ZM16.5 27H19.5V34H16.5Z"/></svg>';
  $('forms').innerHTML=STANCES.map((s,i)=>'<div aria-label="'+s.name+'" style="--a:'+([43,-16,126,-119][i])+'deg">'+blade+'<small>'+(i+1)+'</small></div>').join('');
  for(const [id,fn] of Object.entries({
    start:()=>prepare(),retry:()=>prepare(),again:()=>prepare(),quit:()=>prepare(true),leave:()=>prepare(true),
    guide:()=>openPanel('guide'),moves:()=>openPanel('guide'),
    settings:()=>openPanel('settings'),options:()=>openPanel('settings'),
    resume:()=>openPanel(''),pauseBtn:()=>openPanel('pause'),closeGuide:backPanel,closeSettings:backPanel,
    full:async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{}},
    sound:()=>{sound.muted=!sound.muted;if(!sound.muted)sound.init();reflectConfig();saveConfig();}
  }))$(id).onclick=fn;
  document.querySelectorAll('.pick').forEach(b=>{
    const activate=()=>{
      const p=controls?.indexOf(b);
      if(p>=0)pick(p,true);
    };
    b.addEventListener('mouseenter',activate);
    b.addEventListener('focus',activate);
  });
  for(const id of configKeys)$(id).oninput=()=>{
    if(id==='volume'&&Number($('volume').value)>0)sound.muted=false;
    reflectConfig();saveConfig();
    if(id==='quality'){stage.scale=1;stage.resize();}
  };
  $('overlay').addEventListener('click',e=>{if(e.target===$('overlay'))backPanel();});
  document.addEventListener('pointerlockchange',()=>{
    const grabbed=document.pointerLockElement===world;
    if(!grabbed&&wasCaptured&&!releaseRequested&&!panel&&playing())openPanel('pause');
    wasCaptured=grabbed;
    if(!grabbed)releaseRequested=false;
  });
  document.addEventListener('contextmenu',e=>e.preventDefault());
  document.addEventListener('mousemove',e=>{
    if(panel||!loaded||!(duel.state==='fight'||duel.state==='intro'))return;
    if(Math.abs(e.movementX)>650||Math.abs(e.movementY)>650)return;
    rig.mouse(e.movementX,e.movementY,duel.locked);
  });
  world.addEventListener('mousedown',e=>{
    if(!loaded||panel||!playing())return;
    e.preventDefault();
    if(!document.pointerLockElement)capture();
    if(e.button===0)duel.queue(e.shiftKey?'heavy':'light');
    if(e.button===1)toggleLock();
    if(e.button===2){mouseHeld=true;duel.queue('guard');}
  });
  window.addEventListener('mouseup',e=>{if(e.button===2)mouseHeld=false;});
  world.addEventListener('wheel',e=>{
    if(!loaded||panel||duel.state!=='fight')return;
    e.preventDefault();
    if(e.shiftKey)rig.zoom=clamp(rig.zoom+Math.sign(e.deltaY||e.deltaX)*.068,.843,1.286);
    else if(e.deltaY && (!rig.wheelAt || e.timeStamp-rig.wheelAt>=106)){
      duel.chooseStance((duel.hero.requested+Math.sign(e.deltaY)+STANCES.length)%STANCES.length);
      rig.wheelAt=e.timeStamp;
    }
  },{passive:false});
  window.addEventListener('keydown',e=>{
    if(!loaded||e.ctrlKey||e.altKey||e.metaKey)return;
    const k=e.code;
    if(k==='Escape'){
      if(e.repeat)return;
      e.preventDefault();
      if(panel)backPanel();
      else if(duel.state==='over')prepare(true);
      else if(duel.state!=='menu')openPanel('pause');
      return;
    }
    if(k==='KeyM'&&!e.repeat){$('sound').click();return;}
    if(k==='KeyB'&&!e.repeat){$('full').click();return;}
    if(controls){
      if(['ArrowUp','ArrowDown','KeyW','KeyS','Enter','Space'].includes(k)){
        e.preventDefault();if(e.repeat||performance.now()<ringEnd)return;
        if(k==='ArrowUp'||k==='KeyW')pick(choice-1,true);
        else if(k==='ArrowDown'||k==='KeyS')pick(choice+1,true);
        else if(document.activeElement?.id==='sound' || document.activeElement?.id==='full')document.activeElement.click();
        else controls[choice].click();
      }
      return;
    }
    if(panel){
      if((k==='Enter'||k==='Space')&&!e.repeat&&e.target===document.body)backPanel();
      return;
    }
    if(k==='Tab'||k==='Space'||k.startsWith('Arrow'))e.preventDefault();
    if(e.repeat)return;
    if(duel.state==='intro'&&k==='Space'&&duel.phase<1.12){duel.phase=1.342;duel.fighters.forEach(f=>f.time=1.34);return;}
    keys.add(k);
    controlsToInput();
    if(k==='KeyQ')toggleLock();
    if(/^(Digit|Numpad)[1-4]$/.test(k))duel.chooseStance(+k.slice(-1)-1);
    const action={KeyJ:'light',KeyE:'heavy',KeyK:'heavy',KeyR:'draw',KeyF:'guard',KeyC:'heal',Space:e.shiftKey?'roll':'dodge'}[k];
    if(action)duel.queue(action);
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  const blur=()=>{
    clearButtons();
    if(!panel && playing())openPanel('pause');
  };
  window.addEventListener('blur',blur);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){blur();sound.pause(true);}
    else {previous=performance.now();if(!panel||duel.state==='menu')sound.pause(false);}
  });
  window.addEventListener('resize',()=>stage.resize());
  world.addEventListener('webglcontextlost',e=>{
    e.preventDefault();blur();$('loader').hidden=false;$('loader').style.opacity=1;
    $('progress').textContent='正在恢复画面';
  });
  world.addEventListener('webglcontextrestored',()=>{
    $('loader').hidden=true;stage.resize();
  });
}
function paintHUD(now){
  if(duel.state==='menu'||duel.state==='over')return;
  if(duel.state==='intro'){
    $('splash').style.opacity=String(1-ease(.684,1.22,duel.phase));
  }
  const inCombat=duel.state==='fight';
  $('hud').classList.toggle('film',!inCombat);
  const {hero,foe,locked}=duel, hints=$('hints').value==='on';
  for(const f of duel.fighters){
    const hp=f.hp/f.maxHP,name=f.id?'foe':'player';
    const label=$(name+'Value'), value=f.hp+' / '+f.maxHP;
    if(label.textContent!==value)label.textContent=value;
    $(name+'Hp').style.transform='scaleX('+hp+')';
    $(name+'Loss').style.transform='scaleX('+hp+')';
    $(name+'Guard').style.transform='scaleX('+f.posture/100+')';
    $(name+'Guard').parentElement.classList.toggle('weak',f.posture<29);
  }
  const energy=$('resolve').querySelectorAll('u');
  for(let i=0;i<3;i++)energy[i].style.clipPath='inset('+(100-clamp(hero.energy-i)*100)+'% 0 0)';
  const bind=duel.bind;
  $('qte').hidden=!bind || duel.phase<bind.reveal;
  if(bind){
    const [call,key,alternative]=prompts[bind.key];
    $('duelCall').textContent='拼刀 · '+call;
    $('qteKey').textContent=key;$('qteAlt').textContent=alternative;
    const remaining=clamp(1-(duel.phase-bind.reveal)/bind.window);
    $('dial').style.setProperty('--time',remaining*100+'%');
    $('dial').classList.toggle('late',remaining<.32);
  }
  const stance=STANCES[hero.stance];
  if($('stanceName').textContent!==stance.name||!$('forms').querySelector('.chosen')){
    $('stanceName').textContent=stance.name;
    $('trait').textContent=stance.specialty;
    Array.from($('forms').children).forEach((item,i)=>item.classList.toggle('chosen',i===hero.stance));
  }
  const q=V(foe.x,1.274,foe.z).project(stage.camera);
  const lock=$('lock');
  lock.hidden=!locked||q.z>1||abs(q.x)>1||abs(q.y)>1;
  lock.style.transform='translate('+((q.x+1)*.5*innerWidth)+'px,'+((1-q.y)*.5*innerHeight)+'px)';
  const cue=foe.swing&&foe.cued&&!foe.spent&&foe.time<foe.swing.hit;
  lock.className=cue?(foe.swing.red?'red':'blue'):'';
  $('freeHint').hidden=locked||!hints;
  $('bossCue').hidden=!cue||!hints;
  if(cue){
    $('bossCue').className=lock.className;
    $('bossCue').textContent=foe.swing.red?'强攻 · 闪避':'突刺 · 弹反或侧闪';
  }
  $('counter').hidden=!hints||hero.opportunity<=0||hero.swing!==null||distance(hero,foe)>3.5;
  $('combo').hidden=hero.combo<2;
  if(hero.combo>=2)$('combo').textContent=hero.combo+' 连斩';
  $('note').hidden=now>noteEnd;
  $('note').style.opacity=String(clamp((noteEnd-now)/174));
  $('pauseBtn').hidden=!hints||duel.state==='finish';
  if(stage.quality==='low'||stage.software)$('impact').style.background='radial-gradient(ellipse,transparent 49%,rgba(148,4,0,'+(rig.trauma*.67)+'))';
  else $('impact').style.background='';
}
function autoScale(raw){
  if(stage.quality!=='auto'||duel.state!=='fight'||raw>.285||raw<.005)return;
  avg=mix(avg,raw,.108);
  if(++samples<55)return;
  samples=0;
  let next=stage.scale;
  const minimum=stage.software?min(.55,572/min(2080,innerWidth*devicePixelRatio)):.692;
  if(avg>.0321)next=max(minimum,next-.08);
  if(avg<.01938)next=min(1,next+.044);
  if(abs(next-stage.scale)>.01){
    stage.scale=next;stage.resize();
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  if(document.hidden){previous=now;return;}
  const raw=max(0,(now-previous)/1000);previous=now;
  if(panel&&!stage.dirty)return;
  const dt=panel?0:min(raw,.1333);
  autoScale(dt);
  let simulated=0;
  if(!panel){
    controlsToInput();
    accumulator+=dt;
    while(accumulator>=DT){
      const elapsed=duel.tick(DT);
      clock+=elapsed;simulated+=elapsed;
      accumulator-=DT;
      if(elapsed>0){
        stage.pose(duel,clock,elapsed);
        effects.sample(duel,elapsed);
      }
    }
  }
  rig.update(duel,dt,clock);
  effects.render(duel,simulated||dt*.085);
  paintHUD(now);
  stage.draw();
}
async function boot() {
  try {
    brushStroke();
    $('logo').src=ASSETS.title;
    const textures=await loadImages();
    stage=new Stage(world,textures);
    new Valley(stage);
    effects=new Motions(stage);
    rig=new ChaseCamera(stage);
    duel=new Duel(event);
    readConfig();
    configure();
    prepare(true);
    effects.render(duel,0);
    stage.draw();
    loaded=true;
    $('loader').style.opacity=0;
    setTimeout(()=>$('loader').hidden=true,375);
    previous=performance.now();
    requestAnimationFrame(frame);
  } catch(error) {
    $('progress').textContent='无法启动  ·  请在启用硬件加速的 Chrome 或 Edge 中打开';
    console.error(error);
  }
}
boot();
