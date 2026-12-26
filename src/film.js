// Depth-aware lens pass. Blur the valley beyond the combatants and bleed
// highlights into nearby samples. The HUD is composed after this pass.
const screenVS=`varying vec2 tc;void main(){
  tc=uv;gl_Position=vec4(position.xy,0.,1.);
}`;
const filterFS=`
  varying vec2 tc;
  uniform sampler2D source;
  uniform vec2 pixel;
  void main(){
    vec3 c=texture2D(source,tc).rgb*.2;
    c+=texture2D(source,tc+vec2(-1.,1.)*pixel).rgb*.2;
    c+=texture2D(source,tc+vec2(1.,-1.)*pixel).rgb*.2;
    c+=texture2D(source,tc+vec2(1.,1.)*pixel).rgb*.2;
    c+=texture2D(source,tc+vec2(-1.,-1.)*pixel).rgb*.2;
    gl_FragColor=vec4(c,1.);
  }
`;
const filmFS=`
  varying vec2 tc;
  uniform sampler2D source,depthBuffer,glow;
  uniform vec2 pixel;
  uniform float nearZ,farZ,focus,trauma,danger,impact,rush,clock,draw,aperture;
  float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
  vec3 frame(vec2 p){return texture2D(source,p).rgb;}
  void main(){
    float z=texture2D(depthBuffer,tc).r;
    float depth=(nearZ*farZ)/(farZ-z*(farZ-nearZ));
    vec2 rel=tc-.5;
    float r=dot(rel,rel);
    float grain=hash(gl_FragCoord.xy+floor(clock*19.))-.5;
    float coc=(smoothstep(focus,focus+7.5,depth)*1.31+.095+smoothstep(1.36,.26,depth)*1.7)
      *aperture;
    vec3 c=frame(tc);
    vec2 sampleScale=pixel*max(1.,.00071/pixel.x)*coc;
    vec2 off=vec2(.826,.493);
    vec3 defocused=c;
    for(int i=0;i<6;i++){
      defocused+=frame(tc+sampleScale*off);
      off=mat2(.5,.866,-.866,.5)*off;
    }
    c=mix(c,defocused/7.,min(coc*1.12,1.));
    vec2 streak=rel*(rush*.049+draw*.023)*smoothstep(.03,.38,r);
    if(draw+rush>.025){
      c=(c*2.+frame(tc+streak)+frame(tc+streak*.53)+frame(tc+streak*.21)+frame(tc+streak*1.42))/6.;
      c.r=mix(c.r,frame(tc+streak*.82).r,.27);
      c.b=mix(c.b,frame(tc-streak*.39).b,.37);
    }
    vec3 glowColor=texture2D(glow,tc).rgb;
    vec3 a=texture2D(glow,tc+vec2(.0043,.0071)).rgb;
    vec3 b=texture2D(glow,tc-vec2(.0043,.0071)).rgb;
    vec3 d=texture2D(glow,tc+vec2(-.006,.006)).rgb;
    vec3 e=texture2D(glow,tc+vec2(.006,-.006)).rgb;
    vec3 diffused=(glowColor*2.+a+b+d+e)*.16667;
    vec3 light=max(diffused-vec3(.561,.52,.46),vec3(0.));
    c+=light*light*vec3(.562,.533,.452)*clamp(1.34-c*.94,0.,1.);
    // Dense blacks, blue skylight and a warm shoulder.
    vec3 haze=vec3(.039,.048,.063)*max(.0,1.-dot(c,vec3(.6,1.,.4)));
    c+=haze;
    c=(c-.37)*1.106+.356;
    c=1.-(1.-c)/(1.+.081*max(vec3(0.),c-.71));
    c*=vec3(1.035,1.014,1.006);
    float grey=dot(c,vec3(.242,.665,.093));
    c=mix(vec3(grey),c,1.052-.67*draw-.42*danger);
    float falloff=smoothstep(.068,.497,r);
    c*=1.-(.374+.168*danger)*falloff;
    c+=vec3(.6,.019,.007)*falloff*(danger*.45+trauma);
    c+=vec3(.99,.81,.49)*impact*.311;
    c+=grain*.026;
    gl_FragColor=vec4(c,1.);
  }`;
class Film {
  constructor(stage) {
    this.stage=stage;
    const gl=stage.renderer;
    this.aa=gl.capabilities.isWebGL2 && !stage.software;
    this.unis={
      source:{value:null},glow:{value:null},depthBuffer:{value:null},pixel:{value:new T.Vector2()},
      nearZ:{value:stage.camera.near},farZ:{value:stage.camera.far},clock:stage.shared.clock,
      focus:{value:8},trauma:{value:0},danger:{value:0},impact:{value:0},
      rush:{value:0},draw:{value:0},aperture:{value:1}
    };
    this.eye=new T.Camera();
    this.pass=new T.Scene();
    const screen=new T.PlaneGeometry(2,2);
    this.blurs=new T.ShaderMaterial({uniforms:this.unis,vertexShader:screenVS,fragmentShader:filterFS,depthTest:false,depthWrite:false});
    this.finish=new T.ShaderMaterial({uniforms:this.unis,vertexShader:screenVS,fragmentShader:filmFS,depthTest:false,depthWrite:false});
    this.screen=mesh(this.pass,screen,this.finish);
  }
  resize(w,h,quality) {
    const samples=this.aa ? quality==='high'?4:2 : 0;
    if(this.frame && this.frame.width===w && this.frame.height===h && this.frame.samples===samples)return;
    this.frame?.dispose();this.small?.dispose();
    this.frame=new T.WebGLRenderTarget(w,h,{samples});
    this.frame.depthTexture=new T.DepthTexture(w,h);
    this.small=new T.WebGLRenderTarget(max(2,floor(w/5)),max(2,floor(h/5)),{depthBuffer:false});
    this.unis.pixel.value.set(1/w,1/h);
    this.unis.source.value=this.frame.texture;
    this.unis.depthBuffer.value=this.frame.depthTexture;
    this.unis.glow.value=this.small.texture;
  }
  render() {
    const {renderer:r,camera,scene,quality}=this.stage;
    this.resize(r.domElement.width,r.domElement.height,quality);
    r.setRenderTarget(this.frame);
    r.render(scene,camera);
    this.screen.material=this.blurs;
    r.setRenderTarget(this.small);
    r.render(this.pass,this.eye);
    r.setRenderTarget(null);
    this.screen.material=this.finish;
    r.render(this.pass,this.eye);
  }
}
