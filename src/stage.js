// Rendering is in display-referred colour. The photographic skies, fabrics and
// earth share the same warm sun direction and cooler hemispheric fill.
const sunDirection = V(-.296,.124,-.947).normalize();
const variation = `
  uniform float clock;
  uniform vec3 sun;
  float gale(vec2 x) {
    float wave=sin(x.y*1.74+x.x*.943+clock*2.61);
    float ripple=sin(2.31*x.x-.71*x.y+4.39*clock);
    return .57+.25*wave+.13*ripple+.17*sin(clock*1.03+x.x*.37);
  }
`;
const horizon = `
  uniform sampler2D sunset, rangeMap;
  vec3 landscape(vec3 eye) {
    float a=atan(eye.x,-eye.z)+.31;
    a=atan(sin(a),cos(a));
    float e=asin(clamp(eye.y,-1.,1.));
    float v=.565+(e-.119)/.553;
    float u=clamp(.5+a/1.264,.001,.999);
    vec3 front=texture2D(sunset,vec2(u,clamp(v,.001,.999))).rgb;
    float backU=clamp((mod(a,6.283185)-.55)/5.183185,.001,.999);
    vec3 back=texture2D(rangeMap,vec2(backU,clamp(.382+e/.69,.001,.999))).rgb;
    vec3 color=mix(front,back,smoothstep(.55,.63,abs(a)));
    vec3 top=vec3(.149,.194,.258)+.063*max(dot(sun,eye),0.);
    color=mix(color,top,smoothstep(.264,.481,e));
    return color;
  }
`;
const receiveShadow = `
  uniform sampler2D shadowMapTex;
  uniform mat4 lightSpace;
  uniform float shadowSize;
  float shade(vec3 point, float bias) {
    if (shadowSize < 1.) return 1.;
    vec3 p=(lightSpace*vec4(point,1.)).xyz*.5+.5;
    if (min(min(p.x,1.-p.x),min(p.y,1.-p.y))<.002) return 1.;
    vec2 q=p.xy*shadowSize-.5, f=fract(q);
    vec2 a=(floor(q)+.5)/shadowSize;
    vec2 i=vec2(1./shadowSize,0.);
    float z=p.z-bias;
    vec4 samples=vec4(texture2D(shadowMapTex,a).r,
      texture2D(shadowMapTex,a+i).r,texture2D(shadowMapTex,a+i.yx).r,
      texture2D(shadowMapTex,a+i.xx).r);
    vec4 result=smoothstep(vec4(z-.00028),vec4(z+.00028),samples);
    return mix(mix(result.r,result.g,f.x),mix(result.b,result.a,f.x),f.y);
  }
`;
const costumeVS=variation+`
  uniform mat4 palette[23];
  uniform float bladeOut;
  #if defined(DOMARU) && defined(PROXY)
    uniform sampler2D plating;
    uniform float ivory;
  #endif
  attribute vec3 tint;
  attribute vec2 info;
  varying vec3 normalW, pt, base;
  varying vec2 tc;
  varying float kind;
  void main(){
    tc=uv; kind=info.y;
    #if defined(DOMARU) && defined(PROXY)
      vec3 texel=texture2D(plating,uv).rgb;
      float light=dot(texel,vec3(.24,.62,.14));
      vec3 dark=texel*vec3(.94,1.09,1.21);
      vec3 pale=vec3(1.,.948,.84)*pow(light,.66)*1.4;
      base=mix(mix(dark,pale,ivory*(info.x==2.?.25:1.)),texel*1.25,smoothstep(.03,.11,texel.r-texel.b));
    #elif defined(DOMARU)
      base=position;
    #else
      base=tint;
    #endif
    mat4 object=palette[int(info.x+.1)];
    normalW=mat3(object)*normal;
    pt=(object*vec4(position,1.)).xyz;
    #ifndef DOMARU
    if(abs(info.x-3.)<.2 && position.y>.008){
      pt=(object*vec4(position*vec3(1.,bladeOut,bladeOut),1.)).xyz;
    }
    if(abs(info.y-12.)<.2){
      float force=gale(pt.xz);
      float phase=clock*6.74-tc.y*10.+pt.z*1.9;
      float y=tc.y;
      pt.y+=y*(.115*force+.059*sin(phase)+.052*sin(clock*4.32-y*7.));
      pt.x-=.213*force*y;
      pt.z+=sin(phase*.68)*.089*y;
      normalW.y+=.41*cos(phase)*y;
    }
    if(abs(info.y-13.)<.2){
      float force=gale(pt.xz);
      pt.x-=tc.y*tc.y*(.08+.21*force);
      pt.y+=tc.y*tc.y*(.047+.09*force*sin(tc.x*3.3+clock*4.2));
      pt.z+=tc.y*.083*sin(clock*3.4+pt.x*3.);
    }
    #endif
    pt.y=max(pt.y,.009);
    gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
  }
`;
const costumeFS=variation+receiveShadow+`
  uniform sampler2D grain, crestMap, textileMap, laceMap, surfaces;
  uniform float flash;
  #ifdef DOMARU
    uniform sampler2D plating, plateNormal;
    uniform float ivory;
    // Use the derivatives of the original atlas to recover its tangent frame.
    vec3 relief(vec3 n,vec3 p,vec2 st) {
      vec3 x=dFdx(p),y=dFdy(p);
      vec2 a=dFdx(st),b=dFdy(st);
      vec3 r=cross(y,n),s=cross(n,x);
      vec3 u=r*a.x+s*b.x,v=r*a.y+s*b.y;
      float f=inversesqrt(max(1.e-24,max(dot(u,u),dot(v,v))));
      vec3 local=texture2D(plateNormal,st).rgb*2.-1.;
      return normalize(n*max(.44,local.z)+(local.x*u+local.y*v)*f*.61);
    }
  #endif
  varying vec3 normalW,pt,base;
  varying vec2 tc;
  varying float kind;
  void main(){
    #ifdef TERRAIN
      if(distance(pt,cameraPosition)<2.63)discard;
    #endif
    vec3 eye=normalize(cameraPosition-pt);
    vec3 N=normalize(normalW);
    if(dot(N,eye)<0.)N=-N;
    vec3 v=base;
    float m=kind;
    float material=0.,sheen=.17,specular=.06,gloss=18.;
    #ifdef PROXY
      bool steel=m>31.||abs(m-1.5)<.75;
      material=steel?1.:0.;
      specular=steel?.31:.09;
      gloss=steel?46.:19.;
      if(abs(m-5.)<.4){gl_FragColor=vec4(v,1.);return;}
      if(abs(m-10.)<.4 && texture2D(crestMap,tc).a<.31)discard;
    #elif defined(DOMARU)
    vec3 dye=texture2D(plating,tc).rgb;
    N=relief(N,pt,tc);
    float value=dot(dye,vec3(.26,.61,.13));
    float braid=smoothstep(.022,.159,dye.r-dye.b);
    float exposed=smoothstep(.42,.73,value);
    vec2 local=vec2(base.x+.76*base.z,base.y-.12*base.z);
    vec3 flaws=texture2D(surfaces,vec2(.51,.51)+fract(local*1.37)*.474).rgb;
    float wear=(flaws.g-.19)*.93;
    vec3 lacquer=vec3(.54,.703,.846)*value*1.22+dye*.195;
    vec3 bone=vec3(1.,.937,.827)*pow(value,.677)*1.43;
    bool mask=abs(m-34.)<.3;
    if(mask)bone=mix(lacquer,bone,.14+.28*smoothstep(.13,.21,base.y));
    vec3 cords=mix(dye*vec3(1.42,.731,.587),dye*vec3(1.436,1.223,.958),ivory);
    v=mix(mix(lacquer,bone,ivory),cords,braid);
    v=mix(v,dye*vec3(1.24,1.035,.82),exposed*.47);
    v*=1.+clamp(wear,-.112,.168);
    float maskFace=mask?(1.-smoothstep(.168,.196,base.y))*smoothstep(.089,.142,base.y)*smoothstep(.079,.129,-base.z):0.;
    v=mix(v,dye*.98,maskFace);
    // A worn gilt crest follows the metal ridges and lets the silk ties show through.
    bool pad=m>48.5&&m<50.5;
    vec2 mon=(pad?vec2(base.z-.012,base.y+.091)/.102:vec2(base.x,base.y-.303)/.167)+.5;
    float emblem=texture2D(crestMap,mon).a;
    float area=pad?1.:float(abs(m-33.)<.4&&base.z>.134);
    float leaf=emblem*area*(1.-braid)*step(length(mon-.5),.5)*clamp(value*5.3,.21,.94);
    v=mix(v,vec3(.89,.711,.433)*(1.+wear),leaf);
    material=.92-braid*.63;
    gloss=28.+46.*smoothstep(.027,.312,value);
    specular=(.24+.16*value+.49*wear+.11*exposed+.41*leaf)*(1.-.73*maskFace)*(1.-.55*braid);
    sheen=.104;
    #else
    vec3 fine=texture2D(grain,tc*vec2(1.75,1.1)).rgb;
    float dirt=texture2D(grain,tc*.17).r;
    bool hard=(m>.5&&m<2.5)||abs(m-7.)<.2||abs(m-11.)<.2||abs(m-10.)<.2;
    vec2 cell=vec2(hard||m>14.5?.5:0.,m>13.5?0.:.5);
    vec3 scanned=texture2D(surfaces,cell+.008+tc*.484).rgb;
    float grey=dot(scanned,vec3(.31,.57,.12));
    float detail=hard?clamp((grey-.175)*3.24,-.4,.78):clamp((grey-.155)*3.3,-.42,.939);
    vec3 dpdx=dFdx(pt),dpdy=dFdy(pt);
    vec3 R1=cross(dpdy,N),R2=cross(N,dpdx);
    float det=dot(dpdx,R1);
    vec3 bump=(dFdx(grey)*R1+dFdy(grey)*R2)*sign(det);
    float slope=m>13.5?.033:(hard?.0017:.00126);
    if(abs(det)>.0000001 && abs(m-5.)>.49 && abs(m-3.)>.49){
      N=normalize(N-bump*slope/abs(det));
    }
    if(m<.5) { v*=.81+.38*fine.g+.69*detail; }
    else if(m<2.5 || abs(m-7.)<.2) {
      material=1.; gloss=m<1.5 ? 39. : 68.;
      specular=m<1.5 ? .66 : .393;
      if(m>6.)specular=.6;
      v*=.88+.3*dirt+.76*detail;
      specular*=1.+detail;
    } else if(m<3.5) {sheen=.05;v*=.76+.14*dirt;}
    else if(m<4.5) {
      vec2 st=vec2(tc.x*5.,tc.y*.73);
      vec3 fiber=texture2D(grain,st).rgb;
      v*=.60+.66*fiber.b+.23*fine.g;
      v*=.93+.091*cos(tc.y*182.);
      gloss=31.;specular=.18;
    } else if(m<5.5) {
      float edge=dot(normalize(reflect(-eye,N)),normalize(vec3(.37,.67,-.8)));
      float wave=sin(tc.y*10.+clock*1.06+pt.y*3.6)*.084;
      v*=.459+.32*clamp(N.y*3.+.62,0.,1.)+.138*edge;
      float glint=pow(max(0.,1.-abs(edge+wave-.31)),14.);
      float sweep=pow(max(0.,1.-abs(.2+cos(clock*.91)*.92-tc.y)*4.),4.);
      v+=vec3(.89,.745,.537)*sweep*.58;
      v*=.971+.054*fine.g;
      gl_FragColor=vec4(v+vec3(.66,.72,.74)*glint+.02,1.);return;
    } else if(m<6.5) {sheen=.27;specular=.18;v*=.88+.18*fine.g+.54*detail;}
    else if(m<8.5) {v*=.8+.24*fine.b;specular=.13;gloss=24.;}
    else if(m<9.5) {
      float printValue=texture2D(textileMap,tc*vec2(1.51,1.04)).r;
      v*=.865+.186*fine.g+.22*printValue+.737*detail;
    } else if (m<10.5) {
      if (texture2D(crestMap,tc).a<.31)discard;
      v*=.74+.28*fine.r+.58*detail;specular=.24;
    } else if (m<11.5) {
      vec3 cords=texture2D(laceMap,tc).rgb;
      float thread=clamp((cords.r-cords.g)*1.4,0.,1.);
      v=mix(vec3(.07,.072,.091)+cords.g*.49,v*(.63+.37*fine.g),thread);
      material=1.-thread;specular=.24;gloss=42.;v*=1.+detail*.719;
    } else if(m<13.5){
      float broc=texture2D(textileMap,tc*.82).r;
      v*=.836+.27*fine.g+.16*broc+.78*detail;
      if (m>12.5) {
        float border=step(.924,tc.y)*step(tc.y,.94)+step(.963,tc.y)*step(tc.y,.971);
        v=mix(v,vec3(.693,.487,.264),border*.658);
      }
      sheen=.31;
    } else if(m<14.5){
      v*=.217+.173*fine.b+scanned*2.74;
      sheen=.064;specular=.047;
    } else if(m<15.5){
      v*=.182+.162*dirt+scanned*1.74;
      sheen=.077;
    } else {gl_FragColor=vec4(v,1.);return;}
    #endif
    vec3 key=normalize(vec3(sun.x,.42,sun.z));
    float sh=shade(pt,.00052);
    float L=dot(N,key);
    float back=pow(clamp(dot(-eye,key),0.,1.),4.);
    float fres=pow(1.-max(dot(eye,N),0.),2.6);
    vec3 fill=vec3(.45,.478,.536)+vec3(.229,.229,.249)*N.y
      +vec3(.126,.085,.062)*max(0.,-N.y);
    fill+=vec3(.204,.218,.248)*max(0.,dot(N,normalize(vec3(1.,1.3,.31))));
    vec3 light=vec3(1.,.784,.531);
    vec3 outColor=v*(fill+light*max(0.,L+.13)*.857*sh);
    vec3 H=normalize(key+eye);
    float shine=pow(max(dot(N,H),0.),gloss);
    vec3 refl=reflect(-eye,N);
    vec3 specHue=mix(vec3(.98,.997,1.),mix(v,vec3(1.),.45),material);
    outColor+=specular*specHue*(light*2.94*shine*sh+(.18+.61*fres)*smoothstep(-.09,.41,refl.y)*vec3(.55,.67,.812));
    outColor+=light*(.19+1.17*back)*(.43+sheen)*fres*sh*clamp(L+.794,.042,1.);
    outColor+=light*.078*sh*pow(max(dot(N,normalize(vec3(.217,.74,-.58))),0.),2.);
    outColor+=vec3(.81,.78,.69)*sheen*.29*pow(max(0.,N.y),3.);
    outColor*=.67+.33*smoothstep(.0,.38,pt.y);
    outColor+=flash*vec3(.61,.232,.089);
    float fog=smoothstep(6.,31.,length(cameraPosition-pt));
    outColor=mix(outColor,vec3(.71,.592,.482),fog*.62);
    gl_FragColor=vec4(outColor,1.);
  }
`;

