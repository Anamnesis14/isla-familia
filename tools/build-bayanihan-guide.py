import bpy, math, os
from mathutils import Vector
from math import pi, sin, cos
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
# Original friendly Filipino village shopkeeper, in a cozy miniature style.
M={}
def mat(n,h,rough=.72):
 m=bpy.data.materials.new(n);m.diffuse_color=tuple(int(h[i:i+2],16)/255 for i in (0,2,4))+(1,);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=m.diffuse_color;p.inputs['Roughness'].default_value=rough;M[n]=m
for n,h in {'skin':'D69970','skinShade':'BE805D','hair':'49352C','hairLight':'624337','blouse':'F2C575','apron':'438D86','apronLight':'74B8A6','cream':'F8E3B0','skirt':'536978','shoe':'754E3A','eye':'26383A','white':'FFF2DB','cheek':'D98576','pink':'B65F54','gold':'F1C45D'}.items():mat(n,h)
def use(o,m):o.data.materials.append(M[m]);return o
def orb(n,p,sz,m,rot=None):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=10,location=p);o=bpy.context.object;o.name=n;o.scale=tuple(v/2 for v in sz)
 if rot:o.rotation_euler=rot
 for f in o.data.polygons:f.use_smooth=True
 return use(o,m)
def cube(n,p,sz,m,b=.04,rot=None):
 bpy.ops.mesh.primitive_cube_add(size=1,location=p);o=bpy.context.object;o.name=n;o.dimensions=sz;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if rot:o.rotation_euler=rot
 if b:
  md=o.modifiers.new('soft corners','BEVEL');md.width=b;md.segments=2;bpy.ops.object.modifier_apply(modifier=md.name)
 return use(o,m)
