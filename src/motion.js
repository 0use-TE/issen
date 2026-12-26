// Clip channels: hips Y/Z, spine pitch/twist/roll, guard XYZ, blade azimuth,
// elevation, edge rotation, lead-foot extension and lateral body weight.
const REST = [.836,0,-.183,-.18,.017, .227,1.001,-.403, .245,.354,2.47,.086,0];
const STANCE_REST=[
  REST,
  [.895,.047,.043,-.41,.054, .196,1.797,-.217,-.184,2.731,3.02,-.035,-.011],
  [.727,-.043,-.282,-.572,-.067, .313,.779,-.368,.428,-.482,2.13,.153,.077],
  [.793,.043,-.193,-.947,.085,.381,.991,-.005,2.731,-.208,1.829,-.166,.041]
];
const TRACKS = {
  right:[
    [.876,.078,.018,-.91,.135, .395,1.47,-.124, 1.63,.83,2.21,-.04,.057],
    [.776,-.142,-.283,.59,-.086, .015,1.215,-.69, .12,.05,2.16,.245,.02],
    [.766,-.11,-.248,1.02,-.09, -.371,.853,-.39, -1.31,-.64,1.89,.2,-.05]],
  left:[
    [.816,.054,-.094,.97,-.135, -.342,1.13,-.138, -1.79,-.62,-1.93,-.055,-.048],
    [.758,-.164,-.267,-.47,.062, .022,1.035,-.71, -.12,.062,-1.99,.24,0],
    [.841,-.048,-.027,-.93,.16, .391,1.48,-.215, 1.63,.66,-1.86,.115,.066]],
  over:[
    [.914,.109,.097,-.32,.037, .103,1.895,-.084, .2,2.61,3.1,-.083,.016],
    [.718,-.19,-.411,.22,-.04, .033,1.21,-.746, .025,.008,3.09,.265,.012],
    [.663,-.17,-.551,.38,-.037, -.06,.624,-.585, -.17,-.45,3.09,.23,0]],
  sweep:[
    [.632,.065,-.26,-1.036,.045, .42,.802,-.123, 2.32,-.35,1.52,.026,.086],
    [.675,-.135,-.242,.391,-.133, .02,.845,-.738, .038,.07,1.53,.231,0],
    [.773,-.042,-.158,1.13,-.044, -.42,1.23,-.164, -2.13,.21,1.63,.183,-.08]],
  draw:[
    [.643,.106,-.354,.782,-.08, -.208,.831,-.191, -2.91,-.251,-1.66,.104,-.094],
    [.685,-.162,-.392,.02,.078, .064,.95,-.734, -.11,.141,-1.65,.356,.018],
    [.689,-.098,-.306,-1.055,.12, .491,1.32,-.226, 1.69,.176,-1.36,.308,.084]],
  thrust:[
    [.757,.093,-.15,-.67,.017, .306,1.267,-.127, -.143,.08,1.693,-.064,.042],
    [.713,-.183,-.378,.39,.04, .081,1.126,-.82, -.039,.02,1.68,.308,.063],
    [.71,-.154,-.333,.44,.037, .081,1.182,-.82, -.031,.03,1.68,.286,.067]],
  rise:[
    [.687,.009,-.286,-.873,.056, .362,.754,-.164,1.593,-.466,1.06,.028,.079],
    [.72,-.164,-.276,.22,-.113, .041,.985,-.717,.08,.236,1.07,.236,.036],
    [.833,-.083,-.052,1.011,-.102, -.344,1.443,-.264,-1.518,.85,1.134,.147,-.064]],
  low:[
    [.804,.044,.031,.887,-.11, -.391,1.31,-.168,-1.797,.56,-2.136,-.014,-.052],
    [.713,-.101,-.394,-.061,.127, -.046,.892,-.667,-.154,-.081,-2.407,.244,-.048],
    [.665,-.039,-.27,-.97,.094, .389,.719,-.188,1.538,-.321,-2.32,.135,.079]],
  lunge:[
    [.715,.159,-.087,-1.101,.046, .343,1.221,.054, .249,.1,1.575,-.192,.058],
    [.668,-.234,-.562,.493,.094, .057,1.135,-.923, -.036,.025,1.68,.409,.088],
    [.633,-.238,-.628,.581,.097, .024,1.06,-.974, -.026,.027,1.68,.421,.1]],
};
const blendPose=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
const GUARD = [.792,.029,-.198,-.148,-.04, .313,1.223,-.481,-1.035,.942,2.713,.039,-.017];
const KNEEL = [.354,.15,-.51,.58,.14, .243,.548,-.446,.77,-.44,2.18,-.126,.042];
function getPose(f,time,close=0) {
  const t=f.time, p=clamp(t/max(.01,f.duration)), breathe=sin(time*2.51+f.id*2);
  const pose=STANCE_REST[f.stance].slice();
  if (f.id) {
    pose[0]+=.035; pose[3]=.48; pose[5]=.149; pose[6]=1.037; pose[7]=-.46;
    pose[8]=.35; pose[9]=.39;
  }
  // At grappling distance bring the point up and shorten the guard. Otherwise
  // the resting blades would extend into the other fighter's body between cuts.
  if(f.id||f.stance===0){
    pose[5]=mix(pose[5],.187,close);
    pose[6]=mix(pose[6],1.041,close);
    pose[7]=mix(pose[7],-.367,close);
    pose[8]=mix(pose[8],f.id?.229:.156,close);
    pose[9]=mix(pose[9],1.034,close);
  }
  pose[0]+=.008*breathe;pose[2]+=.013*breathe;pose[6]+=.013*breathe;pose[9]+=.031*breathe;
  if (f.swing) {
    const s=f.swing,[pre,contact,through]=TRACKS[s.clip], d=t-s.hit;
    const thrust=s.clip==='thrust'||s.clip==='lunge';
    const wind = thrust ? .132 : s.heavy ? .167 : min(.127,s.hit*.624);
    const end = thrust ? .082 : s.hit<.183?.098:.137;
    const prePose=pre.slice();
    if (f.id && d < -wind) {
      prePose[0]-=.039*ease(.35,1,t/s.hit);
      prePose[9]+=.102*ease(.21,.93,t/s.hit);
    }
    if (d< -wind) return blendPose(pose,prePose,ease(0,(s.hit-wind)*.78,t));
    // Tangential speed peaks at contact. Both hands remain pinned to the hilt.
    if (d<0) return blendPose(prePose,contact,1-sin(-d/wind*PI*.5));
    if (d<end) return blendPose(contact,through,sin(d/end*PI*.5));
    return blendPose(through,pose,ease(end+.045,s.duration-s.hit+.005,d));
  }
  switch(f.act) {
    case 'watch': return [.891+.005*breathe,.015,-.097+.017*breathe,-.406,.041,
      .334,.811+.01*breathe,-.183,.905,-.323+.018*breathe,2.708,.028,.061];
    case 'guard': {
      const hold=GUARD.slice();hold[1]+=f.flash*.55;hold[2]+=f.flash*1.72;hold[7]+=f.flash*.82;
      return hold;
    }
    case 'deflect': return blendPose(GUARD,[.802,-.045,-.076,.7,-.112,-.313,1.428,-.375,-1.53,1.21,2,.111,-.064],ease(0,.7,p));
    case 'hurt':
    case 'repelled': {
      const big=f.act==='repelled';
      return blendPose(pose,[.788,.131,.28,.68*f.flashSide,.22*f.flashSide,
        big?-.354:.27,big?1.59:1.38,-.217,big?-1.38:1.19,big?1.27:.66,2.1,.012,-.07], 1-ease(.27,1,p));
    }
    case 'broken':return blendPose([.583,.058,-.591,.56,-.254,.147,.482,-.52,
      .89,-.39,1.15,.131,.115],pose,ease(.77,1,p));
    case 'bind':{
      const strain=.012*sin(t*17);
      return [.762+strain,-.04,-.207+strain,-.153,-.107, .19,1.016+strain,-.397,
        -.454,.758+.027*sin(t*16),2.157,.143,.048];
    }
    case 'roll':{
      const tuck=ease(0,.245,p)*(1-ease(.742,1,p));
      const x=f.stepX*cos(f.yaw)+f.stepZ*sin(f.yaw);
      const z=-f.stepX*sin(f.yaw)+f.stepZ*cos(f.yaw);
      let a=atan2(-z,-x);
      if(a<-.43)a+=PI;
      return blendPose(pose,[.504,.02,-1.204,-.221,.06,.161,.68,-.388,
        a,.022,2.776,-.034,.016],tuck);
    }
    case 'dodge':{
      const x=f.stepX*cos(f.yaw)+f.stepZ*sin(f.yaw),z=-f.stepX*sin(f.yaw)+f.stepZ*cos(f.yaw);
      return blendPose(pose,[.609,.046,-.49+.2*z,.52,-x*.39,.293,.677,-.277,
        .928,-.283,2.06,.171,.135*x],sin(PI*pow(p,.76))**.7);
    }
    case 'mend': return blendPose(pose,[.716,.072,-.4,.05,.077,.28,.805,-.255,.983,-.42,2.71,.101,0],sin(PI*p));
    case 'ready': {
      const a=[.928,.025,-.044,.043,0,-.122,1.021,-.17,-2.92,-.31,-1.41,-.111,0];
      const b=[.814,.075,-.112,-.531,.09,.507,1.262,-.297,1.51,.138,1.68,.086,.041];
      return p<.53 ? blendPose(a,b,ease(.245,.53,p)) : blendPose(b,pose,ease(.58,1,p));
    }
    case 'fall':return blendPose(blendPose([.811,.08,.273,.935,-.124,.227,1.191,-.09,.682,.023,1.71,0,-.057],
      KNEEL,ease(.076,.44,p)),[.218,.023,-1.44,.1,-.151,.332,.118,-.741,1.28,-.049,1.75,0,0],ease(.58,.976,p));
    case 'salute':return blendPose(pose,[.919,0,-.104,-.086,.034,.336,.864,-.122,1.066,-.542,2.43,-.112,.03],ease(.05,.84,p));
  }
  return pose;
}

