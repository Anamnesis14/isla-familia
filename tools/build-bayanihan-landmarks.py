import bpy, math, random, os
from mathutils import Vector
from math import sin,cos,pi
# Original stylized island architecture, generated for Isla Familia.
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
random.seed(2027)
M={}
def mat(name,hex):
    m=bpy.data.materials.new(name); m.diffuse_color=tuple(int(hex[i:i+2],16)/255 for i in (0,2,4))+(1,); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=m.diffuse_color; p.inputs['Roughness'].default_value=.78
    M[name]=m;return m
for n,c in {'cream':'F6DDA6','ivory':'FFF0CE','ochre':'D89A52','wood':'8E5435','dark':'4B3B34','teal':'367D80','mint':'80B9A4','roof':'C76C52','roofLight':'E08F68','roofDark':'9F5140','stone':'BEBCAD','stoneLight':'E4D6B4','green':'639C57','leaf':'86B953','rose':'E98587','gold':'F5C45F','navy':'345B68','glass':'A4D8D0','blue':'739EBC','paper':'FBECC2','red':'C95650','soil':'8C6347','silver':'C9D6D2'}.items():mat(n,c)
def assign(o,m):o.data.materials.append(M[m]);return o
def cube(n,loc,sz,m,bevel=.08,rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=n;o.dimensions=sz;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if rot:o.rotation_euler=rot
    if bevel:
        mod=o.modifiers.new('soft carved edges','BEVEL');mod.width=bevel;mod.segments=1;mod.affect='EDGES';bpy.ops.object.modifier_apply(modifier=mod.name)
    return assign(o,m)
def cyl(n,loc,r,d,m,verts=16,r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=verts,radius1=r,radius2=r if r2 is None else r2,depth=d,location=loc);o=bpy.context.object;o.name=n;assign(o,m)
    for p in o.data.polygons:p.use_smooth=True
    return o
def orb(n,loc,sz,m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=8,ring_count=5,location=loc);o=bpy.context.object;o.name=n;o.scale=tuple(v/2 for v in sz);assign(o,m)
    for p in o.data.polygons:p.use_smooth=True
    return o
def tube(n,pts,r,m):
    curve=bpy.data.curves.new(n,'CURVE');curve.dimensions='3D';curve.resolution_u=1;curve.bevel_depth=r;curve.bevel_resolution=1
    s=curve.splines.new('POLY');s.points.add(len(pts)-1)
    for p,v in zip(s.points,pts):p.co=(*v,1)
    obj=bpy.data.objects.new(n,curve);bpy.context.collection.objects.link(obj);assign(obj,m);return obj
def text(n,loc,size,m,back=False):
    f=bpy.data.curves.new(n,'FONT');f.body=n;f.align_x='CENTER';f.align_y='CENTER';f.size=size;f.extrude=.012;f.bevel_depth=0
    o=bpy.data.objects.new(n,f);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=(pi/2,0,0 if back else pi);assign(o,m);return o
def plank_sign(label,x,y,z,w,h):
    cube('hand painted sign board',(x,y,z),(w,.24,h),'teal',.15)
    cube('carved golden sign inset',(x,y+.14,z),(w-.25,.045,h-.22),'wood',.09)
    text(label,(x,y+.177,z),h*.46,'ivory')
def lantern(x,y,z):
    cyl('lantern cap',(x,y,z+.34),.17,.12,'dark',12);cube('amber lantern',(x,y,z),(.36,.36,.57),'gold',.065)
    for dx in [-.19,.19]:
        for dy in [-.19,.19]:cube('lantern frame',(x+dx,y+dy,z),(.045,.045,.6),'dark',.01)
    cyl('lantern base',(x,y,z-.33),.2,.09,'dark',12)
def planter(x,y,r=.62):
    cyl('terracotta planter',(x,y,.31),r*.72,.62,'roof',16,r)
    cyl('pot rim',(x,y,.63),r,.13,'roofLight')
    cyl('soil',(x,y,.685),r*.87,.05,'soil')
    for i in range(4):
        a=i*2.4; xx=x+cos(a)*r*.45;yy=y+sin(a)*r*.45
        orb('rounded foliage',(xx,yy,.87),(.58,.55,.48),'leaf' if i%2 else 'green')
        orb('flower center',(xx,yy,1.13),(.14,.14,.16),'gold')
        for p in range(4):orb('flower petal',(xx+.16*cos(p*2*pi/4),yy+.16*sin(p*2*pi/4),1.13),(.2,.2,.12),'rose' if i%2 else 'ivory')
def roof(x,y,w,d,eave,rise):
    # Swept, gently flared eaves and overlapping rows of individual tile bands.
    for side in [-1,1]:
        verts=[];faces=[];nx=10;ny=8
        for i in range(nx+1):
            t=i/nx;xx=x+side*w/2*t;zz=eave+rise*(1-t)+.23*t**6
            for j in range(ny+1):verts.append((xx,y-d/2+j*d/ny,zz))
        for i in range(nx):
            for j in range(ny):a=i*(ny+1)+j;faces.append((a,a+1,a+ny+2,a+ny+1) if side<0 else (a,a+ny+1,a+ny+2,a+1))
        mesh=bpy.data.meshes.new('swept roof');mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new('sculpted terracotta roof',mesh);bpy.context.collection.objects.link(o);assign(o,'roof')
        solid=o.modifiers.new('tile slab','SOLIDIFY');solid.thickness=.16;bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.modifier_apply(modifier=solid.name);o.select_set(False)
        for i in range(1,9):
            t=i/9;xx=x+side*w/2*t;zz=eave+rise*(1-t)+.23*t**6+.08
            tube('raised barrel tile course',[(xx,y-d/2,zz),(xx,y+d/2,zz)],.075,'roofLight' if i%3==0 else 'roofDark')
        tube('rounded eave fascia',[(x+side*w/2,y-d/2,eave+.24),(x+side*w/2,y+d/2,eave+.24)],.16,'wood')
        for dy in [-d/2,d/2]:tube('gable fascia',[(x+side*w/2*i/12,y+dy,eave+rise*(1-i/12)+.23*(i/12)**6) for i in range(13)],.13,'ivory')
    tube('ridge cap',[(x,y-d/2-.03,eave+rise+.05),(x,y+d/2+.03,eave+rise+.05)],.19,'roofDark')
# Entry arch, designed as cream adobe piers, blue carved accents and wooden sign.
y=49
for s in [-1,1]:
    x=s*5.45
    cube('rounded stone plinth',(x,y,.33),(2.55,2.15,.66),'stone',.18)
    cube('stone base cap',(x,y,.73),(2.13,1.75,.25),'stoneLight',.12)
    cube('adobe pier',(x,y,3.12),(1.55,1.45,4.8),'cream',.18)
    for z in [1.4,4.9]:cube('painted pier band',(x,y,z),(1.78,1.66,.27),'teal',.1)
    cube('upper cornice',(x,y,5.61),(2.05,1.85,.36),'ivory',.12)
    lantern(x,y+.98,3.9)
    planter(s*7.35,y+1,.8);planter(s*8.8,y-.15,.55)
# Segmented masonry on a true curved arch (opening from ground to 6m).
for i in range(19):
    a=(i+.5)*pi/19; x=5.45*cos(a);z=5.65+2.65*sin(a)
    tang=math.atan2(2.65*cos(a),-5.45*sin(a))
    cube('curved adobe arch voussoir',(x,y,z),(1.00,1.23,.85),'ivory' if i%2 else 'cream',.13,(0,-tang,0))
for side in [-1,1]:
    tube('blue carved arch trim',[(5.45*cos(i*pi/40),y+side*.68,5.65+2.65*sin(i*pi/40)) for i in range(41)],.13,'teal')
cube('double-sided carved arch sign',(0,y,6.68),(8.6,1.48,1.2),'teal',.15)
for side in [-1,1]:
    cube('wood sign face',(0,y+side*.766,6.68),(8.28,.065,.97),'wood',.09)
    text('BAYANIHAN VILLAGE',(0,y+side*.81,6.68),.57,'ivory',side<0)
# Filipino shop: open stall, warm timber, capiz lattice, overhanging roof, goods.
x=-12;y=67
cube('store raised foundation',(x,y,.23),(10.8,7.8,.46),'stoneLight',.22)
cube('store rear wall',(x,y-2.9,2.23),(8.7,.4,3.6),'cream',.12)
for s in [-1,1]:
    cube('store side wall',(x+s*4.3,y,2.23),(.45,6,3.6),'cream',.1)
    for j in range(7):cube('lower clapboard',(x+s*4.55,y, .65+j*.26),(.1,6,.23),'mint' if j%2 else 'teal',.035)
for dx in [-4.2,4.2]:
    for dy in [-2.75,3]:cube('rounded timber frame',(x+dx,y+dy,2.35),(.43,.43,3.9),'wood',.07)
cube('shop rear shelves backing',(x,y-2.56,2.35),(7.5,.18,2.65),'wood',.05)
for z in [1.1,1.9,2.7,3.5]:cube('merchandise display shelf',(x,y-2.2,z),(7.5,.65,.16),'ivory',.04)
colors=['red','gold','teal','mint','blue','rose','cream']
for row in range(3):
    for i in range(12):
        xx=x-3.4+i*.61;zz=1.25+row*.8
        if (i+row)%3==0:
            cyl('glass soda bottle',(xx,y-2.18,zz+.21),.15,.42,colors[(i+row)%7],12);cyl('bottle cap',(xx,y-2.18,zz+.46),.095,.1,'paper',12)
        else:cube('colorful grocery packet',(xx,y-2.18,zz+.19),(.43,.37,.38),colors[(i+row)%7],.045)
cube('front service counter',(x,y+2.64, .94),(6.9,.95,1.34),'teal',.1)
for i in range(11):cube('counter fluted timber',(x-3.18+i*.635,y+3.14,.94),(.48,.09,1.21),'mint',.04)
cube('polished counter top',(x,y+2.65,1.68),(7.2,1.05,.2),'wood',.1)
for i in range(6):cube('counter product display',(x-2.45+i*.64,y+2.55,1.92),(.42,.45,.35),colors[i],.04)
# Capiz shell windows on both sides.
for s in [-1,1]:
    xx=x+s*4.55
    cube('capiz frame',(xx,y,2.65),(.24,2.85,1.8),'wood',.1)
    for i in range(4):
        for j in range(3):cube('translucent capiz pane',(xx+s*.15,y-1.02+i*.51,2.1+j*.51),(.09,.43,.43),'paper',.025)
# Shallow gable infill, roof, painted sign and scalloped canvas canopy.
for dy in [-2.75,2.75]:
    verts=[(x-4.3,y+dy,4.18),(x+4.3,y+dy,4.18),(x,y+dy,6.1)];me=bpy.data.meshes.new('gable');me.from_pydata(verts,[],[(0,1,2)]);o=bpy.data.objects.new('wooden gable',me);bpy.context.collection.objects.link(o);assign(o,'cream');so=o.modifiers.new('gable thickness','SOLIDIFY');so.thickness=.14
roof(x,y,10.8,8.2,4.2,2.0)
plank_sign('SARI-SARI STORE',x,y+3.55,4.02,7.7,.98)
for i in range(9):
    xx=x-4+i;co='red' if i%2==0 else 'ivory'
    cube('striped canvas awning',(xx,y+3.82,3.25),(.98,1.85,.12),co,.06,(-.12,0,0));orb('scalloped awning valance',(xx,y+4.7,3.13),(.99,.16,.38),co)
for dx in [-4,4]:lantern(x+dx,y+3.35,2.95)
for i in range(7):
    xx=x-2.6+i*.82
    tube('hanging snack cord',[(xx,y+2.5,3.55),(xx,y+2.5,2.6)],.023,'wood')
    for k in range(2):cube('hanging snack sachet',(xx,y+2.5,3.25-.43*k),(.29,.14,.34),colors[(i+k)%7],.035)
planter(x-5.6,y+4.5,.65);planter(x+5.6,y+4.5,.65)
# Neighborhood waiting shed; open airy structure with stop sign and bench.
x=13;y=67
cube('jeepney stone platform',(x,y,.17),(10.6,7.1,.34),'stoneLight',.22)
for dx in [-4.25,4.25]:
    for dy in [-2.4,2.4]:
        cube('shelter footing',(x+dx,y+dy,.35),(.8,.8,.48),'stone',.12)
        cube('shelter timber pillar',(x+dx,y+dy,2.15),(.45,.45,3.3),'teal',.085)
        for s in [-1,1]:tube('wood knee brace',[(x+dx,y+dy,2.75),(x+dx+s*.7,y+dy,3.5)],.12,'wood')
for dy in [-2.4,2.4]:cube('shelter beam',(x,y+dy,3.52),(9.1,.42,.45),'wood',.06)
roof(x,y,10.4,6.9,3.8,1.48)
plank_sign('JEEPNEY STOP',x,y+3.4,3.98,6.8,.85)
for dx in [-2.8,2.8]:cube('bench pedestal',(x+dx,y-1.5,.47),(.43,.68,.75),'teal',.07)
cube('carved waiting bench',(x,y-1.5,.92),(6.8,.93,.24),'wood',.1)
for z in [1.38,1.72]:cube('bench back slat',(x,y-1.98,z),(6.8,.19,.23),'wood',.06)
for dx in [-3.1,3.1]:cube('bench back support',(x+dx,y-1.98,1.32),(.15,.18,.94),'teal',.035)
for dx in [-4.2,4.2]:lantern(x+dx,y+2.78,2.8)
planter(x+5.7,y+3.3,.7)
# Convert, group by material to reduce draw calls. Keep world transform baked.
bpy.ops.object.select_all(action='DESELECT')
for o in list(bpy.context.scene.objects):
    if o.type in ['CURVE','FONT']:
        bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o.select_set(False)
for o in list(bpy.context.scene.objects):
    if o.type=='MESH':
        bpy.context.view_layer.objects.active=o;o.select_set(True)
        for mod in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=mod.name)
        bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);o.select_set(False)
