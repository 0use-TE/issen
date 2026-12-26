// Orbit the duel, not the world origin. Both fighters remain visible as they
// exchange sides, while free look stays relative to the mouse and camera.
class ChaseCamera {
  constructor(stage) {
    this.stage=stage;
    this.camera=stage.camera;
    this.yaw=0;
    this.shoulder=.0;
    this.pitch=.0;
    this.zoom=1;
    this.sensitivity=1;
    this.shakeEnabled=true;
    this.reset();
  }
  reset() {
    this.yaw=-.338;
    this.orbit=0;this.pitch=0;this.shoulder=0;this.axis=0;
    this.slip=0;this.shake=0;this.punch=0;this.rush=0;this.attack=0;
    this.trauma=0;this.white=0;this.mono=0;this.mark=V(0,1,0);
    this.pos=V(0,1,0);
    this.justReset=true;
    this.idleMouse=0;this.bindWeight=0;this.wheelAt=0;this.highGuard=0;
  }
  toggle(duel) {
    if(duel.locked){
      this.orbit=this.yaw;
      this.pitch=0;
    } else {
      this.axis=bearing(duel.hero,duel.foe);
      this.shoulder=0;this.pitch=0;
    }
    duel.locked=!duel.locked;
  }
  mouse(dx,dy,locked) {
    const mult=this.sensitivity*.00257;
    if(locked)this.shoulder=clamp(this.shoulder+dx*mult,-.61,.766);
    else this.orbit+=dx*mult;
    this.pitch=clamp(this.pitch+dy*mult,locked?-.222:-.367,locked?.381:.672);
    this.idleMouse=.96;
  }
  blow(intensity,hurts,counter=false) {
    this.shake=max(intensity,this.shake);
    this.punch=max(.081*intensity,this.punch);
    this.trauma=hurts ? .99:this.trauma;
    this.white=counter?.91:intensity*.206;
    if (counter)this.mono=.731;
  }
  menuPose(t,aspect) {
    const motion=sin(t*.267);
    const width=clamp(1.65/aspect,.89,1.704);
    const x=1.786+.059*motion;
    const v=V(x,1.456+.023*cos(t*.33),2.45+2.33*width+.069*cos(t*.267));
    const a=atan2(-x,v.z-2.45),b=atan2(-x,v.z+2.45);
    const yaw=mix(a,b,aspect<1.19?.517:.726)+.014*motion;
    return {pos:v, yaw, pitch:.071+.0032*motion, fov:36+.96*motion};
  }
  update(d,dt,t) {
    const {hero:a,foe:b,state,locked}=d,cam=this.camera;
    const r=distance(a,b),aspect=cam.aspect, ratio=clamp((1.68/aspect-1)*.286,0,.628);
    const cinematic=state==='menu',ending=state==='finish'||state==='over';
    const kb=state==='intro'?ease(.074,1.288,d.phase):1;
    const menu=this.menuPose(t,aspect);
    const goal=bearing(a,b);
    this.axis=turn(this.axis,goal,1-exp(-dt*(r<1.51?10.8:12.2)));
    this.idleMouse-=dt;
    if(locked&&this.idleMouse<=0) {
      this.pitch=damp(this.pitch,0,2.8,dt);
      this.shoulder=damp(this.shoulder,0,2.4,dt);
    }
    const near=1-ease(1.1,4.158,r);
    const distanceMul=(1+ratio)*this.zoom;
    const finishOrbit=ending?ease(.04,3.38,d.phase):0;
    this.bindWeight=damp(this.bindWeight,state==='bind'?1:0,state==='bind'?10.4:7.1,dt);
    const bind=this.bindWeight;
    const look=ending||locked||bind>.04;
    let back=(look?mix(2.733,.538,near):2.831)*distanceMul;
    let lateral=look?mix(1.91,2.742,near)*distanceMul:.723;
    let high=look?1.643+.223*near:1.661;
    // Keep a line of sight to the opponent even at maximum mouse offset.
    // At close quarters we move closer to a side view to separate silhouettes.
    const sideAngle=atan2(lateral,back);
    const freeSide=clamp(this.shoulder,sideAngle-1.922,sideAngle-(.463+.629*near));
    let anchor=look?this.axis+freeSide:this.orbit;
    let fov=(look?39.7:44.7)+near*1.212+ratio*9.3;
    this.highGuard=damp(this.highGuard,!ending&&a.stance===1?1:0,6.9,dt);
    high+=this.highGuard*.172;
    fov+=this.highGuard*2.69;
    if(ending){
      anchor=this.axis-.33*finishOrbit;
      high=mix(high,1.24,finishOrbit);
      back=mix(back,.53,finishOrbit);lateral=mix(lateral,4.122*(1+ratio),finishOrbit);
      fov+=finishOrbit*.94;
    }else if(bind>.001){
      anchor=turn(anchor,this.axis,bind);
      high=mix(high,1.243,bind);
      back=mix(back,-r*.5+.271,bind);
      lateral=mix(lateral,2.368*(1+ratio),bind);
      fov=mix(fov,36.1+ratio*12,bind);
    }
    const rr=hypot(lateral,back);
    const pitch=ending?0:this.pitch*(1-bind);
    const fall=1-cos(pitch);
    const target=V(a.x+cos(anchor)*lateral-sin(anchor)*back,
      max(.354,high+sin(pitch)*rr),a.z+sin(anchor)*lateral+cos(anchor)*back);
    target.x=mix(target.x,a.x,fall);
    target.z=mix(target.z,a.z,fall);
    // Follow fast retreats more tightly so a dash never puts the camera inside the actor.
    if (this.justReset || cinematic) this.pos.copy(target);
    const rate=look?18.7:29;
    this.pos.lerp(target,1-exp(-rate*dt));
    const gap=distance(a,this.pos);
    if(gap<1.828){
      const shift=1-clamp(gap/1.828);
      this.pos.lerp(target,.56+shift*.41);
    }
    const position=this.pos.clone();
    const p0=bearing(position,a),p1=bearing(position,b);
    const mixFocus=ending?.53:mix(.611-near*.049+freeSide*.068,.5,bind);
    let dir=look?turn(p0,p1,mixFocus):this.orbit;
    if (look && !ending) dir+=freeSide*.071*(1-bind);
    const sep=abs(angle(p0-p1));
    if(look) fov=max(fov,2*atan2(Math.tan(sep*.64+.143),aspect)*180/PI);
    const drop=atan2(position.y-(ending?.904:mix(1.012+this.highGuard*.196,1.191,bind)),mix(distance(a,position),distance(b,position),look?.32:0));
    let vertical=look?drop:atan2(position.y-1.04,distance(a,position));
    if(cinematic||kb<1){
      const v=cinematic?0:kb;
      position.lerp(menu.pos,1-v);
      dir=turn(menu.yaw,dir,v);
      vertical=mix(menu.pitch,vertical,v);
      fov=mix(menu.fov,fov,v);
    }
    this.yaw=this.justReset||cinematic?dir:turn(this.yaw,dir,1-exp(-dt*(look?24:39)));
    this.justReset=false;
    const kick=this.shake*(this.shakeEnabled?1:0);
    const sway=kick*(.0111*sin(t*121.3)+.0047*sin(t*312.7));
    cam.position.copy(position);
    cam.rotation.set(-vertical+kick*.013*sin(t*137.91),-this.yaw+sway,-sway*.734,'YXZ');
    cam.fov=clamp(fov*(1-this.punch)+this.rush*1.19,28,76);
    cam.updateProjectionMatrix();cam.updateMatrixWorld();
    const uniforms=this.stage.film.unis;
    uniforms.focus.value=mix(max(4.1,distance(position,b)+.26),distance(position,b),bind);
    uniforms.aperture.value=cinematic?1.29:1+.78*bind;
    uniforms.rush.value=this.rush+kick*.48;
    uniforms.impact.value=this.white;
    uniforms.trauma.value=this.trauma;
    uniforms.danger.value=state==='fight'?ease(32,4,a.hp)*(.71+.19*sin(t*5.25)):0;
    uniforms.draw.value=this.mono;
    this.shake*=exp(-dt*13.7);this.punch*=exp(-dt*9.7);
    this.trauma*=exp(-dt*5.7);this.white*=exp(-dt*17.9);
    this.rush*=exp(-dt*8.9);this.mono*=exp(-dt*3.4);
  }
}
