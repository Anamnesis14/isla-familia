# Regenerate with blender -b -t 2 -P scripts/gumamela.py -- public/models/gumamela.glb
import bpy, sys, os
from math import sin, cos, tau
from mathutils import Vector as V

bpy.ops.wm.read_factory_settings(use_empty=True)
verts, colors, faces = [], [], []
up = V((0,0,1))

def radial(a):
    return V((cos(a), sin(a), 0))

def point(p, c):
    verts.append(p)
    colors.append((*c,1))
    return len(verts)-1

def stem(p, q, r, color):
    n = (q-p).normalized()
    u = n.orthogonal().normalized()*r
    v = n.cross(u)
    ring = [u*cos(a*tau/4)+v*sin(a*tau/4) for a in range(4)]
    lo = [point(p+d,color) for d in ring]
    hi = [point(q+d*.65,color) for d in ring]
    for i in range(4):
        faces.append((lo[i-1],lo[i],hi[i],hi[i-1]))
    faces.append(tuple(hi))

def leaf(p, a, length, lift, tint):
    u, v = radial(a), radial(a+tau/4)
    base = point(p,(.012,.074,.04))
    mid = p+length*(u*.51+up*(lift*.55+.18))
    l,r = [point(mid+length*(v*s*.32-up*.10),(.025,.24*tint,.079)) for s in (-1,1)]
    m = point(mid,(.17*tint,.46*tint,.072))
    tip = point(p+length*(u+up*lift),(.28*tint,.59*tint,.09))
    faces.extend([(base,l,m),(m,l,tip),(m,tip,r),(base,m,r)])

def bloom(p, a, tilt, scale, peach):
    n = (radial(a)*tilt+up).normalized()
    x = radial(a+tau/4)
    y = n.cross(x)
    center = point(p,(.35,.006,.032))
    for i in range(5):
        b = tau*i/5+a
        u = (x*cos(b)+y*sin(b))*scale
        v = n.cross(u)
        left, right = [point(p+u*.48+v*s*.36+n*.045,(.95,.13 if peach else .024,.07)) for s in (-1,1)]
        edge = [point(p+u*(1-.19*s*s)+v*s*.58+n*(.071+.022*s), (1,.47 if peach else .17,.21 if peach else .29)) for s in (-1,0,1)]
        faces.extend([(center,left,right),(left,edge[0],edge[1]),(left,edge[1],right),(right,edge[1],edge[2])])
    stem(p,p+n*.16,.009,(1,.51,.038))
    stem(p+n*.14,p+n*.172,.026,(1,.81,.105))

for i in range(9):
    a = i*2.39996
    height = 1.28 if i==0 else .71+.39*(i%3)/2
    radius = 0 if i==0 else .43+.13*(i%2)
    p = radial(a)*radius+up*height
    stem(V((0,0,0)),p,.027,(.072,.18,.034))
    for j in range(10):
        t = .28+.069*j
        leaf(p*t,a+j*2.4,.41-.015*j,.28*cos(j*4),.58+.043*j)
    bloom(p,a, .38 if i==0 else 1.65,.17+.023*(i%3),i%3==1)

mesh = bpy.data.meshes.new('Gumamela')
mesh.from_pydata(verts,[],faces)
mesh.update()
assert not mesh.validate()
for face in mesh.polygons:
    face.use_smooth = True
col = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
for v,c in zip(col.data,colors):
    v.color = c
mat = bpy.data.materials.new('Garden pigments')
mat.use_backface_culling = False
mat.diffuse_color = (1,1,1,1)
mesh.materials.append(mat)
obj = bpy.data.objects.new('Gumamela',mesh)
bpy.context.collection.objects.link(obj)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(sys.argv[-1]),export_format='GLB',export_vertex_color='ACTIVE',export_normals=True,export_texcoords=False)
