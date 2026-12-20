import { AbstractMesh, Color3, DynamicTexture, Mesh, MeshBuilder, Scene, StandardMaterial, Texture, VertexData } from '@babylonjs/core';
import { ISLANDS } from './outer-islands';

/**
 * Cosmetic-only restoration polish. This module never changes navigation,
 * church meshes' positions, collisions, cameras, or player controls.
 * Procedural textures are original and reused instead of loading extra assets.
 */
export function polishRecoveredBayanihan(scene: Scene): void {
  let seed = 2027;
  const rand = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
  function texture(name: string, fill: string, draw: (ctx: CanvasRenderingContext2D) => void, size = 512): DynamicTexture {
    const tex = new DynamicTexture(name, {width:size,height:size}, scene, false);
    const ctx = tex.getContext() as CanvasRenderingContext2D;
    ctx.fillStyle = fill; ctx.fillRect(0,0,size,size);
    draw(ctx);
    tex.wrapU = Texture.WRAP_ADDRESSMODE; tex.wrapV = Texture.WRAP_ADDRESSMODE;
    tex.anisotropicFilteringLevel = 4;
    tex.update();
    return tex;
  }
  const stone = texture('original painted limestone stucco', '#f5e7d0', ctx => {
    for(let i=0;i<2800;i++){
      const x=rand()*512,y=rand()*512,w=2+rand()*19,h=1+rand()*7;
      ctx.fillStyle=i%3===0?'rgba(122,91,58,.045)':i%3===1?'rgba(255,255,236,.22)':'rgba(199,165,116,.10)';
      ctx.fillRect(x,y,w,h);
    }
    for(let y=0;y<512;y+=82){
      ctx.strokeStyle='rgba(153,124,91,.15)';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y);ctx.stroke();
      for(let x=(Math.floor(y/82)%2)*116;x<512;x+=232){
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+82);ctx.stroke();
      }
    }
  });
  const copper = texture('patinated basilica roof panels', '#5b9a9b', ctx => {
    for(let x=0;x<512;x+=64){
      ctx.fillStyle='rgba(32,83,91,.30)';ctx.fillRect(x,0,3,512);
      ctx.fillStyle='rgba(213,237,214,.24)';ctx.fillRect(x+5,0,2,512);
    }
    for(let y=0;y<512;y+=44){
      ctx.strokeStyle='rgba(39,90,101,.22)';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y);ctx.stroke();
    }
    for(let i=0;i<6000;i++){
      const x=rand()*512,y=rand()*512;
      ctx.fillStyle=i%3===0?'rgba(234,230,187,.12)':i%3===1?'rgba(20,95,103,.12)':'rgba(102,169,152,.16)';
      ctx.fillRect(x,y,1+rand()*5,1+rand()*4);
    }
  });
  const marble = texture('warm hand-cut plaza sandstone', '#e8d6b7', ctx => {
    for(let y=0;y<512;y+=52)for(let x=-50;x<512;x+=104){
      const shift=(Math.floor(y/52)%2)*52;
      ctx.strokeStyle='rgba(139,111,80,.22)';ctx.lineWidth=2;
      ctx.strokeRect(x+shift+2,y+2,100,48);
      ctx.fillStyle=(Math.floor(rand()*3)===0)?'rgba(255,247,220,.10)':'rgba(173,145,110,.045)';
      ctx.fillRect(x+shift+5,y+5,94,42);
    }
    for(let i=0;i<4200;i++){
      ctx.fillStyle=i%2?'rgba(255,255,237,.19)':'rgba(126,100,73,.085)';
      ctx.fillRect(rand()*512,rand()*512,rand()*7+1,rand()*3+1);
    }
  });
  const materials = scene.materials.filter((m):m is StandardMaterial => m instanceof StandardMaterial);
  for(const mat of materials){
    if(mat.name==='basilica travertine' || mat.name==='basilica cream molding'){
      mat.diffuseTexture=stone;mat.diffuseColor=Color3.White();
      mat.specularColor=new Color3(.065,.058,.048);mat.specularPower=24;
    }
    if(mat.name==='basilica copper blue'){
      mat.diffuseTexture=copper;mat.diffuseColor=Color3.White();
      mat.specularColor=new Color3(.19,.27,.28);mat.specularPower=42;
    }
    if(mat.name==='basilica marble' || mat.name==='garden paving' || mat.name==='garden rim'){
      mat.diffuseTexture=marble;mat.diffuseColor=Color3.White();
      mat.specularColor=new Color3(.085,.073,.06);mat.specularPower=32;
    }
    if(mat.name==='garden water'){
      mat.diffuseColor=Color3.FromHexString('#79ced9');
      mat.specularColor=new Color3(.64,.83,.89);mat.specularPower=96;
      mat.emissiveColor=new Color3(.02,.08,.09);
    }
  }
  // Preserve a clear corridor to the church and both lateral entrance paths.
  // Flower beds are offset from doors/colonnades, without collision geometry.
  const foliage = new StandardMaterial('recovered piazza olive shrubs',scene);
  foliage.diffuseColor=Color3.FromHexString('#649b68');foliage.specularColor=Color3.Black();
  const leafLight = new StandardMaterial('recovered piazza bright leaves',scene);
  leafLight.diffuseColor=Color3.FromHexString('#a5c77a');leafLight.specularColor=Color3.Black();
  const flower = [
    '#e99d9e','#f6dfad','#d1a4dc','#fff1d1'
  ].map((c,i)=>{const m=new StandardMaterial('recovered flower palette '+i,scene);m.diffuseColor=Color3.FromHexString(c);m.specularColor=Color3.Black();return m;});
  const soil = new StandardMaterial('recovered garden soil',scene);
  soil.diffuseColor=Color3.FromHexString('#937252');soil.specularColor=Color3.Black();
  const greens:AbstractMesh[]=[];const petals:AbstractMesh[]=[];const beds:AbstractMesh[]=[];
  const bushProto=MeshBuilder.CreateIcoSphere('recovered bush prototype',{radius:1,subdivisions:1},scene);
  bushProto.material=foliage;bushProto.isVisible=false;
  const bloomProto=MeshBuilder.CreateIcoSphere('recovered blossom prototype',{radius:1,subdivisions:1},scene);
  bloomProto.material=flower[0];bloomProto.isVisible=false;
  function plant(x:number,z:number,index:number){
    // Allow a whole bed of clearance on either side of the paved spokes.
    if(ISLANDS.some(target=>{
      const length=Math.hypot(target.x,target.z);
      const along=(x*target.x+z*target.z)/length;
      return along>49 && Math.abs(x*target.z-z*target.x)/length<5.5;
    }))return;
    const base=MeshBuilder.CreateCylinder('piazza planted soil',{diameter:1.5,height:.07,tessellation:12},scene);
    base.position.set(x,.115,z);base.material=soil;base.isPickable=false;beds.push(base);
    const bush=bushProto.createInstance('piazza living shrub');bush.isVisible=true;
    bush.position.set(x,.53,z);bush.scaling.set(.72,.48,.68);bush.rotation.y=rand()*6.28;
    bush.isPickable=false;greens.push(bush);
    for(let j=0;j<4;j++){
      const a=j*Math.PI/2+rand()*.5;
      const b=bloomProto.createInstance('piazza flower cluster');
      b.isVisible=true;b.position.set(x+Math.cos(a)*.49,.83+rand()*.18,z+Math.sin(a)*.43);
      b.scaling.setAll(.115+rand()*.07);b.material=flower[(index+j)%flower.length];
      b.isPickable=false;petals.push(b);
    }
  }
  // Church flanks, before the outer land boundary. No additions at door z=-67/-76.5.
  for(const side of [-1,1]){
    for(const [i,z] of [-54,-57,-88].entries()){
      for(let j=0;j<4;j++) plant(side*(23.6+j*2.4),z+(j%2)*1.5,i+j);
    }
    // Flower borders on the square, outside the fountain and main aisle.
    for(let j=0;j<6;j++){
      const a=side*Math.PI*.5+side*(j-2.5)*.13;
      const radius=15.6+Math.sin(j*2)*.4;
      plant(Math.sin(a)*radius,Math.cos(a)*radius,j);
    }
  }
  // All above meshes are render-only. Their collisions stay disabled.
  for(const mesh of [...greens,...petals,...beds]){
    mesh.checkCollisions=false;
    mesh.isPickable=false;
  }
  bushProto.setEnabled(false);bloomProto.setEnabled(false);
  // The main church avenue gets low, layered flower borders rather than
  // repetitive solid-color bushes. All decoration sits outside the 7.6m
  // cobblestone walking lane, behind its stone edging, and stays non-colliding.
  // Flowers and leaves share two tiny world-space geometry batches.
  type PaintedBatch={vertices:number[];indices:number[];colors:number[]};
  const leafBatch:PaintedBatch={vertices:[],indices:[],colors:[]};
  const petalBatch:PaintedBatch={vertices:[],indices:[],colors:[]};
  const softGreens=['#4f8d5b','#79b477','#a9cb80'].map(c=>Color3.FromHexString(c));
  const blossomColors=['#eb9da5','#f6d2a5','#d6b4e9','#fff2d5'].map(c=>Color3.FromHexString(c));
  function triangle(batch:PaintedBatch,points:readonly number[],color:Color3){
    const first=batch.vertices.length/3;batch.vertices.push(...points);
    batch.indices.push(first,first+1,first+2);
    for(let i=0;i<3;i++)batch.colors.push(color.r,color.g,color.b,1);
  }
  function floweringSprig(x:number,z:number,seed:number){
    const h=.36+(seed%4)*.055;
    const green=softGreens[seed%softGreens.length];
    // Crossed, tapered leaf blades: visible from both walking directions.
    for(let j=0;j<4;j++){
      const a=j*Math.PI/2+seed*.37,dx=Math.cos(a),dz=Math.sin(a);
      triangle(leafBatch,[x-.12*dz,.20,z+.12*dx,
         x+.12*dz,.20,z-.12*dx,
         x+dx*.24,h,z+dz*.24],green);
    }
    // Tiny five-petal woodland blooms, with their faces angled naturally.
    const petal=blossomColors[seed%blossomColors.length];
    for(let j=0;j<5;j++){
      const a=j*Math.PI*2/5, b=a+Math.PI*2/5;
      const r=.18;
      triangle(petalBatch,[x,h,z,
        x+Math.cos(a)*r,h+.06,z+Math.sin(a)*r,
        x+Math.cos(b)*r,h+.08,z+Math.sin(b)*r],petal);
    }
  }
  for(const side of [-1,1]){
    let index=0;
    for(const [from,to] of [[-48,-19],[19,46]]){
      for(let z=from;z<to;z+=1.55){
        // Keep flower border outside the avenue, near but not on lamp posts.
        const x=side*(6.25+(index%3)*.13);
        const zz=z+(index%2)*.19;
        if(Math.abs(Math.hypot(x,zz)-48)<3.55||Math.abs(zz+38)<1.5||Math.abs(zz-38)<1.5||
           Math.abs(zz+24)<1.5||Math.abs(zz-24)<1.5) {index++;continue;}
        floweringSprig(x,zz,index+(side>0?2:0));
        index++;
      }
    }
  }
  function finishFlowers(name:string,geometry:PaintedBatch){
    const normals:number[]=[];
    VertexData.ComputeNormals(geometry.vertices,geometry.indices,normals);
    const data=new VertexData();data.positions=geometry.vertices;
    data.indices=geometry.indices;data.normals=normals;data.colors=geometry.colors;
    const mesh=new Mesh(name,scene);data.applyToMesh(mesh);
    const m=new StandardMaterial(name+' painted material',scene);
    m.diffuseColor=Color3.White();m.specularColor=Color3.Black();
    m.backFaceCulling=false;
    mesh.material=m;mesh.isPickable=false;mesh.checkCollisions=false;
    mesh.freezeWorldMatrix();
  }
  finishFlowers('Bayanihan low church avenue leafy border',leafBatch);
  finishFlowers('Bayanihan colorful church avenue flower border',petalBatch);
}
