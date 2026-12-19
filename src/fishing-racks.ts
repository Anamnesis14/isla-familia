import { Color3, DynamicTexture, Scene, StandardMaterial } from '@babylonjs/core';

/** A shared split-bamboo mat with sun-drying fish. Only the top face uses
 * the illustrated region. Keep the edges a narrow honey-colored binding. */
export function fishingMat(scene:Scene){
  const t=new DynamicTexture('Fishing village bamboo drying mats',{width:512,height:256},scene,true);
  const c=t.getContext() as CanvasRenderingContext2D;
  c.fillStyle='#9a5c32';c.fillRect(0,0,512,256);
  for(let i=0;i<32;i++){
    c.fillStyle=i%2?'#d49753':'#ddaf69';c.fillRect(i*16+1,3,14,250);
    c.fillStyle='#f3c57d';c.fillRect(i*16+2,3,2,250);
  }
  for(const y of [8,18,234,244]){
    c.fillStyle='#835136';c.fillRect(0,y,512,5);
  }
  for(let i=0;i<8;i++){
    c.save();c.translate(i*62+39,117+(i%3)*8);c.rotate(.13*Math.cos(i*51));
    c.fillStyle='#73482e85';c.beginPath();c.ellipse(4,2,24,76,0,0,2*Math.PI);c.fill();
    c.fillStyle='#558489';c.beginPath();c.moveTo(0,43);c.lineTo(23,88);
    c.lineTo(0,78);c.lineTo(-23,88);c.fill();
    const skin=c.createLinearGradient(-24,0,24,0);
    skin.addColorStop(0,'#45616a');skin.addColorStop(.32,'#75b6b8');skin.addColorStop(.69,'#faf4d8');skin.addColorStop(1,'#adcdcc');
    c.fillStyle=skin;c.beginPath();c.ellipse(0,-11,22,70,0,0,2*Math.PI);c.fill();
    c.fillStyle='#253848';c.beginPath();c.arc(-3,-60,4,0,2*Math.PI);c.fill();c.restore();
  }
  t.update();t.anisotropicFilteringLevel=4;
  const m=new StandardMaterial('Handwoven bamboo and dried fish',scene);
  m.diffuseTexture=t;m.specularColor=Color3.Black();return m;
}
