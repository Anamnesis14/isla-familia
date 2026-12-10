import { Color3, DynamicTexture, Mesh, MeshBuilder, Quaternion, Scene, SceneLoader, StandardMaterial, TransformNode } from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import { JEEPNEY_BAY } from './bayanihan-landscape-layout';

/** Hand-painted jeepney asset with an offline visual fallback and a separate collider. */
export function buildBayanihanJeepney(scene:Scene):void {
  const {x,z,width,length,vehicleWidth,vehicleLength}=JEEPNEY_BAY;
  function mat(name:string,color:string) {const m=new StandardMaterial(name,scene);m.diffuseColor=Color3.FromHexString(color);m.specularColor=new Color3(.16,.18,.15);return m;}
  const cream=mat('jeepney cream enamel','#f7e5b0'),teal=mat('jeepney sea-green paint','#459e99'),dark=mat('jeepney tire rubber','#343d40'),chrome=mat('jeepney polished trim','#cbd9d4'),glass=mat('jeepney blue glass','#94cbd3'),gold=mat('jeepney warm golden stripes','#ecc16e'),bay=mat('jeepney boarding stone','#d9c6a7'),deep=mat('jeepney sign teal','#36676a');
  const park=MeshBuilder.CreateBox('jeepney paved parking bay',{width,height:.085,depth:length},scene);park.position.set(x,.065,z);park.material=bay;park.isPickable=false;
  for(const side of [-1,1]){
    const line=MeshBuilder.CreateBox('parking bay painted curb',{width:.12,height:.03,depth:length-.15},scene);line.position.set(x+side*(width/2-.12),.122,z);line.material=gold;line.isPickable=false;
    const stop=MeshBuilder.CreateBox('bay end marker',{width:.87,height:.025,depth:.13},scene);stop.position.set(x+side*.94,.12,z+length/2-.18);stop.material=gold;stop.isPickable=false;
  }
  const link=MeshBuilder.CreateBox('shelter passenger paving',{width:3.4,height:.06,depth:2},scene);link.position.set(x-2.8,.07,z+2.5);link.material=bay;link.isPickable=false;
  // Low-cost alpha shadow anchors the tires to the ground, no real-time shadow map.
  const shadowTexture=new DynamicTexture('jeepney feathered contact shade',{width:128,height:128},scene,false);
  const ctx=shadowTexture.getContext() as CanvasRenderingContext2D;const gradient=ctx.createRadialGradient(64,64,8,64,64,64);gradient.addColorStop(0,'rgba(39,59,40,.48)');gradient.addColorStop(.5,'rgba(39,59,40,.26)');gradient.addColorStop(1,'rgba(39,59,40,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);shadowTexture.hasAlpha=true;shadowTexture.update();
  const shadowMat=mat('vehicle shadow','#52634a');shadowMat.diffuseTexture=shadowTexture;shadowMat.useAlphaFromDiffuseTexture=true;shadowMat.disableLighting=true;shadowMat.disableDepthWrite=true;
  const shade=MeshBuilder.CreateGround('jeepney contact shade',{width:4.7,height:8.7},scene);shade.position.set(x,.137,z);shade.material=shadowMat;shade.isPickable=false;
  const collider=MeshBuilder.CreateBox('parked jeepney collision',{width:vehicleWidth,height:3.05,depth:vehicleLength},scene);collider.position.set(x,1.57,z);collider.isVisible=false;collider.isPickable=false;collider.checkCollisions=true;
  const root=new TransformNode('Bayanihan parked jeepney',scene);root.position.set(x,.115,z);
  const fallback:Mesh[]=[];
  const box=(name:string,m:StandardMaterial,p:[number,number,number],s:[number,number,number])=>{
    const a=MeshBuilder.CreateBox(name,{width:s[0],height:s[1],depth:s[2]},scene);a.parent=root;a.position.set(...p);a.material=m;a.isPickable=false;a.checkCollisions=false;fallback.push(a);return a;
  };
  box('jeepney chassis',teal,[0,.94,-.35],[2.4,.52,5.5]);
  box('jeepney bonnet',cream,[0,1.45,2.2],[1.65,.61,1.6]);
  box('jeepney grille',chrome,[0,1.39,3.05],[1.58,.63,.13]);
  for(let i=0;i<9;i++)box('jeepney grille slat',deep,[-.54+i*.135,1.39,3.13],[.05,.49,.04]);
  box('jeepney windshield',glass,[0,2.16,1.37],[2.08,.88,.14]);
  box('jeepney rounded roof',cream,[0,2.8,-.8],[2.55,.22,4.6]);
  for(const s of [-1,1]){
    box('jeepney passenger sill',teal,[s*1.13,1.39,-.86],[.16,.66,4.14]);
    box('jeepney passenger stripe',gold,[s*1.21,1.17,-.86],[.03,.14,3.98]);
    box('jeepney passenger bench',cream,[s*.77,1.29,-1.2],[.62,.23,3.25]);
    for(const zz of [-2.85,-1.86,-.87,.12,1.33])box('jeepney window upright',cream,[s*1.1,2.18,zz],[.13,1.03,.13]);
    for(const zz of [-2.12,2.08]){
      const wheel=MeshBuilder.CreateCylinder('jeepney wheel',{diameter:1.05,height:.36,tessellation:20},scene);wheel.parent=root;wheel.position.set(s*1.11,.54,zz);wheel.rotation.z=Math.PI/2;wheel.material=dark;wheel.isPickable=false;fallback.push(wheel);
      const hub=MeshBuilder.CreateCylinder('jeepney hub',{diameter:.58,height:.09,tessellation:16},scene);hub.parent=root;hub.position.set(s*1.31,.54,zz);hub.rotation.z=Math.PI/2;hub.material=chrome;hub.isPickable=false;fallback.push(hub);
    }
    const lamp=MeshBuilder.CreateSphere('jeepney headlight',{diameter:.38,segments:12},scene);lamp.parent=root;lamp.position.set(s*.92,1.57,3.1);lamp.material=cream;lamp.isPickable=false;fallback.push(lamp);
  }
  box('jeepney chrome bumper',chrome,[0,.77,3.2],[2.3,.22,.23]);box('jeepney rear step',chrome,[0,.65,-3.2],[1.5,.15,.5]);
  const signTex=new DynamicTexture('jeepney destination fallback',{width:512,height:96},scene,false);signTex.drawText('BAYANIHAN',null,65,'bold 53px Arial','#fff3c8','#37676a',true);
  const signMat=mat('jeepney destination sign','#ffffff');signMat.diffuseTexture=signTex;signMat.emissiveColor=new Color3(.3,.3,.25);
  const sign=MeshBuilder.CreatePlane('jeepney route board',{width:1.97,height:.4},scene);sign.parent=root;sign.position.set(0,2.82,1.53);sign.rotation.y=Math.PI;sign.material=signMat;sign.isPickable=false;fallback.push(sign);
  // The downloaded model is independent of the collision box and does not affect travel logic.
  void SceneLoader.ImportMeshAsync('', '/models/', 'bayanihan-jeepney.glb',scene).then(result=>{
    const imported=result.meshes[0];if(!imported||result.meshes.length<2)throw new Error('Empty jeepney asset');
    imported.parent=root;imported.position.set(0,0,0);imported.rotationQuaternion=Quaternion.Identity();imported.scaling.set(1,1,-1);
    for(const mesh of result.meshes){mesh.checkCollisions=false;mesh.isPickable=false;}
    for(const mesh of fallback)mesh.setEnabled(false);
    scene.metadata={...scene.metadata,jeepneyAsset:'bayanihan-jeepney-v1'};
  }).catch(error=>console.warn('Jeepney uses offline visual fallback',error));
}
