const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Duel,DT,LEVELS,CUTS,STANCES,RADIUS,distance,bearing}=require('../src/duel.js');

function advance(d,seconds){
  for(let i=0;i<Math.round(seconds/DT);i++)d.tick(DT);
}
function battle({mode='normal',level=1,lethal=false,ai=false,seed=42,gap=1.54}={}){
  const log=[];
  const d=new Duel((name,f)=>log.push([name,f.id,f.act]),seed);
  d.reset('intro',level,lethal,mode);
  if(!ai)d.brain=()=>{};
  advance(d,1.38);
  assert.equal(d.state,'fight');
  d.hero.z=gap/2;d.foe.z=-gap/2;
  return Object.assign(d,{log});
}
function incoming(d,name='slash',lead=.072){
  const f=d.foe;
  d.attack(f,name,bearing(f,d.hero));
  f.time=f.swing.hit-lead*f.scale;
}
function settle(d){
  for(let i=0;i<260 && d.hero.act!=='idle';i++)d.tick(DT);
  assert.equal(d.hero.act,'idle');
}

test('the solo duel starts locked and follows the selected rules after a rematch',()=>{
  const d=new Duel();
  for(let level=0;level<LEVELS.length;level++){
    d.reset('intro',level);
    d.queue('light');
    assert.equal(d.hero.buffer.length,0);
    advance(d,1.38);
    assert.equal(d.locked,true);
    assert.equal(d.foe.maxHP,LEVELS[level].hp);
    assert.equal(d.hero.hp,100);
    assert.equal(d.hero.stance,0);
    d.chooseStance(3);
    d.locked=false;
    d.hero.hp=8;
  }
});

for(const [index,stance] of STANCES.entries()){
  test(stance.name+' executes its three-hit chain and its own heavy attack',()=>{
    const d=battle({mode:'off'});
    d.chooseStance(index);
    for(const name of stance.light){
      d.queue('light');d.tick(DT);
      assert.equal(d.hero.act,name);
      advance(d,CUTS[name].hit+.136+.067);
    }
    settle(d);
    assert.equal(d.stats.hits,3);
    assert.equal(d.stats.best,3);
    assert.equal(d.foe.hp,180-stance.light.reduce((n,k)=>n+CUTS[k].damage,0));
    d.queue('heavy');d.tick(DT);
    assert.equal(d.hero.act,stance.heavy);
    assert.equal(d.hero.swing.heavy,true);
  });
}

test('a requested stance cannot cancel an active cut or borrow a new attack window',()=>{
  const d=battle();
  d.queue('heavy');advance(d,.21);
  d.chooseStance(2);
  assert.equal(d.hero.act,'heavy');
  assert.equal(d.hero.stance,0);
  settle(d);
  assert.equal(d.hero.stance,2);
  assert.equal(d.stats.hits,1);
  d.queue('light');d.tick(DT);
  assert.equal(d.hero.act,'rising');
});

test('guard pressure, reach and step timing differ between the four stances',()=>{
  const impacts=[],hits=[],speeds=[];
  for(let i=0;i<4;i++){
    const d=battle({gap:3.87});
    d.chooseStance(i);
    d.queue('heavy');advance(d,1.38);
    hits.push(d.stats.hits);
    d.hero.z=d.foe.z+1.4;
    d.guard(d.hero,false);d.input.guard=true;
    incoming(d,'axe');
    advance(d,.18);impacts.push(d.hero.posture);
    const a=battle();
    a.chooseStance(i);a.queue('dodge');a.tick(DT);speeds.push(a.hero.dodgeCd);
  }
  assert.deepEqual(hits,[0,0,0,1]);
  assert.equal(Math.max(...impacts),impacts[0]);
  assert.equal(Math.min(...speeds),speeds[2]);
  assert.ok(CUTS.cleave.impact>CUTS.heavy.impact);
});

test('guard absorbs plain cuts, blue demands a parry, red bypasses both',()=>{
  for(const [name,fresh,parries,hp] of [
    ['slash',false,0,100],['pierce',false,0,75],['pierce',true,1,100],['reap',true,0,65]
  ]){
    const d=battle();
    d.input.guard=true;
    if(fresh)d.queue('guard');
    else d.guard(d.hero,false);
    incoming(d,name);advance(d,.166);
    assert.equal(d.stats.parries,parries,name);
    assert.equal(d.hero.hp,hp,name);
    if(parries){
      assert.ok(d.hero.opportunity>0);
      assert.equal(d.foe.act,'repelled');
      advance(d,.42);d.queue('light');d.tick(DT);
      assert.equal(d.hero.act,'riposte');
    }
  }
});

test('a successful guard break creates one punish window',()=>{
  const d=battle();
  d.foe.posture=49;d.guard(d.foe,false);
  d.queue('heavy');advance(d,.89);
  assert.equal(d.foe.act,'broken');
  assert.equal(d.foe.posture,0);
  assert.equal(d.foe.hp,d.foe.maxHP);
  assert.equal(d.stats.breaks,1);
  d.queue('light');advance(d,.13);
  assert.equal(d.hero.act,'punish');
  advance(d,.3);
  assert.equal(d.foe.hp,d.foe.maxHP-CUTS.punish.damage);
  assert.equal(d.hero.opportunity,0);
});

test('well-timed directional step evades a red attack and earns one counter',()=>{
  const d=battle();d.input.x=1;
  incoming(d,'reap',.092);d.queue('dodge');advance(d,.15);
  assert.equal(d.hero.hp,100);
  assert.equal(d.stats.dodges,1);
  assert.ok(d.hero.opportunity>0 && d.hero.energy>1);
  advance(d,.63);
  assert.ok(d.hero.x>1.95);
  d.queue('light');d.tick(DT);
  assert.equal(d.hero.act,'riposte');
});

