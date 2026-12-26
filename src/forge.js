// Small parametric modeller. Each costume is a single indexed mesh with a matrix
// palette, including the steel, brocade, lacing and wind-driven pieces of silk.
const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x,y,z);
const up = V(0,1,0), down = V(0,-1,0), axisX = V(1,0,0), axisZ = V(0,0,1);
const mat4 = () => new T.Matrix4();
const rotation = (x=0,y=0,z=0,order='YXZ') => new T.Quaternion().setFromEuler(new T.Euler(x,y,z,order));
const one = V(1,1,1);
const hex = k => [(k>>16 & 255)/255, (k>>8 & 255)/255, (k & 255)/255];
function buffer(attributes,indices) {
  const g = new T.BufferGeometry();
  for (const key in attributes) {
    const [a,n] = attributes[key];
    g.setAttribute(key,new T.Float32BufferAttribute(a,n));
  }
  if (indices) g.setIndex(indices);
  return g;
}
function mesh(parent,geometry,material,order=0) {
  const m = new T.Mesh(geometry,material);
  m.frustumCulled = false;
  m.renderOrder = order;
  parent.add(m);
  return m;
}
function canvasTexture(width,height,draw) {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  draw(c.getContext('2d'),width,height);
  const tex = new T.CanvasTexture(c);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}
const PAINT = {
  cloth:0, metal:1, iron:2, skin:3, straw:4, edge:5, silk:6, enamel:7,
  lace:8, brocade:9, crest:10, bands:11, ribbon:12, hem:13, beam:14, stone:15, flame:16
};
const BONE = {
  hip:0, spine:1, head:2, blade:3, saya:4,
  leg:5, knee:7, foot:9, arm:11, wrist:13, hand:15, pad:17, apron:19, sash:21, cloak:22
};
const N_BONES = 23;
class Forge {
  constructor(seed) {
    this.p = []; this.c = []; this.f = []; this.tri = []; this.uv = [];
    this.bone = 0; this.type = 0; this.random = randomStream(seed);
    this.transform = null;
  }
  part(n,transform = null) { this.bone = n; this.transform = transform; return this; }
  // Grid evaluated in local coordinates. Optional fourth component is baked occlusion.
  grid(colour,type,n,m,fn,wrap=false,tm=1) {
    if(this.coarse){
      const source=fn,w=n,h=m;
      if(n>3)n=max(3,Math.ceil(n*.38));
      if(m>5)m=max(4,Math.ceil(m*.56));
      fn=(u,v)=>source(u,v,Math.round(u*w),Math.round(v*h));
    }
    const start = this.p.length/3, row = n+1;
    const rgb = hex(colour);
    for (let j=0;j<=m;j++) for (let i=0;i<=n;i++) {
      let a = fn(i/n,j/m,i,j);
      if (this.transform) {
        const v = V(a[0],a[1],a[2]).applyMatrix4(this.transform);
        a[0] = v.x; a[1] = v.y; a[2] = v.z;
      }
      const b = a[3] ?? 1;
      this.p.push(a[0],a[1],a[2]);
      this.c.push(rgb[0]*b,rgb[1]*b,rgb[2]*b);
      this.f.push(this.bone,type);
      this.uv.push(i/n*tm,j/m);
      if (j && i) {
        const k = start + j*row+i;
        this.tri.push(k-row-1,k-row,k, k,k-1,k-row-1);
      }
    }
    if (wrap) {
      this.seams ??= [];
      for (let j=0;j<=m;j++) this.seams.push(start+j*row,start+j*row+n);
    }
  }
  // Profile keys: height, X radius, Z radius, forward offset, side offset, occlusion.
  form(colour,type,keys,n=20,fn=null,from=0,to=TAU) {
    this.grid(colour,type,n,keys.length-1,(u,v,i,j)=>{
      const [h,rx,rz=rx,z=0,x=0,ao=1] = keys[j], a = mix(from,to,u);
      const p = [x+sin(a)*rx,h,z+cos(a)*rz,ao];
      return fn ? fn(p,a,v,i,j) : p;
    },to-from>TAU-.0001);
  }
  oval(colour,type,x,y,z,rx,ry,rz,n=12,m=8,fn=null) {
    this.grid(colour,type,n,m,(u,v)=>{
      const a = u*TAU, b = (v-.5)*PI;
      const p = [x+rx*sin(a)*cos(b),y+ry*sin(b),z+rz*cos(a)*cos(b),.84+.16*v];
      return fn ? fn(p,a,b) : p;
    },true);
  }
  // A tapered tube with a parallel-transported frame, used for rope, hair, wire and limbs.
  cord(colour,type,points,radius,n=6,closed=false) {
    const spine = points.map(p=>V(...p));
    if (closed) spine.push(spine[0]);
    const sides=[], fronts=[], end = spine.length-1;
    for (let j=0;j<=end;j++) {
      const last = spine[j-1] || (closed ? spine[end-1] : spine[0]);
      const next = spine[j+1] || (closed ? spine[1] : spine[end]);
      const d = next.clone().sub(last).normalize();
      const ax = j ? fronts[j-1] : abs(d.x)<.9 ? axisX : axisZ;
      sides.push(V().crossVectors(d,ax).normalize());
      fronts.push(V().crossVectors(sides[j],d).normalize());
    }
    this.grid(colour,type,n,end,(u,v,i,j)=>{
      const r = Array.isArray(radius) ? radius[j%points.length] : radius;
      const p = spine[j].clone().addScaledVector(sides[j],cos(u*TAU)*r).addScaledVector(fronts[j],sin(u*TAU)*r);
      return [p.x,p.y,p.z];
    },true);
  }
  hoop(colour,type,center,rx,rz,radius,n=24,fn=null) {
    const [x,y,z] = center;
    this.cord(colour,type,Array.from({length:n},(_,i)=>{
      const a = i*TAU/n,p = [x+sin(a)*rx,y,z+cos(a)*rz];
      return fn ? fn(p,a) : p;
    }),radius,5,true);
  }
  beam(colour,type,center,size) {
    for(let a=0;a<3;a++) for (const side of [-1,1]) {
      this.grid(colour,type,1,1,(u,v)=>{
        const p = center.slice(), b=(a+1)%3,c=(a+2)%3;
        p[a] += size[a]*side*.5; p[b] += (u-.5)*size[b]; p[c] += (v-.5)*size[c];
        return p;
      });
    }
  }
  done() {
    const g = buffer({position:[this.p,3],tint:[this.c,3],info:[this.f,2],uv:[this.uv,2]},this.tri);
    g.computeVertexNormals();
    const arr = g.attributes.normal;
    if (this.seams) for(let i=0;i<this.seams.length;i+=2) {
      const a=this.seams[i],b=this.seams[i+1];
      const v=V().fromBufferAttribute(arr,a).add(V().fromBufferAttribute(arr,b)).normalize();
      arr.setXYZ(a,v.x,v.y,v.z);arr.setXYZ(b,v.x,v.y,v.z);
    }
    return g;
  }
}

