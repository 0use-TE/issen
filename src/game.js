const $=s=>document.getElementById(s),T=THREE,pi=Math.PI,{sin,cos,abs,min,max,hypot}=Math,cl=(v,a=0,b=1)=>min(b,max(a,v)),mix=(a,b,n)=>a+(b-a)*n,V=(...a)=>new T.Vector3(...a)
let seed=3;function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
function sky(){
const c=$('sky').getContext('2d'),w=2048,h=1152,x=1024,y=310,r=144
function disc(a,b,d,k){c.fillStyle=k;c.beginPath();c.arc(a,b,d,0,7);c.fill()}
function poly(k,...p){c.fillStyle=k;c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.fill()}
let g=c.createLinearGradient(0,0,0,770);['#061128','#174366','#6497ad','#ccdfd9'].forEach((k,i)=>g.addColorStop(i/3,k));c.fillStyle=g;c.fillRect(0,0,w,h)
for(let i=0;i<700;i++)disc(rnd()*w,rnd()*490,rnd()*1.5,'#e6feff88')
g=c.createRadialGradient(x,y,130,x,y,560);g.addColorStop(0,'#c7faffad');g.addColorStop(.32,'#b4eaff44');g.addColorStop(1,'#86dfff00');disc(x,y,560,g)
disc(x,y,r,'#fffce6');c.save();c.clip()
for(let i=0;i<400;i++){let a=x+rnd()*300-150,b=y+rnd()*300-150;for(let j=0;j<25;j++)disc(a+rnd()*34,b+rnd()*30,rnd()*16,'#678a9105')}c.restore()
for(let i=0;i<40;i++){let a=rnd()*w,b=rnd()*415+65;if(abs(a-x)<310&&b<385)continue;for(let j=0;j<70;j++){c.fillStyle=i%3?'#a5dae507':'#081e3709';c.beginPath();c.ellipse(a+rnd()*400-200,b+rnd()*37-18,rnd()*170,rnd()*13,-.047,0,7);c.fill()}}
function pine(a,b,size,k){c.save();c.translate(a,b);c.scale(size,size);poly(k,-.03,0,.01,-1,.03,0);for(let j=1;j<14;j++){let v=j/17;for(let s of [-1,1]){let l=s*(.045+v*.24)*(.5+rnd()*.7);poly(k,0,v-1.1,l,v-.89,l*.5,v-.94,l*.85,v-.87,0,v-.96)}}c.restore()}
for(let j=0;j<5;j++){
let k=['#66899c','#456982','#2a5169','#193b52','#112e41'][j],f=0
c.beginPath();c.moveTo(0,900)
let trees=[]
for(let i=0;i<=w;i+=3){f=f*.92+rnd()*9-4.5;let b=486+j*53-abs(i-x)*.13+sin(i*.009+j*5)*44+sin(i*.02+j)*13+sin(i*.044+j)*6+f
c.lineTo(i,b);if(j>=2&&rnd()<.6)trees.push([i,b+6,(rnd()*45+10)*(j-1)*.59])}
c.lineTo(w,900);c.fillStyle=k;c.fill();trees.forEach(t=>pine(...t,k))
if(j===3){c.save();c.translate(1480,544);for(let n=0;n<5;n++){let a=108-n*12,b=-n*40; c.fillStyle=k;c.fillRect(-a*.48,b-35,a*.96,60);poly(k,-a,b-44,-a*.76,b-38,0,b-74,a*.76,b-38,a,b-44,a*.87,b-31,0,b-25,-a*.87,b-31);for(let u=-2;u<=2;u++){c.fillStyle=rnd()<.45?'#f6bb70':'#365166';c.fillRect(u*a*.16,b-23,5,7)}}poly(k,-5,-213,0,-298,5,-213);for(let n=0;n<7;n++)disc(0,-243-5*n,5-n*.43,k);c.restore()}
g=c.createLinearGradient(0,440+j*44,0,660+j*40);g.addColorStop(0,'#aaceda00');g.addColorStop(1,'#92becf91');c.fillStyle=g;c.fillRect(0,300,w,600)}
for(let i=0;i<34;i++)pine(rnd()*370,630+rnd()*80,110+rnd()*275,'#0b2234')
for(let i=0;i<20;i++)pine(w-rnd()*270,665,100+rnd()*220,'#0b2234')
let d=c.getImageData(0,0,w,h);for(let i=0;i<d.data.length;i+=4){let n=rnd()*10-5;for(let j=0;j<3;j++)d.data[i+j]+=n}c.putImageData(d,0,0)
}sky()
let ren=new T.WebGLRenderer({canvas:$('world'),alpha:true,antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(33,1,.05,65)
function resize(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();ren.setPixelRatio(min(1.55,devicePixelRatio,2100/innerWidth));ren.setSize(innerWidth,innerHeight);$('sky').style.width=max(innerWidth,innerHeight*16/9)+'px';$('sky').style.left=min(0,(innerWidth-innerHeight*16/9)/2)+'px'}onresize=resize;resize()
scene.fog=new T.FogExp2(0x7194a5,.026)
scene.add(new T.HemisphereLight(0xc8e5ff,0x90849a,1.65))
function light(k,n,x,y,z){let l=new T.DirectionalLight(k,n);l.position.set(x,y,z);scene.add(l)}light(0xc4ecff,3.3,-1,2,-3);light(0xffebd2,1.35,2,4,3)
const group=p=>{let o=new T.Group();p.add(o);return o},mats={}
function mesh(p,g,k,x=0,y=0,z=0){let m=new T.Mesh(g,k.isMaterial?k:(mats[k]??=new T.MeshStandardMaterial({color:k,flatShading:true,roughness:.78})));p.add(m);m.position.set(x,y,z);return m}
const sphere=new T.SphereGeometry(1,12,9),cube=new T.BoxGeometry()
function ball(p,k,x,y,z,a,b,d){let m=mesh(p,sphere,k,x,y,z);m.scale.set(a,b,d);return m}
function box(p,k,x,y,z,a,b,d){let m=mesh(p,cube,k,x,y,z);m.scale.set(a,b,d);return m}
function cyl(p,k,x,y,z,a,b,h,n=12){return mesh(p,new T.CylinderGeometry(a,b,h,n),k,x,y,z)}
let floor=mesh(scene,new T.PlaneGeometry(52,32),new T.MeshBasicMaterial({color:0x213949}),0,-.03,-5);floor.rotation.x=-pi/2
let grassTime={value:0}
function field(){
let pos=[],col=[],idx=[],wind=[]
function blade(x,y,z,h,w,lean,color,bend=0){
let n=pos.length/3;pos.push(x-w,y,z,x+w,y,z,x+lean+w*.44,y+h*.76,z,x+lean-w*.44,y+h*.76,z,x+lean*1.42,y+h,z);idx.push(n,n+1,n+2,n+2,n+3,n,n+3,n+2,n+4)
for(let j=0;j<5;j++){let s=j<2?.65:1;col.push(color[0]*s,color[1]*s,color[2]*s);wind.push(bend+(j<2?0:j===4?h:h*.76))}}
for(let i=0;i<68000;i++){
let x=rnd()*42-21,z=rnd()*22-16,b=cl(max((abs(z)-1.89)*.86,(abs(x)-6.4)*.7)),h=((.15+.65*rnd())*(.12+b)+.09*b*sin(x*1.8+z))*(z>1.5?.40:1),v=.48+.52*rnd(),tip=rnd()<.43&&b>.25
if(b===0&&rnd()<.63)continue
let a=h*(.1+rnd()*.26);blade(x,-.04,z,h,.009+rnd()*.011,a,[.038*v,.138*v,.18*v])
if(tip)blade(x+a*1.42,h-.04,z,h*.31,.009+rnd()*.011,h*.125,[.84*v,.94*v,v],h)
}
for(let i=0;i<7500;i++){let x=rnd()*20-10,z=rnd()*5-2.5,v=rnd()**4;blade(x,-.026,z,.012,.01+rnd()*.09,.02,[.055+v*.17,.104+v*.21,.14+v*.23])}
let g=new T.BufferGeometry();for(let [k,a,n] of [['position',pos,3],['tint',col,3],['wind',wind,1]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));g.setIndex(idx)
mesh(scene,g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:grassTime},vertexShader:`
attribute vec3 tint;attribute float wind;uniform float t;varying vec3 v;
void main(){vec3 p=position;p.x+=wind*(.12*sin(t*2.-p.x*1.4+p.z)+.07*sin(p.z*3.+t*3.));v=mix(tint,vec3(.43,.58,.67),smoothstep(3.,18.,-p.z)*.98);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,fragmentShader:'varying vec3 v;void main(){gl_FragColor=vec4(v,1.);}' }))
}field()
let flecks=new Float32Array(420);for(let i=0;i<420;i+=3){flecks[i]=rnd()*20-10;flecks[i+1]=rnd()*5;flecks[i+2]=rnd()*10-7}
let pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(flecks,3));let pollen=new T.Points(pg,new T.PointsMaterial({color:0xffedb4,size:.019,transparent:true,opacity:.72}));scene.add(pollen)

const dark=0x111523,ink=0x1a2436,gold=0xc59654,red=0xc5231b,blue=0x275382,skin=0xad7153,white=0xe4dccb,black=0x090d17
function segment(p,k,a,b,n=10){let m=cyl(p,k,0,0,0,b,a,1,n);return function(q,r){m.position.copy(q).lerp(r,.5);m.scale.y=q.distanceTo(r)+.025;m.quaternion.setFromUnitVectors(V(0,1,0),r.clone().sub(q).normalize())}}
function fighter(i){
let root=group(scene),body=group(root),head=group(body),sword=group(body),robe=i?white:ink,trim=i?blue:red,shade=i?0x918d88:dark
let shadow=ball(root,new T.MeshBasicMaterial({color:0x030916,transparent:true,opacity:.68}),0,-.015,.05,.83,.012,.27)
cyl(body,robe,0,.25,0,.246,.165,.49).scale.x=.81
ball(body,robe,0,.47,0,.195,.113,.289)
for(let s of [-1,1]){
let lap=box(body,shade,.168,.33,.06*s,.052,.44,.075);lap.rotation.x=s*.58;lap.rotation.z=-.17
let skirt=cyl(body,robe,-.11,.015,.116*s,.17,.24,.31,9);skirt.rotation.z=-.27;skirt.scale.z=.66
}
for(let j=0;j<4;j++)cyl(body,j===2?trim:dark,0,.02+.043*j,0,.209,.21,.045).scale.x=.96
box(body,gold,.205,.106,0,.022,.059,.08)
let sheath=group(body);sheath.position.set(-.09,.05,.22);sheath.rotation.z=1.18
cyl(sheath,black,0,-.35,0,.037,.029,1.08);for(let a of [-.89,.16,.05])cyl(sheath,gold,0,a,0,.039,.039,.035)
head.position.y=.565
ball(head,skin,.024,.176,0,.132,.17,.124);ball(head,skin,.15,.154,0,.03,.034,.028)
ball(head,i?0xccc6bf:black,-.036,.214,0,.153,.183,.146)
for(let s of [-1,1]){ball(head,dark,.138,.193,.055*s,.019,.01,.032);box(head,black,.138,.215,.049*s,.022,.014,.068)}
ball(head,i?dark:black,.062,.096,0,.113,.087,.133)
if(!i){
let hat=group(head);hat.position.set(.01,.27,0);hat.rotation.z=-.13
cyl(hat,0x67492a,0,.111,0,.059,.397,.22,32);cyl(hat,0xb18b55,0,.003,0,.401,.402,.015,36)
cyl(hat,0x30241d,0,-.007,0,.39,.36,.012,36)
for(let j=0;j<24;j++){let a=2*pi*j/24;segment(hat,0x94724a,.005,.003,4)(V(.4*cos(a),.01,.4*sin(a)),V(.06*cos(a),.224,.06*sin(a)))}
}else{
ball(head,white,-.128,.353,0,.094,.089,.083);ball(head,dark,-.124,.317,0,.088,.029,.08)
for(let j=-2;j<=2;j++)ball(head,white,-.148,.154,j*.046,.062,.234,.05).rotation.z=-.34
for(let j of [-1,1])ball(head,white,.095,.204,j*.106,.038,.142,.029).rotation.z=.19
}
for(let j=0;j<3;j++)ball(body,trim,0,.536+j*.033,0,.216-j*.011,.062,.211-j*.015).rotation.x=.13*j
let tails=Array.from({length:2},(_,u)=>Array.from({length:10},()=>box(body,trim,0,0,0,.11,.028,u?.084:.126)))
let arms=[],legs=[]
for(let s of [-1,1]){
let upper=segment(body,robe,.118,.15),low=segment(body,dark,.086,.055),glove=ball(body,dark,0,0,0,.069,.07,.062),wrist=segment(body,gold,.063,.062)
let shoulder=ball(body,robe,0,.43,.223*s,.128,.133,.128)
arms.push((hand,amt)=>{
let a=shoulder.position,el=a.clone().lerp(hand,.49);el.y-=Math.sqrt(max(.005,.102-a.distanceToSquared(hand)*.25))*.83;el.z+=.095*s;el.x-=.045
upper(a,el);low(el,hand);glove.position.copy(hand);wrist(el.clone().lerp(hand,.72),el.clone().lerp(hand,.84))
})
let thigh=segment(root,robe,.156,.187,12),shin=segment(root,dark,.092,.055),hem=segment(root,shade,.175,.172),shoe=ball(root,black,0,0,0,.162,.069,.079),sole=ball(root,0x785d42,0,0,0,.17,.027,.08)
legs.push((y,step,lift,sink)=>{
let hip=V(.02,y,s*.108),foot=V(s*.35+step,.08+lift,s*.147),knee=hip.clone().lerp(foot,.55);knee.x+=.126+sink*.65
if(f.act==="dead"){let d=cl(f.t/.84);foot.x=mix(foot.x,-.32,d);knee.x=mix(knee.x,.22,d);knee.y=mix(knee.y,.154,d)}thigh(hip,knee);shin(knee,foot);hem(hip.clone().lerp(knee,.89),knee);shoe.position.copy(foot);shoe.position.x+=.054;sole.position.copy(shoe.position);sole.position.y-=.048
})
}
cyl(sword,dark,0,-.123,0,.027,.028,.354);for(let j=0;j<8;j++)cyl(sword,j%3?0x6c5341:gold,0,-.285+j*.041,0,.029,.029,.012)
cyl(sword,gold,0,.034,0,.087,.087,.02);cyl(sword,black,0,.05,0,.08,.08,.014)
const edge=new T.MeshBasicMaterial({color:0xf0feff})
for(let n=0;n<9;n++){let a=n/9,b=(n+1)/9;for(let j=0;j<2;j++){
let off=j?.016:0;segment(sword,j?edge:0x91adbb,j?.008:.017,n===8?.001:j?.008:.017,6)(V(.086*a*a+off,.062+a,0),V(.086*b*b+off,.062+b,0))}}
let trail=mesh(body,new T.RingGeometry(.44,1.15,32,1,-.9,1.6),new T.MeshBasicMaterial({color:i?0xb5e7ff:0xffdfae,transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}))
let f={i,root,score:0,pose(t){
let p=cl(f.t/f.dur),a=f.act,move=f.move||0,w=f.walk,dead=a==='dead'?cl(p*1.12):0,fall=cl(dead*2-1),hurt=a==='hurt'||a==='stun'?sin(pi*(.23+.77*p)):0,ev=a==='dodge'?sin(pi*p):0,guard=a==='guard'?1:0
let sink=.07*move+.22*ev+.05*guard+.48*dead+.03*hurt,lean=-.1-.12*move+.35*hurt-.32*ev,angle=.63+.045*sin(t*1.8+2*i),hx=.46,hy=.28,hz=0,slash=0,twist=0
if(guard){angle=1.43;hx=.393;hy=.19;hz=.11}
if(hurt){angle=1.98;hy=.44}
if(ev){angle=-.45;hx=.36;hy=.24}
if(attacks[a]){
let ready=cl(f.t/f.hit),sw=cl((f.t-f.hit+.105)/.18),re=cl((f.t-f.hit-.1)/(f.dur-f.hit-.1)),amp=cl(ready*3)*(1-re),ia=a==='ia',heavy=a==='heavy'
slash=sin(pi*sw)
hx=mix(.46,mix(ia?.09:heavy?.15:.34,.66,sw),amp);hy=mix(.28,mix(ia?.1:heavy?.87:.68,ia?.47:.16,sw),amp);hz=ia?.25*amp:0
angle=mix(angle,mix(ia?-1.1:heavy?2.57:1.97,ia?.64:-.39,sw),amp);lean+=amp*mix(ia?-.32:.18,-.39,sw);sink+=amp*(ia?.22:.09);twist=(.5-sw)*.36*amp
}
if(dead){angle=mix(angle,-.55,dead);hy=mix(hy,.07,dead);hx=mix(hx,.26,dead)}
let y=.904-sink+.011*sin(t*2.7+i)+move*.026*abs(sin(w))
body.position.set(.08*move+.17*ev,y+.038*fall,0);body.rotation.set(0,twist,lean-.66*fall);head.rotation.z=-lean*.69-.4*dead
legs.forEach((fn,j)=>fn(y,(j?1:-1)*move*.21*sin(w),max(0,(j?1:-1)*cos(w))*move*.11,sink))
sword.position.set(hx,hy,hz);sword.rotation.z=angle-pi/2
arms.forEach((fn,j)=>{let l=j?-.043:-.223;fn(V(hx+l*cos(angle),hy+l*sin(angle),hz+(j?.02:-.02)))})
trail.position.copy(sword.position);trail.rotation.z=angle+(a==="ia"?-1.12:.42);trail.material.opacity=.27*slash
tails.forEach((tail,u)=>{let v=V(-.13,.555,u?.1:-.09);tail.forEach((m,j)=>{let ang=.15+.24*sin(t*5-j*.65+u)+u*.25-.16*move,l=(i?.059:.095)*(u?.76:1);m.scale.x=l*1.19;m.rotation.x=.63+.28*sin(t*4+j);m.rotation.z=ang;m.position.copy(v);m.position.x-=l*.48*cos(ang);m.position.y-=l*.48*sin(ang);v.x-=l*cos(ang);v.y-=l*sin(ang)})})
root.position.set(f.x+(i?1:-1)*.38*dead*cos(f.yaw),0,f.z-(i?1:-1)*.38*dead*sin(f.yaw));root.rotation.y=f.yaw;root.scale.x=i?-1:1
}}
return f}
const attacks={light:[.21,.51,20,24,1.85,.33],heavy:[.46,.94,40,63,2.06,.46],ia:[.69,1.24,60,48,2.05,1.53]},fs=[fighter(0),fighter(1)]

const keys=new Set(),pressed=new Set(),maps=[['KeyA','KeyD','KeyR','KeyT','KeyW','KeyS','KeyF','KeyG','KeyH'],['ArrowLeft','ArrowRight','KeyU','KeyI','ArrowUp','ArrowDown','KeyJ','KeyK','KeyL']]
let state='menu',paused=false,mode=0,timer=60,phase=0,clock=0,hitstop=0,shake=0,zoom=0,msgTime=0,muted=false,audio,master,noise,win=-1,round=1
function initSound(){
if(audio){audio.resume();return}
audio=new AudioContext();master=audio.createGain();master.connect(audio.destination);master.gain.value=muted?0:.45
noise=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate);let a=noise.getChannelData(0)
for(let j=0;j<a.length;j++)a[j]=Math.random()*2-1
let wind=audio.createBufferSource(),filter=audio.createBiquadFilter(),vol=audio.createGain();wind.buffer=noise;wind.loop=true;filter.frequency.value=395;vol.gain.value=.26;wind.connect(filter).connect(vol).connect(master);wind.start()
}
function tone(freq,dur,gain,no=false,end=freq){
if(!audio||muted)return
let t=audio.currentTime,s=no?audio.createBufferSource():audio.createOscillator(),g=audio.createGain(),f=no?audio.createBiquadFilter():s
if(no){s.buffer=noise;f.type='bandpass';s.connect(f)}f.frequency.setValueAtTime(freq,t);f.frequency.exponentialRampToValueAtTime(end,t+dur)
g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(gain,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);f.connect(g).connect(master);s.start();s.stop(t+dur)
}
function clang(big){for(let n of [761,1446,2537,4112])tone(n,big?1.25:.5,.095);tone(4300,.2,.55,true,900)}
function drum(){tone(146,.76,.64,false,39);tone(500,.23,.46,true,95)}
function show(a='',b='',d=.55){$('call').innerHTML=a+(b?'<div>'+b+'</div>':'');msgTime=d}
function act(f,a,d=1){f.act=a;f.t=0;f.dur=d;f.move=0}
function reset(menu=false){
fs.forEach((f,i)=>{Object.assign(f,{x:(i?1:-1)*(menu?1.92:2.28),z:0,yaw:0,walk:0,hp:100,po:100,cd:0,parry:false,poWait:0,push:0,vz:0});act(f,'idle')})
keys.clear();pressed.clear();shake=zoom=hitstop=0;timer=60;phase=0;state=menu?'menu':'intro'
$('bar').hidden=$('dock').hidden=!menu;$('hud').hidden=$('foot').hidden=menu
if(menu)show();else{drum();show('第 '+round+' 局',mode?'一 刀 生 死':'武 士 决 斗',1.12)}
}
function start(){initSound();round=1;fs.forEach(f=>f.score=0);reset()}
function pause(yes){paused=yes;keys.clear();pressed.clear();$('help').hidden=!yes;$('home').hidden=state==='menu';$('ht').textContent=state==='menu'?'对决说明':'已暂停';$('back').textContent=state==='menu'?'返回':'继续对决';if(yes)audio?.suspend();else audio?.resume()}
$('start').onclick=start;$('guide').onclick=()=>pause(true);$('back').onclick=()=>pause(false);$('home').onclick=()=>{pause(false);reset(true)}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
$('sound').onclick=()=>{muted=!muted;if(!muted)initSound();if(master)master.gain.value=muted?0:.45;$('wave').setAttribute('d',muted?'M16 9l6 6m0-6l-6 6':'M15 8q4 4 0 8m3-11q7 7 0 14')}
Array.from($('mode').children).forEach((b,i)=>b.onclick=()=>{mode=i;for(let j=0;j<2;j++)$('mode').children[j].classList.toggle('sel',j===i);$('hint').textContent=i?'空格开始 · 一刀定胜负':'空格开始 · 五局三胜'})
onkeydown=e=>{
let k=e.code;if(k==='Space'||k.startsWith('Arrow'))e.preventDefault();if(e.repeat)return
if(k==='Escape'){pause(!paused);return}
if(paused)return
if(k==='KeyM')$('sound').click()
if(k==='Space'){if(state==='menu'||state==='over')start();else if(state==='result'&&phase>1)next()}
if(k==='Enter'&&state==='over'){reset(true);e.preventDefault()}
keys.add(k);pressed.add(k)
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();pressed.clear();if(state!=='menu'&&!paused)pause(true)}
$('hud').innerHTML=[0,1].map(i=>'<section class="'+(i?'right':'')+'"><div class="name"><b>P'+(i+1)+'</b>'+(i?'雪':'墨')+'<em id="s'+i+'"></em></div><div class="hp"><i id="h'+i+'"></i></div><div class="po"><i id="p'+i+'"></i></div></section>').join('<div id="time"></div>')
function hud(){fs.forEach((f,i)=>{$('s'+i).textContent='◆'.repeat(f.score)+'◇'.repeat(3-f.score);$('h'+i).style.width=f.hp+'%';$('p'+i).style.width=f.po+'%'})
$('time').innerHTML=Math.ceil(timer)+'<div>'+(mode?'一刀生死':'第 '+round+' 局')+'</div>'}
let sparks=[],sparkGeo=new T.OctahedronGeometry(1)
function burst(x,z,big=false,hit=false){
for(let j=0;j<(big?56:25);j++){let m=mesh(scene,sparkGeo,new T.MeshBasicMaterial({color:hit?0xf45c34:big?0xfff7da:j%2?0xffb32c:0xffe29a}),x,1.18,z),a=rnd()*pi*2,v=1+rnd()*5
m.scale.set(.012,.009,.04+rnd()*.085);sparks.push({m,v:V(cos(a)*v,sin(a)*v,rnd()*3-1),life:.13+rnd()*.39})}}
function face(f,o){let x=abs(o.x-f.x),dz=o.z-f.z;f.yaw=Math.atan2(f.i?dz:-dz,x)}
function aim(f){return [(f.i?-1:1)*cos(f.yaw),(f.i?1:-1)*sin(f.yaw)]}
function control(f,o,dt){
f.t+=dt;f.cd-=dt;f.poWait-=dt
let m=maps[f.i],held=j=>keys.has(m[j]),tap=j=>pressed.has(m[j]),x=held(1)-held(0),z=held(3)-held(2),len=hypot(x,z)
if(len){x/=len;z/=len}
f.x+=f.push*dt;f.z+=f.vz*dt;f.push*=Math.exp(-10*dt);f.vz*=Math.exp(-10*dt)
if(f.act!=='guard'&&f.act!=='idle'&&f.t>=f.dur){if(f.act==='stun')f.po=70;act(f,'idle')}
if(f.act==='guard'&&!held(5)&&f.t>.13)act(f,'idle')
if(f.act==='idle'||f.act==='guard'){
face(f,o)
if(tap(4)){
act(f,'dodge',.45);f.dx=len?x:-aim(f)[0];f.dz=len?z:-aim(f)[1];tone(590,.26,.36,true,160)
}else if(f.act==='idle'){
let a=tap(6)?'light':tap(7)?'heavy':tap(8)?'ia':''
if(held(5)||tap(5)){act(f,'guard');f.parry=f.cd<=0&&tap(5);f.cd=.34}
else if(a){let [hit,dur]=attacks[a];act(f,a,dur);f.hit=hit;f.done=f.swung=false;if(a==='ia')tone(618,.28,.08,false,1200)}
else {f.move=len?1:0;f.x+=x*dt*2.32;f.z+=z*dt*2.55;let w=f.walk;f.walk+=dt*10*f.move;if(Math.floor(f.walk/pi)!==Math.floor(w/pi))tone(310,.11,.21,true,120)}
}}
if(f.act==='dodge'){let ds=dt*6.5*sin(pi*cl(f.t/.34));f.x+=f.dx*ds;f.z+=f.dz*ds}
if(f.act==='idle'&&f.poWait<=0)f.po=min(100,f.po+dt*31)
if(attacks[f.act]){
let [dx,dz]=aim(f),s=cl((f.t-f.hit+.17)/.17),ds=attacks[f.act][5]*(s-cl((f.t-dt-f.hit+.17)/.17))

f.x+=dx*ds;f.z+=dz*ds
if(!f.swung&&f.t>=f.hit-.115){tone(950,.28,.6,true,230);f.swung=true}
}
}
function bounds(){let [a,b]=fs
for(let f of fs){f.x=cl(f.x,-5.9,5.9);f.z=cl(f.z,-1.43,1.43)}
if(b.x-a.x<.86){let x=cl((a.x+b.x)/2,-5.47,5.47);a.x=x-.43;b.x=x+.43}
}
function contact(f,o){
let spec=attacks[f.act];if(!spec||f.done||f.t<f.hit)return false;f.done=true
let [dx,dz]=aim(f),x=o.x-f.x,z=o.z-f.z
return !(o.act==='dodge'&&o.t<.275)&&x*dx+z*dz>0&&abs(dx*z-dz*x)<(f.act==='ia'?.48:.68)&&hypot(x,z)<=spec[4]
}
function strike(f,o){
let [dx,dz]=aim(f),[,,damage,po]=attacks[f.act],block=o.act==='guard',parry=block&&o.parry&&o.t<=.12
let x=mix(f.x,o.x,block?.64:.91),z=mix(f.z,o.z,block?.64:.91)
burst(x,z,parry,!block);zoom=parry?.58:.34;shake=parry?.065:.039;hitstop=parry?.115:.072
if(parry){clang(true);act(f,'hurt',.67);f.push=-dx*3;f.vz=-dz*3;show('弹反','',.36);return}
o.push=dx*(block?2.65:5);o.vz=dz*(block?2.65:5)
if(block){clang(false);o.po=max(0,o.po-po);o.poWait=1.1;if(!o.po){act(o,'stun',1.2);show('破防','',.5);drum()}return}
drum();tone(1900,.3,.71,true,90);o.hp=max(0,o.hp-(mode?100:damage));act(o,'hurt',.35)
}
function finish(i){
win=i;if(i>=0)fs[i].score++;state='result';phase=0;zoom=.8;show()
for(let f of fs)act(f,!f.hp?'dead':'idle',1.12)
}
function next(){if(win>=0&&fs[win].score>=3)return;round++;reset()}
function step(dt){
if(hitstop>0){hitstop-=dt;return}
phase+=dt
if(state==='intro'&&phase>=1.25){state='fight';show('始','',.38);clang(false);pressed.clear()}
if(state==='fight'){
timer=max(0,timer-dt)
let [a,b]=fs;let ox=a.x,oz=a.z;control(a,b,dt);control(b,{x:ox,z:oz},dt);bounds()
let l=contact(a,b),r=contact(b,a)
if(l&&r){clang(true);burst((a.x+b.x)/2,(a.z+b.z)/2,true);hitstop=.1;shake=.05;zoom=.4;for(let f of fs){act(f,'hurt',.32);f.push=f.i?4:-4}}
else if(l)strike(a,b);else if(r)strike(b,a)
if(!a.hp||!b.hp||!timer)finish(a.hp===b.hp?-1:a.hp>b.hp?0:1)
}else if(state==='result'){
for(let f of fs)f.t+=dt*(phase<.8?.29:1)
if(phase>1.55){let end=fs.some(f=>f.score>=3)
if(end){state='over';drum()}
show(win<0?'平局':(win?'雪':'墨')+' 胜',end?'获胜 · 空格再战　 Enter 回到标题':'下一局即将开始',end?Infinity:2.2)}
if(phase>=3.7)next()
}
pressed.clear()
}

let cx=0,cz=0,dist=6.45,rot=.083,cy=1.44
function draw(dt){
let [a,b]=fs,menu=state==='menu',fin=state==='result'||state==='over',dx=b.x-a.x,dz=b.z-a.z
let damp=1-Math.exp(-dt*6),ang=menu?.088+.036*sin(clock*.25):cl(-Math.atan2(dz,dx),-.76,.76)+.076*sin(clock*.5)+(fin?.16:zoom*.19)
rot=mix(rot,ang,damp);cx=mix(cx,(a.x+b.x)/2,damp);cz=mix(cz,(a.z+b.z)/2,damp)
let sep=abs(dx*cos(rot)-dz*sin(rot)),depth=abs(dx*sin(rot)+dz*cos(rot))
let target=max(menu?6.48:5.16,((sep*.5+1.05)/(.29*cam.aspect))+.48*depth,4.6+.46*depth)
dist=mix(dist,target-(menu?0:zoom*.62),target>dist?1-Math.exp(-10*dt):damp*.62)
cy=mix(cy,menu?1.43:fin?1.39:1.92+.17*abs(dz),damp)
cam.position.set(cx+dist*sin(rot),cy,cz+dist*cos(rot))
cam.lookAt(cx+shake*(rnd()-.5),1.04+shake*(rnd()-.5),cz)
zoom*=Math.exp(-dt*(fin?.9:4));shake*=Math.exp(-dt*15)
grassTime.value=clock;for(let f of fs)f.pose(clock)
for(let i=0;i<flecks.length;i+=3){flecks[i]+=dt*(.55+.29*sin(i));if(flecks[i]>10)flecks[i]=-10;flecks[i+1]+=dt*.15*sin(clock+i)}
pg.attributes.position.needsUpdate=true
for(let i=sparks.length-1;i>=0;i--){let s=sparks[i],d=dt*(hitstop>0?.18:1);s.life-=d;s.m.position.addScaledVector(s.v,d);s.v.y-=d*12;s.m.lookAt(s.m.position.clone().add(s.v));if(s.life<=0){scene.remove(s.m);s.m.material.dispose();sparks.splice(i,1)}}
if(!menu){let id=[Math.ceil(timer),round,mode,...fs.flatMap(f=>[f.score,f.hp,Math.floor(f.po)])].join();if(id!==hud.prev){hud();hud.prev=id}}
ren.render(scene,cam)
}
reset(true)
let prev=performance.now(),acc=0
function loop(now){requestAnimationFrame(loop)
let dt=cl((now-prev)/1000,0,.1);prev=now;if(paused)return
clock+=dt;if(msgTime>0&&(msgTime-=dt)<=0)show()
acc+=dt;while(acc>=1/120){step(1/120);acc-=1/120}
draw(dt)}
requestAnimationFrame(loop)

