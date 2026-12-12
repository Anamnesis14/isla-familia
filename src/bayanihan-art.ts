import { AbstractMesh, Color3, DynamicTexture, Mesh, MeshBuilder, Quaternion, Scene, SceneLoader, StandardMaterial, VertexData } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import { ISLANDS } from './outer-islands';
import { bridgeShoreHeight } from './bridge-shore-clearance';

/** Reusable, original landmark asset. Keep primitive colliders as an offline fallback. */
export async function installBayanihanLandmarks(scene: Scene, fallback: readonly AbstractMesh[]): Promise<boolean> {
  try {
    const model = await SceneLoader.ImportMeshAsync('', '/models/', 'bayanihan-landmarks.glb', scene);
    const root = model.meshes[0];
    if (!root || model.meshes.length < 2) throw new Error('Empty landmark scene');
    // Blender exports X right, Y up, negative Z for our north-facing coordinates.
    // Preserve X and reflect Z explicitly instead of the glTF loader's default facing rotation.
    root.rotationQuaternion = Quaternion.Identity();
    root.scaling.set(1, 1, -1);
    root.computeWorldMatrix(true);
    for (const mesh of model.meshes) { mesh.isPickable = false; mesh.checkCollisions = false; }
    for (const mesh of fallback) mesh.isVisible = false;
    scene.metadata = {...scene.metadata, landmarkAsset: 'bayanihan-landmarks-v1'};
    return true;
  } catch (error) {
    console.warn('Bayanihan detailed landmarks unavailable; using original fallback', error);
    return false;
  }
}

/** A rounded, sculpted shoreline surrounds the flat collision-safe village interior. */
export function buildBayanihanCoast(scene: Scene): void {
  const steps=96, rings=9;
  const points:number[]=[],indices:number[]=[],uvs:number[]=[],colors:number[]=[];
  const green=Color3.FromHexString('#92be74'), sand=Color3.FromHexString('#ead1a1'), bank=Color3.FromHexString('#a8835e');
  for(let r=0;r<=rings;r++) {
    const t=r/rings;
    for(let j=0;j<steps;j++) {
      const a=j*2*Math.PI/steps;
      // Superellipse: playable square fits comfortably within the rounded shoreline.
      const edge=106/Math.pow(Math.pow(Math.abs(Math.cos(a)),5)+Math.pow(Math.abs(Math.sin(a)),5),.2);
      const drift=2.3*Math.sin(a*5)+1.2*Math.cos(a*9);
      const radius=89/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)))*(1-t)+(edge+drift)*t;
      const x=radius*Math.cos(a),z=radius*Math.sin(a);
      const sculpted=-.05-2.1*t*t+4.1*Math.sin(t*Math.PI)*Math.pow(.5+.5*Math.sin(a*4+1),2);
      const y=bridgeShoreHeight(x,z,sculpted,ISLANDS);
      points.push(x,y,z);uvs.push(x/18,z/18);
      const c=t<.74?Color3.Lerp(green,sand,Math.max(0,(t-.38)/.36)):Color3.Lerp(sand,bank,(t-.74)/.26);
      colors.push(c.r,c.g,c.b,1);
    }
  }
  for(let r=0;r<rings;r++)for(let j=0;j<steps;j++){
    const a=r*steps+j,b=r*steps+(j+1)%steps,c=(r+1)*steps+j,d=(r+1)*steps+(j+1)%steps;
    indices.push(a,b,c,b,d,c);
  }
  const normals:number[]=[];VertexData.ComputeNormals(points,indices,normals);
  const coast=new Mesh('sculpted island shoreline',scene);const data=new VertexData();data.positions=points;data.indices=indices;data.normals=normals;data.uvs=uvs;data.colors=colors;data.applyToMesh(coast);
  const coastMat=new StandardMaterial('soft shoreline clay',scene);coastMat.diffuseColor=Color3.White();coastMat.specularColor=Color3.Black();coastMat.backFaceCulling=false;coast.material=coastMat;coast.isPickable=false;
  // Stone landings join each bridge deck to the central road without a gap.
  const landingMat=new StandardMaterial('bridge stone landing',scene);
  landingMat.diffuseColor=Color3.FromHexString('#ddc29a');
  for(const island of ISLANDS){
    const len=Math.hypot(island.x,island.z);
    const dx=island.x/len,dz=island.z/len;
    const landing=MeshBuilder.CreateBox('landing toward '+island.name,{width:8.4,height:.16,depth:18},scene);
    landing.position.set(dx*92,.045,dz*92);
    landing.rotation.y=Math.atan2(dx,dz);
    landing.material=landingMat;
    landing.isPickable=false;
  }
  const ocean=MeshBuilder.CreateGround('turquoise surrounding sea',{width:1000,height:1000},scene);ocean.position.y=-1.55;
  const sea=new StandardMaterial('painted turquoise sea',scene);sea.diffuseColor=Color3.FromHexString('#71c4cd');sea.specularColor=new Color3(.2,.4,.43);sea.specularPower=32;ocean.material=sea;ocean.isPickable=false;
  scene.fogMode=Scene.FOGMODE_LINEAR;scene.fogColor=new Color3(.67,.83,.85);scene.fogStart=120;scene.fogEnd=310;
}

/** One small alpha texture, reused as feathered contact shadows instead of expensive mobile shadow maps. */
export function addLandmarkContactShadows(scene: Scene): void {
  const tex=new DynamicTexture('soft contact shadow',{width:128,height:128},scene,false);
  const ctx=tex.getContext() as CanvasRenderingContext2D;
  const grad=ctx.createRadialGradient(64,64,2,64,64,64);grad.addColorStop(0,'rgba(52,67,40,.48)');grad.addColorStop(.38,'rgba(52,67,40,.32)');grad.addColorStop(1,'rgba(52,67,40,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);tex.hasAlpha=true;tex.update();
  const mat=new StandardMaterial('landmark contact shadow',scene);mat.diffuseTexture=tex;mat.opacityTexture=tex;mat.disableLighting=true;mat.emissiveColor=new Color3(.22,.28,.16);mat.backFaceCulling=false;mat.disableDepthWrite=true;
  for(const [x,z,w,h] of [[-12,67,16,12],[13,67,15,11],[-5.45,49,5,5],[5.45,49,5,5],[0,0,15,13]]){
    const s=MeshBuilder.CreateGround('feathered landmark shade',{width:w,height:h},scene);s.position.set(x,.145,z);s.material=mat;s.isPickable=false;
  }
}
