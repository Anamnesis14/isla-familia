import { AbstractMesh, Color3, DynamicTexture, Mesh, MeshBuilder, PBRMaterial, Quaternion, Scene, SceneLoader, StandardMaterial, VertexData } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import { ISLANDS } from './outer-islands';
import { bridgeShoreHeight } from './bridge-shore-clearance';
import { paintShoreFoam, waterline } from './coastal-foam';
import { SEA_LEVEL } from './fishing-harbor';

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
    // Deepen the shared wood, clay and leaf paints under the daylight fill.
    // Leave the stone, lamp and ivory highlights alone.
    const paints=new Set(model.meshes.map(mesh=>mesh.material));
    for(const paint of paints){
      if(!(paint instanceof PBRMaterial))continue;
      if(/^(roof|roofLight|roofDark|wood|dark|teal|red|rose|mint|green|leaf|blue|soil)$/.test(paint.name)){
        paint.albedoColor=paint.albedoColor.toLinearSpace();
      }
    }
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
  // Coastal art pass: layered grassy cliffs, golden sand, turquoise shallows.
  // A single vertex-colored mesh keeps the shore inexpensive on mobile GPUs.
  const steps=128, rings=18;
  const points:number[]=[],indices:number[]=[],uvs:number[]=[],colors:number[]=[];
  const meadow=Color3.FromHexString('#8fc978');
  const grassLight=Color3.FromHexString('#b4d98d');
  const sand=Color3.FromHexString('#f4d7a2');
  const wetSand=Color3.FromHexString('#d7b98e');
  const clay=Color3.FromHexString('#9d8065');
  // Reuse the interpolation function for all shoreline vertices.
  const smooth=(v:number)=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
  for(let r=0;r<=rings;r++) {
    const t=r/rings;
    for(let j=0;j<steps;j++) {
      const a=j*2*Math.PI/steps;
      const edge=106/Math.pow(Math.pow(Math.abs(Math.cos(a)),5)+Math.pow(Math.abs(Math.sin(a)),5),.2);
      // Extend only the basilica-facing southern coast (world -Z),
      // leaving all bridge approaches and the rest of the island intact.
      const churchBump=20*Math.pow(Math.max(0,-Math.sin(a)),12);
      const extendedEdge=edge+churchBump;
      const drift=2.3*Math.sin(a*5)+1.2*Math.cos(a*9);
      const radius=89/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a)))*(1-t)+(extendedEdge+drift)*t;
      const x=radius*Math.cos(a),z=radius*Math.sin(a);
      const sculpted=-.05-2.1*t*t+4.1*Math.sin(t*Math.PI)*Math.pow(.5+.5*Math.sin(a*4+1),2);
      // Keep the church's extended public seaside paths above the shoreline.
      // The original painterly coast could crest through the paved promenade
      // at x=±18, z=-103, even though the movement boundary allowed walking.
      // Fade a shallow, level shelf into the natural coast instead of adding
      // another overlapping terrain slab (which would flicker on mobile).
      const chapelWidth=1-smooth((Math.abs(x)-22)/12);
      const chapelLength=smooth((-z-78)/10)*(1-smooth((-z-108)/12));
      const chapelShelf=chapelWidth*chapelLength;
      const coastHeight=sculpted*(1-chapelShelf)+(-.07)*chapelShelf;
      const y=bridgeShoreHeight(x,z,coastHeight,ISLANDS);
      points.push(x,y,z);uvs.push(x/18,z/18);
      // A painterly gradient avoids abrupt green vertical banks.
      const grain=.045*Math.sin(a*23+r*3)+.035*Math.sin(a*41-r*2);
      let c:Color3;
      if(t<.33)c=Color3.Lerp(meadow,grassLight,Math.max(0,t/.33)*.55);
      else if(t<.62)c=Color3.Lerp(grassLight,sand,(t-.33)/.29);
      else if(t<.86)c=Color3.Lerp(sand,wetSand,(t-.62)/.24);
      else c=Color3.Lerp(wetSand,clay,(t-.86)/.14);
      const shade=Math.max(.8,Math.min(1.12,1+grain));
      colors.push(c.r*shade,c.g*shade,c.b*shade,1);
    }
  }
  for(let r=0;r<rings;r++)for(let j=0;j<steps;j++){
    const a=r*steps+j,b=r*steps+(j+1)%steps,c=(r+1)*steps+j,d=(r+1)*steps+(j+1)%steps;
    indices.push(a,c,b,b,c,d);
  }
  const normals:number[]=[];VertexData.ComputeNormals(points,indices,normals);
  const coast=new Mesh('sculpted island shoreline',scene);
  const data=new VertexData();data.positions=points;data.indices=indices;data.normals=normals;data.uvs=uvs;data.colors=colors;data.applyToMesh(coast);
  const coastMat=new StandardMaterial('painted coastal gradient',scene);
  coastMat.diffuseColor=Color3.White();coastMat.specularColor=Color3.Black();coastMat.backFaceCulling=false;
  coast.material=coastMat;coast.isPickable=false;coast.freezeWorldMatrix();
  // Do not place opaque flat-color slabs over the tiled bridge approaches.
  // The continuous radial cobblestone mesh now reaches the bridge decks.
  // Former 18m landing boxes hid those tiles from radius 83 to 101, creating
  // the conspicuous beige patch and apparent missing paving in mobile views.
  const ocean=MeshBuilder.CreateGround('turquoise surrounding sea',{width:1000,height:1000},scene);ocean.position.y=SEA_LEVEL;
  const sea=new StandardMaterial('painted turquoise sea',scene);
  const coastRings=Array.from({length:rings+1},(_,r)=>Array.from({length:steps},(_,i)=>{
    const j=(r*steps+i)*3;return {x:points[j],y:points[j+1],z:points[j+2]};
  }));
  paintShoreFoam(scene,'Bayanihan',waterline(coastRings,SEA_LEVEL),0,0,SEA_LEVEL);
  const seaTexture=new DynamicTexture('ocean watercolor texture',{width:512,height:512},scene,true);
  const ctx=seaTexture.getContext() as CanvasRenderingContext2D;
  ctx.fillStyle='#69bdc9';ctx.fillRect(0,0,512,512);
  for(let j=0;j<90;j++){
    const x=(j*173+23)%512,y=(j*91+31)%512;
    const w=18+(j%7)*11;
    ctx.strokeStyle=j%3===0?'rgba(232,255,243,.28)':'rgba(30,117,145,.12)';
    ctx.lineWidth=j%4===0?2:1;
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+w*.4,y-3,x+w,y+1);ctx.stroke();
  }
  seaTexture.update();seaTexture.uScale=20;seaTexture.vScale=20;
  sea.diffuseTexture=seaTexture;sea.diffuseColor=Color3.White();
  sea.specularColor=new Color3(.13,.3,.34);sea.specularPower=24;
  ocean.material=sea;ocean.isPickable=false;ocean.freezeWorldMatrix();
  // Use the same pale daylight tone as the sky, so distant islands fade gently
  // instead of shifting toward the old dark teal haze.
  scene.fogMode=Scene.FOGMODE_LINEAR;scene.fogColor=new Color3(.81,.91,.94);scene.fogStart=90;scene.fogEnd=395;
}

