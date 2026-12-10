"""Pack unmodified CC0 KayKit glTF JSON, mesh buffer and shared atlas into GLB.
Usage: python tools/pack-kaykit-gltf.py /path/to/downloaded/gltf-files
Source paths and license are recorded in public/models/VILLAGE-CREDITS.md.
"""
import json, struct, sys
from pathlib import Path
src=Path(sys.argv[1])
out=Path('public/models');out.mkdir(exist_ok=True)
for name in ('building_market_green','crate_open','barrel','sack','cloud_big'):
    d=json.loads((src/(name+'.gltf')).read_text())
    assert len(d['buffers'])==1 and 'extensionsRequired' not in d
    b=bytearray((src/d['buffers'][0]['uri']).read_bytes())
    while len(b)%4:b.append(0)
    for img in d['images']:
        v=(src/img.pop('uri')).read_bytes()
        img['bufferView']=len(d['bufferViews'])
        d['bufferViews'].append({'buffer':0,'byteOffset':len(b),'byteLength':len(v)})
        b.extend(v)
        while len(b)%4:b.append(0)
    d['buffers']=[{'byteLength':len(b)}]
    j=json.dumps(d,separators=(',',':')).encode()
    j+=b' '*((-len(j))%4)
    result=struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(b))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(b),b'BIN\x00')+b
    (out/('kaykit-'+name+'.glb')).write_bytes(result)
    print(name,len(result))
