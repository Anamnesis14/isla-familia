import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, Vector3, VertexData } from '@babylonjs/core';

/** Cohesive village art rebuild: shaped architecture, foliage, pathways and light.
 * Static, non-colliding details preserve existing quest and travel navigation.
 */
export function createVillageArtRebuild(scene: Scene): void {
  const material = (name: string, color: string) => {
    const m = new StandardMaterial('art ' + name, scene);
    m.diffuseColor = Color3.FromHexString(color);
    m.specularColor = new Color3(.07, .065, .06);
    return m;
  };
  const plaster = [material('peach', '#f6d2b6'), material('ivory', '#fff0d4'), material('mint', '#c9e3c4'), material('sky', '#c8e2e6')];
  const terracotta = material('terracotta', '#bd624d');
  const teal = material('teal tile', '#4b9e9e');
  const ochre = material('ochre tile', '#d49d53');
  const timber = material('honey timber', '#9b6542');
  const shadow = material('window inset', '#385969');
  const glass = material('window glass', '#8bc9cf');
  const trim = material('painted trim', '#fff2db');
  const leafDark = material('dark leaves', '#357d52');
  const leafLight = material('light leaves', '#80ae63');
  const blossom = material('coral blossoms', '#f394a1');
  const soil = material('soil', '#7b6545');
  const warm = material('lantern glow', '#ffe2a1');
  warm.emissiveColor = Color3.FromHexString('#e2a663').scale(.38);
  const stone = material('pebble', '#d9c9a9');
  const box = (name: string, x: number, y: number, z: number, w: number, h: number, d: number, mat: StandardMaterial) => {
    const mesh = MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, scene);
    mesh.position.set(x, y, z); mesh.material = mat; mesh.isPickable = false; return mesh;
  };
  const tube = (name: string, a: Vector3, b: Vector3, radius: number, mat: StandardMaterial) => {
    const delta = b.subtract(a);
    const mesh = MeshBuilder.CreateCylinder(name, { height: delta.length(), diameter: radius * 2, tessellation: 8 }, scene);
    mesh.position = a.add(b).scale(.5);
    mesh.rotationQuaternion = null;
    mesh.rotation = Vector3.Zero();
    mesh.setDirection(delta.normalize());
    mesh.material = mat; mesh.isPickable = false;
    return mesh;
  };
  const roofSlope = (name: string, x: number, z: number, w: number, d: number, h: number, rise: number, mat: StandardMaterial) => {
    const left = -w / 2, right = w / 2, front = -d / 2, back = d / 2;
    const p = [
      left,0,front, 0,rise,front, left,0,back, 0,rise,back,
      0,rise,front, right,0,front, 0,rise,back, right,0,back
    ];
    const idx = [0,1,2, 1,3,2, 4,5,6, 5,7,6];
    const normals: number[] = [];
    VertexData.ComputeNormals(p, idx, normals);
    const mesh = new Mesh(name, scene);
    const data = new VertexData(); data.positions=p; data.indices=idx; data.normals=normals; data.applyToMesh(mesh);
    mesh.position.set(x,h,z); mesh.material=mat; mat.backFaceCulling=false; mesh.isPickable=false;
    tube(name+' ridge', new Vector3(x,h+rise,z-front), new Vector3(x,h+rise,z-back), .13, trim);
    for (const sx of [-1,1]) {
      const edge = sx * w/2;
      tube(name+' eave', new Vector3(x+edge,h,z+front), new Vector3(x+edge,h,z+back), .13, timber);
    }
  };
  const arch = (name: string, x: number, y: number, z: number, width: number, height: number) => {
    const segments = 9;
    for (let i=0;i<segments;i++) {
      const a=Math.PI*i/segments, b=Math.PI*(i+1)/segments;
      const pa=new Vector3(x+Math.cos(a)*width/2,y+Math.sin(a)*height/2,z);
      const pb=new Vector3(x+Math.cos(b)*width/2,y+Math.sin(b)*height/2,z);
      tube(name+' arch '+i,pa,pb,.12,trim);
    }
  };
  const houses: [string,number,number,number,number,number,number][] = [
    ['Town Hall',0,-37,20,12,9,0], ['Marketplace',36,-31,18,13,6,1],
    ['Community Hall',-36,-31,17,13,7,2],
    ['Home A',-38,28,11,9,5.5,3],['Home B',-20,39,11,9,5.5,0],
    ['Home C',20,39,11,9,5.5,2],['Home D',39,28,11,9,5.5,1],
    ['Home E',-38,-5,11,9,5.5,0],['Home F',38,-5,11,9,5.5,3]
  ];
  for (const [name,x,z,w,d,h,i] of houses) {
    // Residential homes use the modeled GLB house asset instead of primitive facades.
    if (name.startsWith('Home ')) continue;
    const front=z+d/2+.12;
    // Complete colorwashed volumes replace the original hidden collision walls.
    box(name+' colorwashed house volume',x,h/2,z,w,h,d,plaster[i]);
    box(name+' facade lower trim',x,.35,front+.03,w,.34,.18,trim);
    box(name+' colorwashed upper facade',x,h*.78,front+.08,w-.5,h*.36,.2,plaster[i]);
    roofSlope(name+' ceramic pitched roof',x,z,w+2,d+2,h+.85,Math.min(3.3,h*.38),[terracotta,teal,ochre][i%3]);
    box(name+' porch platform',x,.23,front+1.3,Math.min(w*.65,8),.36,3,stone);
    box(name+' front doorway inset',x,1.35,front+.16,1.9,2.7,.16,shadow);
    box(name+' front timber door',x,1.3,front+.28,1.55,2.55,.12,timber);
    box(name+' door handle',x+.58,1.28,front+.37,.12,.12,.12,warm);
    for (const sx of [-1,1]) {
      const px=x+sx*Math.min(w*.28,3);
      tube(name+' porch post',new Vector3(px,.4,front+2.3),new Vector3(px,h*.47,front+2.3),.17,timber);
      tube(name+' porch bracket',new Vector3(px,h*.47,front+2.3),new Vector3(px,h*.47+.55,front+1.8),.1,trim);
    }
    box(name+' porch canopy',x,h*.47+.55,front+1.35,Math.min(w*.75,9),.26,3.2,[terracotta,teal,ochre][i%3]);
    arch(name+' front entry',x,2.2,front+.06,2.1,1.1);
    for (const side of [-1,1]) {
      const wx=x+side*w*.3;
      box(name+' window shadow',wx,h*.58,front,.2+1.55,1.75,.12,shadow);
      box(name+' window pane',wx,h*.58,front+.08,1.22,1.42,.08,glass);
      box(name+' window mullion',wx,h*.58,front+.14,.09,1.45,.1,trim);
      box(name+' window crossbar',wx,h*.58,front+.14,1.27,.09,.1,trim);
      box(name+' flower box',wx,h*.32,front+.45,1.75,.34,.8,timber);
      for (let j=0;j<3;j++) {
        const crown=MeshBuilder.CreateSphere(name+' window bloom', { diameter:.48,segments:7 },scene);
        crown.position.set(wx+(j-1)*.44,h*.32+.35,front+.45);
        crown.material=j===1?blossom:leafLight; crown.isPickable=false;
      }
    }
    for (const side of [-1,1]) {
      tube(name+' wall corner trim',new Vector3(x+side*(w/2-.2),.15,front+.05),new Vector3(x+side*(w/2-.2),h,front+.05),.12,trim);
    }
    // Sculpted rounded arcade columns and entry stairs make civic buildings
    // read as architecture rather than unbroken rectangular volumes.
    if (name === 'Town Hall' || name === 'Community Hall') {
      for (const side of [-1,1]) {
        const px=x+side*Math.min(w*.37,6.8);
        const col=MeshBuilder.CreateCylinder(name+' stone arcade column',{diameter:.75,height:3.3,tessellation:16},scene);
        col.position.set(px,1.9,front+2.2);col.material=trim;col.isPickable=false;
        const base=MeshBuilder.CreateCylinder(name+' arcade plinth',{diameter:1.12,height:.42,tessellation:16},scene);
        base.position.set(px,.36,front+2.2);base.material=stone;base.isPickable=false;
        const capital=MeshBuilder.CreateCylinder(name+' carved capital',{diameterTop:1.1,diameterBottom:.8,height:.36,tessellation:16},scene);
        capital.position.set(px,3.68,front+2.2);capital.material=stone;capital.isPickable=false;
      }
      for(let step=0;step<3;step++){
        box(name+' entrance step '+step,x,.1+step*.12,front+4.05-step*.48,4.7-step*.32,.2,1.05,stone);
      }
      for(let k=0;k<5;k++){
        const px=x+(k-2)*w*.14;
        const ornament=MeshBuilder.CreateCylinder(name+' roof finial '+k,{diameterTop:.12,diameterBottom:.55,height:.8,tessellation:12},scene);
        ornament.position.set(px,h+1.15,front-1);ornament.material=ochre;ornament.isPickable=false;
      }
    }
    box(name+' front fascia',x,h*.92,front+.12,w-.45,.18,.16,trim);
    // Timber battens make the upper storey read as crafted rather than flat geometry.
    for (let k=-Math.floor(w/2)+1;k<w/2;k+=1.5) {
      box(name+' vertical facade batten',x+k,h*.83,front+.2,.075,h*.19,.1,trim);
    }
  }
  // Modeled leaf clusters and individual petal flowers, rather than colored balls.
  const flowerStem = material('flower stems', '#4c8754');
  const petalColors = [blossom, material('marigold petals','#f4c66d'), material('lavender petals','#b8a4d8')];
  for (let i=0;i<54;i++) {
    const angle=i*2.399963229728653, radius=20+(i%9)*6;
    const x=Math.cos(angle)*radius, z=Math.sin(angle)*radius;
    if (Math.abs(x)<9 || Math.abs(z)<9 || Math.abs(x)>82 || Math.abs(z)>82) continue;
    if (houses.some(([,hx,hz,w,d])=>Math.abs(x-hx)<w/2+5&&Math.abs(z-hz)<d/2+5)) continue;
    for (let j=0;j<5;j++) {
      const a=j*2.399963+i, r=.15+.25*Math.sqrt(j+1);
      const px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;
      const leaf=MeshBuilder.CreateSphere('art sculpted foliage',{diameter:1,segments:7},scene);
      leaf.position.set(px,.32+(j%2)*.12,pz);
      leaf.scaling.set(.32,.18,.55);leaf.rotation.y=a;
      leaf.material=j%2?leafDark:leafLight;leaf.isPickable=false;
    }
    for (let j=0;j<3;j++) {
      const a=j*2.094+i*.6, fx=x+Math.cos(a)*.48,fz=z+Math.sin(a)*.48;
      const height=.65+(j%2)*.14;
      tube('art flower stem',new Vector3(fx,.28,fz),new Vector3(fx,height,fz),.035,flowerStem);
      for(let k=0;k<5;k++){
        const p=k*Math.PI*2/5;
        const petal=MeshBuilder.CreateSphere('art individual flower petal',{diameter:1,segments:6},scene);
        petal.position.set(fx+Math.cos(p)*.13,height+Math.sin(p)*.13,fz);
        petal.scaling.set(.17,.12,.065);petal.rotation.z=p;
        petal.material=petalColors[(i+j)%3];petal.isPickable=false;
      }
      const center=MeshBuilder.CreateSphere('art flower center',{diameter:.13,segments:6},scene);
      center.position.set(fx,height,fz+.07);center.material=ochre;center.isPickable=false;
    }
  }
  // Warm hanging lights in the plaza, suspended above the traversable surface.
  for (const z of [-13,13]) for(const x of [-13,13]) {
    const lantern=MeshBuilder.CreateSphere('art warm hanging lantern',{diameter:.48,segments:10},scene);
    lantern.position.set(x,3.65,z);lantern.material=warm;lantern.isPickable=false;
    tube('art lantern hanger',new Vector3(x,3.9,z),new Vector3(x,4.6,z),.035,timber);
  }
  scene.metadata={...(scene.metadata||{}),villageArtRebuild:'v2-architectural-pass'};
}