/** One small alpha texture, reused as feathered contact shadows instead of expensive mobile shadow maps. */
export function addLandmarkContactShadows(scene: Scene): void {
  // Full graphics already bakes the same contacts into the ground lightmap.
  // Do not stack a coplanar translucent decal over the new paved plaza.
  if(scene.getMaterialByName('Bayanihan garden lawn'))return;
  const tex=new DynamicTexture('soft contact shadow',{width:128,height:128},scene,false);
  const ctx=tex.getContext() as CanvasRenderingContext2D;
  const grad=ctx.createRadialGradient(64,64,2,64,64,64);grad.addColorStop(0,'rgba(52,67,40,.48)');grad.addColorStop(.38,'rgba(52,67,40,.32)');grad.addColorStop(1,'rgba(52,67,40,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);tex.hasAlpha=true;tex.update();
  const mat=new StandardMaterial('landmark contact shadow',scene);mat.diffuseTexture=tex;mat.opacityTexture=tex;mat.disableLighting=true;mat.emissiveColor=new Color3(.22,.28,.16);mat.backFaceCulling=false;mat.disableDepthWrite=true;
  for(const [x,z,w,h] of [[-12,67,16,12],[13,67,15,11],[-5.45,49,5,5],[5.45,49,5,5],[0,0,15,13]]){
    const s=MeshBuilder.CreateGround('feathered landmark shade',{width:w,height:h},scene);s.position.set(x,.145,z);s.material=mat;s.isPickable=false;
  }
}
