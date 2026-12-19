import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, TransformNode, Vector3, VertexBuffer, VertexData } from '@babylonjs/core';

/** Sky and wild seabirds are scenery, NOT companion pets or gameplay NPCs.
 * A vertex-colored sky dome needs no HDR download, cubemap or post-processing.
 * Only a few distant birds animate; there are no realtime shadows.
 */
export function createIslandAtmosphere(scene:Scene,quality:()=>string) {
  const sky=MeshBuilder.CreateSphere('Isla Familia watercolor sky dome',{
    diameter:1200,segments:26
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
  const upperSky=Color3.FromHexString('#45a8e1');
  for(let i=0;i<positions.length;i+=3){
    const h=Math.max(0,Math.min(1,(positions[i+1]/600+.01)*3.35));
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
  // Two distant, haze-softened ridgelines. Their winding repeats at 2π,
  // keeping the horizon continuous as the player turns a full circle.
  const hills=new Mesh('Distant island silhouettes',scene);
  const points:number[]=[],rgb:number[]=[],faces:number[]=[];
  for(let layer=0;layer<2;layer++){
    const n=230,dist=layer?374:424;
    const base=Color3.FromHexString(layer?'#91cad0':'#bedce1');
    for(let j=0;j<=n;j++){
      const a=2*Math.PI*j/n,i=points.length/3;
      const t=a+layer*.37;
      const v=.51+.24*Math.cos(9*t)+.14*Math.cos(16*t)+.11*Math.cos(28*t)+.04*Math.cos(53*t);
      const height=layer?.009+.085*v:.05+.17*v;
      const summit=Color3.Lerp(base,Color3.FromHexString(layer?'#4da29e':'#749ec1'),.42+v*.47);
      const x=dist*Math.cos(a),z=dist*Math.sin(a);
      points.push(x,-.014*dist,z,x,height*dist,z);
      rgb.push(base.r,base.g,base.b,1,summit.r,summit.g,summit.b,1);
      if(j>0)faces.push(i-2,i-1,i,i,i-1,i+1);
    }
  }
  const ridgeData=new VertexData();
  ridgeData.positions=points;ridgeData.colors=rgb;ridgeData.indices=faces;
  ridgeData.applyToMesh(hills);hills.material=skyMat;
  hills.infiniteDistance=true;hills.isPickable=false;hills.checkCollisions=false;

  // Faceted cotton clouds use a single tiny shared material, not PNG skies,
  // alpha-blended particle storms or expensive weather post-processing.
  // Their irregular lobes are combined into one draw call per cloud.
  const cloudMat=new StandardMaterial('original watercolor cotton cloud',scene);
  cloudMat.diffuseColor=Color3.White();
  cloudMat.specularColor=Color3.Black();
  cloudMat.emissiveColor=new Color3(.16,.16,.16);
  cloudMat.fogEnabled=false;
  type Cloud={mesh:Mesh;x:number;y:number;z:number;phase:number};
  const clouds:Cloud[]=[];
  const cloudSites=[
    [0,0],[0,205],[176,115],[176,-115],[100,-205],[-176,-115],[-176,115]
  ] as const;
  for(let i=0;i<14;i++){
    const site=cloudSites[Math.floor(i/2)];
    const phase=i*2.3999632297;
    const x=site[0]+Math.cos(phase)*58,z=site[1]+Math.sin(phase)*55,y=47+i%5*3.2;
    const vertices:number[]=[],indices:number[]=[],colors:number[]=[];
    // A layered arrangement of softly rounded puffs. The base of every
    // cloud is gently blue-grey, the upper arcs warm ivory.
    const lobes=[
      [-8,0,0,8.2,3.2,4.8],[-3,2.0,0,6.2,5.0,5.4],
      [3,2.2,0,7.4,5.6,5.0],[9,.5,0,6.8,3.6,4.8],
      [0,-.8,1.3,11.2,2.4,4.6]
    ] as const;
    for(const [cx,cy,cz,rx,ry,rz] of lobes){
      const start=vertices.length/3;
      for(let lat=0;lat<=6;lat++){
        const v=-Math.PI/2+Math.PI*lat/6;
        for(let lon=0;lon<=10;lon++){
          const u=Math.PI*2*lon/10;
          vertices.push(cx+Math.cos(v)*Math.cos(u)*rx,
            cy+Math.sin(v)*ry,cz+Math.cos(v)*Math.sin(u)*rz);
          const shade=(lat/6)*.13;
          colors.push(.80+shade,.84+shade,.86+shade,1);
        }
      }
      for(let lat=0;lat<6;lat++)for(let lon=0;lon<10;lon++){
        const a=start+lat*11+lon,b=a+1,c=a+11,d=c+1;
        indices.push(a,c,b,b,c,d);
      }
    }
    const geometry=new VertexData();
    const normals:number[]=[];VertexData.ComputeNormals(vertices,indices,normals);
    geometry.positions=vertices;geometry.indices=indices;
    geometry.normals=normals;geometry.colors=colors;
    const cloud=new Mesh('soft hand-sculpted sky cloud '+i,scene);
    geometry.applyToMesh(cloud);cloud.material=cloudMat;
    cloud.position.set(x,y,z);
    cloud.isPickable=false;cloud.checkCollisions=false;
    cloud.receiveShadows=false;
    clouds.push({mesh:cloud,x,y,z,phase});
  }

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
    for(let i=0;i<birds.length;i++){
      const b=birds[i];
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
    for(const cloud of clouds){
      cloud.mesh.position.x=cloud.x+Math.sin(clock*.027+cloud.phase)*5;
      cloud.mesh.position.z=cloud.z+Math.cos(clock*.022+cloud.phase)*4;
      cloud.mesh.position.y=cloud.y+Math.sin(clock*.13+cloud.phase)*.35;
    }
  }};
}
