import bpy, math, os
from mathutils import Vector
from math import pi,sin,cos
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
# Original miniature Philippine jeepney, with rounded coachwork and an open rear.
M={}
def mat(n,h,metal=0,rough=.65):
    m=bpy.data.materials.new(n);rgb=tuple(int(h[i:i+2],16)/255 for i in (0,2,4));m.diffuse_color=(*rgb,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=m.diffuse_color;p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;M[n]=m
for n,h,metal,r in [('teal','419B95',0,.42),('deep','28666E',0,.62),('cream','F7E6B5',0,.5),('gold','EDB84E',0,.52),('coral','E37A63',0,.54),('chrome','D1DBD2',.45,.36),('rubber','333B40',0,.87),('dark','3D5052',0,.8),('glass','8FCBD1',.04,.3),('light','FFF2C1',0,.35),('red','C9554D',0,.45),('wood','9B6E4B',0,.7),('seat','96765C',0,.72),('white','F9F3D7',0,.51)]:mat(n,h,metal,r)
def assign(o,m):o.data.materials.append(M[m]);return o
def cube(n,loc,size,m,b=.065,rot=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=n;o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if rot:o.rotation_euler=rot
    if b:
        mod=o.modifiers.new('rounded coachwork','BEVEL');mod.width=b;mod.segments=2;bpy.ops.object.modifier_apply(modifier=mod.name)
        mod=o.modifiers.new('weighted normals','WEIGHTED_NORMAL');bpy.ops.object.modifier_apply(modifier=mod.name)
    return assign(o,m)
def cyl(n,loc,r,d,m,rot=None,verts=20):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=d,location=loc);o=bpy.context.object;o.name=n
    if rot:o.rotation_euler=rot
    for p in o.data.polygons:p.use_smooth=True
    return assign(o,m)
def orb(n,loc,s,m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,location=loc);o=bpy.context.object;o.name=n;o.scale=tuple(v/2 for v in s)
    for p in o.data.polygons:p.use_smooth=True
    return assign(o,m)
def tube(n,pts,r,m):
    c=bpy.data.curves.new(n,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=1;s=c.splines.new('POLY');s.points.add(len(pts)-1)
    for p,v in zip(s.points,pts):p.co=(*v,1)
    o=bpy.data.objects.new(n,c);bpy.context.collection.objects.link(o);return assign(o,m)
def txt(n,loc,size,m,rotation):
    f=bpy.data.curves.new(n,'FONT');f.body=n;f.align_x='CENTER';f.align_y='CENTER';f.size=size;f.extrude=.005
    o=bpy.data.objects.new(n,f);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=rotation;return assign(o,m)
# Scale: 6.25 m long, 2.5 m wide, 2.8 m tall; +Y leads.
cube('long chassis',(0,-.2,.68),(2.05,5.8,.37),'dark',.12)
cube('passenger floor',(0,-1.05,1.0),(2.23,3.96,.22),'chrome',.1)
cube('driver bay',(0,1.15,1.28),(2.18,1.28,.79),'teal',.12)
# Hood and fenders: protruding hood with soft crowned top, steel nose and chrome grille.
cube('long bonnet',(0,2.18,1.53),(1.72,1.6,.65),'cream',.17)
cube('bonnet teal center stripe',(0,2.18,1.86),(.62,1.32,.06),'teal',.03)
cube('hood front panel',(0,2.94,1.38),(1.63,.15,.78),'chrome',.14)
cube('radiator grille recess',(0,3.035,1.39),(1.30,.06,.57),'deep',.07)
for i in range(9):cube('vertical chrome grille slat',(-.53+i*.132,3.078,1.39),(.065,.065,.53),'chrome',.021)
for s in [-1,1]:
    x=s*1.00
    cube('rounded front wheel fender',(x,2.08,1.28),(.56,1.50,.48),'teal',.18)
    orb('front lamp chrome housing',(s*.91,2.96,1.57),(.49,.37,.49),'chrome')
    cyl('round ivory headlamp',(s*.91,3.14,1.57),.19,.08,'light',(pi/2,0,0))
    cyl('gold indicator',(s*1.05,3.04,1.12),.095,.055,'gold',(pi/2,0,0))
    cube('fender chrome edge',(s*1.24,2.1,1.12),(.07,1.31,.09),'chrome',.035)
cube('front chrome bumper',(0,3.15,.74),(2.30,.29,.28),'chrome',.11)
cube('front license plate',(0,3.315,.81),(.67,.055,.22),'deep',.03)
txt('IF 2027',(0,3.35,.81),.15,'white',(pi/2,0,pi))
# Driver's windshield and open driver window.
cube('windshield surround',(0,1.35,2.15),(2.08,.17,1.02),'cream',.10,(.12,0,0))
for x in [-.49,.49]:
    cube('windshield glass',(x,1.45,2.19),(.90,.055,.79),'glass',.07,(.12,0,0))
    tube('tiny windshield wiper',[(x-.32,1.51,1.9),(x+.2,1.5,2.12)],.026,'dark')
cube('windshield central chrome mullion',(0,1.47,2.15),(.10,.09,.98),'chrome',.025,(.12,0,0))
cube('driver dashboard',(0,1.11,1.64),(1.85,.45,.15),'deep',.045)
cube('driver bench',(0,.57,1.35),(1.55,.52,.29),'seat',.07)
cube('driver bench back',(0,.28,1.73),(1.55,.18,.64),'seat',.07)
steer=cyl('steering wheel hub',(-.53,1.05,1.83),.08,.14,'dark',(pi/3,0,0))
bpy.ops.mesh.primitive_torus_add(major_radius=.22,minor_radius=.035,major_segments=16,minor_segments=6,location=(-.53,1.06,1.88),rotation=(pi/3,0,0));assign(bpy.context.object,'dark')
for s in [-1,1]:
    cube('driver door lower panel',(s*1.10,.92,1.46),(.14,.82,.70),'teal',.055)
    cube('driver window post',(s*1.05,.45,2.18),(.13,.14,1.04),'cream',.04)
    cube('driver windscreen side pillar',(s*1.02,1.34,2.15),(.12,.15,1.0),'chrome',.04)
    tube('mirror stem',[(s*1.04,1.50,2.02),(s*1.40,1.72,2.13)],.04,'chrome')
    cube('side mirror',(s*1.42,1.76,2.16),(.19,.17,.37),'chrome',.06)
# Open passenger windows: body sides and separate rounded frames expose interior benches.
for s in [-1,1]:
    cube('passenger side panel',(s*1.12,-1.05,1.40),(.16,3.92,.72),'teal',.09)
    cube('gold sweeping side stripe',(s*1.216,-1.05,1.18),(.055,3.74,.18),'gold',.035)
    cube('cream side belt',(s*1.218,-1.05,1.69),(.055,3.72,.14),'cream',.026)
    cube('lower chrome step rail',(s*1.22,-1.05,.95),(.16,3.86,.11),'chrome',.035)
    for y in [-2.98,-1.97,-.96,.05,.82]:
        cube('open passenger window upright',(s*1.13,y,2.18),(.15,.15,1.03),'cream',.055)
    cube('window upper chrome rail',(s*1.12,-1.07,2.63),(.17,3.96,.14),'chrome',.045)
    cube('interior long bench',(s*.72,-1.16,1.28),(.64,3.35,.22),'seat',.08)
    cube('interior bench back',(s*1.02,-1.16,1.66),(.19,3.35,.49),'seat',.08)
    cube('passenger foot stepping board',(s*1.22,-2.54,.72),(.24,.50,.11),'chrome',.035)
    # Original painted sunrise decals on the side, not a brand logo.
    for y in [-2.20,-.14]:
        cyl('painted sunshine disc',(s*1.258,y,1.42),.145,.025,'gold',(0,pi/2,0),20)
        for k in range(8):
            a=k*pi/4;cube('sun ray',(s*1.267,y+cos(a)*.218,1.42+sin(a)*.218),(.026,.095,.035),'gold',.012,(a,0,0))
    txt('ISLA FAMILIA',(s*1.252,-1.15,1.43),.21,'cream',(pi/2,0,s*pi/2))
# Rounded roof with a gently crowned cross-section, safari rack and colored edging.
verts=[];faces=[]
for j in range(14):
    y=-3.12+4.58*j/13
    for i in range(13):
        x=-1.20+2.4*i/12;z=2.72+.25*(1-(x/1.25)**2)
        verts.append((x,y,z))
for j in range(13):
    for i in range(12):a=j*13+i;faces.append((a,a+1,a+14,a+13))
me=bpy.data.meshes.new('crowned roof mesh');me.from_pydata(verts,[],faces);me.update();o=bpy.data.objects.new('crowned cream roof',me);bpy.context.collection.objects.link(o);assign(o,'cream')
bpy.context.view_layer.objects.active=o;sol=o.modifiers.new('roof thickness','SOLIDIFY');sol.thickness=.115;bpy.ops.object.modifier_apply(modifier=sol.name)
for s in [-1,1]:
    tube('teal rounded roof gutter',[(s*1.21,-3.13,2.74),(s*1.21,1.48,2.74)],.075,'teal')
    tube('roof rack rail',[(s*.80,-2.65,3.06),(s*.80,-.15,3.06)],.055,'chrome')
for y in [-2.65,-1.82,-.98,-.15]:tube('roof rack cross rail',[(-.82,y,3.06),(.82,y,3.06)],.045,'chrome')
cube('front destination marquee',(0,1.46,2.83),(1.95,.22,.39),'deep',.095)
txt('BAYANIHAN',(0,1.585,2.83),.24,'cream',(pi/2,0,pi))
# Rear is genuinely open, with a low step and grab rails.
for s in [-1,1]:
    cube('rear vertical frame',(s*1.09,-3.02,2.03),(.2,.17,1.31),'cream',.06)
    tube('rear passenger grab rail',[(s*.93,-3.12,.92),(s*.93,-3.12,2.43)],.062,'chrome')
    cube('rear lamp',(s*.95,-3.08,1.11),(.2,.11,.27),'red',.05)
cube('rear passenger entry step',(0,-3.19,.64),(1.47,.52,.19),'chrome',.075)
cube('rear bumper end',(0,-3.25,.44),(2.19,.18,.16),'chrome',.07)
# Oversized miniature tires and cream/chrome hubs.
for s in [-1,1]:
    for y in [-2.12,2.08]:
        x=s*1.09
        bpy.ops.mesh.primitive_torus_add(major_radius=.405,minor_radius=.145,major_segments=24,minor_segments=8,location=(x,y,.56),rotation=(0,pi/2,0));o=bpy.context.object;o.name='rubber tire';assign(o,'rubber')
        for p in o.data.polygons:p.use_smooth=True
        cyl('cream wheel hub',(s*1.20,y,.56),.34,.16,'cream',(0,pi/2,0))
        cyl('chrome hub cap',(s*1.30,y,.56),.19,.052,'chrome',(0,pi/2,0))
        for k in range(6):
            a=k*pi/3;cyl('wheel lug',(s*1.315,y+cos(a)*.24,.56+sin(a)*.24),.035,.035,'dark',(0,pi/2,0),8)
# Consolidate by material: the in-game model takes at most 14 draw calls.
bpy.ops.object.select_all(action='DESELECT')
for o in list(bpy.context.scene.objects):
    if o.type in ['CURVE','FONT']:
        bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o.select_set(False)
for o in list(bpy.context.scene.objects):
    if o.type=='MESH':
        bpy.context.view_layer.objects.active=o;o.select_set(True)
        for m in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=m.name)
        bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);o.select_set(False)
