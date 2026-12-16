import {Color3, DynamicTexture, Mesh, Scene, StandardMaterial, Texture, VertexData} from '@babylonjs/core';
import {ISLANDS} from './outer-islands';

/** Single non-overlapping road mesh: no overlapping coplanar strips or z-fighting. */
export function buildBayanihanCircularPaths(scene:Scene):void {
  const positions:number[]=[],indices:number[]=[],uvs:number[]=[];
  const segments=180, ringInner=45,ringOuter=51, y=.105;
  function vertex(x:number,z:number){positions.push(x,y,z);uvs.push(x/8,z/8);return positions.length/3-1;}
  // A continuous circular boulevard around the fountain and community square.
  for(let i=0;i<segments;i++){
    const a=i*2*Math.PI/segments,b=(i+1)*2*Math.PI/segments;
    const v0=vertex(Math.sin(a)*ringInner,Math.cos(a)*ringInner);
    const v1=vertex(Math.sin(a)*ringOuter,Math.cos(a)*ringOuter);
    const v2=vertex(Math.sin(b)*ringInner,Math.cos(b)*ringInner);
    const v3=vertex(Math.sin(b)*ringOuter,Math.cos(b)*ringOuter);
    indices.push(v0,v2,v1,v1,v2,v3);
  }
  // Radial approaches begin outside the ring; each meets its own bridge landing.
  for(const island of ISLANDS){
    const len=Math.hypot(island.x,island.z),dx=island.x/len,dz=island.z/len;
    const nx=dz,nz=-dx;
    // Start outside the boulevard: coplanar overlapping triangles caused
    // visible z-fighting while the player moved across road junctions.
    const begin=ringOuter+.035,end=100,width=3.8;
    const v0=vertex(dx*begin+nx*width,dz*begin+nz*width);
    const v1=vertex(dx*begin-nx*width,dz*begin-nz*width);
    const v2=vertex(dx*end+nx*width,dz*end+nz*width);
    const v3=vertex(dx*end-nx*width,dz*end-nz*width);
    indices.push(v0,v2,v1,v1,v2,v3);
  }
  const normals:number[]=[];VertexData.ComputeNormals(positions,indices,normals);
  const mesh=new Mesh('Bayanihan single mesh circular boulevard and six bridge paths',scene);
  const data=new VertexData();data.positions=positions;data.indices=indices;data.normals=normals;data.uvs=uvs;data.applyToMesh(mesh);
  const mat=new StandardMaterial('Bayanihan warm golden cobblestone',scene);
  // One hand-painted texture replaces hundreds of costly paving tile meshes.
  const tex=new DynamicTexture('Bayanihan painted stone atlas',{width:512,height:512},scene,false);
  const ctx=tex.getContext();
  ctx.fillStyle='#cdb38b';ctx.fillRect(0,0,512,512);
  for(let row=0;row<8;row++)for(let col=0;col<8;col++){
    const x=col*64+(row%2?32:0),y=row*64;
    const palette=['#f1dcb7','#e9cfa6','#dcbf94','#e4c79f'];
    ctx.fillStyle=palette[(row*7+col*3)%palette.length];
    ctx.fillRect(x+3,y+4,58,55);
    ctx.fillStyle='rgba(255,250,222,.28)';ctx.fillRect(x+5,y+6,54,3);
    ctx.fillStyle='rgba(99,72,51,.12)';ctx.fillRect(x+6,y+55,52,2);
  }
  tex.update();tex.wrapU=Texture.WRAP_ADDRESSMODE;tex.wrapV=Texture.WRAP_ADDRESSMODE;
  mat.diffuseTexture=tex;mat.diffuseColor=Color3.White();
  mat.specularColor=Color3.Black();mat.backFaceCulling=false;
  mesh.material=mat;mesh.isPickable=false;mesh.checkCollisions=false;mesh.freezeWorldMatrix();
}
