import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, TransformNode, Vector3, VertexBuffer, VertexData } from '@babylonjs/core';

/** Sky and wild seabirds are scenery, NOT companion pets or gameplay NPCs.
 * A vertex-colored sky dome needs no HDR download, cubemap or post-processing.
 * Only a few distant birds animate; there are no realtime shadows.
 */
export function createIslandAtmosphere(scene:Scene,quality:()=>string) {
  const sky=MeshBuilder.CreateSphere('Isla Familia watercolor sky dome',{
    diameter:1200,segments:48
  },scene);
  sky.infiniteDistance=true;
  sky.isPickable=false;sky.checkCollisions=false;
  const skyMat=new StandardMaterial('Isla Familia painted clear midday sky',scene);
  skyMat.disableLighting=true;
  // StandardMaterial multiplies vertex colors by the light contribution.
  skyMat.emissiveColor=Color3.White();
  skyMat.backFaceCulling=false;
  skyMat.fogEnabled=false;
  skyMat.disableDepthWrite=true;
  skyMat.diffuseColor=new Color3(.86,.88,.90);
  skyMat.specularColor=Color3.Black();
  const positions=sky.getVerticesData(VertexBuffer.PositionKind)??[];
  const colors:number[]=[];
  const horizon=Color3.FromHexString('#dfd9c8');
  const nearSky=Color3.FromHexString('#a9cbdc');
  const upperSky=Color3.FromHexString('#679fc5');
  for(let i=0;i<positions.length;i+=3){
    const h=Math.max(0,Math.min(1,(positions[i+1]/600+.03)*3.5));
    const c=h<.45?Color3.Lerp(horizon,nearSky,h/.45):
      Color3.Lerp(nearSky,upperSky,Math.pow((h-.45)/.55,.78));
    // Periodic ridges wrap across the UV seam. Blend toward fog at sea level.
    const a=Math.atan2(positions[i+2],positions[i]);
    const y=positions[i+1]/600;
    const ridge=.055+.032*Math.cos(6*a)+.019*Math.sin(13*a)+.012*Math.cos(23*a);
    const mist=Math.max(0,Math.min(1,(ridge-y)*22))*Math.max(0,Math.min(1,(y+.025)*20));
    const tint=Color3.Lerp(c,new Color3(.48,.73,.81),mist*.76);
    colors.push(tint.r,tint.g,tint.b,1);
  }
  sky.setVerticesData(VertexBuffer.ColorKind,colors);
  sky.useVertexColors=true;
  sky.material=skyMat;

  const ivory=new StandardMaterial('ambient bird warm feather',scene);
  ivory.diffuseColor=Color3.FromHexString('#fcf6ea');ivory.disableLighting=true;ivory.backFaceCulling=false;
  const dusk=new StandardMaterial('ambient bird ocean silver feather',scene);
  dusk.diffuseColor=Color3.FromHexString('#d1e5ed');dusk.disableLighting=true;dusk.backFaceCulling=false;
  ivory.emissiveColor=ivory.diffuseColor.clone();
  dusk.emissiveColor=dusk.diffuseColor.clone();

  const flocks=[
    {x:0,z:0,r:98},{x:0,z:205,r:31},
    {x:176,z:115,r:31},{x:176,z:-115,r:32},
    {x:100,z:-205,r:35},{x:-176,z:-115,r:32},
    {x:-176,z:115,r:33}
  ];
  type Bird={root:TransformNode;wings:Mesh[];angle:number;speed:number;flap:number;flock:typeof flocks[number];altitude:number};
  const birds:Bird[]=[];
  for(let i=0;i<14;i++){
    const flock=flocks[Math.floor(i/2)];
    const feather=i%4===0?dusk:ivory;
    const root=new TransformNode('free flying ambient seabird '+i,scene);
    const size=.8+(i%3)*.22;
    root.scaling.setAll(size);
    const body=MeshBuilder.CreateSphere('bird streamlined white body',{diameter:.44,segments:7},scene);
    body.scaling.set(.9,.47,1.6);
    body.parent=root;body.material=feather;body.isPickable=false;
    const tail=MeshBuilder.CreateSphere('bird swept tail',{diameter:.25,segments:6},scene);
    tail.scaling.set(.7,.25,1.8);tail.position.z=-.40;tail.parent=root;tail.material=feather;tail.isPickable=false;
    const wings:Mesh[]=[];
    for(const sign of [-1,1]){
      const verts=[0,0,0, sign*.58,.03,.18, sign*1.8,.08,-.35, sign*1.2,-.04,-.42];
      const normals:number[]=[];
      const indices=[0,1,2,0,2,3];
      VertexData.ComputeNormals(verts,indices,normals);
      const wing=new Mesh('bird curved tapered wing',scene);
      const geometry=new VertexData();geometry.positions=verts;geometry.indices=indices;geometry.normals=normals;
      geometry.applyToMesh(wing);
      wing.parent=root;wing.material=feather;wing.isPickable=false;wings.push(wing);
    }
    birds.push({root,wings,angle:i*1.94,speed:.16+i%4*.027,flap:i*.87,flock,altitude:32+i%6*2.6});
  }
  let clock=0,accum=0;
  return {update(dt:number){
    clock+=dt;accum+=dt;
    // Battery mode keeps clouds and sky but updates wildlife only 8 times/s.
    if(accum<(quality()==='battery'?.12:.055))return;
    accum=0;
    for(const [i,b] of birds.entries()){
      const a=b.angle+clock*b.speed;
      b.root.position.set(
        b.flock.x+Math.cos(a)*b.flock.r,
        b.altitude+Math.sin(clock*.67+i)*.75,
        b.flock.z+Math.sin(a)*b.flock.r
      );
      b.root.rotation.y=-a;
      const phase=Math.sin(clock*4.8+b.flap);
      b.wings[0].rotation.z=.15+.27*phase;
      b.wings[1].rotation.z=-.15-.27*phase;
    }
  }};
}
