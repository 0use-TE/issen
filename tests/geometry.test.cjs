const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const read=file=>fs.readFileSync(path.resolve(__dirname,'..',file));
const env=vm.createContext({
  Blob,Response,atob,DecompressionStream,
  ASSETS:{domaruMesh:'data:application/octet-stream;base64,'+read('assets/domaruMesh.bin').toString('base64')}
});
for(const file of ['vendor/three.min.js','src/duel.js','src/forge.js','src/armor.js','src/ronin.js','src/motion.js','src/camera.js']){
  vm.runInContext(read(file).toString(),env,{filename:file});
}
const {Duel,DT,CUTS,TRACKS,Puppet,T,BONE,ChaseCamera,unpackArmor}=vm.runInContext(
  '({Duel,DT,CUTS,TRACKS,Puppet,T,BONE,ChaseCamera,unpackArmor})',env
);
const ready=unpackArmor().then(armor=>{
  const stage={
    scene:new T.Scene(),casters:new T.Scene(),textures:{armor},
    actorMaterial:()=>Object.assign(new T.MeshBasicMaterial(),{uniforms:{bladeOut:{value:1},flash:{value:0}}})
  };
  return [new Puppet(0,stage),new Puppet(1,stage)];
});

test('full and lightweight armour unpack with valid indices, normals, UVs and joint assignments',async()=>{
  const actors=await ready;
  for(const actor of actors) {
    for(const low of [false,true]){
      actor.detail(low,!low);
      const tris=(actor.skin.geometry.index.count+actor.armor.geometry.index.count)/3;
      if(low)assert.ok(tris<24500);
      else assert.ok(tris>120000);
      for(const {geometry:g} of [actor.skin,actor.armor]){
        const attr=g.attributes;
        const n=attr.position.count;
        assert.equal(g.index.count%3,0);
        for(const value of g.index.array)if(value>=n)assert.fail('Index outside vertex array');
        for(const key of ['position','normal','info','uv']){
          assert.equal(attr[key].count,n);
          assert.ok(attr[key].array.every(Number.isFinite));
        }
        for(let i=0;i<n;i++){
          if(attr.info.getX(i)<0||attr.info.getX(i)>=actor.palette.length)assert.fail('Unknown body joint');
        }
      }
    }
    actor.detail(false,true);
  }
});

test('every attack has a complete pose and a finite sword transform at contact',async()=>{
  const [actor]=await ready;
  const d=new Duel();
  d.reset('intro');const f=d.hero;
  actor.update(f,0,DT);
  assert.ok(actor.hilt.distanceTo(actor.tip)<.05);
  for(const [name,s] of Object.entries(CUTS)){
    const track=TRACKS[s.clip];
    assert.equal(track.length,3);
    for(const key of track)assert.equal(key.length,13);
    d.attack(f,name,0);
    for(let j=0;j<=Math.ceil(s.duration/DT);j++){
      f.time=j*DT;
      actor.update(f,2+f.time,DT,1.25);
      if(Math.abs(s.hit-f.time)<DT){
        assert.ok(actor.hilt.distanceTo(actor.tip)>.96,name);
        assert.ok(actor.tip.z<f.z-1.38,name);
        for(const m of actor.palette)assert.ok(m.elements.every(Number.isFinite),name);
      }
    }
  }
});

test('a roll rotates the body in world space, then returns the feet to the clearing',async()=>{
  const [actor]=await ready;
  const d=new Duel();d.reset();const f=d.hero;
  for(const [x,z] of [[1,0],[0,-1],[0,1],[-1,0]]){
    d.roll(f,x,z);
    for(let i=0;i<=82;i++){
      f.time=i*DT;
      actor.update(f,1+f.time,DT);
      if(i===42)assert.ok(actor.palette[BONE.hip].elements[5]<-.9);
    }
    for(const foot of actor.feet)assert.ok(foot.y>=.079 && foot.y<.16);
  }
});

test('the locked camera preserves horizontal separation under extreme mouse input',()=>{
  const shader={};
  for(const key of ['focus','aperture','rush','impact','trauma','danger','draw'])shader[key]={value:0};
  for(const aspect of [4/3,16/9,21/9]){
    for(const gap of [1.05,2.64,5,9])for(const shoulder of [-.61,0,.766]) {
      const stage={camera:new T.PerspectiveCamera(38,aspect,.058,125),film:{unis:shader}};
      const camera=new ChaseCamera(stage),d=new Duel();
      d.reset('fight');d.hero.z=gap/2;d.foe.z=-gap/2;
      camera.shoulder=shoulder;camera.idleMouse=5;
      for(let n=0;n<34;n++)camera.update(d,1/60,n/60);
      const [a,b]=d.fighters.map(f=>new T.Vector3(f.x,1.19,f.z).project(stage.camera));
      for(const v of [a,b])assert.ok(Math.abs(v.x)<.96&&Math.abs(v.y)<.95);
      assert.ok(Math.abs(a.x-b.x)*aspect>.36);
    }
  }
});