class Stage {
  constructor(canvas,textures) {
    this.renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',stencil:false});
    this.renderer.setClearColor(0x242531);
    const gl=this.renderer.getContext();
    const dbg=gl.getExtension('WEBGL_debug_renderer_info');
    this.software=!!(dbg && /SwiftShader|llvmpipe|Microsoft Basic Render/i.test(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)));
    this.scene=new T.Scene();
    this.camera=new T.PerspectiveCamera(38,1,.058,125);
    this.sunCam=new T.OrthographicCamera(-6.9,6.9,6.9,-6.9,.1,38);
    this.casters=new T.Scene();
    this.density=[];
    this.textures=textures;
    const shadowSize=this.software?1024:2048;
    this.map=new T.WebGLRenderTarget(shadowSize,shadowSize,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});
    this.map.depthTexture=new T.DepthTexture(shadowSize,shadowSize,T.UnsignedIntType);
    this.map.depthTexture.minFilter=T.NearestFilter;
    this.map.depthTexture.magFilter=T.NearestFilter;
    this.shared={
      clock:{value:0},sun:{value:sunDirection},sunset:{value:textures.sunset},
      rangeMap:{value:textures.range},earth:{value:textures.earth},reeds:{value:textures.reeds},surfaces:{value:textures.surfaces},
      lightSpace:{value:mat4()},shadowMapTex:{value:this.map.depthTexture},shadowSize:{value:shadowSize},
      grain:{value:textile()},textileMap:{value:brocade()},laceMap:{value:thongs()},crestMap:{value:crestTexture()},
      p0:{value:V()},p1:{value:V()},feet:{value:[V(),V(),V(),V()]},
    };
    this.sky=mesh(this.scene,new T.SphereGeometry(83,48,24),new T.ShaderMaterial({
      uniforms:this.shared,side:T.BackSide,depthWrite:false,
      vertexShader:`varying vec3 ray;void main(){
        ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
      }`,
      fragmentShader:variation+horizon+`
        varying vec3 ray;
        void main(){
          vec3 d=normalize(ray);
          vec3 c=landscape(d);
          float halo=pow(clamp(dot(sun,d),0.,1.),51.);
          c+=vec3(.12,.057,.008)*halo;
          gl_FragColor=vec4(c,1.);
        }`
    }),-20);
    this.actors=[new Puppet(0,this),new Puppet(1,this)];
    this.scale=1;
    this.quality='auto';
    this.resize();
    this.random=randomStream(53390);
    this.frames=0;
    this.dirty=true;
    this.film=new Film(this);
  }
  actorMaterial(palette,depthOnly=false,armor=null,proxy=false) {
    return new T.ShaderMaterial({
      defines:{...(armor===null?{}:{DOMARU:1}),...(proxy?{PROXY:1}:{})},
      uniforms:{...this.shared,palette:{value:palette},flash:{value:0},bladeOut:{value:1},
        plating:{value:this.textures.domaru},plateNormal:{value:this.textures.domaruNormal},
        ivory:{value:armor||0}},
      side:T.DoubleSide,
      vertexShader:costumeVS,
      fragmentShader:depthOnly ? 'void main(){gl_FragColor=vec4(1.);}' : costumeFS,
      colorWrite:!depthOnly
    });
  }
  resize() {
    const w=innerWidth,h=innerHeight;
    this.camera.aspect=w/h;
    this.camera.updateProjectionMatrix();
    const limit=this.quality==='high'?2880:this.quality==='low'?1100:2080;
    this.renderer.setPixelRatio(min(1.65,devicePixelRatio,limit/w)*this.scale);
    this.renderer.setSize(w,h,false);
    this.dirty=true;
  }
  pose(duel,time,dt) {
    this.shared.clock.value=time;
    const range=distance(duel.hero,duel.foe);
    for(let i=0;i<2;i++){
      const c=this.actors[i],f=duel.fighters[i];
      c.update(f,time,dt,range);
      this.shared[i?'p1':'p0'].value.set(f.x,0,f.z);
      for(let j=0;j<2;j++)this.shared.feet.value[i*2+j].copy(c.feet[j]);
    }
  }
  draw() {
    const quick=this.quality==='low'||(this.software&&this.quality!=='high'&&!this.showcase);
    const shadow=!this.software||!quick;
    const full=this.quality==='high'||this.showcase;
    if(this.mode!==Number(quick)+2*Number(full)){
      this.mode=Number(quick)+2*Number(full);
      for(const actor of this.actors)actor.detail(quick,full);
      for(const [geometry,index,proxy] of this.density)geometry.setIndex(quick?proxy:index);
      this.shared.shadowSize.value=shadow?this.map.width:0;
    }
    const center=this.shared.p0.value.clone().lerp(this.shared.p1.value,.5);
    const half=max(4.384,this.shared.p0.value.distanceTo(this.shared.p1.value)*.54+2.1);
    const light=this.sunCam;
    light.left=light.bottom=-half;light.right=light.top=half;
    light.updateProjectionMatrix();
    light.position.copy(center).add(V(-5.48,9.9,-16.71));
    light.lookAt(center);
    light.updateMatrixWorld();
    this.shared.lightSpace.value.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse);
    if(shadow){
      this.renderer.setRenderTarget(this.map);
      this.renderer.render(this.casters,light);
    }
    if(this.quality!=='low' && (!this.software || this.quality==='high' || this.showcase))this.film.render();
    else {
      this.renderer.setRenderTarget(null);
      this.renderer.render(this.scene,this.camera);
    }
    this.frames++;
    this.dirty=false;
  }
}

async function loadImages() {
  const result={};
  const armor=unpackArmor();
  await Promise.all(['sunset','range','earth','reeds','maple','surfaces','domaru','domaruNormal'].map(async key=>{
    const img=new Image();
    img.src=ASSETS[key];
    await img.decode();
    const t=new T.Texture(img);
    if(key.startsWith('domaru')){
      t.flipY=false;t.anisotropy=8;
    }
    if (key==='earth') {
      t.wrapS=t.wrapT=T.MirroredRepeatWrapping;
      t.anisotropy=8;
    }
    t.needsUpdate=true;
    result[key]=t;
  }));
  result.armor=await armor;
  return result;
}
