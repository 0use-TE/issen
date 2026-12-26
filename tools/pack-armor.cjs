// Offline only. Supply meshoptimizer 0.22.0 via npm or NODE_PATH.
const fs=require('node:fs'), path=require('node:path'), zlib=require('node:zlib');
const {MeshoptSimplifier: simplify, MeshoptEncoder: reorder}=require('meshoptimizer');
const dir=process.argv[2];
const parts=['core','pad','wrist','apron','helm'];
const lod={core:1616,pad:526,wrist:318,apron:478,helm:2438};
// UV seams may be welded in the proxy. The vertex shader takes its colour
// samples before rasterization, so no interpolation across atlas islands.
function weldFaces(positions,faces) {
  const map=new Map(),remap=new Uint32Array(positions.length/8);
  for(let i=0;i<remap.length;i++){
    const key=positions.subarray(i*8,i*8+3).join(' ');
    if(!map.has(key))map.set(key,i);
    remap[i]=map.get(key);
  }
  const indices=faces.map(i=>remap[i]);
  const [targets,n]=simplify.compactMesh(indices);
  const compact=new Float32Array(n*8);
  for(let i=0;i<targets.length;i++)if(targets[i]<n) {
    compact.set(positions.subarray(i*8,i*8+8),targets[i]*8);
  }
  positions.set(compact);
  return [indices,compact];
}

async function bake() {
  await Promise.all([simplify.ready,reorder.ready]);
  simplify.useExperimentalFeatures=true;
  const stream=[];
  for (const coarse of [false,true])for (const name of parts) {
    const bytes=fs.readFileSync(path.join(dir,name+'.raw'));
    const nv=bytes.readUInt32LE(0), ni=bytes.readUInt32LE(4), keep=bytes.readUInt32LE(8);
    const points=new Float32Array(bytes.buffer,bytes.byteOffset+12,nv*8);
    const faces=new Uint32Array(bytes.buffer,bytes.byteOffset+12+nv*32,ni);
    const traits=new Float32Array(nv*5);
    for(let i=0;i<nv;i++)traits.set(points.subarray(i*8+3,i*8+8),i*5);
    const [indices,error]=coarse?
      simplify.simplify(...weldFaces(points,faces),8,lod[name]*3,.13,['Prune']):
      simplify.simplifyWithAttributes(faces,points,8,traits,5,[.014,.014,.014,.17,.17],null,Math.min(ni,keep*3),.005,[]);
    const [remap,count]=reorder.reorderMesh(indices,true,true);
    if(count>65535)throw Error(name+' exceeds 16-bit space');
    const head=Buffer.alloc(8);
    head.writeUInt32LE(count,0);head.writeUInt32LE(indices.length,4);
    const verts=Buffer.alloc(14*count);
    for(let i=0;i<remap.length;i++) {
      const dest=remap[i];if(dest>=count)continue;
      for(let k=0;k<3;k++) {
        verts.writeInt16LE(Math.round(points[i*8+k]*32767),dest*14+k*2);
        verts.writeInt8(Math.round(points[i*8+k+3]*127),dest*14+6+k);
      }
      for(let k=0;k<2;k++)verts.writeUInt16LE(Math.round(points[i*8+k+6]*65535),dest*14+10+2*k);
    }
    console.log(name,ni/3,'=>',indices.length/3, count, 'verts',error.toFixed(4));
    stream.push(head,verts,Buffer.from(new Uint16Array(indices).buffer));
  }
  const raw=Buffer.concat(stream);
  const compressed=zlib.gzipSync(raw,{level:9});
  console.log('packed',compressed.length,raw.length);
  fs.writeFileSync('assets/domaruMesh.bin',compressed);
}
bake().catch(e=>{console.error(e);process.exitCode=1});
