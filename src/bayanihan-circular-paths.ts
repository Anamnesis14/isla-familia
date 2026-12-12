import {Color3, Mesh, Scene, StandardMaterial, VertexData} from '@babylonjs/core';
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
    const begin=ringOuter-.25,end=100,width=3.8;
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
  mat.diffuseColor=Color3.FromHexString('#e2c89d');mat.specularColor=Color3.Black();mat.backFaceCulling=false;
  mesh.material=mat;mesh.isPickable=false;mesh.checkCollisions=false;mesh.freezeWorldMatrix();
}