for m in M.values():
    objects=[o for o in bpy.context.scene.objects if o.type=='MESH' and len(o.data.materials) and o.data.materials[0]==m]
    if objects:
        bpy.ops.object.select_all(action='DESELECT')
        for o in objects:o.select_set(True)
        bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join();objects[0].name='Jeepney '+m.name
bpy.ops.object.select_all(action='SELECT')
out=os.path.abspath('public/models/bayanihan-jeepney.glb')
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_apply=True,export_yup=True,export_materials='EXPORT',export_texcoords=False,export_normals=True,use_selection=True)
print('EXPORTED',out,os.path.getsize(out))
# Offline proof render of the exact mesh set.
cube('preview ground',(0,0,-.17),(15,15,.25),'cream',.07)
bpy.ops.object.camera_add(location=(9,13,7.8));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,1.4))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=10.5;bpy.context.scene.camera=cam
bpy.ops.object.light_add(type='AREA',location=(1,5,9));bpy.context.object.data.energy=1250;bpy.context.object.data.size=8
bpy.ops.object.light_add(type='SUN',location=(0,0,8));bpy.context.object.rotation_euler=(.4,-.5,-.3);bpy.context.object.data.energy=2.6;bpy.context.object.data.angle=.18
sc=bpy.context.scene;sc.world.color=(.34,.4,.43);sc.render.engine='CYCLES';sc.cycles.samples=48;sc.cycles.use_denoising=False;sc.render.resolution_x=1100;sc.render.resolution_y=800;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.filepath=os.path.abspath('bayanihan-jeepney-proof.png');bpy.ops.render.render(write_still=True)