// Procedural materials are generated once and shared by both actors.
function textile() {
  const rng=randomStream(8392);
  return canvasTexture(512,512,(c,w,h)=>{
    const bitmap=c.createImageData(w,h);
    for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
      const a = (i+j*w)*4;
      bitmap.data[a] = 255*rng();
      bitmap.data[a+1] = 121 + 42*sin(TAU*i/4) + 28*sin(TAU*j/3.2) + 61*(rng()-.5);
      bitmap.data[a+2] = 128 + 66*sin(TAU*i/10.24+sin(TAU*j/256)) + 104*(rng()-.5);
      bitmap.data[a+3] = 255;
    }
    c.putImageData(bitmap,0,0);
  });
}
function brocade() {
  return canvasTexture(512,512,c=>{
    c.fillStyle='#252525';c.fillRect(0,0,512,512);
    for(let row=-2;row<=17;row++) for(let i=-1;i<9;i++) {
      const x=i*64+(row%2)*32,y=row*32;
      c.beginPath(); c.arc(x,y,41,PI,TAU);c.fill();
      c.strokeStyle='#aeaa96';c.lineWidth=2;
      for(let r=7;r<43;r+=7) {c.beginPath();c.arc(x,y,r,PI,TAU);c.stroke();}
    }
  });
}
function crestTexture() {
  return canvasTexture(512,512,c=>{
    c.translate(256,256); c.fillStyle=c.strokeStyle='white';
    const ring=(r,w)=>{c.lineWidth=w;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();};
    ring(237,8);ring(219,16);
    for(let i=0;i<3;i++) {
      c.rotate(TAU/3);
      c.beginPath();c.moveTo(186,49);
      c.bezierCurveTo(156,-55,53,-76,26,-22);
      c.bezierCurveTo(-55,-41,-69,-153,30,-184);
      c.bezierCurveTo(141,-214,216,-63,186,49);c.fill();
    }
  });
}
function thongs() {
  return canvasTexture(512,128,(c,w,h)=>{
    c.fillStyle='#191919';c.fillRect(0,0,w,h);
    for(let j=0;j<4;j++){
      c.fillStyle=j%2?'#3c3c3c':'#313131';c.fillRect(0,j*32,w,27);
      c.fillStyle='#949494';c.fillRect(0,j*32+25,w,2);
    }
    for(let i=0;i<=16;i++) for (let y=0;y<4;y++) for(let k of [-1,1]){
      c.lineWidth=6;c.strokeStyle='#000'; c.lineCap='round';c.beginPath();
      c.moveTo(i*32+k*8,32*y+9);c.lineTo(i*32-k*8,32*y+32);c.stroke();
      c.lineWidth=4;c.strokeStyle='#ff0000';c.stroke();
      c.lineWidth=1;c.strokeStyle='#ff6868';c.stroke();
    }
  });
}
