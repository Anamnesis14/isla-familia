import { roundedPath } from './paint-path';
import { Color3, DynamicTexture, Mesh, Scene, StandardMaterial, Texture } from '@babylonjs/core';

/**
 * V0.7 art pass: reproducible hand-painted materials instead of flat colors.
 * Canvas textures are generated locally, shared by meshes and never downloaded.
 */
export function improveWorldGraphics(scene: Scene): void {
  const create = (name: string, base: string, paint: (ctx: CanvasRenderingContext2D, size: number) => void, tiles = 1) => {
    const texture = new DynamicTexture(name, { width: 512, height: 512 }, scene, true);
    const ctx = texture.getContext() as CanvasRenderingContext2D;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 512);
    paint(ctx, 512);
    texture.update();
    texture.uScale = tiles;
    texture.vScale = tiles;
    const mat = new StandardMaterial(name + ' material', scene);
    mat.diffuseTexture = texture;
    mat.diffuseColor = Color3.White();
    mat.specularColor = new Color3(.06, .07, .06);
    return mat;
  };
  const rand = (seed: number) => {
    let n = seed >>> 0;
    return () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296);
  };
  const grass = create('painted meadow', '#6fae5a', (ctx, size) => {
    const random = rand(8317);
    // Wrap soft patches across tile edges to break up uniform grass.
    for(let i=0;i<42;i++){
      const cx=random()*size,cy=random()*size,r=24+random()*84;
      for(const x of [cx-size,cx,cx+size])for(const y of [cy-size,cy,cy+size]){
        if(x+r<0||y+r<0||x-r>size||y-r>size)continue;
        const wash=ctx.createRadialGradient(x,y,0,x,y,r);
        wash.addColorStop(0,i%2?'rgba(205,229,102,.38)':'rgba(18,105,73,.32)');
        wash.addColorStop(1,'transparent');
        ctx.fillStyle=wash;ctx.fillRect(x-r,y-r,r*2,r*2);
      }
    }
    // Batch the fallback meadow brush into eight strokes instead of 10,500
    // independent Canvas draw calls during the game's first render.
    for(const color of ['#347e4d','#89bf60','#b6d579','#4d9b5a'])for(const alpha of [.24,.43]){
      ctx.strokeStyle=color;ctx.globalAlpha=alpha;ctx.lineWidth=alpha>.3?1.4:.8;ctx.beginPath();
      for(let i=0;i<640;i++){
        const x=random()*size,y=random()*size;
        ctx.moveTo(x,y);ctx.lineTo(x+random()*3-1.5,y-2-random()*5);
      }
      ctx.stroke();
    }
    ctx.globalAlpha=1;
    // Tiny wildflowers and low clover clusters are painted into the shared
    // ground atlas: no extra draw calls, meshes, shadows or asset downloads.
    for(let i=0;i<390;i++){
      const x=random()*size,y=random()*size;
      const radius=.7+random()*1.5;
      ctx.fillStyle=['#fff1d1','#eac7e4','#f7e8a0','#d5e9ee'][Math.floor(random()*4)];
      ctx.globalAlpha=.36+random()*.38;
      for(let p=0;p<4;p++){
        const a=p*Math.PI/2;
        ctx.beginPath();ctx.ellipse(x+Math.cos(a)*radius,y+Math.sin(a)*radius,radius*.7,radius*.48,a,0,Math.PI*2);ctx.fill();
      }
      ctx.fillStyle='#d9ad55';ctx.fillRect(x-.4,y-.4,.8,.8);
    }
    ctx.globalAlpha=1;
  }, 11);
  const paving = create('sandstone paving', '#d9c6a2', (ctx, size) => {
    const random = rand(44);
    const step=64;
    for(let row=0;row<8;row++)for(let col=-1;col<9;col++){
      const x=col*step+(row%2)*step/2,y=row*step;
      ctx.fillStyle=['#d9c6a2','#e7d6b6','#cdb997','#e0cbaa'][Math.floor(random()*4)];
      ctx.fillRect(x+2,y+2,step-4,step-4);
      ctx.strokeStyle='#ac9d84';ctx.globalAlpha=.3;ctx.strokeRect(x+2,y+2,step-4,step-4);ctx.globalAlpha=1;
    }
    for(let i=0;i<3500;i++){
      ctx.fillStyle=random()>.5?'#8e826b':'#fff2d7';ctx.globalAlpha=.08+random()*.15;
      ctx.fillRect(random()*size,random()*size,1+random()*3,1+random()*3);
    }
    ctx.globalAlpha=1;
  }, 4);
  const cobbles = create('warm road cobblestones', '#b6a58d', (ctx,size)=>{
    const random=rand(908);
    for(let row=0;row<16;row++)for(let col=-1;col<17;col++){
      const x=col*32+(row%2)*16,y=row*32;
      ctx.fillStyle=['#b4a28a','#c3b29b','#a99a84','#d0bda0'][Math.floor(random()*4)];
      ctx.beginPath();roundedPath(ctx,x+1,y+2,30,28,4);ctx.fill();
      ctx.strokeStyle='#897f70';ctx.globalAlpha=.32;ctx.stroke();ctx.globalAlpha=1;
    }
  }, 6);
  const plaster = create('soft cream plaster', '#f3dfbb', (ctx,size)=>{
    const random=rand(23);
    for(let i=0;i<5500;i++){
      ctx.fillStyle=random()>.5?'#ffffff':'#bba78e';ctx.globalAlpha=.04+random()*.13;
      const x=random()*size,y=random()*size,r=random()*3+.3;
      ctx.fillRect(x,y,r,r);
    }
    ctx.globalAlpha=1;
    for(let y=0;y<size;y+=70){
      ctx.fillStyle='#ffffff';ctx.globalAlpha=.06;ctx.fillRect(0,y,size,3);
    }
    ctx.globalAlpha=1;
  }, 2);
  const roof = create('terracotta roof tiles', '#b85f47', (ctx,size)=>{
    const random=rand(711);
    for(let row=0;row<16;row++)for(let col=-1;col<17;col++){
      const x=col*32+(row%2)*16,y=row*32;
      ctx.fillStyle=['#ad503c','#c86b50','#d47c57','#aa5744'][Math.floor(random()*4)];
      ctx.beginPath();roundedPath(ctx,x+1,y+1,30,30,[2,2,9,9]);ctx.fill();
      ctx.strokeStyle='#753d33';ctx.globalAlpha=.32;ctx.stroke();ctx.globalAlpha=1;
      ctx.strokeStyle='#ffe2b2';ctx.globalAlpha=.15;ctx.beginPath();ctx.moveTo(x+4,y+5);ctx.lineTo(x+27,y+5);ctx.stroke();ctx.globalAlpha=1;
    }
  }, 2);
  const leaves = create('dappled leafy canopy', '#438a4c', (ctx,size)=>{
    const random=rand(518);
    for(let i=0;i<3800;i++){
      ctx.fillStyle=['#235e3e','#4d9d52','#a3cb69','#2e7949','#c1d878'][Math.floor(random()*5)];
      ctx.globalAlpha=.25+random()*.35;
      ctx.beginPath();ctx.ellipse(random()*size,random()*size,2+random()*9,2+random()*5,random()*6.28,0,6.28);ctx.fill();
    }
    ctx.globalAlpha=1;
    // Overlapping leaf rosettes give tree crowns a fuller, hand-painted read
    // while preserving their original low-poly geometry.
    for(let i=0;i<530;i++){
      const x=random()*size,y=random()*size,r=3+random()*7;
      ctx.globalAlpha=.13+random()*.22;
      ctx.fillStyle=i%3===0?'#c3dc7a':i%3===1?'#205b3e':'#6bb85b';
      for(let k=0;k<3;k++){
        const a=k*Math.PI*2/3;
        ctx.beginPath();ctx.ellipse(x+Math.cos(a)*r*.35,y+Math.sin(a)*r*.35,r*.75,r*.4,a,0,Math.PI*2);ctx.fill();
      }
    }
    ctx.globalAlpha=1;
  }, 2);
  const paintedStone = create('weathered village stone', '#9e9684', (ctx,size)=>{
    const random=rand(3019);
    for(let row=0;row<9;row++)for(let col=-1;col<10;col++){
      const x=col*60+(row%2)*30,y=row*60;
      ctx.fillStyle=['#b5aa94','#978f80','#c1b39b','#a79c88'][Math.floor(random()*4)];
      ctx.beginPath();roundedPath(ctx,x+2,y+2,56,55,7);ctx.fill();
      ctx.strokeStyle='#736d62';ctx.globalAlpha=.32;ctx.stroke();ctx.globalAlpha=1;
    }
    for(let i=0;i<2200;i++){
      ctx.fillStyle=random()>.5?'#ece1c7':'#635d52';ctx.globalAlpha=.06+random()*.14;
      ctx.fillRect(random()*size,random()*size,1+random()*3,1+random()*2);
    }
    ctx.globalAlpha=1;
  }, 3);
  const wood = create('warm bamboo grain', '#ac7d4c', (ctx,size)=>{
    const random=rand(189);
    for(let i=0;i<1100;i++){
      const x=random()*size;
      ctx.strokeStyle=random()>.5?'#f0c890':'#6c4c2d';ctx.globalAlpha=.06+random()*.2;
      ctx.lineWidth=.3+random()*2;ctx.beginPath();ctx.moveTo(x,0);ctx.bezierCurveTo(x+random()*10,150,x-random()*10,350,x,512);ctx.stroke();
    }
    ctx.globalAlpha=1;
  }, 2);

  const marbleVeins = create('basilica warm veined marble', '#dfd0b9', (ctx,size)=>{
    const random=rand(9241);
    for(let i=0;i<90;i++){
      const x=random()*size,y=random()*size;
      ctx.strokeStyle=i%3===0?'#faf0df':'#b9a58f';ctx.globalAlpha=.06+random()*.13;
      ctx.lineWidth=.6+random()*2;
      ctx.beginPath();ctx.moveTo(x-45,y-22);
      ctx.bezierCurveTo(x-10,y+18,x+18,y-25,x+80,y+28);ctx.stroke();
    }
    ctx.globalAlpha=1;
  },2);
  const walnutGrain = create('basilica carved walnut grain', '#79543d', (ctx,size)=>{
    const random=rand(621);
    for(let i=0;i<420;i++){
      const x=random()*size,y=random()*size;
      ctx.strokeStyle=i%3===0?'#d2a078':'#4d352b';
      ctx.globalAlpha=.06+random()*.18;ctx.lineWidth=.5+random()*1.8;
      ctx.beginPath();ctx.moveTo(x,y-90);
      ctx.bezierCurveTo(x+8,y-30,x-7,y+40,x+3,y+110);ctx.stroke();
    }
    ctx.globalAlpha=1;
  },2);

  // Reuse the ocean canvas and sampler. Paint curved, tapered wavelets once.
  const sea=scene.getMaterialByName('painted turquoise sea');
  if(sea instanceof StandardMaterial && sea.diffuseTexture instanceof DynamicTexture){
    const tex=sea.diffuseTexture;
    const ctx=tex.getContext() as CanvasRenderingContext2D;
    const random=rand(702);
    for(let i=0;i<165;i++){
      const x=random()*512,y=random()*512,w=7+random()*54;
      ctx.fillStyle=i%4?'rgba(208,255,236,.32)':'rgba(13,120,166,.24)';
      for(const dx of [x,x-512])for(const dy of [y,y+512]){
        ctx.beginPath();ctx.moveTo(dx,dy);
        ctx.quadraticCurveTo(dx+w*.45,dy-7,dx+w,dy);
        ctx.quadraticCurveTo(dx+w*.52,dy-2,dx,dy);ctx.fill();
      }
    }
    tex.update();
    sea.diffuseColor=new Color3(.62,.79,.84);
    sea.specularColor=new Color3(.04,.09,.12);
  }
  let count=0;
  for(const mesh of scene.meshes){
    if(!(mesh instanceof Mesh))continue;
    const name=mesh.name.toLowerCase();
    if(name.startsWith('basilica ') && (name.includes('marble')||name.includes('travertine')))mesh.material=marbleVeins;
    else if(name.startsWith('basilica ') && (name.includes('walnut')||name.includes('pew trim')))mesh.material=walnutGrain;
    else if(name==='island terrain')mesh.material=grass;
    else if(name.includes('road') && !name.includes('collision'))mesh.material=cobbles;
    else if(name==='town square'||name.includes('plaza')&&name.includes('paving'))mesh.material=paving;
    // Preserve individually painted shop fronts and pastel houses. A broad
    // suffix match previously flattened their distinctive color schemes.
    else if(name.endsWith(' walls') && mesh.material?.name==='cream walls')mesh.material=plaster;
    else if(name.includes('kubo walls') && mesh.material?.name==='cream walls')mesh.material=plaster;
    // Keep copper church roofs, gold civic roofs and colored market roofs.
    else if(name.endsWith(' roof') && mesh.material?.name==='terracotta roofs')mesh.material=roof;
    // Preserve the authored gold civic roofs and terracotta gable materials.
    // Replacing all peaked-roof materials flattened the town's color hierarchy.
    else if(name.includes('tree canopy')||name.includes('oak canopy'))mesh.material=leaves;
    else if(name.includes('stone wall')||name.includes('stone steps')||name.includes('stone stair'))mesh.material=paintedStone;
    else if(name.includes('wooden')||name.includes('bamboo staircase'))mesh.material=wood;
    else continue;
    count++;
  }
  // Keep rendering stable on low-memory phones; no real-time shadow-map allocations.
  scene.metadata = {...(scene.metadata||{}),graphicsPass:'v1.2-vibrant-cozy-palette',paintedMeshes:count};
}