for m in M.values():
    objs=[o for o in bpy.context.scene.objects if o.type=='MESH' and len(o.data.materials) and o.data.materials[0]==m]
    if objs:
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:o.select_set(True)
        bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join();objs[0].name='Bayanihan '+m.name
bpy.ops.object.select_all(action='SELECT')
out=os.path.abspath('public/models/bayanihan-landmarks.glb')
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_apply=True,export_yup=True,export_materials='EXPORT',export_texcoords=False,export_normals=True,use_selection=True)
print('EXPORTED',out,os.path.getsize(out))
# Local offline proof render (not included in game asset).
bpy.ops.object.select_all(action='DESELECT')
cube('ground',(0,59,-.22),(46,38,.4),'green',.12)
cube('entrance walkway',(0,59,.005),(9,37,.06),'stoneLight',.1)
for p in bpy.context.scene.objects:
    if p.type=='MESH' and p.name.startswith('Bayanihan'):pass
bpy.ops.object.camera_add(location=(20,100,24));cam=bpy.context.object;cam.rotation_euler=(Vector((0,61,2.6))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=50;bpy.context.scene.camera=cam
bpy.ops.object.light_add(type='AREA',location=(-14,76,30));bpy.context.object.data.energy=2200;bpy.context.object.data.shape='DISK';bpy.context.object.data.size=24;bpy.context.object.rotation_euler=(Vector((0,60,0))-bpy.context.object.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.light_add(type='SUN',location=(0,0,20));bpy.context.object.rotation_euler=(.4,-.55,-.3);bpy.context.object.data.energy=2.1;bpy.context.object.data.angle=.18
sc=bpy.context.scene;sc.world.color=(.35,.4,.48);sc.render.engine='CYCLES';sc.cycles.samples=48;sc.cycles.use_denoising=False;sc.render.resolution_x=1100;sc.render.resolution_y=780;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.filepath=os.path.abspath('bayanihan-landmarks-proof.png');bpy.ops.render.render(write_still=True)
