import { Color3, Mesh, Scene, StandardMaterial, TransformNode, VertexData } from '@babylonjs/core';
type Point={x:number;z:number};
/** Locate the rendered waterline by interpolating the actual terrain rings.
 * The shore, including its access corridors, is never moved or recollided. */
export function waterline(rings:readonly (readonly {x:number;y:number;z:number}[])[],sea:number):Point[]{
  const result:Point[]=[];
  for(let i=0;i<rings[0].length;i++){
    let p=rings[rings.length-1][i];
    for(let j=rings.length-1;j>0;j--){
      const a=rings[j-1][i],b=rings[j][i];
      if(a.y>=sea&&b.y<sea){
        const t=(sea-a.y)/(b.y-a.y);
        p={x:a.x+(b.x-a.x)*t,y:sea,z:a.z+(b.z-a.z)*t};break;
      }
    }
    result.push({x:p.x,z:p.z});
  }
  return result;
}
/** One low-poly, broken surf ribbon per coastline. Vertex alpha feathers both
 * sides into the ocean; the shared lit paint follows the day/night cycle. */
export function paintShoreFoam(scene:Scene,name:string,line:readonly Point[],cx:number,cz:number,sea:number,parent?:TransformNode){
  const positions:number[]=[],colors:number[]=[],indices:number[]=[];
  const steps=line.length;
  for(let k=0;k<2;k++){
    for(let i=0;i<steps;i++){
      const a=line[i],b=line[(i+1)%steps],mx=(a.x+b.x)/2-cx,mz=(a.z+b.z)/2-cz;
      const norm=Math.hypot(mx,mz);if(norm<1)continue;
      // Gaps and varying widths turn the ring into independent breaking waves.
      const wave=.5+.5*Math.sin(i*1.77+k*1.9);
      if(wave<.18)continue;
      const offset=(k===0?.23:1.43)+wave*.27,width=(k===0?.68:.48)*(.65+wave*.35);
      const start=.10+.12*wave,end=.94-.13*wave;
      const n=positions.length/3;
      for(let j=0;j<3;j++){
        const t=j===0?start:j===1?(start+end)/2:end;
        const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;
        for(let edge=0;edge<3;edge++){
          const d=offset+width*edge*.5;
          positions.push(x+mx/norm*d,sea+.029+k*.006,z+mz/norm*d);
          colors.push(k===0?.94:.68,1,.95,j===1&&edge===1?(k===0?.61:.38)*wave:0);
        }
      }
      for(let r=0;r<2;r++)for(let c=0;c<2;c++){
        const v=n+r*3+c;indices.push(v,v+3,v+1,v+1,v+3,v+4);
      }
    }
  }
  if(!indices.length)return;
  const normals:number[]=[];for(let i=0;i<positions.length;i+=3)normals.push(0,1,0);
  const mesh=new Mesh(name+' broken shoreline foam',scene),data=new VertexData();
  data.positions=positions;data.indices=indices;data.normals=normals;data.colors=colors;
  data.applyToMesh(mesh);mesh.hasVertexAlpha=true;mesh.isPickable=false;mesh.checkCollisions=false;
  const shared='Original coastal surf paint';
  let paint=scene.getMaterialByName(shared) as StandardMaterial|null;
  if(!paint){paint=new StandardMaterial(shared,scene);paint.diffuseColor=Color3.White();
    paint.specularColor=Color3.Black();paint.backFaceCulling=false;paint.disableDepthWrite=true;
    paint.transparencyMode=StandardMaterial.MATERIAL_ALPHABLEND;}
  mesh.material=paint;
  if(parent)mesh.parent=parent;
  return mesh;
}
