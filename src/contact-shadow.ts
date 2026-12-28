import { Color3, DynamicTexture, MeshBuilder, Scene, StandardMaterial } from '@babylonjs/core';

/** One soft ground decal per actor, independent of dynamic shadow-map quality. */
export function contactShadow(scene:Scene,name:string,width:number,depth:number) {
  const texture=new DynamicTexture(name+' texture',64,scene,false);
  const ctx=texture.getContext() as CanvasRenderingContext2D;
  const falloff=ctx.createRadialGradient(32,32,0,32,32,32);
  falloff.addColorStop(0,'rgba(30,22,47,.91)');
  falloff.addColorStop(.4,'rgba(35,27,48,.58)');
  falloff.addColorStop(1,'rgba(29,32,44,0)');
  ctx.fillStyle=falloff;
  ctx.fillRect(0,0,64,64);
  texture.hasAlpha=true;
  texture.update();
  const mat=new StandardMaterial(name+' material',scene);
  mat.disableLighting=true;
  mat.emissiveTexture=texture;
  mat.opacityTexture=texture;
  mat.diffuseColor=Color3.Black();
  mat.specularColor=Color3.Black();
  mat.alpha=.54;
  mat.backFaceCulling=false;
  mat.disableDepthWrite=true;
  const disc=MeshBuilder.CreateGround(name,{width,height:depth},scene);
  disc.material=mat;
  disc.isPickable=false;
  return disc;
}
