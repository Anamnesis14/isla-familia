import { Color3, DynamicTexture, MeshBuilder, Scene, StandardMaterial, Texture } from '@babylonjs/core';

/**
 * Mobile-friendly painted sky, independent of cloud downloads.
 * Unlit, unpickable and non-colliding; no shadow maps or postprocessing passes.
 */
export function createSkyAtmosphere(scene: Scene): void {
  const texture = new DynamicTexture('isla hand-painted sky gradient', {width: 64, height: 512}, scene, false);
  const ctx = texture.getContext() as CanvasRenderingContext2D;
  const gradient = ctx.createLinearGradient(0, 0, 0, 512);
  gradient.addColorStop(0, '#4b92c6');
  gradient.addColorStop(.26, '#78b9d9');
  gradient.addColorStop(.59, '#b8dce5');
  gradient.addColorStop(.83, '#f8dbb3');
  gradient.addColorStop(1, '#fff0d5');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,64,512);
  texture.update();
  texture.wrapU = Texture.CLAMP_ADDRESSMODE;
  texture.wrapV = Texture.CLAMP_ADDRESSMODE;
  const material = new StandardMaterial('isla sky unlit', scene);
  material.diffuseTexture = texture;
  material.emissiveTexture = texture;
  material.disableLighting = true;
  material.backFaceCulling = false;
  material.specularColor = Color3.Black();
  const dome = MeshBuilder.CreateSphere('painted sky dome', {
    diameter: 330, segments: 32, slice: 1
  }, scene);
  dome.material = material;
  dome.infiniteDistance = true;
  dome.isPickable = false;
  dome.checkCollisions = false;
  dome.applyFog = false;
  dome.renderingGroupId = 0;
  scene.metadata = {...(scene.metadata || {}), skyArt: 'painted-gradient-v1'};
}