function solveJoint(base,end,pole,a,b) {
  const forward=end.clone().sub(base);
  const dist=max(.0001,forward.length());
  forward.multiplyScalar(1/dist);
  const along=(a*a-b*b+dist*dist)/(2*dist);
  const bend=sqrt(max(.00009,a*a-along*along));
  pole.addScaledVector(forward,-pole.dot(forward)).normalize();
  return base.clone().addScaledVector(forward,along).addScaledVector(pole,bend);
}

class Puppet {
  constructor(id,stage) {
    this.id=id;
    this.palette=Array.from({length:N_BONES},mat4);
    this.local=Array.from({length:N_BONES},mat4);
    this.hilt=V();this.tip=V();this.feet=[V(),V()];
    this.yaw=0;
    this.current=null;
    this.actor=null;
    this.geo=sew(id);
    this.material=stage.actorMaterial(this.palette);
    this.skin=mesh(stage.scene,this.geo,this.material,1);
    this.cast=mesh(stage.casters,this.geo,stage.actorMaterial(this.palette,true));
    this.cast.material.uniforms.bladeOut=this.material.uniforms.bladeOut;
    const armor=mountArmor(id,stage.textures.armor);
    this.plate=stage.actorMaterial(this.palette,false,id);
    this.plate.uniforms.flash=this.material.uniforms.flash;
    this.armor=mesh(stage.scene,armor,this.plate,1);
    this.armorCast=mesh(stage.casters,armor,stage.actorMaterial(this.palette,true,id));
    this.fine=armor;
    this.stage=stage;
    this.trim=mountArmor(id,stage.textures.armor.proxy);
    this.root=mat4();
    this.sway=0;
  }
  detail(quick,full) {
    if(quick&&!this.basic){
      this.simple=sew(this.id,true);
      this.basic=this.stage.actorMaterial(this.palette,false,null,true);
      this.basicPlate=this.stage.actorMaterial(this.palette,false,this.id,true);
      this.basic.uniforms.bladeOut=this.material.uniforms.bladeOut;
      this.basic.uniforms.flash=this.basicPlate.uniforms.flash=this.material.uniforms.flash;
    }
    this.skin.geometry=quick?this.simple:this.geo;
    this.skin.material=quick?this.basic:this.material;
    this.armor.geometry=quick?this.trim:this.fine;
    this.armor.material=quick?this.basicPlate:this.plate;
    this.cast.geometry=this.skin.geometry;
    this.armorCast.geometry=full?this.armor.geometry:this.trim;
  }
  update(f,time,dt,range=5) {
    const B=BONE, p=this.local;
    if (this.actor!==f) {
      this.actor=f;this.current=null;this.serial=-1;this.blend=0;
      this.yaw=f.yaw;this.walkX=0;this.walkZ=0;this.sway=0;this.close=0;
    }
    if (this.serial!==f.serial) {
      this.from=this.current;
      this.serial=f.serial;this.blend=0;
      this.blendTime=f.act==='hurt' || f.act==='deflect' ? .056 : f.act==='idle' ? .143 : f.swing?.counter ? .04 : f.swing ? .073 : .092;
    }
    this.close=damp(this.close,1-ease(1.099,2.15,range),16,dt);
    const target=getPose(f,time,this.close);
    this.blend+=dt;
    this.current=this.from && this.blend<this.blendTime ? blendPose(this.from,target,smooth(this.blend/this.blendTime)) : target;
    let [height,z,pitch,twist,roll,xh,yh,zh,az,el,spin,extension,shift]=this.current;
    this.yaw=turn(this.yaw,f.yaw,1-exp(-dt*32));
    const rootQ=rotation(0,-this.yaw);
    this.root.compose(V(f.x,0,f.z),rootQ,one);
    const fall=f.act==='fall' ? ease(.04,.46,f.time/f.duration) : 0;
    const landing=f.act==='fall' ? ease(.59,.98,f.time/f.duration) : 0;
    const walk=f.walking, w=f.stride;
    if (hypot(f.vx,f.vz)>.06) {
      const speed=hypot(f.vx,f.vz);
      this.walkX=damp(this.walkX,(f.vx*cos(this.yaw)+f.vz*sin(this.yaw))/speed,21,dt);
      this.walkZ=damp(this.walkZ,(-f.vx*sin(this.yaw)+f.vz*cos(this.yaw))/speed,21,dt);
    }
    const bob=(.023*abs(cos(w))-.037)*walk;
    shift+=.031*sin(w)*walk;
    twist+=.097*sin(w)*walk;
    roll-=.055*walk*this.walkX;
    pitch+=.093*walk*this.walkZ;
    height+=bob;yh+=bob;
    this.sway=damp(this.sway,twist,7,dt);
    const hip=V(shift,height,z);
    const put=(index,where,q,scale=one)=>p[index].compose(where,q,scale);
    const limb=(index,a,b,length)=>{
      const d=b.clone().sub(a);
      const ratio=d.length()/length;
      const q=new T.Quaternion().setFromUnitVectors(down,d.normalize());
      put(index,a,q,V(1,ratio,1));return q;
    };
    const hipQ=rotation(pitch*.19,twist*.36,roll*.41);
    put(B.hip,hip,hipQ);
    const torsoQ=rotation(pitch,twist,roll,'ZXY');
    put(B.spine,hip,torsoQ);
    const neck=V(0,.562,-.014).applyMatrix4(p[B.spine]);
    put(B.head,neck,rotation(-.087+pitch*.23-fall*.34-landing*.83,twist*.26,roll*.38));
    put(B.sash,neck,rotation(.04*pitch,twist*.131+.052*sin(time*1.4),roll*.3));
    const scabbard=V(-.219,.084,-.278).applyMatrix4(p[B.hip]);
    const sayaQ=rotation(-1.238+.021*sin(w)*walk,twist*.3+.153,.084);
    put(B.saya,scabbard,sayaQ);
    put(B.cloak,hip,rotation(-.155-.164*walk+fall*.88,this.sway*.33,roll*.37));

    const aim=V(sin(az)*cos(el),sin(el),-cos(az)*cos(el));
    const tangent=V(cos(az),0,sin(az)), side=V().crossVectors(tangent,aim);
    const swordQ=new T.Quaternion().setFromRotationMatrix(mat4().makeBasis(tangent,aim,side));
    swordQ.multiply(rotation(0,spin,0));
    const grip=V(xh,yh,zh);
    const progress=clamp(f.time/max(.001,f.duration));
    const drawing=f.act==='draw'||f.act==='rush';
    const sheathed=f.act==='ready' ? 1-ease(.246,.493,progress)
      : drawing ? ease(.0,.34,f.time/f.swing.hit)*(1-ease(.68,.938,f.time/f.swing.hit))
      : f.act==='salute'?ease(.51,.926,progress):0;
    if(sheathed>0){
      const closed=sayaQ.clone().multiply(rotation(0,0,PI));
      swordQ.slerp(closed,sheathed);
      grip.lerp(scabbard.clone().addScaledVector(up.clone().applyQuaternion(sayaQ),.018),sheathed);
      aim.copy(up).applyQuaternion(swordQ);
    }
    this.material.uniforms.bladeOut.value=1-smooth(sheathed);
    const tucked=f.act==='roll'?ease(0,.246,progress)*(1-ease(.73,1,progress)):0;
    put(B.blade,grip,swordQ);
    for (let j=0;j<2;j++) {
      const s=j===1?1:-1;
      const shoulder=V(s*.226,.472,-.011).applyMatrix4(p[B.spine]);
      let hand=grip.clone().addScaledVector(aim,j ? -.074 : -.232);
      // Off hand rests on the scabbard while drawing or returning the blade.
      let free=0;
      if (!j && (f.act==='draw'||f.act==='rush')) {
        const d=f.time-f.swing.hit;
        free=ease(0,.17,f.time)*(1-ease(.17,.48,d));
      } else if (!j && f.act==='ready') free=1-ease(.59,1.1,f.time);
      else if (!j && f.act==='watch') free=1;
      else if (!j && f.act==='salute') free=ease(0,1.1,f.time);
      else if (!j && f.act==='fall') free=landing;
      if (free) hand.lerp(landing ? V(-.316,.085,-.491) : scabbard,free);
      const elbow=solveJoint(shoulder,hand,V(s*.69,-1,.429),.319,.319);
      const armQ=limb(B.arm+j,shoulder,elbow,.323);
      limb(B.wrist+j,elbow,hand,.305);
      put(B.hand+j,hand,swordQ.clone().slerp(rotation(-1.05,.141,0),free));
      const padQ=torsoQ.clone().slerp(armQ,.622);
      put(B.pad+j,shoulder,padQ);
      const pelvic=V(.106*s,-.016,.014).applyMatrix4(p[B.hip]);
      const lift=walk*max(0,-cos(w)*s);
      const slide=walk*sin(w)*s;
      const dodge=f.act==='dodge' ? sin(PI*f.time/f.duration) : 0;
      let foot=V(s*(.207-.047*walk)+this.walkX*slide*.19,
        .084+lift*.11, -s*(.258-.093*walk+extension*(j?.87:.3))+this.walkZ*slide*.211);
      foot.x+=dodge*.108*s;
      const rear=clamp(-pitch*1.51)*!j;
      foot.y+=rear*.046;
      foot.lerp(V(s*.176,.096,.508+.18*landing),fall);
      if(tucked)foot.lerp(V(s*.163,.264+.052*s,.198),tucked);
      const knee=solveJoint(pelvic,foot,V(.43*s,0,-1),.446,.414);
      knee.lerp(V(.163*s,.116,-.192-.08*landing),fall);
      if(tucked)knee.lerp(V(s*.182,.278+.051*s,-.239),tucked);
      limb(B.leg+j,pelvic,knee,.442);
      limb(B.knee+j,knee,foot,.414);
      put(B.foot+j,foot,rotation(-lift*.29-.18*rear-1.38*fall,j ? -.117 : .757,.013*s));
      put(B.apron+j,hip,hipQ.clone().slerp(new T.Quaternion().setFromUnitVectors(down,knee.clone().sub(pelvic).normalize()),.726));
    }
    if(f.act==='roll'){
      // Tuck the knees, then roll about a world axis perpendicular to travel.
      // The new pivot follows the body, independent of camera orientation.
      const q=new T.Quaternion().setFromAxisAngle(V(f.stepZ,0,-f.stepX),
        TAU*ease(.077,.924,progress));
      const pivot=V(0,height+.043,-.183).applyMatrix4(this.root);
      const radius=V(f.x,0,f.z).sub(pivot).applyQuaternion(q);
      pivot.y+=.079*sin(PI*progress)**2;
      this.root.compose(pivot.add(radius),q.multiply(rootQ),one);
    }
    for(let j=0;j<N_BONES;j++)this.palette[j].multiplyMatrices(this.root,p[j]);
    for(let j=0;j<2;j++)this.feet[j].setFromMatrixPosition(this.palette[B.foot+j]);
    this.hilt.set(0,.033,0).applyMatrix4(this.palette[B.blade]);
    this.tip.set(0,1.011,-.078).multiplyScalar(this.material.uniforms.bladeOut.value).applyMatrix4(this.palette[B.blade]);
    this.material.uniforms.flash.value=f.flash*(f.act==='guard'?.61:1.27);
  }
}
