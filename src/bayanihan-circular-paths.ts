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
  // Tile the missing central avenue from the entrance arch (z=49), through
  // the fountain plaza, to the basilica piazza (north edge z=-59).
  // Match the actual polygonal ring edges so the junctions have neither
  // coplanar overlapping triangles nor grass gaps.
  const halfAvenue=3.8;
  function ringEdge(radius:number,x:number):number {
    const angle=Math.asin(Math.abs(x)/radius),step=2*Math.PI/segments;
    const a=Math.floor(angle/step)*step,b=a+step;
    const ax=radius*Math.sin(a),bx=radius*Math.sin(b);
    const t=(Math.abs(x)-ax)/(bx-ax);
    return radius*(Math.cos(a)+(Math.cos(b)-Math.cos(a))*t);
  }
  function avenue(radius:number,south:(x:number)=>number,north:(x:number)=>number){
    const xs=[-halfAvenue,0,halfAvenue];
    for(let i=1;radius*Math.sin(i*2*Math.PI/segments)<halfAvenue;i++){
      const x=radius*Math.sin(i*2*Math.PI/segments);xs.push(-x,x);
    }
    xs.sort((a,b)=>a-b);
    for(let i=0;i<xs.length-1;i++){
      const a=xs[i],b=xs[i+1];
      const v0=vertex(a,south(a)),v1=vertex(a,north(a));
      const v2=vertex(b,south(b)),v3=vertex(b,north(b));
      indices.push(v0,v2,v1,v1,v2,v3);
    }
  }
  // The raised plaza covers the middle of the avenue, allowing players to
  // walk around the existing fountain without changing its collider.
  avenue(ringInner,x=>-ringEdge(ringInner,x),x=>ringEdge(ringInner,x));
  // Extend just beneath the raised church piazza for a flush visual join.
  avenue(ringOuter,()=>-59.12,x=>-ringEdge(ringOuter,x));
  // Close the existing Farm approach's small gap at the arch-side ring join.
  avenue(ringOuter,x=>ringEdge(ringOuter,x),()=>100);
  // Other radial approaches begin outside the ring.
  for(const island of ISLANDS){
    if(island.id==='farm')continue;
    const len=Math.hypot(island.x,island.z),dx=island.x/len,dz=island.z/len;
    const nx=dz,nz=-dx;
    // Start outside the boulevard: coplanar overlapping triangles caused
    // visible z-fighting while the player moved across road junctions.
    // Run the stone tiles right up to the bridge threshold (bridge starts
    // at radial distance 95). Do not draw a coplanar road over the timber deck.
    // A 3.5 cm separation was visible as a green crack on phones.
    // Slightly overlap the circular road, then lift the radial surface by
    // 8 mm so the junction remains covered without coplanar z-fighting.
    const begin=ringOuter-.35,end=95.15,width=4.15;
    const v0=vertex(dx*begin+nx*width,dz*begin+nz*width);
    const v1=vertex(dx*begin-nx*width,dz*begin-nz*width);
    const v2=vertex(dx*end+nx*width,dz*end+nz*width);
    const v3=vertex(dx*end-nx*width,dz*end-nz*width);
    // Move only this road's vertices above the circular road at the joint.
    for(const v of [v0,v1,v2,v3])positions[v*3+1]=.114;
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
  // Narrow hand-cut sandstone edge bands give the avenue a deliberate visual
  // boundary. One static non-colliding mesh, never hundreds of individual tiles.
  // Keep the central 28m fountain plaza open; its own circular stone inlays
  // form the transition between the south and north segments.
  const edgePositions:number[]=[], edgeIndices:number[]=[], edgeUvs:number[]=[];
  const edgeY=.139, edgeHalfWidth=.115, edgeOffset=3.86;
  for(const side of [-1,1]) for(const [z0,z1] of [[-59,-14.2],[14.2,74]]){
    const x=side*edgeOffset,base=edgePositions.length/3;
    for(const [px,pz] of [[x-edgeHalfWidth,z0],[x+edgeHalfWidth,z0],
                          [x-edgeHalfWidth,z1],[x+edgeHalfWidth,z1]]){
      edgePositions.push(px,edgeY,pz);
      edgeUvs.push(px/8,pz/8);
    }
    edgeIndices.push(base,base+2,base+1,base+1,base+2,base+3);
  }
  const edgeNormals:number[]=[];VertexData.ComputeNormals(edgePositions,edgeIndices,edgeNormals);
  const edgeMesh=new Mesh('Bayanihan avenue sandstone edge bands',scene);
  const edgeData=new VertexData();
  edgeData.positions=edgePositions;edgeData.indices=edgeIndices;
  edgeData.normals=edgeNormals;edgeData.uvs=edgeUvs;
  edgeData.applyToMesh(edgeMesh);
  const edgeMat=new StandardMaterial('Bayanihan hand-cut path border',scene);
  edgeMat.diffuseColor=Color3.FromHexString('#ead5b0');
  edgeMat.specularColor=Color3.Black();edgeMat.backFaceCulling=false;
  edgeMesh.material=edgeMat;edgeMesh.isPickable=false;
  edgeMesh.checkCollisions=false;edgeMesh.freezeWorldMatrix();
}
