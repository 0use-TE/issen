// A history of the blade endpoints in world space, sampled at simulation rate.
// Fast cuts draw a curved sheet even at low display frame rates.
class SlashTrace {
  constructor(stage) {
    const count=22;
    this.points=Array.from({length:count},()=>({h:V(),t:V(),age:1}));
    const idx=[],p=[],uv=[];
    for(let j=0;j<count;j++) for(let i=0;i<3;i++) {
      const n=j*3+i;
      p.push(0,0,0);uv.push(i*.5,j/(count-1));
      if(i&&j)idx.push(n-4,n-3,n,n,n-1,n-4);
    }
    this.geo=buffer({position:[p,3],uv:[uv,2]},idx);
    this.geo.attributes.position.setUsage(T.DynamicDrawUsage);
    this.uniforms={strength:{value:0},tint:{value:V(1,.9,.7)}};
    this.ribbon=mesh(stage.scene,this.geo,new T.ShaderMaterial({
      uniforms:this.uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
      blending:T.AdditiveBlending,
      vertexShader:`varying vec2 tc;void main(){
        tc=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
      fragmentShader:`uniform float strength; uniform vec3 tint; varying vec2 tc;
        void main(){
          float blade=smoothstep(.03,.91,tc.x);
          float rim=pow(max(0.,1.-abs(tc.x-.964)*36.),2.);
          float w=(.18*blade+rim*.69+pow(tc.x,7.)*.232);
          gl_FragColor=vec4(tint,w*strength*pow(1.-tc.y,1.56));
        }`
    }),13);
    this.length=0;
  }
  sample(puppet,f,dt) {
    const s=f.swing,t=f.time-(s?.hit||0);
    const live=s&&t>-.125&&t<.163;
    if(!dt)return;
    if(live&&this.serial!==f.serial){this.length=0;this.serial=f.serial;}
    for(let j=0;j<this.length;j++)this.points[j].age+=dt;
    while(this.length&&this.points[this.length-1].age>.146)this.length--;
    if(!live)return;
    const point=this.points.pop();this.points.unshift(point);
    point.h.copy(puppet.hilt);point.t.copy(puppet.tip);
    point.age=0;
    this.length=min(this.points.length,this.length+1);
    this.power=s.heavy||s.counter?.98:.71;
    this.uniforms.tint.value.set(...(s.red?[1,.27,.091]:s.blue?[.398,.84,1]:f.id?[1,.89,.63]:[.81,.92,1]));
  }
  render() {
    this.ribbon.visible=this.length>=2;
    if(!this.ribbon.visible)return;
    const {position:p,uv}=this.geo.attributes;
    for(let j=0;j<this.length;j++){
      const {h,t,age}=this.points[j];
      for(let k=0;k<3;k++){
        const b=[.19,.756,1][k];
        p.setXYZ(j*3+k,mix(h.x,t.x,b),mix(h.y,t.y,b),mix(h.z,t.z,b));
        uv.setY(j*3+k,clamp(age/.147));
      }
    }
    this.uniforms.strength.value=this.power*(1-this.points[0].age/.151);
    p.needsUpdate=uv.needsUpdate=true;
    this.geo.setDrawRange(0,(this.length-1)*12);
  }
}

function softSpot() {
  return canvasTexture(256,256,c=>{
    const g=c.createRadialGradient(128,128,0,128,128,127);
    g.addColorStop(0,'#ffffffff');g.addColorStop(.088,'#ffffffda');
    g.addColorStop(.232,'#ffffff58');g.addColorStop(.567,'#ffffff16');g.addColorStop(1,'#ffffff00');
    c.fillStyle=g;c.fillRect(0,0,256,256);
  });
}
function gleam() {
  return canvasTexture(512,256,c=>{
    c.translate(256,128);
    const star=(x,y,a,alpha)=>{
      c.save();c.rotate(a);c.scale(x,y);c.globalAlpha=alpha;
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,'#fff');g.addColorStop(.097,'#fff');g.addColorStop(.47,'#ffffff77');g.addColorStop(1,'#ffffff00');
      c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
    };
    star(244,5,-.167,1);star(168,5,1.163,.77);star(146,95,0,.96);star(57,49,0,1);
  });
}
class Motions {
  constructor(stage) {
    this.stage=stage;
    this.traces=[new SlashTrace(stage),new SlashTrace(stage)];
    this.dot=softSpot();
    this.star=gleam();
    this.flares=[];
    this.tells=[this.glow(this.star),this.glow(this.dot)];
    this.light=this.glow(this.dot);
    this.light.visible=false;
    this.jets=this.cloud(326,true);
    this.drops=this.cloud(196,false);
    this.rng=randomStream(48751);
    this.dust();
    for(const [a,r] of [[-.78,8.832],[.348,8.63],[1.395,9.19],[2.367,8.59],[-1.863,9.735],[-2.562,9.09]]) {
      const glow=this.glow(this.dot);
      glow.material.color.setHex(0xff8637);
      glow.position.set((r-.29)*sin(a),1.24,-(r-.29)*cos(a));
      glow.scale.setScalar(.92);
      glow.material.opacity=.36;
      this.flares.push(glow);
    }
  }
  glow(map) {
    const mat=new T.SpriteMaterial({map,blending:T.AdditiveBlending,depthWrite:false,transparent:true});
    const m=new T.Sprite(mat);
    m.renderOrder=15;
    this.stage.scene.add(m);
    return m;
  }
  cloud(n,additive){
    const p=new Float32Array(n*12),color=new Float32Array(n*16),uv=[],idx=[];
    const particles=[];
    for(let i=0;i<n;i++){
      const j=i*4;
      uv.push(0,0,1,0,0,1,1,1);
      idx.push(j,j+1,j+2,j+1,j+3,j+2);
      particles.push({p:V(),v:V(),t:0,life:0});
    }
    const geo=buffer({position:[p,3],colour:[color,4],uv:[uv,2]},idx);
    geo.attributes.position.setUsage(T.DynamicDrawUsage);
    geo.attributes.colour.setUsage(T.DynamicDrawUsage);
    const m=mesh(this.stage.scene,geo,new T.ShaderMaterial({
      blending:additive ? T.AdditiveBlending:T.NormalBlending,side:T.DoubleSide,
      transparent:true,depthWrite:false,forceSinglePass:true,
      vertexShader:`attribute vec4 colour;varying vec2 tc;varying vec4 tint;
        void main(){tc=uv;tint=colour;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 tc;varying vec4 tint;
        void main(){
          vec2 t=tc*2.-1.;float b=clamp(1.-dot(t,t),0.,1.);
          gl_FragColor=vec4(tint.rgb,tint.a*b);
        }`
    }),additive?17:16);
    m.visible=false;
    return {particles,geo,cursor:0,m};
  }
  jet(additive,origin,vel,colour,size,life,drag,gravity,stretch,opacity=1) {
    const pack=additive?this.jets:this.drops;
    const p=pack.particles[pack.cursor++%pack.particles.length];
    p.p.copy(origin);p.v.copy(vel);
    Object.assign(p,{colour,size,life,t:life,drag,gravity,stretch,opacity});
  }
  burst(where,kind,hero,force=1) {
    const rng=this.rng,blood=kind==='hit',big=kind!=='guard';
    const shock=big?1:.6;
    if(!blood){
      this.light.position.copy(where);this.light.visible=true;
      this.light.scale.setScalar(big?1.63:.92);
      this.light.material.color.setHex(big?0xffaa50:0xf59337);
      this.light.material.opacity=1;
    }
    const count=blood?51:big?112:43;
    for(let i=0;i<count;i++){
      const a=rng()*TAU,v=(.634+7.5*rng()**1.5)*shock*force;
      const speed=V(v*cos(a)+.622,v*sin(a)+.88,(rng()-.5)*v*1.72);
      let colour;
      if(blood) {
        colour=i%4?[.29,.015,.009]:[.057,.018,.017];
        speed.multiplyScalar(.73);
        speed.x+=(hero?-1:1)*1.37;
      }else colour=i%3?[1,.31+rng()*.43,.064]:[1,.81,.51];
      this.jet(!blood,where,speed,colour,blood?.011+rng()*.026:.0025+rng()*.0062,
        .174+rng()*(big?.572:.31),blood?1.52:2.13,10.52,blood?.018:.018,blood?.931:1.7);
      if(!blood&&i%6===0)this.jet(true,where,speed,[1,.26,.025],.028,.29,2.13,10,.017,.47);
    }
  }
  step(f,hard) {
    const rng=this.rng,index=floor(f.stride/PI)%2;
    const source=this.stage.actors[f.id].feet[index];
    const n=hard?29:6;
    for(let i=0;i<n;i++){
      const p=V(f.x+(rng()-.5)*.48,.029,f.z+(rng()-.5)*.44);
      if(!hard)p.copy(source);
      const vel=V(-f.vx*.226+(rng()-.5)*1.8,rng()*(hard?1.94:.743),-f.vz*.23+(rng()-.5)*1.9);
      const spray=i%4!==0;
      this.jet(spray,p,vel,spray?[.89,.746,.534]:[.31,.257,.201],spray?.016:.139+rng()*.121,
        .131+.182*rng(),2.96,spray?7.392:1.86,.016,spray?.64:.29);
    }
  }
  dust(){
    const pos=[],phase=[];
    for(let i=0;i<470;i++){
      pos.push(this.rng()*24-12,this.rng()*4.8,this.rng()*24-12);
      phase.push(this.rng()*TAU,this.rng());
    }
    const g=buffer({position:[pos,3],phase:[phase,2]});
    const m=new T.Points(g,new T.ShaderMaterial({
      uniforms:this.stage.shared,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:variation+`
        attribute vec2 phase;varying float intensity;
        void main(){
          vec3 p=position;
          p.x=mod(p.x+12.-clock*(.42+.84*phase.y)+sin(phase.x+clock*.9),24.)-12.;
          p.y+=.32*sin(clock*1.1+phase.x)+.05*sin(clock*4.27+phase.x);
          vec4 v=viewMatrix*vec4(p,1.);
          float r=.58+.397*sin(clock+phase.x);
          intensity=r*(.29+.644*phase.y);
          gl_PointSize=clamp((9.+10.*phase.y)/max(-v.z,.1),1.,11.);
          gl_Position=projectionMatrix*v;
        }`,
      fragmentShader:`varying float intensity;void main(){
        float a=max(0.,1.-length(gl_PointCoord-.5)*2.);
        gl_FragColor=vec4(1.,.874,.653,intensity*a);
      }`
    }));
    m.frustumCulled=false;m.renderOrder=11;this.stage.scene.add(m);
  }
  sample(d,dt) {
    for(let i=0;i<2;i++)this.traces[i].sample(this.stage.actors[i],d.fighters[i],dt);
  }
  render(d,dt){
    const {foe:f}=d;
    for(const glow of this.flares)glow.visible=glow.position.distanceTo(this.stage.camera.position)>2.76;
    for (const trace of this.traces) trace.render();
    for (const pack of [this.jets,this.drops]) {
      const p=pack.geo.attributes.position,c=pack.geo.attributes.colour;
      let k=0;
      const eye=this.stage.camera.position;
      const edge=V(),s=V(),u=V();
      for(const a of pack.particles){
        if(a.t<=0)continue;
        const t=a.t/a.life;
        const w=a.size*sqrt(t);
        a.p.addScaledVector(a.v,dt);
        a.v.y-=dt*a.gravity;a.v.multiplyScalar(exp(-dt*a.drag));
        a.t-=dt;
        if(a.p.y<.015){a.p.y=.015;a.v.y=abs(a.v.y)*.39;}
        edge.copy(eye).sub(a.p);
        s.crossVectors(edge,a.v).normalize().multiplyScalar(w);
        u.crossVectors(s,edge).normalize().multiplyScalar(w+a.stretch*a.v.length());
        for(let j=0;j<4;j++){
          const m=j%2?1:-1,n=j>1?1:-1;
          p.setXYZ(k,a.p.x+m*s.x+n*u.x,a.p.y+m*s.y+n*u.y,a.p.z+m*s.z+n*u.z);
          c.setXYZW(k,...a.colour,a.opacity*sqrt(t));
          k++;
        }
      }
      pack.m.visible=k>0;
      pack.geo.setDrawRange(0,k*1.5);
      p.needsUpdate=c.needsUpdate=true;
    }
    if(this.light.visible){
      this.light.material.opacity*=exp(-dt*13);
      this.light.visible=this.light.material.opacity>.014;
    }
    const active=!!(f.swing&&f.cued&&!f.spent&&f.time<f.swing.hit);
    this.tells.forEach((m,i)=>{
      m.visible=active;
      if(!active)return;
      const o=this.stage.actors[1];
      m.position.copy(o.hilt).lerp(o.tip,.582);
      m.position.lerp(this.stage.camera.position,.046);
      const pulse=.793+.23*sin(f.time*24.3);
      m.material.color.setHex(i?0xffffff:f.swing.red?0xff1205:0x35c3ff);
      m.scale.setScalar(pulse*(i?.38:1.16));
      m.material.opacity=pulse;
    });
  }
  clear(){
    this.jets.particles.forEach(p=>p.t=0);
    this.drops.particles.forEach(p=>p.t=0);
    this.traces.forEach(t=>t.length=0);
    this.light.visible=false;
    this.tells.forEach(s=>s.visible=false);
  }
}
