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
  const grass = create('painted meadow', '#7fae69', (ctx, size) => {
    const random = rand(8317);
    for (let i = 0; i < 10500; i++) {
      const x = random() * size, y = random() * size;
      ctx.strokeStyle = ['#5b995a','#a0c67c','#c1d18c','#6ca765'][Math.floor(random()*4)];
      ctx.globalAlpha = .18 + random() * .36;
      ctx.lineWidth = .5 + random() * 1.3;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x + random()*3-1.5,y-2-random()*5);ctx.stroke();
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
      ctx.beginPath();ctx.roundRect(x+1,y+2,30,28,4);ctx.fill();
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
      ctx.beginPath();ctx.roundRect(x+1,y+1,30,30,[2,2,9,9]);ctx.fill();
      ctx.strokeStyle='#753d33';ctx.globalAlpha=.32;ctx.stroke();ctx.globalAlpha=1;
      ctx.strokeStyle='#ffe2b2';ctx.globalAlpha=.15;ctx.beginPath();ctx.moveTo(x+4,y+5);ctx.lineTo(x+27,y+5);ctx.stroke();ctx.globalAlpha=1;
    }
  }, 2);
  const leaves = create('dappled leafy canopy', '#4b8e51', (ctx,size)=>{
    const random=rand(518);
    for(let i=0;i<3800;i++){
      ctx.fillStyle=['#306c42','#5b9d56','#8eb86b','#38794c','#b0c87a'][Math.floor(random()*5)];
      ctx.globalAlpha=.25+random()*.35;
      ctx.beginPath();ctx.ellipse(random()*size,random()*size,2+random()*9,2+random()*5,random()*6.28,0,6.28);ctx.fill();
    }
    ctx.globalAlpha=1;
  }, 2);
  const wood = create('warm bamboo grain', '#ac7d4c', (ctx,size)=>{
    const random=rand(189);
    for(let i=0;i<1100;i++){
      const x=random()*size;
      ctx.strokeStyle=random()>.5?'#f0c890':'#6c4c2d';ctx.globalAlpha=.06+random()*.2;
      ctx.lineWidth=.3+random()*2;ctx.beginPath();ctx.moveTo(x,0);ctx.bezierCurveTo(x+random()*10,150,x-random()*10,350,x,512);ctx.stroke();
    }
    ctx.globalAlpha=1;
  }, 2);

  // Visual-only detail: share a small set of painted surface textures across existing
  // meshes. No geometry, transforms, collisions, roads, lots or controls change.
  const stone = create('painted carved stone', '#d5c8b0', (ctx, size) => {
    const random = rand(481);
    for (let i = 0; i < 4300; i++) {
      const x = random() * size, y = random() * size;
      ctx.fillStyle = random() > .5 ? '#fff4dc' : '#8c8070';
      ctx.globalAlpha = .035 + random() * .09;
      ctx.fillRect(x, y, 1 + random() * 5, 1 + random() * 3);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(125,111,92,.14)';
    ctx.lineWidth = 1.5;
    for (let y = 0; y < size; y += 128) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y); ctx.stroke();
    }
  }, 2);
  const paintedTrim = create('hand painted window trim', '#f7e9d1', (ctx, size) => {
    const random = rand(149);
    for (let i = 0; i < 2400; i++) {
      const x = random() * size, y = random() * size;
      ctx.fillStyle = random() > .5 ? '#ffffff' : '#c4aa8c';
      ctx.globalAlpha = .035 + random() * .08;
      ctx.fillRect(x, y, 1 + random() * 4, 1 + random() * 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,.09)';
    for (let y = 0; y < size; y += 32) ctx.fillRect(0, y, size, 2);
  }, 1);
  // Neutral-detail overlays preserve every building's authored paint color.
  // Reuse a material per source material instead of allocating one per mesh.
  const neutralPlaster = create('fine stucco detail', '#ffffff', (ctx, size) => {
    const random = rand(1109);
    for (let i = 0; i < 7000; i++) {
      const v = Math.floor(190 + random() * 65);
      ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      ctx.globalAlpha = .08 + random() * .18;
      const x = random() * size, y = random() * size;
      ctx.fillRect(x, y, 1 + random() * 3, 1 + random() * 3);
    }
    ctx.globalAlpha = 1;
  }, 2).diffuseTexture!;
  const neutralRoof = create('fine roof tile detail', '#ffffff', (ctx, size) => {
    const random = rand(2231);
    for (let row = 0; row < 16; row++) for (let col = -1; col < 17; col++) {
      const x = col * 32 + (row % 2) * 16, y = row * 32;
      const shade = 222 + Math.floor(random() * 32);
      ctx.fillStyle = 'rgb(' + shade + ',' + shade + ',' + shade + ')';
      ctx.beginPath(); ctx.roundRect(x + 1, y + 1, 30, 30, [2, 2, 8, 8]); ctx.fill();
      ctx.strokeStyle = 'rgba(110,95,82,.2)'; ctx.stroke();
    }
  }, 2).diffuseTexture!;
  const tinted = new Map<StandardMaterial, { wall?: StandardMaterial; roof?: StandardMaterial }>();
  const preservePaint = (mesh: Mesh, kind: 'wall' | 'roof') => {
    const original = mesh.material;
    if (!(original instanceof StandardMaterial) || original.diffuseTexture) return false;
    let variants = tinted.get(original);
    if (!variants) { variants = {}; tinted.set(original, variants); }
    if (!variants[kind]) {
      const copy = original.clone(original.name + ' painted ' + kind);
      if (!copy) return false;
      copy.diffuseTexture = kind === 'wall' ? neutralPlaster : neutralRoof;
      variants[kind] = copy;
    }
    mesh.material = variants[kind]!;
    return true;
  };
  let count=0;
  for(const mesh of scene.meshes){
    if(!(mesh instanceof Mesh))continue;
    const name=mesh.name.toLowerCase();
    if(name==='island terrain')mesh.material=grass;
    else if(name.includes('road') && !name.includes('collision'))mesh.material=cobbles;
    else if(name==='town square'||name.includes('plaza')&&name.includes('paving'))mesh.material=paving;
    else if(name.endsWith(' walls') && preservePaint(mesh, 'wall')) { /* keep original paint */ }
    else if(name.includes('kubo walls'))mesh.material=plaster;
    else if(name.endsWith(' roof') && !name.includes('collision') && preservePaint(mesh, 'roof')) { /* keep original roof color */ }
    // Preserve the authored gold civic roofs and terracotta gable materials.
    // Replacing all peaked-roof materials flattened the town's color hierarchy.
    else if(name.includes('tree canopy')||name.includes('oak canopy'))mesh.material=leaves;
    else if(name.includes('wooden')||name.includes('bamboo staircase'))mesh.material=wood;
    else if(name.includes('church') && (name.includes('stone') || name.includes('column')))mesh.material=stone;
    else if(name.includes('window') && name.includes('trim'))mesh.material=paintedTrim;
    else continue;
    count++;
  }
  // Keep rendering stable on low-memory phones; no real-time shadow-map allocations.
  scene.metadata = {...(scene.metadata||{}),graphicsPass:'v0.8-preserved-palette',paintedMeshes:count};
}