test('double tap follows the step direction and the long roll does not give free counters',()=>{
  const d=battle();d.input.x=-1;
  d.queue('dodge');advance(d,.102);
  d.input.x=0;d.queue('dodge');d.tick(DT);
  assert.equal(d.hero.act,'roll');
  assert.equal(d.hero.stepX,-1);
  advance(d,.81);assert.ok(d.hero.x < -3);
  const a=battle();incoming(a,'reap');a.queue('roll');advance(a,.143);
  assert.equal(a.hero.act,'roll');assert.equal(a.hero.hp,100);
  assert.equal(a.stats.dodges,0);
  advance(a,.61);
  a.queue('roll');a.tick(DT);
  assert.notEqual(a.hero.act,'roll');
});

test('draw and heal spend a full resolve unit and cannot overdraft',()=>{
  const d=battle();d.hero.hp=56;
  d.queue('heal');d.tick(DT);assert.equal(d.hero.hp,88);assert.equal(d.hero.energy,0);
  settle(d);d.queue('draw');d.tick(DT);
  assert.equal(d.hero.act,'idle');assert.equal(d.hero.energy,0);
  d.hero.energy=1;d.queue('draw');d.tick(DT);
  assert.equal(d.hero.act,'draw');assert.equal(d.hero.energy,0);
});

test('a crossing of live blades starts a single timed clash',()=>{
  const d=battle();
  for(const [f,name] of [[d.hero,'cut'],[d.foe,'slash']]){
    d.attack(f,name,f.yaw);f.time=f.swing.hit-DT*.5;
  }
  d.tick(DT);assert.equal(d.state,'bind');
  assert.equal(d.hero.hp,100);assert.equal(d.foe.hp,180);
  const key=d.bind.key;
  d.queue(key);assert.equal(d.state,'bind');
  advance(d,.6);d.queue(key);
  assert.equal(d.stats.clash,true);assert.equal(d.foe.act,'broken');
  assert.equal(d.hero.buffer.length,0);assert.equal(d.state,'fight');
  d.startBind();assert.equal(d.state,'fight');
  advance(d,.58);d.queue('light');d.tick(DT);
  assert.equal(d.hero.act,'punish');
});

test('the health threshold triggers a clash in a regular fight, never in lethal or disabled rules',()=>{
  for(const mode of ['normal','long','off']){
    const d=battle({mode});d.foe.hp=110;d.queue('light');advance(d,.79);
    if(mode==='off')assert.equal(d.state,'fight');
    else{
      assert.equal(d.state,'bind');
      assert.equal(d.bind.window,mode==='long'?2.58:1.34);
    }
  }
  const d=battle({lethal:true});
  d.startBind();assert.equal(d.state,'fight');
  d.queue('light');advance(d,.34);
  assert.equal(d.state,'finish');assert.equal(d.foe.hp,0);
  advance(d,4);assert.equal(d.state,'over');
  assert.equal(d.victor,d.hero);assert.equal(d.foe.flash,0);
});

test('wrong or late clash input hands the initiative to the boss without freezing play',()=>{
  for(const timeout of [false,true]){
    const d=battle({ai:true});
    d.startBind();
    advance(d,timeout?1.81:.5);
    if(!timeout)d.queue(d.bind.key==='light'?'guard':'light');
    assert.equal(d.stats.clash,false);assert.equal(d.state,'fight');
    assert.equal(d.hero.act,'repelled');
    advance(d,1.29);assert.ok(d.hero.hp<100);
    assert.equal(d.stats.taken,1);
  }
});

test('the boss can finish a match on every difficulty, and rematch clears the result',()=>{
  for(let level=0;level<3;level++){
    const d=battle({ai:true,level,gap:4.9});
    for(let i=0;i<60/DT && d.state!=='over';i++)d.tick(DT);
    assert.equal(d.state,'over');assert.equal(d.victor,d.foe);
    assert.equal(d.hero.hp,0);assert.equal(d.stats.clash,false);
    d.reset();assert.equal(d.bind,null);assert.equal(d.stats.clash,null);
    assert.equal(d.hero.hp,100);assert.equal(d.stats.taken,0);
  }
});

test('a free-aim attack behind the player misses, while lock tracks the target',()=>{
  for(const aim of [false,true]){
    const d=battle();d.locked=aim;
    d.input.yaw=Math.PI;d.hero.yaw=Math.PI;d.queue('light');advance(d,.51);
    assert.equal(d.stats.hits,aim?1:0);
  }
});

test('random inputs leave both actors contained with finite health, energy, and positions',()=>{
  let seed=83291;
  const rng=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  const commands=['light','heavy','dodge','roll','draw','guard','heal'];
  for(let j=0;j<12;j++){
    const d=battle({level:j%3,ai:true,seed:j+87});
    for(let i=0;i<3800;i++){
      if(d.state==='over'||d.state==='finish')break;
      if(i%18===0){
        const yaw=bearing(d.hero,d.foe)+rng()*4.7-2.35;
        d.input.x=Math.sin(yaw);d.input.z=-Math.cos(yaw);
        if(rng()>.68)d.chooseStance(Math.floor(rng()*4));
        if(rng()<.79)d.queue(commands[Math.floor(rng()*commands.length)]);
      }
      d.tick(DT);
      for(const f of d.fighters){
        assert.ok(Number.isFinite(f.yaw)&&Math.hypot(f.x,f.z)<=RADIUS+.008);
        assert.ok(f.hp>=0 && f.hp<=f.maxHP && f.energy>=0 && f.energy<=3);
      }
      assert.ok(distance(d.hero,d.foe)>.921);
    }
  }
});
