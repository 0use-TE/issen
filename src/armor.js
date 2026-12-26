// Dō-maru by Giravolt / BMVB (CC BY 4.0), cut apart and re-bound to
// the actors' joints. Source, author and modifications in assets/CREDITS.md.
async function unpackArmor(){
  const raw=atob(ASSETS.domaruMesh.split(',')[1]);
  const zip=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)zip[i]=raw.charCodeAt(i);
  const stream=new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'));
  const blob=await new Response(stream).arrayBuffer(), view=new DataView(blob);
  const parts={proxy:{}};
  let offset=0;
  for(const dst of [parts,parts.proxy])for(const key of ['core','pad','wrist','apron','helm']){
    const count=view.getUint32(offset,true), n=view.getUint32(offset+4,true);
    offset+=8;
    const positions=new Float32Array(3*count),normals=new Int8Array(3*count),uv=new Uint16Array(2*count);
    for(let i=0;i<count;i++,offset+=14){
      for(let j=0;j<3;j++){
        positions[i*3+j]=view.getInt16(offset+2*j,true)/32767;
        normals[i*3+j]=view.getInt8(offset+6+j);
      }
      uv[i*2]=view.getUint16(offset+10,true);
      uv[i*2+1]=view.getUint16(offset+12,true);
    }
    dst[key]={positions,normals,uv,indices:new Uint16Array(blob,offset,n),count};
    offset+=2*n;
  }
  return parts;
}
function mountArmor(id,parts) {
  const B=BONE, pieces=[[parts.core,B.spine,1,1,1,1]];
  for(let j=0;j<2;j++){
    const s=j*2-1;
    pieces.push([parts.pad,B.pad+j,s,id?1:.942,id?1:.879,id?1:.939],
      [parts.wrist,B.wrist+j,s,1,1,1],
      [parts.apron,B.apron+j,s,1,id?1.05:.978,1]);
  }
  if(id)pieces.push([parts.helm,B.head,1,1,1,1]);
  const n=pieces.reduce((sum,[p])=>sum+p.count,0);
  const positions=new Float32Array(n*3), normals=new Int8Array(n*3), uv=new Uint16Array(n*2);
  const info=new Uint8Array(n*2), indices=new Uint32Array(pieces.reduce((sum,[p])=>sum+p.indices.length,0));
  let v=0,k=0;
  for(const [part,bone,sign,sx,sy,sz] of pieces){
    for(let i=0;i<part.indices.length;i++)indices[k++]=v+part.indices[i];
    uv.set(part.uv,v*2);
    for(let i=0;i<part.count;i++,v++){
      positions[3*v]=part.positions[3*i]*sign*sx;
      positions[3*v+1]=part.positions[3*i+1]*sy;
      positions[3*v+2]=part.positions[3*i+2]*sz;
      normals[3*v]=part.normals[3*i]*sign;
      normals[3*v+1]=part.normals[3*i+1];
      normals[3*v+2]=part.normals[3*i+2];
      info[2*v]=bone;info[2*v+1]=32+bone;
    }
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(new T.BufferAttribute(indices,1));
  geo.setAttribute('position',new T.BufferAttribute(positions,3));
  geo.setAttribute('normal',new T.BufferAttribute(normals,3,true));
  geo.setAttribute('info',new T.BufferAttribute(info,2));
  geo.setAttribute('uv',new T.BufferAttribute(uv,2,true));
  return geo;
}
