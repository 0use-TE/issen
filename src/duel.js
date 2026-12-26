// The simulation is independent of the renderer. Distances in metres, time in seconds.
const PI = Math.PI, TAU = 2 * PI;
const {sin, cos, abs, max, min, sqrt, hypot, atan2, exp, pow, floor} = Math;
const clamp = (x, lo = 0, hi = 1) => min(hi, max(lo, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = x => (x = clamp(x), x * x * (3 - 2 * x));
const ease = (a, b, x) => smooth((x - a) / (b - a));
const damp = (x, y, rate, dt) => mix(x, y, 1 - exp(-dt * rate));
const angle = a => atan2(sin(a), cos(a));
const turn = (a, b, t) => a + angle(b - a) * t;
const distance = (a, b) => hypot(b.x - a.x, b.z - a.z);
const bearing = (a, b) => atan2(b.x - a.x, a.z - b.z);
function randomStream(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

const DT = 1 / 120;
const RADIUS = 7.4;
const LEVELS = [
  {name:'剑客', hp:110, power:.72, tempo:.89, wait:1.25, defense:.28, parry:0, window:.19},
  {name:'武士', hp:180, power:1, tempo:1, wait:1, defense:.59, parry:.055, window:.15},
  {name:'剑豪', hp:235, power:1.16, tempo:1.12, wait:.78, defense:.72, parry:.135, window:.122},
];

// The hit window is part of the pose clip. reach excludes the distance travelled by the feet.
function cut(clip, hit, duration, damage, impact, reach, step, arc, extra = {}) {
  return {clip, hit, duration, damage, impact, reach, step, arc, active:.103, ...extra};
}
const CUTS = {
  cut:    cut('right',    .218, .55,  16, 19, 1.78, .59, 1.13),
  return: cut('left',     .193, .53,  17, 20, 1.74, .48, 1.21),
  end:    cut('over',     .307, .76,  25, 27, 1.86, .83, .81),
  heavy:  cut('over',     .526, .96,  32, 56, 1.96, .94, .69, {heavy:true}),
  crown:  cut('over',     .267, .67,  21, 32, 1.79, .57, .69),
  cross:  cut('left',     .235, .621, 20, 29, 1.74, .48, 1.13),
  split:  cut('over',     .408, .89,  32, 54, 1.87, .79, .79, {heavy:true}),
  cleave: cut('over',     .637, 1.17, 45, 82, 1.98, 1.1, .72, {heavy:true}),
  rising: cut('rise',     .161, .433, 12, 12, 1.61, .538, 1.08),
  low:    cut('low',      .157, .435, 12, 13, 1.57, .384, 1.25),
  wheel:  cut('sweep',    .253, .589, 18, 21, 1.71, .56, 1.39),
  crescent:cut('sweep',   .362, .751, 24, 39, 1.81, 1.13,1.55, {heavy:true}),
  point:  cut('thrust',   .264, .602, 17, 17, 2.06, 1.17, .496),
  recoil: cut('left',     .228, .593, 17, 21, 1.76, .59, 1.14),
  skewer: cut('thrust',   .351, .802, 26, 31, 2.07,1.284,.511),
  lunge:  cut('lunge',    .489, .998, 30, 33, 2.16, 2.1, .413, {heavy:true}),
  draw:   cut('draw',     .488, 1.03, 40, 67, 1.94, 2.84, 1.15, {heavy:true}),
  riposte:cut('thrust',   .162, .66,  36, 42, 1.96, 1.39, .81, {counter:true}),
  punish: cut('left',     .233, .76,  44, 56, 1.85, 1.49, 1.20, {counter:true, heavy:true}),
  // Boss clips have explicit anticipation and distinctive openings.
  slash:  cut('right',    .547, .99,  18, 27, 1.85, 1.01, 1.08),
  back:   cut('left',     .365, .93,  17, 25, 1.76, .76, 1.21),
  axe:    cut('over',     .786, 1.39, 31, 59, 1.95, 1.22, .67, {heavy:true}),
  pierce: cut('thrust',   .742, 1.27, 25, 36, 2.02, 2.62, .43, {blue:true, active:.14}),
  reap:   cut('sweep',    .927, 1.57, 35, 88, 1.83, 1.89, 1.50, {red:true, heavy:true, active:.145}),
  rush:   cut('draw',     .873, 1.51, 33, 80, 1.94, 3.48, .86, {red:true, heavy:true}),
};
// Light chains use independent animation, reach, timing and guard damage.
// Stance effects apply to the player only. Boss attacks use the level table.
const STANCES=[
  {name:'中段', specialty:'格挡弹反', light:['cut','return','end'],heavy:'heavy',guard:.84,pace:1},
  {name:'上段', specialty:'重斩破防', light:['crown','cross','split'],heavy:'cleave',guard:1.14,pace:.91},
  {name:'下段', specialty:'疾斩快闪', light:['rising','low','wheel'],heavy:'crescent',guard:1.07,pace:1.12},
  {name:'胁构', specialty:'远距突刺', light:['point','recoil','skewer'],heavy:'lunge',guard:1,pace:1},
];
function actor(id, z, hp) {
  return {
    id, x:0, z, yaw:id ? PI : 0, hp, maxHP:hp, posture:100, recovery:0,
    act:'idle', serial:0, time:0, duration:0, scale:1, swing:null, spent:false,
    vx:0, vz:0, pushX:0, pushZ:0, stepX:0, stepZ:0, stride:0, walking:0,
    guardCd:0, parry:false, stun:0, chain:0, opportunity:0, flash:0, flashSide:1,
    dodgeCd:0, hitChain:0, buffer:[], energy:1, hurt:0, combo:0, comboTime:0,
    stance:0, requested:0,
  };
}

class Duel {
  constructor(emit = () => {}, seed = Date.now()) {
    this.emit = emit;
    this.random = randomStream(seed);
    this.reset('menu');
  }
  reset(state = 'intro', level = 1, lethal = false, qteMode='normal') {
    this.state = state;
    this.level = level;
    this.rules = LEVELS[level];
    this.lethal = lethal;
    this.hero = actor(0, 2.45, 100);
    this.foe = actor(1, -2.45, this.rules.hp);
    this.fighters = [this.hero, this.foe];
    this.locked = true;
    this.stats = {parries:0, dodges:0, hits:0, taken:0, time:0, best:0, breaks:0, clash:null};
    this.qteMode=qteMode;
    this.bind=null;
    this.bindDelay=-1;
    this.clearInput();
    this.phase = this.elapsed = this.freeze = this.focus = this.shock = 0;
    this.mind = {
      wait:1.08, side:1, change:1.1, follow:[], response:null, defend:0, seen:-1,
      plan:0, last:'', pressure:0, pressureTime:0, lastKind:'', answer:'', enraged:false,
    };
    this.victor = null;
    this.set(this.hero, state === 'menu' ? 'watch' : 'ready', 1.35);
    this.set(this.foe, state === 'menu' ? 'idle' : 'ready', 1.35);
  }
  clearInput() {
    this.input = {x:0, z:0, guard:false, yaw:0};
    this.hero.buffer.length = 0;
  }
  chooseStance(index) {
    if (!STANCES[index] || (this.state!=='fight' && this.state!=='intro')) return;
    this.hero.requested=index;
    this.changeStance();
  }
  changeStance() {
    const f=this.hero;
    if(f.requested===f.stance || !['idle','guard','ready'].includes(f.act))return;
    f.stance=f.requested;
    f.chain=0;
    f.serial++;
    this.emit('stance',f,STANCES[f.stance]);
  }
  queue(key) {
    if(this.state==='bind'){
      if(this.phase<this.bind.reveal || !['dodge','light','guard','heavy','roll'].includes(key))return;
      const answer=key==='roll'?'dodge':key;
      this.releaseBind(answer===this.bind.key);
      return;
    }
    if (this.state !== 'fight' && !(this.state === 'intro' && this.phase > 1.13)) return;
    const f = this.hero;
    // Discard duplicate taps, but never bury a dodge or a guard press behind an attack.
    f.buffer = f.buffer.filter(b => b.key !== key);
    const urgent = key === 'dodge' || key==='roll' || key === 'guard';
    const entry = {key, ttl:urgent ? .145 : .225, x:this.input.x, z:this.input.z};
    if (urgent) f.buffer.unshift(entry);
    else f.buffer.push(entry);
    f.buffer.length = min(3, f.buffer.length);
  }
  set(f, name, duration = 0, scale = 1) {
    f.serial++;
    f.act = name;
    f.time = 0;
    f.duration = duration;
    f.scale = scale;
    f.swing = CUTS[name] || null;
    f.spent = f.cued = f.swished = f.parry = false;
    if (name !== 'idle' && name !== 'guard') f.vx = f.vz = 0;
  }
  attack(f, name, yaw) {
    const spec = CUTS[name];
    this.set(f, name, spec.duration, f.id ? this.rules.tempo : 1);
    f.aim = yaw;
    f.travel = 0;
    const step=STANCES[f.stance].light.indexOf(name);
    f.chain=step>=0 && step<2 ? step+1 : 0;
    if (name === 'draw') f.energy -= 1;
    if (f.id) {
      this.mind.defend = 0;
      this.mind.last = name;
    } else if (!spec.counter && distance(f,this.foe)<3.55) {
      // Count pressure *on commitment*. Only completed observations of the
      // player's past attacks bias the response to their next attack.
      const b=this.mind;
      const kind = step>=0 ? 'quick' : name;
      b.pressure = b.pressureTime > 0 ? clamp(b.pressure+(b.lastKind===kind?1:.22),0,6) : 0;
      b.lastKind = kind;
      b.pressureTime = kind==='quick' ? 1.04 : 1.39;
    }
    this.emit('prepare', f);
  }
  guard(f, fresh) {
    this.set(f, 'guard');
    f.parry = fresh && f.guardCd <= 0;
    f.guardCd = .39;
  }
  dodge(f, x, z) {
    const swift=!f.id&&f.stance===2;
    this.set(f, 'dodge', swift?.401:.498);
    const m = hypot(x,z);
    f.stepX = m > .1 ? x/m : -sin(f.yaw);
    f.stepZ = m > .1 ? z/m : cos(f.yaw);
    f.dodgeCd = swift?.449:.532;
    this.emit('evade', f);
  }
  roll(f,x,z) {
    const length=hypot(x,z), continuing=f.act==='dodge';
    if(length>.1){ f.stepX=x/length; f.stepZ=z/length; }
    else if(!continuing){ f.stepX=-sin(f.yaw); f.stepZ=cos(f.yaw); }
    this.set(f,'roll',.694);
    f.dodgeCd=.877;
    this.emit('roll',f);
  }
  walk(f, vx, vz, dt, pace) {
    const norm = max(1, hypot(vx,vz));
    f.vx = damp(f.vx, pace * vx / norm, 19, dt);
    f.vz = damp(f.vz, pace * vz / norm, 19, dt);
    f.x += f.vx * dt;
    f.z += f.vz * dt;
    const last = f.stride;
    const speed = hypot(f.vx,f.vz);
    f.stride += dt * speed * (speed > 2.4 ? 4.45 : 5.39);
    if (floor(last / PI) !== floor(f.stride / PI)) this.emit('foot', f);
  }
  player(dt) {
    this.changeStance();
    const {hero:f, foe:o, input:u, locked} = this;
    const stance=STANCES[f.stance];
    const aim = bearing(f,o);
    const canAim = locked || abs(angle(aim - u.yaw)) < .67;
    const idle = f.act === 'idle', blocking = f.act === 'guard', free = idle || blocking;
    const s = f.swing, after = s ? f.time - s.hit : -1;
    const chained = f.chain && after > (f.stance===2?.099:.118);
    const ready = free || (f.requested===f.stance && (chained || (s && f.duration - f.time < .104)));
    const escape = free || (s && (after > (s.heavy ? .225 : .129) || f.time < s.hit - .20));
    let took = false;
    for (let i = 0; i < f.buffer.length; i++) {
      const b = f.buffer[i];
      if (b.key === 'dodge'||b.key==='roll') {
        const again=f.act==='dodge' && f.time<.364;
        if (!again && (!escape || f.dodgeCd > 0)) continue;
        if(again||b.key==='roll')this.roll(f,b.x,b.z);
        else this.dodge(f,b.x,b.z);
        f.buffer.length = 0;
        return;
      }
      if (b.key === 'guard') {
        if (!escape) continue;
        if (!blocking || (!f.parry && f.guardCd <= 0)) this.guard(f,true);
        f.buffer.length = 0;
        return;
      }
      if (!ready) continue;
      if (b.key === 'heal' && f.energy >= 1 && f.hp < f.maxHP && !this.lethal) {
        f.energy--;
        f.hp = min(f.maxHP, f.hp + 32);
        this.set(f, 'mend', .58);
        this.emit('heal', f);
      } else if (b.key === 'draw' || b.key === 'heal') {
        if (b.key === 'draw' && f.energy >= 1) this.attack(f,'draw',canAim ? aim : u.yaw);
        else { this.emit('denied',f,b.key); f.buffer.splice(i,1); return; }
      } else {
        const counter = f.opportunity > 0 && canAim && distance(f,o) < 3.5;
        const name = counter ? (o.act === 'broken' ? 'punish' : 'riposte')
          : b.key === 'heavy' ? stance.heavy : stance.light[chained?f.chain:0];
        this.attack(f, name, canAim ? aim : u.yaw);
        f.opportunity = 0;
      }
      f.buffer.splice(i,1);
      took = true;
      break;
    }
    if (took || !free) return;
    if (idle && u.guard) this.guard(f,false);
    if (blocking && !u.guard && f.time > .159) this.set(f,'idle');
    const yaw = locked ? aim : (hypot(u.x,u.z) > .15 && !u.guard ? atan2(u.x,-u.z) : u.yaw);
    f.yaw = turn(f.yaw, yaw, 1 - exp(-dt*17));
    this.walk(f,u.x,u.z,dt,u.guard ? 1.48 : (locked ? 3.28 : 4.65)*stance.pace);
  }
  brain(dt) {
    const {foe:f, hero:o, mind:b, rules:r} = this;
    const rnd = this.random;
    const dist = distance(f,o), a = bearing(f,o);
    const angry = b.enraged;
    b.wait -= dt;
    b.defend -= dt;
    b.change -= dt;
    b.pressureTime-=dt;
    if(b.pressureTime<=0)b.pressure=0;
    if (b.change < 0) {
      b.change = 1.5 + rnd() * 2;
      b.side = rnd() < .5 ? -1 : 1;
    }
    if (f.swing) {
      // Follow-ups are preselected on commitment. A parry or hit aborts the entire string.
      if (b.follow.length && f.time > f.swing.hit + .182 && dist < 3.1) {
        this.attack(f,b.follow.shift(),a);
      }
      return;
    }
    if (f.act !== 'idle' && f.act !== 'guard') return;
    f.yaw = turn(f.yaw,a,1-exp(-dt * 15));
    if (!angry && !this.lethal && f.hp<=f.maxHP*.52 && f.act==='idle' && !f.opportunity) {
      b.enraged=true;
      b.follow=[];b.answer='';b.wait=1.08;
      f.posture=max(f.posture,59);
      const inward=clamp((f.x*sin(a)-f.z*cos(a))/RADIUS);
      this.dodge(f,-sin(a)*(.96-inward)+cos(a)*b.side*.76,cos(a)*(.96-inward)+sin(a)*b.side*.76);
      this.emit('pressure',f);
      return;
    }
    if(b.answer && b.wait<=0){
      const reply=b.answer;
      b.answer='';
      if(dist<2.464) {
        this.attack(f,reply,a);
        b.follow=angry && this.level && rnd()<.56?['axe']:[];
        b.wait=(1.83+b.follow.length*.69)*r.wait;
        return;
      }
    }
    if(!o.swing || o.spent || b.response?.id!==o.serial)b.response=null;
    if (dist < 3.6 && o.swing && !o.spent && o.serial !== b.seen && !o.swing.counter) {
      b.seen = o.serial;
      const pressure = clamp((b.pressure-.45)/2.67) * [0,.89,1][this.level];
      const chance = clamp(r.defense + f.hitChain * .187 + (angry ? .06 : 0) + .383*pressure,0,.98);
      const roll = rnd();
      if (roll < chance) {
        const doParry = roll < r.parry+pressure*.565 && f.guardCd <= 0;
        const sideStep = !doParry && this.level && (o.swing.heavy || pressure>.423)
          && roll > chance * (.76-pressure*.208) && f.dodgeCd <= 0;
        b.response = {id:o.serial, at:doParry ? o.swing.hit - .081 : sideStep ? o.swing.hit - .175 : .12 + rnd() * .078, doParry, sideStep};
      }
    }
    const move = b.response;
    if (move && o.swing && o.serial === move.id && o.time >= move.at && !o.spent) {
      b.response = null;
      if (move.sideStep) {
        this.dodge(f,cos(a)*b.side,sin(a)*b.side);
        b.wait = .57;
        b.answer='back';
        return;
      }
      this.guard(f,move.doParry);
      b.defend = max(.23, o.swing.hit - o.time + .17);
      b.wait = max(b.wait, b.defend + .09);
    }
    if (f.act === 'guard' && b.defend <= 0) this.set(f,'idle');
    if (b.wait <= 0 && dist < (b.plan ? 5.02 : 2.73) && f.act === 'idle' && !b.response) {
      let name;
      const roll = rnd();
      if (dist > 3.02) name = roll < .62 ? 'pierce' : 'rush';
      else if (b.pressure>=2 && this.level && rnd()<.68) name = 'reap';
      else if (b.plan === 0) name = 'slash';
      else if (o.act === 'guard' && o.time > .65) name = roll < .6 ? 'reap' : 'pierce';
      else if (roll < .27) name = 'axe';
      else if (roll < .5) name = 'reap';
      else if (roll < .62) name = 'pierce';
      else name = 'slash';
      if (b.last === name && dist < 2.8) name = name === 'slash' ? 'axe' : 'slash';
      b.follow = [];
      if (name === 'slash' && (angry || (b.plan && rnd() < .64))) {
        b.follow.push('back');
        if (angry && this.level && rnd() < .56) b.follow.push(rnd() < .45 ? 'reap' : 'axe');
      }
      b.plan++;
      b.wait = (CUTS[name].duration + b.follow.length*.62) / r.tempo
        + (.86 + rnd() * .91) * r.wait * (angry ? .73 : 1);
      this.attack(f,name,a);
      return;
    }
    let forward = dist > 3.15 ? 1 : clamp((dist - 2.3) * .93,-.81,.9);
    let side = b.side * (dist < 3.12 ? .67 : .17);
    if ((b.wait < .29 || b.plan === 0) && dist > 2.25) { forward = .89; side *= .35; }
    // Steer back into the clearing instead of pacing against its edge.
    const bias = ease(5.3,7.36,hypot(f.x,f.z)) * .13;
    this.walk(f,forward*sin(a) + side*cos(a) - f.x*bias,
      -forward*cos(a) + side*sin(a) - f.z*bias,dt,f.act === 'guard' ? .51 : dist>3.15 ? 2.81 : 1.63);
  }
  tickActor(f, dt) {
    f.time += dt * f.scale;
    for (const field of ['guardCd','dodgeCd','recovery','opportunity','hurt','flash','comboTime']) f[field] = max(0,f[field] - dt);
    if (!f.comboTime) f.combo = 0;
    for (let i = f.buffer.length-1; i >= 0; i--) {
      if ((f.buffer[i].ttl -= dt) <= 0) f.buffer.splice(i,1);
    }
    if (f.duration && f.time >= f.duration) {
      if (f.act === 'broken') f.posture = 70;
      this.set(f,'idle');
    }
    if (!f.recovery && f.act === 'idle') f.posture = min(100,f.posture + 26 * dt);
    if (!f.hurt) f.hitChain = 0;
    f.x += f.pushX * dt;
    f.z += f.pushZ * dt;
    f.pushX *= exp(-dt*10);
    f.pushZ *= exp(-dt*10);
  }
  motion(f, o, dt) {
    f.walking = damp(f.walking,clamp(hypot(f.vx,f.vz) / 2.15),17,dt);
    if (f.act === 'dodge'||f.act==='roll') {
      const roll=f.act==='roll', swift=!f.id&&f.stance===2;
      const length=roll?3.054:swift?2.23:2.04, end=roll?.598:swift?.319:.367;
      const v = length * (ease(0,end,f.time) - ease(0,end,f.time-dt));
      f.x += f.stepX*v;
      f.z += f.stepZ*v;
      if ((f.id || this.locked)&&(!roll||f.time>.512)) f.yaw = turn(f.yaw,bearing(f,o),dt*8);
    }
    const s = f.swing;
    if (!s) return;
    const t = f.time - s.hit;
    if (t < (f.id ? -.245 : -.118) && (f.id || this.locked)) f.aim = bearing(f,o);
    if (t < .012) f.yaw = turn(f.yaw,f.aim,1-exp(-dt*27));
    if (!f.swished && t >= -.141) { f.swished = true; this.emit('swing',f); }
    if (!f.cued && (s.red || s.blue) && t >= -.598) { f.cued = true; this.emit('glint',f); }
    const step = s.step * ease(-min(s.hit,.19 + s.step*.035), .036, t);
    const amount = max(0,min(step - f.travel, distance(f,o) - (s.clip === 'thrust' || s.clip==='lunge' ? 1.35 : 1.16)));
    f.x += amount * sin(f.yaw);
    f.z -= amount * cos(f.yaw);
    f.travel = step;
  }
  separate() {
    const a = this.hero, b = this.foe;
    for (let i = 0; i < 3; i++) {
      for (const f of this.fighters) {
        const factor = RADIUS / max(RADIUS,hypot(f.x,f.z));
        f.x *= factor;
        f.z *= factor;
      }
      const dist = distance(a,b);
      if (dist >= .94) break;
      const yaw = bearing(a,b), gap = (.94 - dist)*.5;
      a.x -= sin(yaw)*gap; a.z += cos(yaw)*gap;
      b.x += sin(yaw)*gap; b.z -= cos(yaw)*gap;
    }
  }
  contact(f,o) {
    const s = f.swing;
    if (!s || f.spent) return false;
    const t = f.time - s.hit;
    if (t < 0 || t > s.active || distance(f,o) > s.reach) return false;
    // Each live swing tests a swept sector, not a sphere. Thrusts have a narrow line.
    const off = angle(bearing(f,o) - f.yaw);
    const side = ['right','sweep','rise'].includes(s.clip) ? -1 : 1;
    if (abs(off) > s.arc || (s.arc > .9 && off*side > .39 + t*11)) return false;
    f.spent = true;
    if (o.act==='roll' && o.time>=.041 && o.time<.481)return false;
    if (o.act === 'dodge' && o.time >= .016 && o.time < .294) {
      if (!o.id && o.time < (o.stance===2?.193:.167)) {
        o.opportunity = .58;
        o.energy = min(3,o.energy + .62);
        this.stats.dodges++;
        this.focus = .42;
        this.emit('perfect',o);
      }
      return false;
    }
    return true;
  }
  recoil(f,yaw,strength) {
    f.pushX = sin(yaw) * strength;
    f.pushZ = -cos(yaw) * strength;
  }
  stop(time,shock) {
    this.freeze = time;
    this.shock = shock;
  }
  breakGuard(f,o) {
    this.set(f,'broken',1.34);
    f.posture = 0;
    o.opportunity = 1.3;
    if (f.id) this.stats.breaks++;
    else this.mind.wait = .14;
    this.emit('break',f);
  }
  strike(f,o) {
    const s = f.swing, ai = !!f.id, judge = this.rules;
    const front = abs(angle(bearing(o,f)-o.yaw)) < 1.58;
    const block = o.act === 'guard' && front && !s.red;
    const parry = block && o.parry && o.time <= (ai ? judge.window+(o.stance===0?.018:0) : .12);
    const dir = bearing(f,o);
    if (ai) this.mind.defend = 0;
    if (parry) {
      this.stop(.099, .91);
      this.recoil(f,dir,-4.7);
      f.posture = max(0,f.posture - 41);
      f.recovery = 1.48;
      o.posture = min(100,o.posture + 23);
      o.energy = min(3,o.energy + 1);
      o.opportunity = .804;
      this.set(f,'repelled',ai?.89:.447);
      this.set(o,'deflect',.196);
      if (ai) {
        this.stats.parries++;
        this.focus = .323;
        this.mind.follow = [];
      } else {
        this.mind.answer='back';
        this.mind.wait=.237;
        this.mind.response=null;
      }
      this.emit('parry',o);
      if (!f.posture) this.breakGuard(f,o);
      return;
    }
    if (block && !s.blue) {
      this.stop(.063,.46);
      o.parry = false;
      o.posture = max(0,o.posture - s.impact*(ai?STANCES[o.stance].guard:1));
      o.recovery = 1.39;
      o.flash = .135;
      this.recoil(o,dir,s.heavy ? 4.7 : 2.6);
      this.recoil(f,dir,-1.49);
      if (!ai) {
        f.energy = min(3,f.energy + .12);
        this.mind.defend = .23;
        if(this.level && this.mind.pressure>=2.8 && o.posture>0){
          this.mind.answer='back';this.mind.wait=.155;
        }
      }
      this.emit('guard',o);
      if (!o.posture) this.breakGuard(o,f);
      return;
    }
    o.hp = max(0,o.hp - (this.lethal ? o.hp : Math.round(s.damage * (ai ? judge.power : 1))));
    o.hurt = .86;
    o.hitChain++;
    o.combo = 0;
    o.flash = .21;
    o.flashSide = s.clip === 'right' ? -1 : 1;
    if (o.act === 'broken') o.posture = 70;
    o.posture = max(8,o.posture - s.impact * .26);
    o.recovery = 1.56;
    o.opportunity = 0;
    this.recoil(o,dir,s.heavy || s.counter ? 6.2 : 3.08);
    f.energy = min(3, f.energy + (f.act === 'draw' ? .07 : .31));
    this.stop(s.counter || s.heavy ? .098 : .061, s.heavy ? .89 : .57);
    if (ai) this.stats.taken++;
    else {
      this.stats.hits++;
      this.mind.follow = [];
      this.mind.answer = '';
      this.mind.response = null;
      this.mind.wait = .48 + this.random()*.3;
      this.mind.defend = 0;
      f.comboTime = 1.02;
      this.stats.best = max(this.stats.best,++f.combo);
    }
    // Committed red cuts only yield to a killing blow. All other cuts can be interrupted.
    const armoured = o.swing && !o.spent && ((o.swing.red && o.cued)
      || (o.id && this.level && !s.heavy && !s.counter && o.swing.hit - o.time < .226));
    if (!armoured || o.hp <= 0) this.set(o,'hurt',s.counter || s.heavy ? .46 : .268);
    this.emit('hit',o,s);
    if (!o.hp) this.finish(f,o);
    else if (this.canBind() && o.hp<=.58*o.maxHP && this.bindDelay<0) this.bindDelay=.366;
  }
  canBind(){
    return !this.lethal && this.qteMode!=='off' && this.stats.clash===null && !this.bind;
  }
  startBind() {
    const a=this.hero,b=this.foe;
    if(!this.canBind() || this.state!=='fight')return;
    this.state='bind';
    this.phase=this.focus=this.freeze=0;
    this.bindDelay=-1;
    const yaw=bearing(a,b);
    this.bind={
      key:['light','guard','dodge'][floor(this.random()*3)],
      reveal:.376,
      window:this.qteMode==='long'?2.58:[1.73,1.34,1.035][this.level],
      start:this.fighters.map(f=>({x:f.x,z:f.z})),
      x:(a.x+b.x)/2,z:(a.z+b.z)/2,yaw, spark:0
    };
    for(const f of this.fighters) {
      this.set(f,'bind');
      f.yaw=yaw+f.id*PI;
      f.buffer.length=0;
      f.flash=f.pushX=f.pushZ=f.opportunity=f.walking=0;
      f.posture=max(31,f.posture);
    }
    Object.assign(this.mind,{response:null,follow:[],answer:'',defend:0,pressure:0});
    this.emit('bind',a);
  }
  tickBind(dt){
    const q=this.bind,t=this.phase;
    for(const f of this.fighters){
      f.time=t;
      const p=q.start[f.id], gap=(f.id===1?1:-1)*(.784+.009*sin(t*17));
      f.x=mix(p.x,q.x+gap*sin(q.yaw),ease(0,.223,t));
      f.z=mix(p.z,q.z-gap*cos(q.yaw),ease(0,.223,t));
    }
    if(t>=.184+q.spark*.231){
      this.emit('grind',this.hero,q.spark++);
    }
    if(t>=q.reveal && t-dt<q.reveal)this.emit('prompt',this.hero);
    if(t>q.window+q.reveal)this.releaseBind(false);
  }
  releaseBind(won){
    const {hero:a,foe:b}=this;
    this.bind=null;
    this.stats.clash=won;
    this.state='fight';this.phase=0;
    this.stop(.093,.83);
    this.focus=won?.377:.197;
    const loser=won?b:a, winner=won?a:b;
    this.recoil(loser,winner.yaw,won?5.15:3.4);
    this.set(winner,'deflect',.177);
    this.set(loser,'repelled',won?1.251:.59);
    loser.posture=max(18,loser.posture-38);
    this.mind.wait=won?1.473:.044;
    if(won){
      a.opportunity=1.166;
      a.energy=min(3,a.energy+.78);
      this.stats.breaks++;
      this.set(b,'broken',1.34);
      b.posture=0;
    } else this.mind.answer='back';
    this.emit('release',winner,won);
  }
  finish(winner,loser) {
    this.victor = winner;
    this.phase = 0;
    this.state = 'finish';
    this.clearInput();
    this.set(loser,'fall',1.88);
    this.stop(.138,1);
    this.focus = 0;
    this.emit('kill',winner);
  }
  tick(realDt) {
    if (this.freeze>0) { this.freeze -= realDt; return 0; }
    this.phase += realDt;
    this.focus = max(0,this.focus - realDt);
    const dt = realDt * (this.state === 'bind' ? .65 : this.state === 'finish' ? mix(.18,1,ease(.65,1.84,this.phase))
      : this.focus > 0 ? mix(.36,1,ease(.13,0,this.focus)) : 1);
    this.elapsed += dt;
    const a = this.hero, b = this.foe;
    if (this.state === 'intro' && this.phase >= 1.35) {
      this.state = 'fight';
      this.phase = 0;
      this.set(a,'idle'); this.set(b,'idle');
      this.emit('begin',a);
    }
    if (this.state==='bind') {
      this.stats.time+=realDt;
      this.tickBind(realDt);
    } else if (this.state === 'fight') {
      this.stats.time += realDt;
      this.tickActor(a,dt); this.tickActor(b,dt);
      this.player(dt); this.brain(dt);
      this.motion(a,b,dt); this.motion(b,a,dt);
      this.separate();
      const left = this.contact(a,b), right = this.contact(b,a);
      if (left && right && !b.swing.red) {
        if(this.canBind()){this.startBind();return dt;}
        this.stop(.10,.87);
        for (const f of this.fighters) {
          this.set(f,'repelled',.38);
          this.recoil(f,f.yaw,-4.7);
        }
        this.emit('clash',a);
      } else if (right) this.strike(b,a);
      else if (left) this.strike(a,b);
      if(this.bindDelay>=0 && this.state==='fight' && this.canBind()){
        this.bindDelay=max(0,this.bindDelay-dt);
        if(!this.bindDelay && distance(a,b)<2.68 &&
          !this.fighters.some(f=>['roll','dodge','hurt','broken','repelled'].includes(f.act)))this.startBind();
      }
    } else if (this.state === 'finish') {
      for (const f of this.fighters) {
        f.time += dt * f.scale;
        f.flash=max(0,f.flash-1.43*dt);
        f.walking *= exp(-dt*9);
        f.x += f.pushX*dt; f.z += f.pushZ*dt;
        f.pushX *= exp(-dt*10); f.pushZ *= exp(-dt*10);
        if (f === this.victor && f.swing && f.time >= f.duration) this.set(f,'salute',1.5);
      }
      if (this.phase > 3.55) { this.state = 'over'; this.emit('over',this.victor); }
    } else if (this.state !== 'over') {
      a.time += dt; b.time += dt;
    }
    return dt;
  }
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {Duel, CUTS, STANCES, DT, LEVELS, RADIUS, distance, bearing, angle};
}
