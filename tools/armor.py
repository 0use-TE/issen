"""Prepare the licensed BMVB do-maru scan as articulated parts for ISSEN.

This is an optional offline asset conversion tool. The HTML builder only
needs the baked output in assets/. See assets/CREDITS.md for provenance.
"""
from pathlib import Path
import argparse
import json
import struct
import numpy as np


def read_scan(path):
    glb = Path(path).read_bytes()
    length = struct.unpack_from('<I', glb, 12)[0]
    model = json.loads(glb[20:20 + length])
    if 'b35366f45556412d98b70276e03853af' not in model['asset']['extras']['source']:
        raise ValueError("Expected Giravolt's 1M BMVB scan")
    data = memoryview(glb)[28+length:]

    def view(i):
        v = model['bufferViews'][i]
        offset = v.get('byteOffset', 0)
        return data[offset:offset+v['byteLength']]

    def array(i):
        a = model['accessors'][i]
        n = {'VEC2': 2, 'VEC3': 3, 'SCALAR': 1}[a['type']]
        values = np.frombuffer(view(a['bufferView']), {5126:'<f4', 5125:'<u4'}[a['componentType']],
                               a['count']*n, a.get('byteOffset', 0))
        return values.reshape(-1, n if n>1 else 3)

    matrix = np.array(model['nodes'][0]['matrix']).reshape(4, 4)
    verts, faces, count = [], [], 0
    for part in model['meshes']:
        p = part['primitives'][0]
        v = np.hstack([array(p['attributes'][k]) for k in ['POSITION','NORMAL','TEXCOORD_0']])
        v[:, :3] = v[:, :3] @ matrix[:3, :3] + matrix[3, :3]
        v[:, 3:6] = v[:, 3:6] @ matrix[:3, :3]
        verts.append(v)
        faces.append(array(p['indices']) + count)
        count += len(v)
    textures = [view(i['bufferView']) for i in model['images']]
    return np.vstack(verts), np.vstack(faces), textures


def segment(v, tri, out):
    # Coordinates measured in the museum scan, with the GUI's left edge
    # corresponding to the wearer's right. Cut the shaft off the mount first.
    centre = v[tri, :3].mean(axis=1)
    x, y, z = centre.T
    spear = (np.hypot(x + 2.123 - .127 * y, z - 18.604 - .006*y) < .292)
    dx = -x - 4.149
    head = (y > np.interp(z,[13.35,15.2,16.3,17,18,20],
                          [12.46,13.26,13.44,13.48,13.53,13.52])) & (abs(dx)<3.27) & (y<19.25)
    profile = np.interp(y,[5.7,8.8,10.4,11.6,12.7,13.6],[2.74,2.995,2.994,2.89,2.395,2.33])
    chest = (abs(dx) < profile) & (y>5.66) & (y<13.63) & ~head
    shoulder = (dx>np.interp(y,[8.87,10.6,11.91,12.69,13.4],
                              [3.792,3.474,3.13,2.56,1.87]))
    shoulder &= (y > 8.973+(z-16.6)*.06) & (y<13.371) & ~head
    wrist = (dx>3.438) & (y>=3.705) & (y<7.67)
    skirt = (y>.44) & (y<4.78) & (dx>-.151) & (dx<3.182) & (z>=15.76)

    def bake(name, mask, budget, transform):
        take = tri[mask & ~spear]
        active, idx = np.unique(take.flatten(),return_inverse=True)
        verts = v[active].copy()
        xx,yy,zz = verts[:,:3].T
        verts[:, :3] = np.array(transform(xx,yy,zz)).T
        verts[:, 3:6] *= [-1,1,-1]
        with open(out/(name+'.raw'), 'wb') as f:
            f.write(struct.pack('<III',len(active),idx.size,budget))
            f.write(verts.astype('<f4').tobytes())
            f.write(idx.astype('<u4').tobytes())

    bake('helm',head,31500,lambda x,y,z: (
        -(x+4.188)*.0705, (y-13.43)*.069, -(z-16.756)*.068))
    bake('core',chest,29600,lambda x,y,z: (
        -(x+4.149)*.073, (y-4.79)*.0685, -(z-17.01)*.073))
    bake('pad',shoulder,8550,lambda x,y,z: (
        -(x+7.04)*.093+.034+.005*(12.67-y)+.036*np.exp(-((y-12.3)/1.34)**2),
        (y-12.01)*.078, -(z-16.53)*.089+.016*(12.29-y)))
    bake('wrist',wrist,6300,lambda x,y,z: (
        -(x+8.22)*.122, (y-7.37)*.079, -(z-17.346+(y-5.5)*.125)*.076))
    bake('apron',skirt,8000,lambda x,y,z: (
        (-x-4.149)*(.081+.0125*(4.78-y))+.004, (y-4.62)*.077, -(z-17.02)*(.084+.0115*(4.78-y))))

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('glb',type=Path)
    parser.add_argument('scratch',type=Path)
    args=parser.parse_args()
    args.scratch.mkdir(parents=True,exist_ok=True)
    verts,triangles,maps = read_scan(args.glb)
    segment(verts,triangles,args.scratch)
    for name,data in zip(['domaru.jpg','domaruNormal.jpg'],maps):
        (Path('assets')/name).write_bytes(data)
