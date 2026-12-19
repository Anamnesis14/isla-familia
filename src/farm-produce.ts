import { roundedPath } from './paint-path';
import { Color3, DynamicTexture, Mesh, Scene, StandardMaterial, VertexData } from '@babylonjs/core';
import { landscapeRand } from './bayanihan-landscape-layout';

/** One tile per existing field. Furrows and contact shade are painted in the
 * same coordinate frame as the three rows of thin instances. */
export function tillField(scene:Scene,soil:StandardMaterial){
  const t=new DynamicTexture('Bayanihan red loam',{width:512,height:256},scene,true);
  const c=t.getContext() as CanvasRenderingContext2D,rand=landscapeRand(1233);
  c.fillStyle='#916048';c.fillRect(0,0,512,256);
  for(let row=0;row<3;row++){
    const y=128+256*(row-1)*3/11;
    const gradient=c.createLinearGradient(0,y-33,0,y+33);
    for(const [at,col] of [[0,'#81523b'],[.28,'#bc8151'],[.59,'#b4784d'],[1,'#714538']] as const)gradient.addColorStop(at,col);
    c.fillStyle=gradient;c.beginPath();roundedPath(c,6,y-33,500,66,20);c.fill();
    for(let i=0;i<7;i++){
      const x=(i*3.25+2)*512/24;
      const g=c.createRadialGradient(x,y,2,x,y,29);
      g.addColorStop(0,'#412037ce');g.addColorStop(1,'#48293900');
      c.fillStyle=g;c.fillRect(x-29,y-29,58,58);
    }
  }
  for(let i=0;i<1450;i++){
    c.fillStyle=i%2?'#f6ba7852':'#552d2c73';
    c.beginPath();c.ellipse(rand()*512,rand()*256,rand()*3.7,rand()*1.6,rand()-.5,0,Math.PI*2);c.fill();
  }
  t.anisotropicFilteringLevel=4;t.update();soil.diffuseColor=Color3.White();
  soil.diffuseTexture=t;soil.specularColor=Color3.Black();
}

// Curved outer leaves and a ribbed squash or cabbage heart. Reuse two tiny
// meshes across the original crop matrices, including the thin-instance bounds.
export function growProduce(scene:Scene,name:string,golden:boolean){
  const pos:number[]=[],idx:number[]=[],rgb:number[]=[];
  const tau=Math.PI*2;
  function vertex(x:number,y:number,z:number,hex:string,k=1){
    const c=Color3.FromHexString(hex);
    pos.push(x,y,z);rgb.push(c.r*k,c.g*k,c.b*k,1);
  }
  const segments=16,base=golden?'#ff962b':'#a4d658';
  for(let j=0;j<=5;j++)for(let i=0;i<segments;i++){
    const a=i*tau/segments,b=j*Math.PI/5,t=Math.cos(8*a);
    const r=Math.sin(b)*(.53+t*.042);
    vertex(r*Math.sin(a),-.24-.428*Math.cos(b),r*Math.cos(a),base,(.68+.084*j)*(.88+.12*t));
    if(j>0){
      const p=j*segments+i,q=j*segments+(i+1)%segments;
      idx.push(p,q,p-segments,p-segments,q,q-segments);
    }
  }
  for(let k=0;k<12;k++){
    const angle=k*2.39996,inside=k>=7;
    for(let j=0;j<4;j++)for(let i=-1;i<=1;i++){
      const t=j/3;
      const r=.11+t*(inside?.48:.98);
      const side=i*(j===0?.06:j===3?.025:.33);
      const height=inside?.7:.47;
      const y=-.66+Math.sin(t*1.99)*height-.09*Math.abs(i);
      vertex(Math.sin(angle)*r+Math.cos(angle)*side,y,Math.cos(angle)*r-Math.sin(angle)*side,
        k%3?'#48954b':'#8ebb38',.69+.53*t);
      const p=pos.length/3-1;
      if(j&&i!==-1)idx.push(p-4,p-3,p,p-4,p,p-1);
    }
  }
  const data=new VertexData(),normals:number[]=[];
  VertexData.ComputeNormals(pos,idx,normals);data.positions=pos;data.indices=idx;
  data.colors=rgb;data.normals=normals;
  const mesh=new Mesh(name,scene);data.applyToMesh(mesh);return mesh;
}