def tube(n,pts,r,m):
 c=bpy.data.curves.new(n,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=2;s=c.splines.new('POLY');s.points.add(len(pts)-1)
 for p,v in zip(s.points,pts):p.co=(*v,1)
 o=bpy.data.objects.new(n,c);bpy.context.collection.objects.link(o);return use(o,m)
def limb(n,a,b,w,m):
 a,b=Vector(a),Vector(b);mid=(a+b)/2;o=orb(n,mid,(w,w,(b-a).length+w*.7),m);o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler();return o
# Body and skirt; feet firmly planted at zero.
for s in [-1,1]:
 limb('small trouser leg',(s*.14,0,.16),(s*.14,0,.49),.21,'skirt')
 orb('rounded brown sandal',(s*.15,.08,.095),(.28,.44,.19),'shoe')
 orb('cream sandal strap',(s*.15,.16,.145),(.28,.18,.075),'cream')
orb('rounded skirt',(0,-.015,.57),(.69,.48,.58),'skirt')
orb('warm yellow blouse',(0,0,.99),(.72,.49,.72),'blouse')
orb('neck',(0,0,1.30),(.25,.26,.25),'skin')
# Curved apron panels, waist ribbon and front pocket with stitching.
orb('teal apron skirt',(0,.20,.67),(.65,.14,.63),'apron')
orb('teal apron bib',(0,.232,1.02),(.45,.085,.53),'apron')
cube('apron waist sash',(0,.267,.84),(.63,.085,.12),'apronLight',.04)
cube('apron pocket',(0,.29,.62),(.29,.065,.25),'apronLight',.04)
for s in [-1,1]:
 tube('apron shoulder strap',[(s*.16,.235,1.15),(s*.20,.10,1.28),(s*.20,-.03,1.27),(s*.19,-.20,1.05)],.035,'apron')
 for i in range(4):orb('apron stitched detail',(s*.10,.333,.55+i*.034),(.023,.012,.013),'cream')
orb('apron rear knot',(0,-.255,.85),(.24,.16,.13),'apronLight')
# Rounded oversized head with bun and sculpted swept bangs.
orb('head',(0,.012,1.73),(.79,.69,.78),'skin')
orb('back hair cap',(0,-.125,1.82),(.82,.56,.78),'hair')
orb('crown hair',(0,-.005,2.005),(.78,.63,.39),'hair')
orb('hair bun',(0,-.33,2.04),(.48,.39,.40),'hair')
orb('bun ribbon',(0,-.31,2.20),(.41,.31,.083),'apronLight')
for s in [-1,1]:
 orb('ear',(s*.386,.015,1.71),(.14,.16,.20),'skin')
 orb('earring gold',(s*.421,.04,1.645),(.065,.065,.07),'gold')
 orb('side swept locks',(s*.33,.085,1.92),(.23,.49,.31),'hair',(0,s*.34,0))
for i in range(4):
 x=-.25+i*.16
 orb('soft sculpted bangs',(x,.199,1.99+(.025 if i<2 else -.025)),(.26,.26,.24),'hairLight',(0,-.36,0))
# Face points toward +Y.
for s in [-1,1]:
 x=s*.165
 orb('friendly ivory eye',(x,.324,1.775),(.185,.058,.21),'white')
 orb('dark oval pupil',(x+.012,.357,1.775),(.098,.043,.136),'eye')
 orb('eye catchlight',(x+.028,.378,1.813),(.036,.016,.036),'white')
 tube('curved eyebrow',[(x-.074,.321,1.928),(x-.025,.348,1.947),(x+.04,.345,1.945),(x+.075,.322,1.931)],.020,'hair')
 orb('warm rosy cheek',(s*.244,.314,1.651),(.124,.033,.075),'cheek')
orb('tiny rounded nose',(0,.355,1.692),(.116,.12,.11),'skinShade')
tube('warm smiling mouth',[(-.103,.324,1.586),(-.062,.349,1.559),(0,.358,1.55),(.062,.349,1.559),(.103,.324,1.586)],.017,'pink')
# One arm relaxed, the other raised in a friendly greeting.
orb('left puffed sleeve',(-.365,0,1.126),(.28,.34,.33),'blouse')
limb('relaxed upper arm',(-.391,.015,1.1),(-.46,.045,.88),.17,'skin')
limb('relaxed forearm',(-.46,.045,.88),(-.42,.13,.72),.155,'skin')
orb('relaxed hand',(-.42,.143,.70),(.19,.14,.16),'skin')
orb('right puffed sleeve',(.366,0,1.126),(.30,.34,.33),'blouse')
limb('greeting upper arm',(.39,.01,1.1),(.61,.02,1.19),.18,'skin')
limb('greeting forearm',(.61,.02,1.19),(.655,.075,1.50),.16,'skin')
orb('greeting palm',(.66,.105,1.57),(.205,.125,.22),'skin')
for i in range(4):
 x=.594+i*.046
 limb('greeting finger',(x,.101,1.625),(x+(i-1.5)*.013,.10,1.734+(.025 if i in [1,2] else 0)),.045,'skin')
limb('greeting thumb',(.57,.12,1.56),(.53,.12,1.64),.061,'skin')
# Consolidate by material for mobile, preserving exact visual geometry.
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
 objects=[o for o in bpy.context.scene.objects if o.type=='MESH' and len(o.data.materials) and o.data.materials[0]==m]
 if objects:
  bpy.ops.object.select_all(action='DESELECT')
  for o in objects:o.select_set(True)
  bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join();objects[0].name='Aling Nena '+m.name
bpy.ops.object.select_all(action='SELECT')
out=os.path.abspath('public/models/bayanihan-guide.glb')
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_apply=True,export_yup=True,export_materials='EXPORT',export_texcoords=False,export_normals=True,use_selection=True)
print('EXPORTED',out,os.path.getsize(out))
# Proof render of actual exported mesh, with soft studio lighting.
cube('ground',(0,0,-.12),(6,6,.20),'cream',.07)
bpy.ops.object.camera_add(location=(3.4,7,3.8));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,1.12))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=3.25;bpy.context.scene.camera=cam
bpy.ops.object.light_add(type='AREA',location=(-2,4,6));bpy.context.object.data.energy=400;bpy.context.object.data.size=5
bpy.ops.object.light_add(type='SUN',location=(0,0,8));bpy.context.object.rotation_euler=(.5,-.5,-.2);bpy.context.object.data.energy=1.7;bpy.context.object.data.angle=.22
sc=bpy.context.scene;sc.world.color=(.34,.4,.43);sc.render.engine='CYCLES';sc.cycles.samples=48;sc.cycles.use_denoising=False;sc.render.resolution_x=800;sc.render.resolution_y=900;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.filepath=os.path.abspath('bayanihan-guide-proof.png');bpy.ops.render.render(write_still=True)
