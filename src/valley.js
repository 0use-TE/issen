// One continuous clearing in world coordinates. Flying leaves, the distant
// grass and the cloth on the characters use the same gust field.
const groundFS=variation+horizon+receiveShadow+`
  uniform sampler2D earth, grain;
  uniform vec3 feet[4],p0,p1;
  varying vec3 world;
  float occlusion(vec3 person) {
    vec2 d=world.xz-person.xz;
    return 1.-.57*exp(-5.*dot(d,d));
  }
  void main() {
    vec2 x=world.xz;
    float r=length(x);
    vec3 ray=normalize(world-cameraPosition);
    vec3 dust=texture2D(grain,x*.0024).rgb;
    vec3 gravel=texture2D(grain,x*.032).rgb;
    vec2 uv=x*.388+vec2(.345,.213);
    vec3 mud=texture2D(earth,uv).rgb;
    vec3 soil=texture2D(earth,mat2(.653,.465,-.465,.653)*uv+.18).rgb;
    vec3 tex=mix(mud,soil,.33+.44*(dust.x-.5));
    float h=dot(tex,vec3(.269,.57,.161));
    float wet=smoothstep(.628,.81,.6*dust.x+.19*dust.b+.16*gravel.r+.36*(.61-h));
    float sh=shade(world,.00047);
    float ao=occlusion(p0)*occlusion(p1);
    for(int i=0;i<4;i++){
      vec2 a=world.xz-feet[i].xz;
      ao*=1.-.73*exp(-65.*dot(a,a));
    }
    float edge=smoothstep(4.1,8.4,r+.8*sin(x.y*1.6)+dust.y);
    vec3 rock=tex*(.758+vec3(.119,.095,.082)*dust.b+vec3(.363,.299,.244)*sh);
    rock*=vec3(.78,.891,1.02);
    rock*=mix(1.,.56,edge);
    float puddle=wet*(1.-.81*edge);
    vec3 wave=texture2D(grain,x*vec2(.014,.063)).rgb;
    vec3 reflected=reflect(ray,vec3(0.,1.,0.));
    reflected.xz+=.047*(wave.gb-.5);
    reflected.y+=(wave.r-.5)*.088*(1.14-wet);
    reflected.y=max(.018,reflected.y*.52);
    vec3 sky=landscape(normalize(reflected));
    float glint=pow(max(0.,dot(sun,normalize(reflected))),85.);
    float glossy=pow(max(0.,1.-abs(ray.y)),3.);
    float path=dot(sun.xz,ray.xz);
    float shine=clamp(.11+.72*puddle+glossy*.31,0.,.9);
    vec3 color=mix(rock,sky*(.55+.29*sh),shine*(.3+.68*sh));
    color+=vec3(1.,.67,.28)*sh*(glint*(.05+wet*.52)+glint*gravel.g*gravel.g*.63);
    color+=sh*vec3(1.,.87,.62)*smoothstep(.63,.87,h)*smoothstep(.67,.86,gravel.x);
    color*=ao*(.66+.34*sh);
    color=mix(color,vec3(.624,.524,.453),smoothstep(11.,22.,r)*.68);
    gl_FragColor=vec4(color,1.);
  }
`;
const swayingVS=variation+`
  attribute vec4 phase;
  attribute vec3 stem;
  uniform vec3 p0,p1;
  varying vec2 tc;
  varying vec3 tint;
  varying float depth;
  void main(){
    tc=uv;
    float y=uv.y;
    vec3 w=position;
    depth=length(w-cameraPosition);
    float grass=phase.w;
    float wind=gale(stem.xz);
    vec2 delta=stem.xz-(distance(stem.xz,p0.xz)<distance(stem.xz,p1.xz)?p0.xz:p1.xz);
    float trample=(1.-smoothstep(.16,.88,length(delta)))*grass;
    float crest=y*y;
    float flow=wind*phase.x;
    w.x-=crest*(flow*(.11+.23*grass)+.065*sin(clock*3.76+stem.x*5.7)*phase.z);
    w.z+=crest*(.109*sin(stem.z+clock*1.51)*phase.z);
    w.y-=y*y*flow*(.072+.072*sin(clock*2.46+stem.x));
    w.y+=sin(position.z*3.+clock*2.)*y*.034;
    w.xz+=delta*y*trample;
    w.y*=1.-trample*.72;
    if(grass>.5)w.y*=smoothstep(.69,2.27,depth);
    float halo=pow(max(dot(normalize(w-cameraPosition),sun),0.),8.);
    tint=(vec3(.81,.805,.81)+vec3(.268,.17,.043)*halo)*phase.y;
    tint*=mix(.54,1.02,smoothstep(.04,.874,y));
    gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
  }
`;
const swayingFS=`
  varying vec2 tc;
  varying vec3 tint;
  varying float depth;
  uniform sampler2D atlas;
  uniform float cutoff, mist;
  void main(){
    if(depth<2.29)discard;
    vec4 art=texture2D(atlas,tc);
    if(art.a<cutoff)discard;
    vec3 rgb=art.rgb*tint;
    rgb=mix(rgb,vec3(.753,.656,.544),smoothstep(7.,25.,depth)*mist);
    gl_FragColor=vec4(rgb,1.);
  }
`;
class Valley {
  constructor(stage) {
    this.stage=stage;
    this.rng=stage.random;
    this.props=new Forge(16297);
    this.hills();
    this.forest();
    this.lanterns();
    this.grass();
    this.scatter();
    const palette = Array.from({length:N_BONES},mat4);
    const geo=this.props.done();
    const scenery=stage.actorMaterial(palette);
    scenery.defines.TERRAIN=1;
    mesh(stage.scene,geo,scenery,3);
    this.props=null;
  }
  hills() {
    const stage=this.stage;
    const plane=new T.PlaneGeometry(38,38,70,70);
    plane.rotateX(-PI/2);
    const position=plane.attributes.position;
    for (let j=0;j<position.count;j++) {
      let x=position.getX(j), z=position.getZ(j), r=hypot(x,z);
      position.setY(j,this.height(x,z,r));
    }
    mesh(stage.scene,plane,new T.ShaderMaterial({
      uniforms:stage.shared,
      vertexShader:`varying vec3 world;void main(){
        world=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,fragmentShader:groundFS
    }),2);
  }
  height(x,z,r=hypot(x,z)) {
    return ease(7.5,13,r)*(.154*sin(x*.6+z*.42)+.218*sin(z*.66)-.21)-ease(12,18,r)*2.18;
  }
  // Wind cards have a deformable surface, roots fixed to the ground, and
  // are planted at different angles. The nearer blades are individual meshes.
  foliage(texture,cutoff,mist,build) {
    const positions=[],stems=[],uv=[],phase=[],index=[],simple=[];
    let bunch=0;
    const plant=(origin,width,height,yaw,tint,grass,tilt,roll=0)=>{
      const start=positions.length/3, [x,y,z]=origin;
      const n=grass?3:6,m=grass?4:5;
      if(!grass || ++bunch%2===1) {
        const r=m*(n+1);
        simple.push(start,start+n,start+r,start+r,start+n,start+n+r);
      }
      for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
        const u=j/n,v=i/m;
        const s=(u-(grass?.57:0))*width;
        const xx=s+v*tilt;
        const zz=height*(1-cos(u*PI*2))*.044;
        const px=x+xx*cos(yaw)+zz*sin(yaw);
        const py=y+v*height+roll*s;
        const pz=z+xx*sin(yaw)-zz*cos(yaw);
        positions.push(px,py,pz);
        stems.push(x,y,z);uv.push(u,v);
        phase.push(height,tint,grass?1:u,grass);
        if(i && j) {
          const k=start+i*(n+1)+j;
          index.push(k,k-1,k-2-n,k-2-n,k-1-n,k);
        }
      }
    };
    build(plant);
    const geo=buffer({position:[positions,3],stem:[stems,3],uv:[uv,2],phase:[phase,4]},index);
    this.stage.density.push([geo,geo.index,new T.Uint32BufferAttribute(simple,1)]);
    const mat=new T.ShaderMaterial({uniforms:{...this.stage.shared,atlas:{value:texture},
        cutoff:{value:cutoff},mist:{value:mist}},
      vertexShader:swayingVS,fragmentShader:swayingFS,side:T.DoubleSide});
    mesh(this.stage.scene,geo,mat,texture===this.stage.textures.reeds?5:4);
  }
  forest() {
    const g=this.props,rnd=this.rng;
    this.foliage(this.stage.textures.maple,.416,.39,plant=>{
      // Leave the valley and the pagoda visible to the north.
      for(const [a,r,h] of [[-1.21,10.97,1.26],[.776,11.91,1.16],[1.545,13,1.04],
        [-2.16,11.135,1.32],[2.62,12.53,1.24],[1.94,13.62,.77],[-2.84,13.67,.92]]){
        const x=r*sin(a),z=-r*cos(a),y=this.height(x,z);
        const stem=[[x,y-.43,z],[x-.12,y+.42*h,z-.084],[x+.071,y+1.28*h,z-.31],
          [x-.27,y+2.11*h,z-.38],[x-.411,y+2.479*h,z-.406],[x-.78,y+2.821*h,z-.38]];
        g.cord(0x2c201e,beam,stem,[.71,.49,.393,.247,.111,.008],13);
        for(let j=0;j<11;j++){
          const b=a+(rnd()-.5)*1.66+(j%2?0:PI),len=h*(2.01+1.69*rnd());
          const target=[x+len*cos(b)*.55,y+(1.32+rnd()*2.09)*h,z+len*sin(b)*.55];
          const q=stem[j%3+2];
          g.cord(0x2b2121,beam,[q,[mix(q[0],target[0],.46),mix(q[1],target[1],.44)+.172,mix(q[2],target[2],.32)],
            [mix(q[0],target[0],.77),target[1]-.061,target[2]],target],
            [.102+.061*rnd(),.091,.069,.021],8);
          plant(target,len*1.18,len*(.37+rnd()*.39),b,.5+.7*rnd(),0,-.36+.39*rnd(),.24*rnd()-.116);
          if(j%3===0)plant(q,len*.884,len*.76,b,.57+.26*rnd(),0,.16,-.105);
        }
        for(let j=0;j<6;j++){
          const b=TAU*j/6;
          g.cord(0x302424,beam,[stem[1],[x+.55*cos(b),y+.071,z+.53*sin(b)],[x+1.2*cos(b),y,z+1.28*sin(b)]],[.197,.155,.018],7);
        }
      }
    });
  }
  lanterns(){
    const g=this.props,rnd=this.rng;
    const rock=0x565252;
    // A weathered torii flanks the old approach to the pass.
    const gate=mat4().compose(V(10.84,-.26,4.18),rotation(0,1.86),one);
    g.part(0,gate);
    for(let s of [-1,1]){
      g.form(0x8c2715,beam,[[0,.265,.265,0,s*1.89],[3.78,.181,.181,0,s*1.61]],16);
      g.form(0x262124,iron,[[0,.3,.3,0,s*1.89],[1.1,.25,.25,0,s*1.816]],14);
      g.form(rock,stone,[[0,.47,.47,0,s*1.89],[.38,.34,.34,0,s*1.89]],10);
      g.beam(0x63150b,beam,[s*1.62,3.74,0],[.51,.17,.54]);
    }
    g.beam(0x822217,beam,[0,2.92,0],[4.99,.216,.244]);
    g.beam(0x73261f,beam,[0,3.33,0],[.248,.7,.312]);
    for(let j=0;j<3;j++){
      g.grid(j===0?0x621908:0x211d1e,beam,18,5,(u,v)=>{
        const x=(u-.5)*(5.89+j*.385);
        return [x,3.792+.147*j+.204*sin(v*TAU)+.291*pow(abs((u-.5)*2),3),.37*cos(v*TAU)];
      });
    }
    g.cord(0x987444,lace,Array.from({length:25},(_,i)=>[(i-12)*.139,2.817-.431*sin(PI*i/24),.095]),.041,8);
    for(let j=-2;j<=2;j++)g.grid(0xc3b592,cloth,1,6,(u,v,i,k)=>[j*.568+u*.09+.055*(k%2),2.394+abs(j)*.138-v*.255,.107+.084*v]);
    for(const [a,r] of [[-.78,8.832],[.348,8.63],[1.395,9.19],[2.367,8.59],[-1.863,9.735],[-2.562,9.09]]) {
      const x=r*sin(a),z=-r*cos(a),size=.75+rnd()*.464;
      g.part(0,mat4().compose(V(x,this.height(x,z),z),rotation(0,a+.26),V(size,size,size)));
      g.form(rock,stone,[[0,.4],[.14,.346],[.227,.234],[.264,.191],[.316,.119],
        [.798,.111],[.884,.16],[.99,.31],[1.066,.362],[1.118,.281]],8);
      g.form(0xffad49,flame,[[1.114,.169],[1.398,.169]],6);
      for(let j=0;j<4;j++)g.beam(0x373138,stone,[.187*(j%2?1:-1),1.258,.187*(j>1?1:-1)],[.083,.373,.083]);
      g.form(rock,stone,[[1.424,.3],[1.48,.44],[1.533,.461],[1.631,.243],[1.748,.091],[1.792,.105]],6);
      g.oval(rock,stone,0,1.828,0,.091,.108,.091,9,6);
    }
    g.part(0);
    for(let j=0;j<183;j++){
      const a=rnd()*TAU,r=8.35+rnd()*5.3,b=.129+rnd()**2*1.09,x=sin(a)*r,z=cos(a)*r;
      g.oval([0x49505a,0x36363a,0x494440][j%3],stone,x,this.height(x,z),z,b,b*(.52+rnd()*.34),b*.77,8,5,
        (p,u,v)=>{p[1]+=.133*b*sin(3*u)*cos(v)+.143*b*cos(v*6);return p;});
    }
  }
  grass(){
    const stage=this.stage,rnd=this.rng;
    this.foliage(stage.textures.reeds,.176,.39,plant=>{
      // Far plumes are taller. A sunlit gap in the center opens onto the valley.
      for(let j=0;j<1540;j++){
        const a=rnd()*TAU, r=6.54+(rnd()**.87)*7.41, x=sin(a)*r,z=-cos(a)*r;
        const bare=1-.31*ease(.755,1,cos(a+.296))-.114*cos(5*a);
        const h=(.64+rnd()*.672)*(.33+.77*ease(6.4,9.18,r))*bare;
        const b=(a+(rnd()-.5)*2.032);
        plant([x,this.height(x,z)-.074,z],h*(.86+.52*rnd()),h,b,.692+.47*rnd(),1,(rnd()-.406)*.318);
      }
      for(let j=0;j<482;j++){
        const a=rnd()*TAU,r=4.48+3.47*rnd(), x=r*sin(a),z=-r*cos(a);
        const h=(.183+.53*rnd())*ease(4.425,7.832,r+.544*sin(a*8));
        if(h>.11)plant([x,-.05,z],h*1.8,h,a+.88*rnd(),.85+.4*rnd(),1,-.047);
      }
    });
    const pos=[],colour=[],bend=[],idx=[];
    for(let i=0;i<6362;i++){
      const a=rnd()*TAU,r=1.26+8.78*sqrt(rnd()),x=r*sin(a),z=-r*cos(a);
      const b=ease(3.04,8.48,r+1.15*sin(7*a)+.637*cos(z*5));
      if(rnd()>.116+b*1.73)continue;
      const size=.062+b*(.225+.51*rnd()),base=this.height(x,z);
      for(let k=0;k<6;k++){
        let px=x+rnd()*.255,pz=z+rnd()*.223,h=size*(.39+.71*rnd());
        let l=h*(rnd()-.59),d=h*(rnd()-.5),t=.51+.43*rnd(),w=.008+.009*rnd();
        let shade=[t*.412,t*.362,t*.193],n=pos.length/3;
        for (let j=0;j<5;j++) {
          let v=j===4?1:j<2?0:.624,dx=j===4?0:(j%2?1:-1)*(1-v*.5)*w;
          const color=(.4+.63*v);
          pos.push(px+dx+l*v,base-.03+v*h,pz+dx*.79+d*v);
          colour.push(shade[0]*color,shade[1]*color,shade[2]*color);
          bend.push(v*h);
        }
        idx.push(n,n+1,n+3,n,n+3,n+2,n+2,n+3,n+4);
      }
    }
    const blades=buffer({position:[pos,3],tint:[colour,3],bend:[bend,1]},idx);
    stage.density.push([blades,blades.index,new T.Uint32BufferAttribute(idx.filter((v,j)=>j%54<9),1)]);
    mesh(stage.scene,blades,
      new T.ShaderMaterial({uniforms:stage.shared,side:T.DoubleSide,
        vertexShader:variation+`
          attribute float bend;attribute vec3 tint;varying vec3 rgb;
          void main(){
            vec3 p=position;
            p.x-=bend*gale(p.xz)*.8;
            p.y-=bend*.085;
            rgb=tint;
            gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
          }`,
        fragmentShader:'varying vec3 rgb;void main(){gl_FragColor=vec4(rgb,1.);}'
      }),6);
  }
  scatter(){
    const stage=this.stage, rnd=this.rng;
    const pos=[],uv=[],origin=[],prop=[],idx=[];
    for(let i=0;i<1990;i++){
      const wind=i<168,a=TAU*rnd(),r=9.46*sqrt(rnd());
      let x=sin(a)*r,z=-cos(a)*r;
      if(wind){x=26*rnd()-13;z=rnd()*22-11;}
      const h=wind? .148+rnd()**1.46*6.853 : .008+this.height(x,z)+.003*rnd();
      const size=(.032+rnd()*.106)*(wind?.774:1),j=pos.length/3;
      const phase=rnd()*TAU,t=.498+rnd()*.61;
      for(let k=0;k<4;k++){
        const u=k%2,v=floor(k/2);
        pos.push((u-.5)*size,0,(v-.5)*size);
        uv.push(u,v);origin.push(x,h,z);prop.push(phase,wind?1:0,t);
      }
      idx.push(j,j+1,j+3,j,j+3,j+2);
    }
    const leaf=canvasTexture(256,256,c=>{
      const stops=[[-.99,.29],[-.58,.02],[-.91,-.463],[-.39,-.25],[-.516,-.898],
        [-.122,-.49],[0,-1],[.14,-.44],[.551,-.95],[.4,-.227],[.933,-.521],
        [.537,.023],[.996,.32],[.348,.33],[.437,.583],[0,.42],[-.49,.68],[-.361,.28]];
      c.translate(128,128); c.fillStyle='#f8350c';c.strokeStyle='#dc4d1c';
      c.beginPath();stops.forEach(([x,y])=>c.lineTo(126*x,125*y));c.fill();
      c.lineWidth=4;c.beginPath();c.moveTo(1,19);c.lineTo(-4,124);c.stroke();
      c.strokeStyle='#ff9b35';c.lineWidth=2;
      stops.forEach(([x,y],n)=>{if(n%2)return;c.beginPath();c.moveTo(0,33);c.lineTo(104*x,109*y);c.stroke();});
    });
    mesh(stage.scene,buffer({position:[pos,3],uv:[uv,2],origin:[origin,3],prop:[prop,3]},idx),
      new T.ShaderMaterial({
        uniforms:{...stage.shared,atlas:{value:leaf}},side:T.DoubleSide,
        vertexShader:variation+`
          uniform vec3 p0,p1;
          attribute vec3 origin,prop;
          varying vec2 tc;varying vec3 tint,wp;
          void main(){
            float phase=prop.x, moving=prop.y;
            float a=phase+moving*(clock*2.814+sin(phase+clock)*.81);
            vec3 q=origin;
            q.x=mix(q.x,mod(q.x+13.-clock*(1.106+prop.z)+.42*sin(phase+clock),26.)-13.,moving);
            q.y+=moving*(sin(phase*3.+clock*1.63)*.28+.07);
            q.z+=moving*.651*sin(phase-clock*.666);
            vec2 delta=q.xz-(distance(p0.xz,q.xz)<distance(p1.xz,q.xz)?p0.xz:p1.xz);
            float scatter=(1.-smoothstep(.17,.81,length(delta)))*(1.-moving);
            q.xz+=scatter*delta*.57;
            q.y+=scatter*.136*(1.+sin(clock*7.66+phase*6.));
            vec3 p=position;
            p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;
            float b=phase+clock*3.22;
            p.zy=mix(p.zy,mat2(cos(b),sin(b),-sin(b),cos(b))*p.zy+vec2(0.,.108*p.x),max(scatter,moving));
            wp=p+q;
            tint=vec3(prop.z,prop.z*phase*.198+.45,.71)*(.757+.57*moving);
            tc=uv;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
          }`,
        fragmentShader:receiveShadow+`
          varying vec2 tc;varying vec3 tint,wp;uniform sampler2D atlas;
          void main(){
            vec4 c=texture2D(atlas,tc);
            if(c.a<.45)discard;
            gl_FragColor=vec4(c.rgb*tint*(.56+.44*shade(wp,.00044)),1.);
          }`
      }),7);
  }
}
